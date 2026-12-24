import type { Actor } from './auth';
import { getStorePlan, STORE_PLANS, type StorePlan } from './subscription-plans';
import { hasActivePaidSubscription, parseSubscriptionNotes } from './store-status';
import { parseProductImagesInput, DEFAULT_MAX_PRODUCT_IMAGES } from '../../shared/product-images';
import { cairoTodayDate, parseProductBadgeInput } from '../../shared/product-badges';

type DB = { prepare(sql: string): any; batch(statements: any[]): Promise<unknown> };

export const CSV_MAX_BYTES = 1_048_576; // 1 MB
export const CSV_MAX_ROWS = 500;

// Clean neutral geometric SVG placeholder (zero people photos) when CSV omits image_url
export const NEUTRAL_CSV_PLACEHOLDER_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">' +
      '<rect width="400" height="400" fill="#f1f5f9"/>' +
      '<rect x="130" y="130" width="140" height="140" rx="24" fill="#cbd5e1"/>' +
      '<path d="M165 215l28-32 22 24 18-18 22 26H165z" fill="#64748b"/>' +
      '<circle cx="182" cy="168" r="12" fill="#94a3b8"/>' +
    '</svg>'
  );

const HEADER_ALIASES: Record<string, string> = {
  name: 'name',
  product_name: 'name',
  title: 'name',
  'الاسم': 'name',
  'اسم المنتج': 'name',
  price: 'price',
  'السعر': 'price',
  category: 'category',
  'التصنيف': 'category',
  'الفئة': 'category',
  description: 'description',
  'الوصف': 'description',
  image_url: 'image_url',
  image: 'image_url',
  image_data: 'image_url',
  'الصورة': 'image_url',
  'رابط الصورة': 'image_url',
  is_available: 'is_available',
  available: 'is_available',
  status: 'is_available',
  'متاح': 'is_available',
  'الحالة': 'is_available',
  badge: 'badge',
  'الشارة': 'badge',
};

const ensuredDbs = new WeakSet<object>();

export async function ensureCsvImportSchema(db: DB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS product_csv_import_logs (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        plan_id TEXT NOT NULL,
        duplicate_policy TEXT NOT NULL DEFAULT 'skip',
        total_rows INTEGER NOT NULL DEFAULT 0,
        imported_count INTEGER NOT NULL DEFAULT 0,
        skipped_duplicates_count INTEGER NOT NULL DEFAULT 0,
        rejected_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY(store_id) REFERENCES stores(id) ON DELETE CASCADE
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

/**
 * RFC-4180 compliant UTF-8 CSV parser supporting BOM, Arabic text, quotes, escaped quotes (""),
 * embedded commas, and multiline quoted values.
 */
export function parseCsvText(rawInput: string): string[][] {
  const input = rawInput.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (input[i + 1] === '\n') i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // Drop completely empty trailing/blank lines
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function hasSpreadsheetFormulaInjection(value: string): boolean {
  if (!value) return false;
  // Block leading formula triggers (=, +, @, TAB, CR) or formula-like negative expressions (-SUM, -1+1, -CMD)
  if (/^[\s]*[=+@\t\r]/.test(value)) return true;
  if (/^[\s]*-[A-Za-z0-9(=@+]/.test(value)) return true;
  return false;
}

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, '');
}

function parseAvailability(raw: string): { valid: boolean; value: 0 | 1 } {
  const v = raw.trim().toLowerCase();
  if (!v || ['1', 'true', 'yes', 'available', 'نعم', 'متاح'].includes(v)) return { valid: true, value: 1 };
  if (['0', 'false', 'no', 'unavailable', 'لا', 'غير متاح'].includes(v)) return { valid: true, value: 0 };
  return { valid: false, value: 1 };
}

function normalizeDuplicateKey(name: string, category: string): string {
  return `${name.trim().toLocaleLowerCase()}::${category.trim().toLocaleLowerCase()}`;
}

export interface CsvImportEntitlement {
  allowed: boolean;
  plan_id: string;
  plan: StorePlan | null;
  active_product_limit: number;
}

export async function getCsvImportEntitlement(
  db: DB,
  storeId: string,
  nowMs = Date.now()
): Promise<CsvImportEntitlement> {
  const [storeRow, ownerRow, subRow] = (await Promise.all([
    db.prepare('SELECT is_active FROM stores WHERE id = ?').bind(storeId).first(),
    db.prepare("SELECT is_active FROM users WHERE store_id = ? AND role = 'merchant' ORDER BY created_at LIMIT 1").bind(storeId).first(),
    db.prepare('SELECT status, start_date, end_date, price, notes FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1').bind(storeId).first(),
  ])) as [any, any, any];

  const paidActive = hasActivePaidSubscription(
    ownerRow?.is_active ?? 1,
    storeRow?.is_active ?? 0,
    subRow,
    nowMs
  );
  if (!paidActive) {
    return {
      allowed: false,
      plan_id: subRow?.status === 'trial' ? 'trial' : 'free',
      plan: null,
      active_product_limit: STORE_PLANS.basic.activeProductLimit,
    };
  }

  const notes = parseSubscriptionNotes(subRow?.notes);
  const rawPlanId =
    notes.plan_id ??
    (Array.isArray(notes.features)
      ? notes.features
          .find((f: unknown): f is string => typeof f === 'string' && f.startsWith('store_plan:'))
          ?.slice('store_plan:'.length)
      : undefined);

  const plan = getStorePlan(rawPlanId) ?? STORE_PLANS.basic;
  return {
    allowed: plan.csvImport === true,
    plan_id: plan.id,
    plan,
    active_product_limit: plan.activeProductLimit,
  };
}

export interface AnalyzedCsvRow {
  row_number: number;
  status: 'valid' | 'duplicate_skipped' | 'error';
  errors: string[];
  data: {
    name: string;
    price: number;
    category: string;
    description: string;
    image_data: string;
    images_json: string;
    is_available: 0 | 1;
    badge: string | null;
    badge_date: string | null;
  };
}

export interface CsvAnalysisResult {
  ok: boolean;
  fatal_error?: string;
  can_commit: boolean;
  active_product_limit: number;
  current_active_products: number;
  remaining_active_quota: number;
  summary: {
    total_rows: number;
    valid_rows: number;
    duplicate_rows: number;
    error_rows: number;
  };
  rows: AnalyzedCsvRow[];
}

export async function analyzeProductCsv(
  db: DB,
  storeId: string,
  csvText: string,
  entitlement: CsvImportEntitlement,
  duplicatePolicy: 'skip' | 'reject'
): Promise<CsvAnalysisResult> {
  const emptyBase = {
    ok: false,
    can_commit: false,
    active_product_limit: entitlement.active_product_limit,
    current_active_products: 0,
    remaining_active_quota: 0,
    summary: { total_rows: 0, valid_rows: 0, duplicate_rows: 0, error_rows: 0 },
    rows: [],
  };

  if (typeof csvText !== 'string' || !csvText.trim()) {
    return { ...emptyBase, fatal_error: 'ملف CSV فارغ. يرجى رفع ملف يحتوي على صف العناوين ومنتج واحد على الأقل.' };
  }
  const byteLen = new TextEncoder().encode(csvText).byteLength;
  if (byteLen > CSV_MAX_BYTES) {
    return { ...emptyBase, fatal_error: 'حجم ملف CSV يتجاوز الحد الأقصى المسموح به (1 ميجابايت).' };
  }

  const matrix = parseCsvText(csvText);
  if (matrix.length < 2) {
    return { ...emptyBase, fatal_error: 'يجب أن يحتوي ملف CSV على صف العناوين وصف منتج واحد على الأقل.' };
  }

  const rawHeaders = matrix[0].map((h) => h.trim().toLowerCase());
  const colMap = new Map<string, number>();
  rawHeaders.forEach((h, idx) => {
    const canonical = HEADER_ALIASES[h] || HEADER_ALIASES[matrix[0][idx].trim()];
    if (canonical && !colMap.has(canonical)) colMap.set(canonical, idx);
  });

  if (!colMap.has('name') || !colMap.has('price')) {
    return {
      ...emptyBase,
      fatal_error: 'الأعمدة الإلزامية مفقودة. يجب وجود عمودي name (الاسم) وprice (السعر) في الصف الأول.',
    };
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length > CSV_MAX_ROWS) {
    return {
      ...emptyBase,
      fatal_error: `عدد الصفوف (${dataRows.length}) يتجاوز الحد الأقصى للدفعة الواحدة (${CSV_MAX_ROWS} صف).`,
    };
  }

  const existingRes = (await db
    .prepare('SELECT name, category, is_available FROM products WHERE store_id = ?')
    .bind(storeId)
    .all()) as { results?: Array<{ name: string; category: string; is_available: number }> };
  const existingProducts = existingRes.results || [];
  const currentActive = existingProducts.filter((p) => Number(p.is_available) === 1).length;
  const remainingQuota = Math.max(0, entitlement.active_product_limit - currentActive);

  const existingKeys = new Set<string>(
    existingProducts.map((p) => normalizeDuplicateKey(p.name || '', p.category || 'عام'))
  );
  const seenInFile = new Set<string>();
  const todayCairo = cairoTodayDate();
  const maxImages = entitlement.plan?.imagesPerProduct ?? DEFAULT_MAX_PRODUCT_IMAGES;

  let plannedActiveCount = 0;
  const analyzed: AnalyzedCsvRow[] = [];

  for (let i = 0; i < dataRows.length; i++) {
    const raw = dataRows[i];
    const rowNumber = i + 2; // 1-indexed including header row
    const getCell = (key: string) => {
      const idx = colMap.get(key);
      return idx === undefined ? '' : String(raw[idx] ?? '').trim();
    };

    const rawName = getCell('name');
    const rawPrice = getCell('price');
    const rawCategory = getCell('category') || 'عام';
    const rawDescription = getCell('description');
    const rawImage = getCell('image_url');
    const rawAvail = getCell('is_available');
    const rawBadge = getCell('badge');

    const errors: string[] = [];

    // 1. Formula injection defense
    if (
      hasSpreadsheetFormulaInjection(rawName) ||
      hasSpreadsheetFormulaInjection(rawCategory) ||
      hasSpreadsheetFormulaInjection(rawDescription) ||
      hasSpreadsheetFormulaInjection(rawImage)
    ) {
      errors.push('تم رفض الصف لاحتوائه على صيغة جدول بيانات محتملة (Formula Injection).');
    }

    // 2. Name validation
    if (!rawName || rawName.length > 200) {
      errors.push('اسم المنتج مطلوب ولا يتجاوز 200 حرف.');
    }

    // 3. Price validation
    const normalizedPriceStr = normalizeDigits(rawPrice);
    const parsedPrice = normalizedPriceStr === '' ? Number.NaN : Number(normalizedPriceStr);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 100_000_000) {
      errors.push('السعر غير صالح (يجب أن يكون رقمًا أكبر من أو يساوي صفر).');
    }

    // 4. Category & description bounds
    if (rawCategory.length > 80) errors.push('اسم التصنيف يتجاوز 80 حرفًا.');
    if (rawDescription.length > 2000) errors.push('وصف المنتج يتجاوز 2000 حرف.');

    // 5. Availability
    const avail = parseAvailability(rawAvail);
    if (!avail.valid) errors.push('قيمة التوفر غير صالحة (استخدم 1/0 أو متاح/غير متاح).');

    // 6. Badge validation
    let validBadge: string | null = null;
    if (rawBadge) {
      const parsedBadge = parseProductBadgeInput(rawBadge);
      if (!parsedBadge.valid) {
        errors.push('قيمة الشارة غير صالحة.');
      } else {
        validBadge = parsedBadge.badge;
      }
    }

    // 7. Image validation (optional URL/data-image or neutral placeholder)
    let primaryImage = NEUTRAL_CSV_PLACEHOLDER_IMAGE;
    let imagesJson = JSON.stringify([NEUTRAL_CSV_PLACEHOLDER_IMAGE]);
    if (rawImage) {
      const parsedImg = parseProductImagesInput({ image_data: rawImage }, maxImages, { isCreate: true });
      if (!parsedImg.ok) {
        errors.push(parsedImg.error || 'رابط أو بيانات الصورة غير صالحة.');
      } else {
        primaryImage = parsedImg.primaryImage || NEUTRAL_CSV_PLACEHOLDER_IMAGE;
        imagesJson = parsedImg.imagesJson || JSON.stringify([NEUTRAL_CSV_PLACEHOLDER_IMAGE]);
      }
    }

    // 8. Duplicate detection (DB + intra-file)
    const dupKey = normalizeDuplicateKey(rawName, rawCategory);
    const isDupInDb = existingKeys.has(dupKey);
    const isDupInFile = seenInFile.has(dupKey);
    const isDuplicate = Boolean(rawName) && (isDupInDb || isDupInFile);

    let status: AnalyzedCsvRow['status'] = 'valid';
    if (errors.length > 0) {
      status = 'error';
    } else if (isDuplicate) {
      if (duplicatePolicy === 'reject') {
        status = 'error';
        errors.push(
          isDupInDb
            ? 'منتج مكرر: يوجد منتج بنفس الاسم والتصنيف في المتجر بالفعل.'
            : 'منتج مكرر داخل نفس ملف CSV.'
        );
      } else {
        status = 'duplicate_skipped';
      }
    } else {
      seenInFile.add(dupKey);
      if (avail.value === 1) {
        plannedActiveCount++;
        if (currentActive + plannedActiveCount > entitlement.active_product_limit) {
          status = 'error';
          errors.push(
            `تجاوز حد المنتجات النشطة لباقتك (${entitlement.active_product_limit} منتج نشط، المتبقي ${remainingQuota}).`
          );
        }
      }
    }

    analyzed.push({
      row_number: rowNumber,
      status,
      errors,
      data: {
        name: rawName,
        price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
        category: rawCategory,
        description: rawDescription,
        image_data: primaryImage,
        images_json: imagesJson,
        is_available: avail.value,
        badge: validBadge,
        badge_date: validBadge === 'available_today' ? todayCairo : null,
      },
    });
  }

  const validRows = analyzed.filter((r) => r.status === 'valid').length;
  const duplicateRows = analyzed.filter((r) => r.status === 'duplicate_skipped').length;
  const errorRows = analyzed.filter((r) => r.status === 'error').length;

  return {
    ok: true,
    can_commit: errorRows === 0 && validRows > 0,
    active_product_limit: entitlement.active_product_limit,
    current_active_products: currentActive,
    remaining_active_quota: remainingQuota,
    summary: {
      total_rows: analyzed.length,
      valid_rows: validRows,
      duplicate_rows: duplicateRows,
      error_rows: errorRows,
    },
    rows: analyzed,
  };
}

function canImportStoreCsv(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return actor.role === 'merchant' && actor.store_id === storeId;
}

export async function productCsvImportRoutes(
  request: Request,
  db: DB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>
): Promise<Response | null> {
  const match = path.match(/^stores\/([^/]+)\/products\/csv-import\/(preview|commit)$/);
  if (!match || request.method !== 'POST') return null;

  const storeId = decodeURIComponent(match[1]);
  const mode = match[2] as 'preview' | 'commit';

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  if (!actor) return json({ success: false, error: 'يرجى تسجيل الدخول' }, 401);
  if (!canImportStoreCsv(actor, storeId)) {
    return json({ success: false, error: 'غير مصرح لك باستيراد منتجات لهذا المتجر' }, 403);
  }

  // Server-authoritative plan gating: ONLY active paid Silver / Gold allowed (Basic/Trial/Expired rejected with 403)
  const entitlement = await getCsvImportEntitlement(db, storeId);
  if (!entitlement.allowed) {
    return json(
      {
        success: false,
        code: 'CSV_IMPORT_PLAN_REQUIRED',
        plan_id: entitlement.plan_id,
        error: 'استيراد المنتجات من CSV متاح لباقتي الفضية (Silver) والذهبية (Gold) فقط.',
      },
      403
    );
  }

  const body = (await request.json().catch(() => null)) as any;
  if (!body || typeof body !== 'object') {
    return json({ success: false, error: 'صيغة الطلب غير صالحة' }, 400);
  }

  const duplicatePolicy: 'skip' | 'reject' = body.duplicate_policy === 'reject' ? 'reject' : 'skip';
  const analysis = await analyzeProductCsv(db, storeId, String(body.csv_text ?? ''), entitlement, duplicatePolicy);

  if (!analysis.ok) {
    return json(
      {
        success: false,
        code: 'CSV_PARSE_ERROR',
        error: analysis.fatal_error,
      },
      400
    );
  }

  if (mode === 'preview') {
    return json({
      success: true,
      plan_id: entitlement.plan_id,
      duplicate_policy: duplicatePolicy,
      ...analysis,
    });
  }

  // COMMIT MODE: block completely if any blocking errors exist or zero valid rows (no silent partial creation!)
  if (analysis.summary.error_rows > 0) {
    return json(
      {
        success: false,
        code: 'CSV_BLOCKING_ERRORS',
        error: `لا يمكن إتمام الاستيراد لوجود ${analysis.summary.error_rows} صف بها أخطاء مانعة. عالج الأخطاء ثم أعد المحاولة.`,
        summary: analysis.summary,
        rows: analysis.rows,
      },
      400
    );
  }

  const validRows = analysis.rows.filter((r) => r.status === 'valid');
  if (validRows.length === 0) {
    return json(
      {
        success: false,
        code: 'CSV_NO_NEW_PRODUCTS',
        error: 'لا توجد منتجات جديدة صالحة للاستيراد (جميع الصفوف مكررة).',
        summary: analysis.summary,
      },
      400
    );
  }

  await ensureCsvImportSchema(db);
  // Ensure optional gallery/badge columns exist on products table before batch insert
  const prodCols = (await db.prepare('PRAGMA table_info(products)').all()) as { results?: Array<{ name: string }> };
  const colNames = new Set((prodCols.results || []).map((c) => c.name));
  const hasImagesJson = colNames.has('images_json');
  const hasBadge = colNames.has('badge') && colNames.has('badge_date');

  const importId = `csv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const statements: any[] = [];
  const createdIds: string[] = [];

  for (let i = 0; i < validRows.length; i++) {
    const r = validRows[i].data;
    const prodId = `prod-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
    createdIds.push(prodId);

    if (hasImagesJson && hasBadge) {
      statements.push(
        db
          .prepare(
            `INSERT INTO products (id, store_id, name, description, price, category, image_data, images_json, is_available, badge, badge_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            prodId,
            storeId,
            r.name,
            r.description,
            r.price,
            r.category,
            r.image_data,
            r.images_json,
            r.is_available,
            r.badge,
            r.badge_date
          )
      );
    } else if (hasBadge) {
      statements.push(
        db
          .prepare(
            `INSERT INTO products (id, store_id, name, description, price, category, image_data, is_available, badge, badge_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(prodId, storeId, r.name, r.description, r.price, r.category, r.image_data, r.is_available, r.badge, r.badge_date)
      );
    } else {
      statements.push(
        db
          .prepare(
            `INSERT INTO products (id, store_id, name, description, price, category, image_data, is_available)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(prodId, storeId, r.name, r.description, r.price, r.category, r.image_data, r.is_available)
      );
    }
  }

  statements.push(
    db
      .prepare(
        `INSERT INTO product_csv_import_logs (
          id, store_id, actor_id, plan_id, duplicate_policy, total_rows, imported_count, skipped_duplicates_count, rejected_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        importId,
        storeId,
        actor.id,
        entitlement.plan_id,
        duplicatePolicy,
        analysis.summary.total_rows,
        validRows.length,
        analysis.summary.duplicate_rows,
        analysis.summary.error_rows
      )
  );

  // Atomic batch insert: all valid rows + audit log commit together or roll back cleanly!
  await db.batch(statements);

  return json(
    {
      success: true,
      import_id: importId,
      plan_id: entitlement.plan_id,
      imported_count: validRows.length,
      skipped_duplicates_count: analysis.summary.duplicate_rows,
      rejected_count: analysis.summary.error_rows,
      created_product_ids: createdIds,
      skipped_rows: analysis.rows
        .filter((r) => r.status === 'duplicate_skipped')
        .map((r) => ({ row_number: r.row_number, name: r.data.name, category: r.data.category })),
    },
    201
  );
}
