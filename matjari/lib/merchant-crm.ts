import type { EcoDB } from '../../shared/ecosystem';
import type { Actor } from './auth';

export const CRM_DEAL_STAGES = [
  'lead',
  'contacted',
  'qualified',
  'proposal',
  'won',
  'lost',
] as const;

export type CrmDealStage = (typeof CRM_DEAL_STAGES)[number];

export const CRM_CONTACT_SOURCES = [
  'storefront',
  'whatsapp',
  'manual',
  'import',
  'social',
] as const;

const ensuredDbs = new WeakSet<object>();

export async function ensureMerchantCrmSchema(db: EcoDB): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_crm_contacts (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        phone_normalized TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT 'manual',
        consent_contact INTEGER NOT NULL DEFAULT 0,
        assigned_to TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_crm_deals (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        contact_id TEXT NOT NULL,
        linked_order_id TEXT,
        title TEXT NOT NULL,
        stage TEXT NOT NULL DEFAULT 'lead',
        expected_value REAL NOT NULL DEFAULT 0,
        paid_revenue REAL NOT NULL DEFAULT 0,
        owner_id TEXT NOT NULL DEFAULT '',
        next_action TEXT NOT NULL DEFAULT '',
        due_at TEXT,
        loss_reason TEXT NOT NULL DEFAULT '',
        closed_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_crm_stage_logs (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        deal_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        from_value TEXT NOT NULL DEFAULT '',
        to_value TEXT NOT NULL DEFAULT '',
        actor_id TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_crm_followups (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        deal_id TEXT NOT NULL,
        contact_id TEXT NOT NULL,
        owner_id TEXT NOT NULL DEFAULT '',
        title TEXT NOT NULL,
        due_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        idempotency_key TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)
    .run();

  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

export function normalizeCrmPhone(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 11) digits = '0' + digits.slice(2);
  return digits;
}

function cleanText(raw: unknown, maxLen = 300): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<\/?[a-zA-Z!][^>]*>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function canAccessStoreCrm(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  return (actor.role === 'merchant' || (actor as any).role === 'staff') && actor.store_id === storeId;
}

/**
 * Staff without explicit export permission are strictly blocked from exporting contacts.
 */
function canExportStoreCrm(actor: Actor | null | undefined, storeId: string): boolean {
  if (!actor) return false;
  if (actor.role === 'super_admin') return true;
  if (actor.store_id !== storeId) return false;
  if (actor.role === 'merchant') {
    const perms = (actor as any).permissions;
    if (Array.isArray(perms) && perms.length > 0 && !perms.includes('crm:export')) return false;
    return true;
  }
  const perms = (actor as any).permissions;
  return Array.isArray(perms) && perms.includes('crm:export');
}

function genId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function merchantCrmRoutes(
  request: Request,
  db: EcoDB,
  actor: Actor | null | undefined,
  path: string,
  headers: Record<string, string>,
  standalone = false
): Promise<Response | null> {
  const method = request.method;
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });

  // =========================================================================
  // 1. CONTACTS: GET / POST stores/:storeId/crm/contacts
  // =========================================================================
  const contactsMatch = path.match(/^stores\/([^/]+)\/crm\/contacts$/);
  if (contactsMatch) {
    const storeId = decodeURIComponent(contactsMatch[1]);
    if (!canAccessStoreCrm(actor, storeId)) {
      return json({ success: false, error: 'غير مصرح لك بالوصول لعملاء هذا المتجر' }, 403);
    }
    await ensureMerchantCrmSchema(db);

    if (method === 'GET') {
      const rows = (await db
        .prepare('SELECT * FROM merchant_crm_contacts WHERE store_id = ? ORDER BY updated_at DESC LIMIT 200')
        .bind(storeId)
        .all()) as { results?: any[] };
      return json({ success: true, contacts: rows.results || [] });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات العميل غير صالحة' }, 400);

      const fullName = cleanText(body.full_name, 120);
      const rawPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
      const phoneNorm = normalizeCrmPhone(rawPhone);
      if (!fullName || !phoneNorm || phoneNorm.length < 7) {
        return json({ success: false, error: 'يرجى إدخال اسم العميل ورقم هاتف صحيح' }, 400);
      }

      // Check for duplicate phone ONLY inside the same store (same phone allowed across different stores!)
      // Returns a merge suggestion WITHOUT auto-merging!
      const duplicate = (await db
        .prepare('SELECT id, full_name, phone, source FROM merchant_crm_contacts WHERE store_id = ? AND phone_normalized = ? LIMIT 1')
        .bind(storeId, phoneNorm)
        .first()) as any;

      if (duplicate && body.confirm_separate_record !== true) {
        return json(
          {
            success: false,
            code: 'DUPLICATE_CONTACT_SUGGESTION',
            requires_manual_merge: true,
            error: 'يوجد عميل بنفس الرقم في هذا المتجر — راجع اقتراح الدمج يدويًا بدل الدمج الآلي',
            duplicate_suggestion: {
              existing_contact_id: duplicate.id,
              full_name: duplicate.full_name,
              phone: duplicate.phone,
              source: duplicate.source,
            },
          },
          409
        );
      }

      const source = (CRM_CONTACT_SOURCES as readonly string[]).includes(body.source) ? body.source : 'manual';
      const consent = body.consent_contact === true || body.consent_contact === 1 ? 1 : 0;
      const email = cleanText(body.email, 120);
      const assignedTo = cleanText(body.assigned_to || actor!.id, 80);
      const notes = cleanText(body.notes, 800);
      const id = genId('cnt');

      await db
        .prepare(
          `INSERT INTO merchant_crm_contacts (
            id, store_id, full_name, phone, phone_normalized, email, source, consent_contact, assigned_to, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(id, storeId, fullName, rawPhone, phoneNorm, email, source, consent, assignedTo, notes)
        .run();

      const created = await db.prepare('SELECT * FROM merchant_crm_contacts WHERE id = ?').bind(id).first();
      return json({ success: true, contact: created }, 201);
    }
  }

  // 2. EXPORT CONTACTS (Strict export permission check!)
  const exportMatch = path.match(/^stores\/([^/]+)\/crm\/contacts\/export$/);
  if (exportMatch && method === 'GET') {
    const storeId = decodeURIComponent(exportMatch[1]);
    if (!canExportStoreCrm(actor, storeId)) {
      return json({ success: false, error: 'ليس لديك صلاحية تصدير بيانات العملاء' }, 403);
    }
    await ensureMerchantCrmSchema(db);
    const rows = (await db
      .prepare('SELECT id, full_name, phone, source, consent_contact, assigned_to, created_at FROM merchant_crm_contacts WHERE store_id = ? ORDER BY created_at DESC')
      .bind(storeId)
      .all()) as { results?: any[] };
    return json({ success: true, count: (rows.results || []).length, rows: rows.results || [] });
  }

  // =========================================================================
  // 3. DEALS PIPELINE: GET / POST stores/:storeId/crm/deals
  // =========================================================================
  const dealsMatch = path.match(/^stores\/([^/]+)\/crm\/deals$/);
  if (dealsMatch) {
    const storeId = decodeURIComponent(dealsMatch[1]);
    if (!canAccessStoreCrm(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantCrmSchema(db);

    if (method === 'GET') {
      const [dealsRes, summaryRow] = await Promise.all([
        db
          .prepare(
            `SELECT d.*, c.full_name as contact_name, c.phone as contact_phone, c.consent_contact as contact_consent
             FROM merchant_crm_deals d
             JOIN merchant_crm_contacts c ON c.id = d.contact_id AND c.store_id = d.store_id
             WHERE d.store_id = ?
             ORDER BY d.updated_at DESC
             LIMIT 200`
          )
          .bind(storeId)
          .all() as Promise<{ results?: any[] }>,
        db
          .prepare(
            `SELECT
               COUNT(*) as total_deals,
               SUM(CASE WHEN stage NOT IN ('won','lost') THEN expected_value ELSE 0 END) as pipeline_expected_value,
               SUM(CASE WHEN stage = 'won' THEN paid_revenue ELSE 0 END) as confirmed_paid_revenue
             FROM merchant_crm_deals
             WHERE store_id = ?`
          )
          .bind(storeId)
          .first() as Promise<any>,
      ]);

      return json({
        success: true,
        summary: {
          total_deals: Number(summaryRow?.total_deals || 0),
          // Strictly separated: expected pipeline value vs confirmed paid revenue!
          pipeline_expected_value: Number(summaryRow?.pipeline_expected_value || 0),
          confirmed_paid_revenue: Number(summaryRow?.confirmed_paid_revenue || 0),
        },
        deals: dealsRes.results || [],
      });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات الفرصة غير صالحة' }, 400);

      const contactId = typeof body.contact_id === 'string' ? body.contact_id.trim() : '';
      const contact = await db
        .prepare('SELECT id FROM merchant_crm_contacts WHERE id = ? AND store_id = ?')
        .bind(contactId, storeId)
        .first();
      if (!contact) return json({ success: false, error: 'العميل غير موجود في هذا المتجر' }, 404);

      const title = cleanText(body.title, 160);
      if (!title) return json({ success: false, error: 'أدخل عنوانًا واضحًا للفرصة' }, 400);

      const stage = (CRM_DEAL_STAGES as readonly string[]).includes(body.stage) ? body.stage : 'lead';
      const expectedValue = Math.max(0, Number(body.expected_value || 0));
      const ownerId = cleanText(body.owner_id || actor!.id, 80);
      const nextAction = cleanText(body.next_action, 200);
      const dueAt = typeof body.due_at === 'string' && body.due_at.trim() ? body.due_at.trim().slice(0, 32) : null;

      let linkedOrderId: string | null = null;
      let paidRevenue = 0;
      if (typeof body.linked_order_id === 'string' && body.linked_order_id.trim()) {
        if(standalone) return json({success:false,error:'لا يوجد متجر مربوط بهذه المساحة'},400);
        const ord = (await db
          .prepare('SELECT id, total_price, status FROM orders WHERE id = ? AND store_id = ?')
          .bind(body.linked_order_id.trim(), storeId)
          .first()) as any;
        if (!ord) return json({ success: false, error: 'الطلب المرتبط غير موجود في هذا المتجر' }, 404);
        linkedOrderId = ord.id;
        if (ord.status === 'delivered') paidRevenue = Number(ord.total_price || 0);
      }

      const id = genId('deal');
      await db
        .prepare(
          `INSERT INTO merchant_crm_deals (
            id, store_id, contact_id, linked_order_id, title, stage, expected_value, paid_revenue, owner_id, next_action, due_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(id, storeId, contactId, linkedOrderId, title, stage, expectedValue, paidRevenue, ownerId, nextAction, dueAt)
        .run();

      await db
        .prepare(
          `INSERT INTO merchant_crm_stage_logs (id, store_id, deal_id, event_type, from_value, to_value, actor_id, note)
           VALUES (?, ?, ?, 'created', '', ?, ?, 'إنشاء الفرصة')`
        )
        .bind(genId('slog'), storeId, id, stage, actor!.id)
        .run();

      const created = await db.prepare('SELECT * FROM merchant_crm_deals WHERE id = ?').bind(id).first();
      return json({ success: true, deal: created }, 201);
    }
  }

  // 4. UPDATE DEAL (Stage transition, Owner Reassignment, Auto-cancel follow-ups on close)
  // PUT stores/:storeId/crm/deals/:dealId
  const dealItemMatch = path.match(/^stores\/([^/]+)\/crm\/deals\/([^/]+)$/);
  if (dealItemMatch && method === 'PUT') {
    const storeId = decodeURIComponent(dealItemMatch[1]);
    const dealId = decodeURIComponent(dealItemMatch[2]);
    if (!canAccessStoreCrm(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantCrmSchema(db);

    const existing = (await db
      .prepare('SELECT * FROM merchant_crm_deals WHERE id = ? AND store_id = ?')
      .bind(dealId, storeId)
      .first()) as any;
    if (!existing) return json({ success: false, error: 'الفرصة غير موجودة' }, 404);

    const body = (await request.json().catch(() => null)) as any;
    if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات التحديث غير صالحة' }, 400);

    const nextStage =
      body.stage !== undefined
        ? (CRM_DEAL_STAGES as readonly string[]).includes(body.stage)
          ? body.stage
          : null
        : existing.stage;
    if (!nextStage) return json({ success: false, error: 'مرحلة البيع غير صالحة' }, 400);

    const lossReason = nextStage === 'lost' ? cleanText(body.loss_reason ?? existing.loss_reason, 300) : '';
    if (nextStage === 'lost' && lossReason.length < 3) {
      return json({ success: false, error: 'يرجى تحديد سبب الخسارة عند إغلاق الفرصة كخاسرة' }, 400);
    }

    const nextOwner = body.owner_id !== undefined ? cleanText(body.owner_id, 80) : existing.owner_id;
    const nextAction = body.next_action !== undefined ? cleanText(body.next_action, 200) : existing.next_action;
    const nextDue = body.due_at !== undefined ? (body.due_at ? String(body.due_at).slice(0, 32) : null) : existing.due_at;
    const paidRevenue =
      body.paid_revenue !== undefined ? Math.max(0, Number(body.paid_revenue || 0)) : Number(existing.paid_revenue || 0);
    const isClosing = nextStage === 'won' || nextStage === 'lost';

    await db
      .prepare(
        `UPDATE merchant_crm_deals
         SET stage = ?, owner_id = ?, next_action = ?, due_at = ?, loss_reason = ?,
             paid_revenue = ?,
             closed_at = CASE WHEN ? = 1 THEN COALESCE(closed_at, datetime('now')) ELSE NULL END,
             updated_at = datetime('now')
         WHERE id = ? AND store_id = ?`
      )
      .bind(nextStage, nextOwner, nextAction, nextDue, lossReason, paidRevenue, isClosing ? 1 : 0, dealId, storeId)
      .run();

    // Audit log stage change
    if (nextStage !== existing.stage) {
      await db
        .prepare(
          `INSERT INTO merchant_crm_stage_logs (id, store_id, deal_id, event_type, from_value, to_value, actor_id, note)
           VALUES (?, ?, ?, 'stage_change', ?, ?, ?, ?)`
        )
        .bind(genId('slog'), storeId, dealId, existing.stage, nextStage, actor!.id, lossReason || cleanText(body.note, 200))
        .run();
    }

    // Audit log owner reassignment + update open follow-ups owner
    if (nextOwner !== existing.owner_id) {
      await db
        .prepare(
          `INSERT INTO merchant_crm_stage_logs (id, store_id, deal_id, event_type, from_value, to_value, actor_id, note)
           VALUES (?, ?, ?, 'owner_change', ?, ?, ?, 'نقل مسؤولية الصفقة')`
        )
        .bind(genId('slog'), storeId, dealId, existing.owner_id, nextOwner, actor!.id)
        .run();

      await db
        .prepare(
          `UPDATE merchant_crm_followups
           SET owner_id = ?, updated_at = datetime('now')
           WHERE deal_id = ? AND store_id = ? AND status = 'pending'`
        )
        .bind(nextOwner, dealId, storeId)
        .run();
    }

    // Auto-cancel ALL pending reminders when deal closes (won or lost)!
    let cancelledReminders = 0;
    if (isClosing) {
      const cancelRes = (await db
        .prepare(
          `UPDATE merchant_crm_followups
           SET status = 'cancelled', updated_at = datetime('now')
           WHERE deal_id = ? AND store_id = ? AND status = 'pending'`
        )
        .bind(dealId, storeId)
        .run()) as { meta?: { changes?: number }; changes?: number };
      cancelledReminders = Number(cancelRes?.meta?.changes ?? cancelRes?.changes ?? 0);
    }

    const updated = await db.prepare('SELECT * FROM merchant_crm_deals WHERE id = ?').bind(dealId).first();
    return json({ success: true, deal: updated, cancelled_reminders: cancelledReminders });
  }

  // 5. DEAL STAGE & OWNER AUDIT LOGS: GET stores/:storeId/crm/deals/:dealId/logs
  const logsMatch = path.match(/^stores\/([^/]+)\/crm\/deals\/([^/]+)\/logs$/);
  if (logsMatch && method === 'GET') {
    const storeId = decodeURIComponent(logsMatch[1]);
    const dealId = decodeURIComponent(logsMatch[2]);
    if (!canAccessStoreCrm(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantCrmSchema(db);
    const rows = (await db
      .prepare('SELECT * FROM merchant_crm_stage_logs WHERE deal_id = ? AND store_id = ? ORDER BY created_at DESC')
      .bind(dealId, storeId)
      .all()) as { results?: any[] };
    return json({ success: true, logs: rows.results || [] });
  }

  // 6. FOLLOW-UP REMINDERS (Idempotent — prevents duplicate activities!)
  // GET / POST stores/:storeId/crm/followups
  const followupsMatch = path.match(/^stores\/([^/]+)\/crm\/followups$/);
  if (followupsMatch) {
    const storeId = decodeURIComponent(followupsMatch[1]);
    if (!canAccessStoreCrm(actor, storeId)) return json({ success: false, error: 'غير مصرح' }, 403);
    await ensureMerchantCrmSchema(db);

    if (method === 'GET') {
      const rows = (await db
        .prepare('SELECT * FROM merchant_crm_followups WHERE store_id = ? ORDER BY due_at ASC LIMIT 200')
        .bind(storeId)
        .all()) as { results?: any[] };
      return json({ success: true, followups: rows.results || [] });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => null)) as any;
      if (!body || typeof body !== 'object') return json({ success: false, error: 'بيانات المتابعة غير صالحة' }, 400);

      const dealId = typeof body.deal_id === 'string' ? body.deal_id.trim() : '';
      const deal = (await db
        .prepare('SELECT id, contact_id, owner_id, stage FROM merchant_crm_deals WHERE id = ? AND store_id = ?')
        .bind(dealId, storeId)
        .first()) as any;
      if (!deal) return json({ success: false, error: 'الفرصة غير موجودة' }, 404);
      if (deal.stage === 'won' || deal.stage === 'lost') {
        return json({ success: false, error: 'لا يمكن إضافة تذكير متابعة لصفقة مغلقة' }, 409);
      }

      const title = cleanText(body.title, 160);
      const dueAt = typeof body.due_at === 'string' ? body.due_at.trim().slice(0, 32) : '';
      if (!title || !dueAt) return json({ success: false, error: 'أدخل عنوان المتابعة وموعدها' }, 400);

      const idemKey =
        typeof body.idempotency_key === 'string' && body.idempotency_key.trim()
          ? `${storeId}:${dealId}:${body.idempotency_key.trim()}`
          : null;

      if (idemKey) {
        const dup = await db
          .prepare('SELECT * FROM merchant_crm_followups WHERE idempotency_key = ?')
          .bind(idemKey)
          .first();
        if (dup) return json({ success: true, followup: dup, deduplicated: true });
      }

      const id = genId('fup');
      await db
        .prepare(
          `INSERT INTO merchant_crm_followups (id, store_id, deal_id, contact_id, owner_id, title, due_at, status, idempotency_key)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
        )
        .bind(id, storeId, dealId, deal.contact_id, deal.owner_id || actor!.id, title, dueAt, idemKey)
        .run();

      const created = await db.prepare('SELECT * FROM merchant_crm_followups WHERE id = ?').bind(id).first();
      return json({ success: true, followup: created }, 201);
    }
  }

  return null;
}
