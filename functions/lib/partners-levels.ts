import { employeeInviteAttribution, ensureEmployeeInvites, validEmployeeInvite } from './employee-partner-invites';
import type { Database } from './store';
import { commissionNotices, partnerInbox, partnerNotice } from './partner-notifications';
import { friendSchema, attributeFriend, validFriendCode, creditFriendReward, reverseFriendReward } from './partner-friends';
import {
  DEFAULT_PARTNER_LEVELS,
  DEFAULT_PARTNER_SETTINGS,
  PARTNER_COMMISSION_MAX,
  PARTNER_COMMISSION_MIN,
  type PartnerAdminDetailPayload,
  type PartnerApprovalStatus,
  type PartnerJourneyPayload,
  type PartnerLevel,
  type PartnerLevelIconKey,
  type PartnerProfile,
  type PartnerSystemSettings,
} from '../../shared/partners-types';

type D1Stmt = {
  bind: (...args: any[]) => D1Stmt;
  first: <T = any>() => Promise<T | null>;
  all: <T = any>() => Promise<{ results: T[] }>;
  run: () => Promise<any>;
};

type D1Like = {
  prepare: (sql: string) => D1Stmt;
  batch: (stmts: any[]) => Promise<any>;
};

let partnersSchemaReady = false;
const cairoDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const partnerVisitDay = () => cairoDate.format(new Date());

export async function ensurePartnersLevelsSchema(db: D1Like): Promise<void> {
  if (partnersSchemaReady) return;
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_system_settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_by TEXT,
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_levels (
        id TEXT PRIMARY KEY,
        level_number INTEGER NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        name_ar TEXT NOT NULL,
        name_en TEXT NOT NULL,
        icon_key TEXT NOT NULL DEFAULT 'shield',
        accent_color TEXT NOT NULL DEFAULT '#0084d6',
        commission_rate REAL NOT NULL,
        min_qualified_customers INTEGER NOT NULL,
        max_qualified_customers INTEGER,
        included_services_json TEXT NOT NULL DEFAULT '["matjari","systems","websites","android"]',
        sort_order INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_level_rule_versions (
        id TEXT PRIMARY KEY,
        version_number INTEGER NOT NULL UNIQUE,
        rules_snapshot_json TEXT NOT NULL,
        summary_note TEXT,
        impact_preview_json TEXT,
        created_by TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partners (
        id TEXT PRIMARY KEY,
        global_user_id TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL,
        full_name TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'EG',
        referral_code TEXT NOT NULL UNIQUE,
        current_level_id TEXT NOT NULL DEFAULT 'level-1',
        current_level_number INTEGER NOT NULL DEFAULT 1,
        current_commission_rate REAL NOT NULL DEFAULT 20,
        qualified_customers_count INTEGER NOT NULL DEFAULT 0,
        active_paid_customers_count INTEGER NOT NULL DEFAULT 0,
        level_reached_at TEXT DEFAULT (datetime('now')),
        status TEXT NOT NULL DEFAULT 'active',
        fraud_review_flag INTEGER NOT NULL DEFAULT 0,
        fraud_review_reason TEXT,
        manual_level_override INTEGER NOT NULL DEFAULT 0,
        manual_override_reason TEXT,
        academy_welcome_dismissed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_referral_visits (
        scope TEXT NOT NULL,
        partner_id TEXT NOT NULL,
        session_hash TEXT NOT NULL,
        day TEXT NOT NULL,
        PRIMARY KEY (scope, partner_id, session_hash)
      ) WITHOUT ROWID
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_special_agreements (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        service_scope TEXT NOT NULL DEFAULT 'all',
        commission_rate REAL NOT NULL,
        priority_mode TEXT NOT NULL DEFAULT 'override',
        reason TEXT NOT NULL,
        starts_at TEXT DEFAULT (datetime('now')),
        ends_at TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_by TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_qualified_customers (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        global_user_id TEXT NOT NULL,
        customer_email TEXT,
        service_key TEXT NOT NULL DEFAULT 'matjari',
        first_payment_id TEXT,
        paid_amount REAL NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'EGP',
        status TEXT NOT NULL DEFAULT 'qualified',
        subscription_active INTEGER NOT NULL DEFAULT 1,
        entitlement_start_at TEXT,
        entitlement_end_at TEXT,
        qualified_at TEXT,
        revoked_reason TEXT,
        revoked_at TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        UNIQUE(partner_id, global_user_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_commissions (
        id TEXT PRIMARY KEY,
        idempotency_key TEXT UNIQUE,
        partner_id TEXT NOT NULL,
        customer_global_user_id TEXT NOT NULL,
        service_key TEXT NOT NULL DEFAULT 'matjari',
        payment_id TEXT NOT NULL,
        payment_type TEXT NOT NULL DEFAULT 'initial',
        gross_amount REAL NOT NULL,
        commission_rate REAL NOT NULL,
        commission_amount REAL NOT NULL,
        currency TEXT NOT NULL DEFAULT 'EGP',
        level_id TEXT NOT NULL,
        level_number INTEGER NOT NULL,
        rule_version_id TEXT,
        rate_source TEXT NOT NULL DEFAULT 'partner_level',
        entitlement_end_at TEXT,
        status TEXT NOT NULL DEFAULT 'confirmed',
        refund_reason TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    ...friendSchema.map(sql => db.prepare(sql)),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_level_history (
        id TEXT PRIMARY KEY,
        idempotency_key TEXT UNIQUE,
        partner_id TEXT NOT NULL,
        from_level_id TEXT,
        from_level_number INTEGER,
        to_level_id TEXT NOT NULL,
        to_level_number INTEGER NOT NULL,
        from_commission_rate REAL,
        to_commission_rate REAL NOT NULL,
        qualified_customers_at_change INTEGER NOT NULL DEFAULT 0,
        rule_version_id TEXT,
        change_type TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        reason TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_notifications (
        id TEXT PRIMARY KEY,
        idempotency_key TEXT UNIQUE,
        partner_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL,
        body_ar TEXT NOT NULL,
        body_en TEXT NOT NULL,
        meta_json TEXT,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_partner_notifications_partner ON partner_notifications(partner_id, is_read, created_at DESC)'),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        reason TEXT,
        payload_json TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS partner_verification_files (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        doc_side TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        storage_type TEXT NOT NULL DEFAULT 'inline',
        object_key TEXT,
        data_base64 TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
  ]);

  // Idempotent column upgrades for partner verification (KYC) & approval workflow (Migration 0036)
  const partnerColsRes = await db.prepare('PRAGMA table_info(partners)').all<{ name: string }>();
  const existingCols = new Set((partnerColsRes.results || []).map((c) => String(c.name)));
  const missingColDefs: Array<[string, string]> = [
    ['phone', 'TEXT'],
    ['whatsapp', 'TEXT'],
    ['city', 'TEXT'],
    ['national_id_number', 'TEXT'],
    ['id_front_file_id', 'TEXT'],
    ['id_back_file_id', 'TEXT'],
    ['payout_method', 'TEXT'],
    ['payout_account', 'TEXT'],
    ['marketing_channels', 'TEXT'],
    ['marketing_bio', 'TEXT'],
    ['approval_status', "TEXT NOT NULL DEFAULT 'pending_verification'"],
    ['verification_submitted_at', 'TEXT'],
    ['approved_at', 'TEXT'],
    ['approved_by', 'TEXT'],
    ['rejection_reason', 'TEXT'],
  ];
  for (const [col, def] of missingColDefs) {
    if (!existingCols.has(col)) {
      await db.prepare(`ALTER TABLE partners ADD COLUMN ${col} ${def}`).run().catch(() => {});
    }
  }

  // Idempotent seed of the 5 default levels + default system settings + v1 rule snapshot
  const levelCount = await db.prepare('SELECT COUNT(*) AS cnt FROM partner_levels').first<{ cnt: number }>();
  if (!levelCount || Number(levelCount.cnt) === 0) {
    const seedStmts = DEFAULT_PARTNER_LEVELS.map((lvl) =>
      db
        .prepare(`
          INSERT OR IGNORE INTO partner_levels (
            id, level_number, slug, name_ar, name_en, icon_key, accent_color,
            commission_rate, min_qualified_customers, max_qualified_customers,
            included_services_json, sort_order, is_active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          lvl.id,
          lvl.level_number,
          lvl.slug,
          lvl.name_ar,
          lvl.name_en,
          lvl.icon_key,
          lvl.accent_color,
          lvl.commission_rate,
          lvl.min_qualified_customers,
          lvl.max_qualified_customers,
          JSON.stringify(lvl.included_services),
          lvl.sort_order,
          lvl.is_active
        )
    );
    seedStmts.push(
      db
        .prepare(`
          INSERT OR IGNORE INTO partner_system_settings (key, value_json, updated_by)
          VALUES ('core', ?, 'system')
        `)
        .bind(JSON.stringify(DEFAULT_PARTNER_SETTINGS)),
      db
        .prepare(`
          INSERT OR IGNORE INTO partner_level_rule_versions (id, version_number, rules_snapshot_json, summary_note, created_by)
          VALUES ('rv-1', 1, ?, 'Default 5-level Daidar Partners rules (20%–30%)', 'system')
        `)
        .bind(JSON.stringify({ levels: DEFAULT_PARTNER_LEVELS, settings: DEFAULT_PARTNER_SETTINGS }))
    );
    await db.batch(seedStmts);
  }
  partnersSchemaReady = true;
}

function parseLevelRow(row: any): PartnerLevel {
  let services: string[] = ['matjari', 'systems', 'websites', 'android'];
  try {
    const parsed = JSON.parse(row.included_services_json || '[]');
    if (Array.isArray(parsed) && parsed.length) services = parsed.map(String);
  } catch {
    // keep default
  }
  return {
    id: String(row.id),
    level_number: Number(row.level_number),
    slug: String(row.slug),
    name_ar: String(row.name_ar),
    name_en: String(row.name_en),
    icon_key: (row.icon_key || 'shield') as PartnerLevelIconKey,
    accent_color: String(row.accent_color || '#0084d6'),
    commission_rate: Number(row.commission_rate),
    min_qualified_customers: Number(row.min_qualified_customers),
    max_qualified_customers: row.max_qualified_customers === null || row.max_qualified_customers === undefined ? null : Number(row.max_qualified_customers),
    included_services: services,
    sort_order: Number(row.sort_order || row.level_number),
    is_active: Number(row.is_active ?? 1),
  };
}

export async function listPartnerLevels(db: D1Like): Promise<PartnerLevel[]> {
  await ensurePartnersLevelsSchema(db);
  const res = await db
    .prepare('SELECT * FROM partner_levels WHERE is_active = 1 ORDER BY sort_order ASC, level_number ASC')
    .all<any>();
  return (res.results || []).map(parseLevelRow);
}

export async function getPartnerSystemSettings(db: D1Like): Promise<PartnerSystemSettings> {
  await ensurePartnersLevelsSchema(db);
  const row = await db
    .prepare("SELECT value_json FROM partner_system_settings WHERE key = 'core' LIMIT 1")
    .first<{ value_json: string }>();
  if (!row?.value_json) return { ...DEFAULT_PARTNER_SETTINGS };
  try {
    const parsed = JSON.parse(row.value_json);
    return {
      ...DEFAULT_PARTNER_SETTINGS,
      ...parsed,
      withdrawal_methods: Array.isArray(parsed.withdrawal_methods)
        ? parsed.withdrawal_methods
        : DEFAULT_PARTNER_SETTINGS.withdrawal_methods,
    };
  } catch {
    return { ...DEFAULT_PARTNER_SETTINGS };
  }
}

export async function getLatestRuleVersion(db: D1Like): Promise<{ id: string; version_number: number; created_at: string } | null> {
  await ensurePartnersLevelsSchema(db);
  const row = await db
    .prepare('SELECT id, version_number, created_at FROM partner_level_rule_versions ORDER BY version_number DESC LIMIT 1')
    .first<any>();
  if (!row) return null;
  return {
    id: String(row.id),
    version_number: Number(row.version_number),
    created_at: String(row.created_at),
  };
}

export function matchLevelForCount(levels: PartnerLevel[], count: number): PartnerLevel {
  const sorted = [...levels].sort((a, b) => a.min_qualified_customers - b.min_qualified_customers);
  let matched = sorted[0] || DEFAULT_PARTNER_LEVELS[0];
  for (const lvl of sorted) {
    if (count >= lvl.min_qualified_customers) {
      matched = lvl;
    }
  }
  return matched;
}

export async function getOrCreatePartnerProfile(
  db: D1Like,
  identity: { globalUserId: string; email: string; name: string; country?: string; isPlatformAdmin?: boolean },
  origin: string,
  locale: 'ar' | 'en' = 'ar',
  invitationCode = '',
  friendCode = ''
): Promise<PartnerProfile> {
  await ensurePartnersLevelsSchema(db);
  const existing = await db
    .prepare('SELECT * FROM partners WHERE global_user_id = ? LIMIT 1')
    .bind(identity.globalUserId)
    .first<any>();

  if (existing) {
    if (identity.isPlatformAdmin && existing.approval_status !== 'approved') {
      await db
        .prepare("UPDATE partners SET approval_status = 'approved', status = 'active', approved_by = 'platform_admin', approved_at = COALESCE(approved_at, datetime('now')), updated_at = datetime('now') WHERE id = ?")
        .bind(existing.id)
        .run();
      const refreshed = await db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(existing.id).first<any>();
      return serializePartnerProfile(refreshed || existing, origin, locale);
    }
    return serializePartnerProfile(existing, origin, locale);
  }

  const levels = await listPartnerLevels(db);
  const baseLevel = levels[0] || DEFAULT_PARTNER_LEVELS[0];
  const partnerId = `prt-${crypto.randomUUID().slice(0, 12)}`;
  const code = `DP-${crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;
  const latestRv = await getLatestRuleVersion(db);
  const isAdmin = Boolean(identity.isPlatformAdmin);

  const inviteDb = db as Database;
  const attribution = !isAdmin && validEmployeeInvite(invitationCode) ? employeeInviteAttribution : null;
  if (attribution) await ensureEmployeeInvites(inviteDb);
  await db.batch([
    db
      .prepare(`
        INSERT OR IGNORE INTO partners (
          id, global_user_id, email, full_name, country, referral_code,
          current_level_id, current_level_number, current_commission_rate,
          qualified_customers_count, active_paid_customers_count,
          status, approval_status, approved_by, approved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?)
      `)
      .bind(
        partnerId,
        identity.globalUserId,
        identity.email.trim().toLowerCase(),
        (identity.name || identity.email).trim().slice(0, 120),
        (identity.country || 'EG').toUpperCase().slice(0, 8),
        code,
        baseLevel.id,
        baseLevel.level_number,
        baseLevel.commission_rate,
        isAdmin ? 'active' : 'pending_review',
        isAdmin ? 'approved' : 'pending_verification',
        isAdmin ? 'platform_admin' : null,
        isAdmin ? new Date().toISOString() : null
      ),
    db
      .prepare(`
        INSERT OR IGNORE INTO partner_level_history (
          id, idempotency_key, partner_id, from_level_id, from_level_number,
          to_level_id, to_level_number, from_commission_rate, to_commission_rate,
          qualified_customers_at_change, rule_version_id, change_type, actor_id, reason
        ) VALUES (?, ?, ?, NULL, NULL, ?, ?, NULL, ?, 0, ?, 'initial', 'system', 'تسجيل مبدئي في برنامج شركاء دعيدر')
      `)
      .bind(
        `plh-${crypto.randomUUID().slice(0, 12)}`,
        `initial:${partnerId}`,
        partnerId,
        baseLevel.id,
        baseLevel.level_number,
        baseLevel.commission_rate,
        latestRv?.id || 'rv-1'
      ),
    ...(attribution ? [attribution(inviteDb, partnerId, invitationCode)] : []),
    ...(!isAdmin && validFriendCode(friendCode) ? [attributeFriend(inviteDb, partnerId, friendCode)] : []),
  ]);

  const created = await db
    .prepare('SELECT * FROM partners WHERE global_user_id = ? LIMIT 1')
    .bind(identity.globalUserId)
    .first<any>();
  return serializePartnerProfile(created, origin, locale);
}

function serializePartnerProfile(row: any, origin: string, locale: 'ar' | 'en'): PartnerProfile {
  const code = String(row.referral_code);
  const approvalStatus = (row.approval_status || 'pending_verification') as PartnerApprovalStatus;
  return {
    id: String(row.id),
    global_user_id: String(row.global_user_id),
    email: String(row.email),
    full_name: String(row.full_name),
    country: String(row.country || 'EG'),
    phone: row.phone || null,
    whatsapp: row.whatsapp || null,
    city: row.city || null,
    national_id_number: row.national_id_number || null,
    id_front_file_id: row.id_front_file_id || null,
    id_back_file_id: row.id_back_file_id || null,
    payout_method: row.payout_method || null,
    payout_account: row.payout_account || null,
    marketing_channels: row.marketing_channels || null,
    marketing_bio: row.marketing_bio || null,
    referral_code: code,
    referral_url: `${origin}/${locale}/hub/stores?view=landing&ref=${encodeURIComponent(code)}`,
    current_level_id: String(row.current_level_id),
    current_level_number: Number(row.current_level_number),
    current_commission_rate: Number(row.current_commission_rate),
    qualified_customers_count: Number(row.qualified_customers_count || 0),
    active_paid_customers_count: Number(row.active_paid_customers_count || 0),
    level_reached_at: String(row.level_reached_at || row.created_at),
    status: (row.status || 'pending_review') as PartnerProfile['status'],
    approval_status: approvalStatus,
    verification_submitted_at: row.verification_submitted_at || null,
    approved_at: row.approved_at || null,
    approved_by: row.approved_by || null,
    rejection_reason: row.rejection_reason || null,
    fraud_review_flag: Number(row.fraud_review_flag || 0),
    fraud_review_reason: row.fraud_review_reason || null,
    manual_level_override: Number(row.manual_level_override || 0),
    academy_welcome_dismissed: Number(row.academy_welcome_dismissed || 0),
    created_at: row.created_at || undefined,
  };
}

/**
 * LEVEL-004 & LEVEL-005: Server-only customer qualification with strict Global User ID deduplication.
 * Rejects free trials, unpaid/pending payments, test/internal accounts, self-referrals, and duplicate customers.
 */
export async function qualifyPartnerCustomer(
  db: D1Like,
  input: {
    partnerId: string;
    customerGlobalUserId: string;
    customerEmail?: string | null;
    serviceKey: string;
    paymentId: string;
    paidAmount: number;
    currency?: string;
    paymentConfirmed: boolean;
    refundWindowElapsed: boolean;
    isTestOrFakeAccount?: boolean;
    entitlementStartAt?: string;
    entitlementEndAt?: string;
  }
): Promise<{ eligible: boolean; deduplicated?: boolean; rejectionReason?: string; promoted?: boolean }> {
  await ensurePartnersLevelsSchema(db);

  if (!input.paymentConfirmed || input.paidAmount <= 0) {
    return { eligible: false, rejectionReason: 'unconfirmed_or_free_payment' };
  }
  if (!input.refundWindowElapsed) {
    return { eligible: false, rejectionReason: 'within_review_or_refund_window' };
  }
  if (input.isTestOrFakeAccount) {
    return { eligible: false, rejectionReason: 'test_or_fake_account_excluded' };
  }

  const partner = await db
    .prepare('SELECT * FROM partners WHERE id = ? LIMIT 1')
    .bind(input.partnerId)
    .first<any>();
  if (!partner || partner.status !== 'active' || partner.approval_status !== 'approved') {
    return { eligible: false, rejectionReason: 'partner_not_approved_or_inactive' };
  }

  // Strict anti-self-referral check (Global User ID + email)
  if (
    partner.global_user_id === input.customerGlobalUserId ||
    (input.customerEmail && partner.email.trim().toLowerCase() === input.customerEmail.trim().toLowerCase())
  ) {
    return { eligible: false, rejectionReason: 'self_referral_prohibited' };
  }

  // Deduplication via UNIQUE(partner_id, global_user_id) — renewals/extra stores NEVER inflate qualified count!
  const existing = await db
    .prepare('SELECT id, status FROM partner_qualified_customers WHERE partner_id = ? AND global_user_id = ? LIMIT 1')
    .bind(input.partnerId, input.customerGlobalUserId)
    .first<{ id: string; status: string }>();

  if (existing && existing.status === 'qualified') {
    return { eligible: true, deduplicated: true, promoted: false };
  }

  if (existing && existing.status !== 'qualified') {
    await db
      .prepare(`
        UPDATE partner_qualified_customers
        SET status = 'qualified', paid_amount = ?, subscription_active = 1,
            qualified_at = datetime('now'), revoked_reason = NULL, revoked_at = NULL, updated_at = datetime('now')
        WHERE id = ?
      `)
      .bind(input.paidAmount, existing.id)
      .run();
  } else {
    await db
      .prepare(`
        INSERT OR IGNORE INTO partner_qualified_customers (
          id, partner_id, global_user_id, customer_email, service_key,
          first_payment_id, paid_amount, currency, status, subscription_active,
          entitlement_start_at, entitlement_end_at, qualified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'qualified', 1, ?, ?, datetime('now'))
      `)
      .bind(
        `pqc-${crypto.randomUUID().slice(0, 12)}`,
        input.partnerId,
        input.customerGlobalUserId,
        input.customerEmail ? input.customerEmail.trim().toLowerCase() : null,
        input.serviceKey || 'matjari',
        input.paymentId,
        input.paidAmount,
        input.currency || 'EGP',
        input.entitlementStartAt || new Date().toISOString(),
        input.entitlementEndAt || null
      )
      .run();
  }

  await partnerNotice(db as Database, input.partnerId, 'customer_qualified', input.paymentId,
    'عميل مؤهّل جديد', 'New qualified customer',
    'تم تأكيد دفعة العميل واحتسابه ضمن عملائك المؤهّلين.', 'A payment was confirmed and the customer now counts toward your level.').run();
  const promo = await evaluatePartnerPromotion(db, input.partnerId, 'system');
  return { eligible: true, deduplicated: false, promoted: promo.promoted };
}

/**
 * LEVEL-006, LEVEL-010, LEVEL-014, LEVEL-019:
 * Server-only, idempotent automatic promotion engine with deduplicated notifications.
 * Respects cumulative retention policy by default (never downgrades automatically on normal churn).
 */
export async function evaluatePartnerPromotion(
  db: D1Like,
  partnerId: string,
  actorId = 'system'
): Promise<{ promoted: boolean; newLevel?: PartnerLevel; qualifiedCount: number }> {
  await ensurePartnersLevelsSchema(db);
  const [partner, levels, settings, latestRv] = await Promise.all([
    db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(partnerId).first<any>(),
    listPartnerLevels(db),
    getPartnerSystemSettings(db),
    getLatestRuleVersion(db),
  ]);

  if (!partner || !levels.length) return { promoted: false, qualifiedCount: 0 };

  const counts = await db
    .prepare(`
      SELECT
        COUNT(*) AS qualified_total,
        SUM(CASE WHEN subscription_active = 1 THEN 1 ELSE 0 END) AS active_paid_total
      FROM partner_qualified_customers
      WHERE partner_id = ? AND status = 'qualified'
    `)
    .bind(partnerId)
    .first<{ qualified_total: number; active_paid_total: number }>();

  const qualifiedTotal = Number(counts?.qualified_total || 0);
  const activePaidTotal = Number(counts?.active_paid_total || 0);

  await db
    .prepare(`
      UPDATE partners
      SET qualified_customers_count = ?, active_paid_customers_count = ?, updated_at = datetime('now')
      WHERE id = ?
    `)
    .bind(qualifiedTotal, activePaidTotal, partnerId)
    .run();

  const basisCount = settings.retention_policy === 'active_paid' ? activePaidTotal : qualifiedTotal;
  const targetLevel = matchLevelForCount(levels, basisCount);

  // Near-level encouragement notification (deduplicated per target level)
  const nextLevel = levels.find((l) => l.level_number > Number(partner.current_level_number));
  if (nextLevel) {
    const remaining = nextLevel.min_qualified_customers - basisCount;
    if (remaining > 0 && remaining <= settings.near_level_threshold_remaining) {
      const nearKey = `near_level:${partnerId}:${nextLevel.id}`;
      await db
        .prepare(`
          INSERT OR IGNORE INTO partner_notifications (
            id, idempotency_key, partner_id, event_type,
            title_ar, title_en, body_ar, body_en, meta_json
          ) VALUES (?, ?, ?, 'near_level', ?, ?, ?, ?, ?)
        `)
        .bind(
          `pn-${crypto.randomUUID().slice(0, 12)}`,
          nearKey,
          partnerId,
          `أنت قريب جدًا من ${nextLevel.name_ar}!`,
          `You're almost at ${nextLevel.name_en}!`,
          `يتبقى لك ${remaining} عميل مؤهل فقط للترقية إلى ${nextLevel.name_ar} والحصول على عمولة ${nextLevel.commission_rate}% على المدفوعات المستقبلية.`,
          `Only ${remaining} more qualified customer(s) to reach ${nextLevel.name_en} and unlock ${nextLevel.commission_rate}% commission on future payments.`,
          JSON.stringify({ target_level_id: nextLevel.id, remaining })
        )
        .run();
    }
  }

  // Respect auto-promotion switch, fraud review pause, and cumulative retention policy
  if (!settings.auto_promotion_enabled || Number(partner.fraud_review_flag) === 1 || Number(partner.manual_level_override) === 1) {
    return { promoted: false, qualifiedCount: qualifiedTotal };
  }

  const currentLevelNumber = Number(partner.current_level_number || 1);
  if (targetLevel.level_number <= currentLevelNumber) {
    return { promoted: false, qualifiedCount: qualifiedTotal };
  }

  // Concurrency-safe atomic promotion guard via UNIQUE idempotency_key on partner_level_history
  const promoKey = `auto_promo:${partnerId}:${targetLevel.id}:rv:${latestRv?.version_number || 1}`;
  const histRes = await db
    .prepare(`
      INSERT OR IGNORE INTO partner_level_history (
        id, idempotency_key, partner_id, from_level_id, from_level_number,
        to_level_id, to_level_number, from_commission_rate, to_commission_rate,
        qualified_customers_at_change, rule_version_id, change_type, actor_id, reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'auto_promotion', ?, ?)
    `)
    .bind(
      `plh-${crypto.randomUUID().slice(0, 12)}`,
      promoKey,
      partnerId,
      partner.current_level_id,
      currentLevelNumber,
      targetLevel.id,
      targetLevel.level_number,
      Number(partner.current_commission_rate),
      targetLevel.commission_rate,
      basisCount,
      latestRv?.id || 'rv-1',
      actorId,
      `ترقية تلقائية لبلوغ ${basisCount} عميل مؤهل`
    )
    .run();

  if (!Number(histRes.meta?.changes ?? (histRes as any).changes ?? 0)) {
    return { promoted: false, qualifiedCount: qualifiedTotal };
  }

  // Update partner level for FUTURE payments only — never touches historical partner_commissions
  await db.batch([
    db
      .prepare(`
        UPDATE partners
        SET current_level_id = ?, current_level_number = ?, current_commission_rate = ?,
            level_reached_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ? AND current_level_number < ?
      `)
      .bind(targetLevel.id, targetLevel.level_number, targetLevel.commission_rate, partnerId, targetLevel.level_number),
    db
      .prepare(`
        INSERT OR IGNORE INTO partner_notifications (
          id, idempotency_key, partner_id, event_type,
          title_ar, title_en, body_ar, body_en, meta_json
        ) VALUES (?, ?, ?, 'level_promoted', ?, ?, ?, ?, ?)
      `)
      .bind(
        `pn-${crypto.randomUUID().slice(0, 12)}`,
        `promo_notif:${partnerId}:${targetLevel.id}`,
        partnerId,
        `مبارك الترقية إلى ${targetLevel.name_ar}!`,
        `Congratulations! Promoted to ${targetLevel.name_en}`,
        `مبارك! أصبحت الآن ${targetLevel.name_ar} في دعيدر، وارتفعت عمولتك إلى ${targetLevel.commission_rate}% على المدفوعات المؤهلة المستقبلية.`,
        `Congratulations! You are now a ${targetLevel.name_en} at Daidar, earning ${targetLevel.commission_rate}% commission on future eligible payments.`,
        JSON.stringify({ level_id: targetLevel.id, level_number: targetLevel.level_number, commission_rate: targetLevel.commission_rate })
      ),
  ]);

  return { promoted: true, newLevel: targetLevel, qualifiedCount: qualifiedTotal };
}

/**
 * LEVEL-007 & LEVEL-008: Unified Commission Rules Engine.
 * Respects active special agreements, snapshots commission_rate + level_id + rule_version_id,
 * and applies ONLY to future eligible payments (including renewals within entitlement window) without extending entitlement.
 */
export async function recordPartnerCommission(
  db: D1Like,
  input: {
    partnerId: string;
    customerGlobalUserId: string;
    serviceKey: string;
    paymentId: string;
    paymentType: 'initial' | 'renewal';
    grossAmount: number;
    eligibleForFriendReward?: boolean;
    currency?: string;
    entitlementEndAt?: string | null;
  }
): Promise<{ recorded: boolean; deduplicated?: boolean; commissionAmount?: number; appliedRate?: number; reason?: string }> {
  await ensurePartnersLevelsSchema(db);
  if (!Number.isFinite(input.grossAmount) || input.grossAmount <= 0) {
    return { recorded: false, reason: 'invalid_amount' };
  }

  const [partner, levels, latestRv] = await Promise.all([
    db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(input.partnerId).first<any>(),
    listPartnerLevels(db),
    getLatestRuleVersion(db),
  ]);
  if (!partner || partner.status !== 'active' || partner.approval_status !== 'approved') {
    return { recorded: false, reason: 'partner_not_approved_or_inactive' };
  }

  const currentLevel =
    levels.find((l) => l.id === partner.current_level_id) ||
    levels.find((l) => l.level_number === Number(partner.current_level_number)) ||
    levels[0];

  if (!currentLevel.included_services.includes(input.serviceKey)) {
    return { recorded: false, reason: 'service_not_included_in_program' };
  }

  // Preserve original entitlement_end_at on renewals — promotions never extend customer entitlement duration
  const existingCustomer = await db
    .prepare('SELECT entitlement_end_at FROM partner_qualified_customers WHERE partner_id = ? AND global_user_id = ? LIMIT 1')
    .bind(input.partnerId, input.customerGlobalUserId)
    .first<{ entitlement_end_at?: string | null }>();
  const preservedEntitlementEnd = existingCustomer?.entitlement_end_at || input.entitlementEndAt || null;
  if (preservedEntitlementEnd && Date.parse(preservedEntitlementEnd) < Date.now()) {
    return { recorded: false, reason: 'entitlement_window_expired' };
  }

  // Special agreement priority check
  const agreement = await db
    .prepare(`
      SELECT * FROM partner_special_agreements
      WHERE partner_id = ? AND is_active = 1
        AND (service_scope = 'all' OR service_scope = ?)
        AND (ends_at IS NULL OR datetime(ends_at) > datetime('now'))
      ORDER BY created_at DESC LIMIT 1
    `)
    .bind(input.partnerId, input.serviceKey)
    .first<any>();

  let appliedRate = Number(currentLevel.commission_rate);
  let rateSource: 'partner_level' | 'special_agreement' = 'partner_level';
  if (agreement) {
    const specialRate = Number(agreement.commission_rate);
    if (agreement.priority_mode === 'higher_of') {
      if (specialRate > appliedRate) {
        appliedRate = specialRate;
        rateSource = 'special_agreement';
      }
    } else {
      appliedRate = specialRate;
      rateSource = 'special_agreement';
    }
  }

  const commissionAmount = Math.round(input.grossAmount * (appliedRate / 100) * 100) / 100;
  const idemKey = `comm:${input.partnerId}:${input.paymentId}`;
  const commissionId = `pcm-${crypto.randomUUID()}`;
  const insert = db
    .prepare(`
      INSERT OR IGNORE INTO partner_commissions (
        id, idempotency_key, partner_id, customer_global_user_id, service_key,
        payment_id, payment_type, gross_amount, commission_rate, commission_amount,
        currency, level_id, level_number, rule_version_id, rate_source,
        entitlement_end_at, status
      ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed'
        WHERE NOT EXISTS (SELECT 1 FROM partner_commissions WHERE payment_id = ?)
    `)
    .bind(
      commissionId,
      idemKey,
      input.partnerId,
      input.customerGlobalUserId,
      input.serviceKey,
      input.paymentId,
      input.paymentType,
      input.grossAmount,
      appliedRate,
      commissionAmount,
      input.currency || 'EGP',
      currentLevel.id,
      currentLevel.level_number,
      latestRv?.id || 'rv-1',
      rateSource,
      preservedEntitlementEnd,
      input.paymentId
    );
  const [res] = await db.batch([
    insert,
    ...(input.eligibleForFriendReward ? [creditFriendReward(db as Database, commissionId)] : []),
    ...commissionNotices(db as Database, commissionId, false),
  ]);

  const inserted = Number(res.meta?.changes ?? (res as any).changes ?? 0);
  if (!inserted) {
    const original = await db.prepare(`SELECT commission_amount, commission_rate FROM partner_commissions
      WHERE payment_id=? AND partner_id=? AND customer_global_user_id=? AND status IN ('confirmed','paid')
        AND gross_amount=? AND currency=? AND payment_type=? AND service_key=?`)
      .bind(input.paymentId, input.partnerId, input.customerGlobalUserId, input.grossAmount,
        input.currency || 'EGP', input.paymentType, input.serviceKey)
      .first<{commission_amount:number;commission_rate:number}>();
    if (!original) return { recorded: false, reason: 'payment_conflict' };
    return { recorded: true, deduplicated: true, commissionAmount: original.commission_amount, appliedRate: original.commission_rate };
  }
  return { recorded: true, deduplicated: false, commissionAmount, appliedRate };
}

/**
 * LEVEL-009: Handle refunds & cancellations cleanly.
 * Excludes refunded/cancelled payment from qualified count; preserves cumulative level unless admin explicitly re-evaluates fraud/error.
 */
export async function handleCommissionRefundOrCancel(
  db: D1Like,
  input: { paymentId: string; status: 'refunded' | 'cancelled'; reason: string; actorId: string }
): Promise<{ updated: boolean; affectedPartnerId?: string }> {
  await ensurePartnersLevelsSchema(db);
  const comm = await db
    .prepare('SELECT id, partner_id, customer_global_user_id FROM partner_commissions WHERE payment_id = ? LIMIT 1')
    .bind(input.paymentId)
    .first<{ id: string; partner_id: string; customer_global_user_id: string }>();

  if (!comm) return { updated: false };

  await db.batch([
    db
      .prepare("UPDATE partner_commissions SET status = ?, refund_reason = ?, updated_at = datetime('now') WHERE payment_id = ?")
      .bind(input.status, input.reason, input.paymentId),
    reverseFriendReward(db as Database, input.paymentId),
    ...commissionNotices(db as Database, comm.id, true),
    db
      .prepare(`
        UPDATE partner_qualified_customers
        SET status = 'revoked', subscription_active = 0, revoked_reason = ?, revoked_at = datetime('now'), updated_at = datetime('now')
        WHERE partner_id = ? AND global_user_id = ? AND first_payment_id = ?
      `)
      .bind(input.reason, comm.partner_id, comm.customer_global_user_id, input.paymentId),
    db
      .prepare(`
        INSERT INTO partner_audit_logs (id, actor_id, action, target_type, target_id, reason, payload_json)
        VALUES (?, ?, ?, 'commission', ?, ?, ?)
      `)
      .bind(
        `pal-${crypto.randomUUID().slice(0, 12)}`,
        input.actorId,
        `commission_${input.status}`,
        comm.id,
        input.reason,
        JSON.stringify({ payment_id: input.paymentId, partner_id: comm.partner_id })
      ),
  ]);

  // Re-sync partner's counts (cumulative retention preserves level on normal expiry/refund unless admin triggers re-evaluation)
  await evaluatePartnerPromotion(db, comm.partner_id, input.actorId);
  return { updated: true, affectedPartnerId: comm.partner_id };
}

export async function getPartnerJourneyPayload(
  db: D1Like,
  partner: PartnerProfile,
  origin: string
): Promise<PartnerJourneyPayload> {
  await ensurePartnersLevelsSchema(db);
  const [visits, levels, settings, latestRv, historyRows, notifRows, commAgg, agreementsRows] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS total, COUNT(CASE WHEN day = ? THEN 1 END) AS today
      FROM partner_referral_visits WHERE scope = ? AND partner_id = ?`)
      .bind(partnerVisitDay(), origin, partner.id).first<{ total: number; today: number }>(),
    listPartnerLevels(db),
    getPartnerSystemSettings(db),
    getLatestRuleVersion(db),
    db
      .prepare('SELECT * FROM partner_level_history WHERE partner_id = ? ORDER BY created_at DESC LIMIT 30')
      .bind(partner.id)
      .all<any>(),
    partnerInbox(db as Database, partner.id, origin),
    db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN status IN ('confirmed','paid') THEN commission_amount ELSE 0 END), 0) AS total_confirmed_egp,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN commission_amount ELSE 0 END), 0) AS total_paid_egp,
          COALESCE(SUM(CASE WHEN status IN ('confirmed','paid') THEN gross_amount ELSE 0 END), 0) AS total_sales_egp,
          COUNT(CASE WHEN status IN ('confirmed','paid') THEN 1 END) AS transactions_count
        FROM partner_commissions
        WHERE partner_id = ?
      `)
      .bind(partner.id)
      .first<any>(),
    db
      .prepare(`
        SELECT id, service_scope, commission_rate, priority_mode, reason, ends_at
        FROM partner_special_agreements
        WHERE partner_id = ? AND is_active = 1 AND (ends_at IS NULL OR datetime(ends_at) > datetime('now'))
      `)
      .bind(partner.id)
      .all<any>(),
  ]);

  const currentLevel =
    levels.find((l) => l.id === partner.current_level_id) ||
    levels.find((l) => l.level_number === partner.current_level_number) ||
    levels[0] ||
    DEFAULT_PARTNER_LEVELS[0];

  const nextLevel = levels.find((l) => l.level_number > currentLevel.level_number) || null;
  const basisCount =
    settings.retention_policy === 'active_paid'
      ? partner.active_paid_customers_count
      : partner.qualified_customers_count;

  const isMax = !nextLevel;
  const currentFloor = currentLevel.min_qualified_customers;
  const nextThreshold = nextLevel ? nextLevel.min_qualified_customers : null;
  const remaining = nextThreshold !== null ? Math.max(0, nextThreshold - basisCount) : 0;
  const span = nextThreshold !== null ? Math.max(1, nextThreshold - currentFloor) : 1;
  const percent = isMax ? 100 : Math.max(0, Math.min(100, Math.round(((basisCount - currentFloor) / span) * 100)));

  return {
    partner,
    referral_visits: { total: Number(visits?.total ?? 0), today: Number(visits?.today ?? 0) },
    current_level: currentLevel,
    next_level: nextLevel,
    progress: {
      qualified_count: basisCount,
      current_floor: currentFloor,
      next_threshold: nextThreshold,
      remaining_for_next: remaining,
      percent,
      is_max_level: isMax,
    },
    levels,
    history: (historyRows.results || []).map((r: any) => ({
      id: String(r.id),
      from_level_number: r.from_level_number === null ? null : Number(r.from_level_number),
      to_level_number: Number(r.to_level_number),
      from_commission_rate: r.from_commission_rate === null ? null : Number(r.from_commission_rate),
      to_commission_rate: Number(r.to_commission_rate),
      qualified_customers_at_change: Number(r.qualified_customers_at_change || 0),
      change_type: String(r.change_type),
      reason: r.reason || null,
      created_at: String(r.created_at),
    })),
    ...notifRows,
    commissions_summary: {
      total_confirmed_egp: Number(commAgg?.total_confirmed_egp || 0),
      total_paid_egp: Number(commAgg?.total_paid_egp || 0),
      total_sales_egp: Number(commAgg?.total_sales_egp || 0),
      transactions_count: Number(commAgg?.transactions_count || 0),
    },
    special_agreements: (agreementsRows.results || []).map((a: any) => ({
      id: String(a.id),
      service_scope: String(a.service_scope),
      commission_rate: Number(a.commission_rate),
      priority_mode: String(a.priority_mode),
      reason: String(a.reason),
      ends_at: a.ends_at || null,
    })),
    settings,
    rule_version: latestRv,
  };
}

/**
 * LEVEL-015 & LEVEL-016: Validate Super Admin level drafts (20%-30% bounds, non-overlapping thresholds)
 * and preview impact BEFORE committing a new rule version.
 */
export function validatePartnerLevelsDraft(draftLevels: PartnerLevel[]): { valid: boolean; error?: string } {
  if (!Array.isArray(draftLevels) || draftLevels.length < 2 || draftLevels.length > 10) {
    return { valid: false, error: 'يجب تحديد مستويين على الأقل وبحد أقصى 10 مستويات.' };
  }
  const sorted = [...draftLevels].sort((a, b) => a.level_number - b.level_number);
  for (let i = 0; i < sorted.length; i++) {
    const lvl = sorted[i];
    if (!lvl.name_ar?.trim() || !lvl.name_en?.trim()) {
      return { valid: false, error: `اسم المستوى #${lvl.level_number} بالعربية والإنجليزية مطلوب.` };
    }
    if (!Number.isFinite(lvl.commission_rate) || lvl.commission_rate < PARTNER_COMMISSION_MIN || lvl.commission_rate > PARTNER_COMMISSION_MAX) {
      return { valid: false, error: `نسبة عمولة المستوى #${lvl.level_number} يجب أن تكون بين ${PARTNER_COMMISSION_MIN}% و${PARTNER_COMMISSION_MAX}%.` };
    }
    if (!Number.isInteger(lvl.min_qualified_customers) || lvl.min_qualified_customers < 0) {
      return { valid: false, error: `الحد الأدنى للعملاء في المستوى #${lvl.level_number} غير صالح.` };
    }
    if (i > 0) {
      const prev = sorted[i - 1];
      if (lvl.min_qualified_customers <= prev.min_qualified_customers) {
        return { valid: false, error: `تداخل في حدود العملاء بين المستوى #${prev.level_number} والمستوى #${lvl.level_number}.` };
      }
      if (lvl.commission_rate < prev.commission_rate) {
        return { valid: false, error: `نسبة العمولة يجب أن تكون تصاعدية بين المستوى #${prev.level_number} والمستوى #${lvl.level_number}.` };
      }
    }
  }
  return { valid: true };
}

export async function previewPartnerRulesImpact(
  db: D1Like,
  draftLevels: PartnerLevel[],
  draftSettings?: Partial<PartnerSystemSettings>
) {
  await ensurePartnersLevelsSchema(db);
  const validation = validatePartnerLevelsDraft(draftLevels);
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const [partnersRes, specialRes, currentSettings] = await Promise.all([
    db.prepare('SELECT id, full_name, current_level_number, current_commission_rate, qualified_customers_count, active_paid_customers_count, manual_level_override FROM partners WHERE status = \'active\'').all<any>(),
    db.prepare("SELECT DISTINCT partner_id FROM partner_special_agreements WHERE is_active = 1 AND (ends_at IS NULL OR datetime(ends_at) > datetime('now'))").all<{ partner_id: string }>(),
    getPartnerSystemSettings(db),
  ]);

  const effectivePolicy = draftSettings?.retention_policy || currentSettings.retention_policy;
  const specialPartnerIds = new Set((specialRes.results || []).map((r) => r.partner_id));
  const partners = partnersRes.results || [];

  let promotedCount = 0;
  let rateIncreasedCount = 0;
  let unchangedCount = 0;
  let specialAgreementProtected = 0;
  const sampleChanges: Array<{
    partner_id: string;
    full_name: string;
    from_level: number;
    to_level: number;
    from_rate: number;
    to_rate: number;
  }> = [];

  for (const p of partners) {
    if (specialPartnerIds.has(p.id)) {
      specialAgreementProtected += 1;
      continue;
    }
    const basis = effectivePolicy === 'active_paid' ? Number(p.active_paid_customers_count || 0) : Number(p.qualified_customers_count || 0);
    const matched = matchLevelForCount(draftLevels, basis);
    const curLvl = Number(p.current_level_number);
    const curRate = Number(p.current_commission_rate);
    const nextLvl = effectivePolicy === 'cumulative' ? Math.max(curLvl, matched.level_number) : matched.level_number;
    const nextLevelObj = draftLevels.find((l) => l.level_number === nextLvl) || matched;

    if (nextLvl > curLvl) {
      promotedCount += 1;
      sampleChanges.push({
        partner_id: p.id,
        full_name: p.full_name,
        from_level: curLvl,
        to_level: nextLvl,
        from_rate: curRate,
        to_rate: nextLevelObj.commission_rate,
      });
    } else if (nextLevelObj.commission_rate !== curRate) {
      rateIncreasedCount += 1;
      sampleChanges.push({
        partner_id: p.id,
        full_name: p.full_name,
        from_level: curLvl,
        to_level: nextLvl,
        from_rate: curRate,
        to_rate: nextLevelObj.commission_rate,
      });
    } else {
      unchangedCount += 1;
    }
  }

  return {
    ok: true,
    preview: {
      total_active_partners: partners.length,
      would_promote: promotedCount,
      rate_changed_same_level: rateIncreasedCount,
      unchanged: unchangedCount,
      special_agreement_protected: specialAgreementProtected,
      retroactive_changes: 0, // Strictly zero retroactive edits
      sample_changes: sampleChanges.slice(0, 15),
    },
  };
}

export async function savePartnerLevelsVersioned(
  db: D1Like,
  draftLevels: PartnerLevel[],
  draftSettings: PartnerSystemSettings,
  summaryNote: string,
  adminId: string
) {
  await ensurePartnersLevelsSchema(db);
  const validation = validatePartnerLevelsDraft(draftLevels);
  if (!validation.valid) {
    return { ok: false, status: 400, error: validation.error };
  }

  const impact = await previewPartnerRulesImpact(db, draftLevels, draftSettings);
  const latestRv = await getLatestRuleVersion(db);
  const nextVersionNum = (latestRv?.version_number || 0) + 1;
  const nextVersionId = `rv-${nextVersionNum}`;
  const sorted = [...draftLevels].sort((a, b) => a.level_number - b.level_number);

  const stmts: any[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const lvl = sorted[i];
    const nextMax = i < sorted.length - 1 ? sorted[i + 1].min_qualified_customers - 1 : null;
    stmts.push(
      db
        .prepare(`
          INSERT INTO partner_levels (
            id, level_number, slug, name_ar, name_en, icon_key, accent_color,
            commission_rate, min_qualified_customers, max_qualified_customers,
            included_services_json, sort_order, is_active, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            name_ar = excluded.name_ar,
            name_en = excluded.name_en,
            icon_key = excluded.icon_key,
            accent_color = excluded.accent_color,
            commission_rate = excluded.commission_rate,
            min_qualified_customers = excluded.min_qualified_customers,
            max_qualified_customers = excluded.max_qualified_customers,
            included_services_json = excluded.included_services_json,
            sort_order = excluded.sort_order,
            is_active = 1,
            updated_at = datetime('now')
        `)
        .bind(
          lvl.id,
          lvl.level_number,
          lvl.slug || `level-${lvl.level_number}`,
          lvl.name_ar.trim(),
          lvl.name_en.trim(),
          lvl.icon_key || 'shield',
          lvl.accent_color || '#0084d6',
          lvl.commission_rate,
          lvl.min_qualified_customers,
          nextMax,
          JSON.stringify(lvl.included_services?.length ? lvl.included_services : ['matjari', 'systems', 'websites', 'android']),
          i + 1
        )
    );
  }

  stmts.push(
    db
      .prepare(`
        INSERT INTO partner_system_settings (key, value_json, updated_by, updated_at)
        VALUES ('core', ?, ?, datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = datetime('now')
      `)
      .bind(JSON.stringify(draftSettings), adminId),
    db
      .prepare(`
        INSERT INTO partner_level_rule_versions (id, version_number, rules_snapshot_json, summary_note, impact_preview_json, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .bind(
        nextVersionId,
        nextVersionNum,
        JSON.stringify({ levels: sorted, settings: draftSettings }),
        summaryNote.trim() || `تحديث قواعد المستويات (الإصدار ${nextVersionNum})`,
        JSON.stringify(impact.preview || {}),
        adminId
      ),
    db
      .prepare(`
        INSERT INTO partner_audit_logs (id, actor_id, action, target_type, target_id, reason, payload_json)
        VALUES (?, ?, 'update_level_rules', 'rule_version', ?, ?, ?)
      `)
      .bind(
        `pal-${crypto.randomUUID().slice(0, 12)}`,
        adminId,
        nextVersionId,
        summaryNote.trim() || 'Rule version updated',
        JSON.stringify({ version_number: nextVersionNum })
      )
  );

  await db.batch(stmts);
  return { ok: true, status: 200, rule_version: { id: nextVersionId, version_number: nextVersionNum }, impact: impact.preview };
}

export async function adminOverridePartnerLevel(
  db: D1Like,
  input: {
    partnerId: string;
    targetLevelId?: string;
    fraudReviewFlag?: boolean;
    reason: string;
    adminId: string;
  }
) {
  await ensurePartnersLevelsSchema(db);
  if (!input.reason || input.reason.trim().length < 4) {
    return { ok: false, status: 400, error: 'يجب كتابة سبب موثق للإجراء الإداري.' };
  }
  const [partner, levels, latestRv] = await Promise.all([
    db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(input.partnerId).first<any>(),
    listPartnerLevels(db),
    getLatestRuleVersion(db),
  ]);
  if (!partner) return { ok: false, status: 404, error: 'المسوّق غير موجود' };

  const stmts: any[] = [];
  if (typeof input.fraudReviewFlag === 'boolean') {
    stmts.push(
      db
        .prepare("UPDATE partners SET fraud_review_flag = ?, fraud_review_reason = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(input.fraudReviewFlag ? 1 : 0, input.fraudReviewFlag ? input.reason.trim() : null, input.partnerId)
    );
  }

  if (input.targetLevelId) {
    const targetLevel = levels.find((l) => l.id === input.targetLevelId);
    if (!targetLevel) return { ok: false, status: 400, error: 'المستوى المطلوب غير موجود' };
    const changeType = targetLevel.level_number < Number(partner.current_level_number) ? 'fraud_reevaluation' : 'admin_override';
    stmts.push(
      db
        .prepare(`
          UPDATE partners
          SET current_level_id = ?, current_level_number = ?, current_commission_rate = ?,
              manual_level_override = 1, manual_override_reason = ?, level_reached_at = datetime('now'), updated_at = datetime('now')
          WHERE id = ?
        `)
        .bind(targetLevel.id, targetLevel.level_number, targetLevel.commission_rate, input.reason.trim(), input.partnerId),
      db
        .prepare(`
          INSERT INTO partner_level_history (
            id, partner_id, from_level_id, from_level_number,
            to_level_id, to_level_number, from_commission_rate, to_commission_rate,
            qualified_customers_at_change, rule_version_id, change_type, actor_id, reason
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          `plh-${crypto.randomUUID().slice(0, 12)}`,
          input.partnerId,
          partner.current_level_id,
          Number(partner.current_level_number),
          targetLevel.id,
          targetLevel.level_number,
          Number(partner.current_commission_rate),
          targetLevel.commission_rate,
          Number(partner.qualified_customers_count || 0),
          latestRv?.id || 'rv-1',
          changeType,
          input.adminId,
          input.reason.trim()
        ),
      db
        .prepare(`
          INSERT INTO partner_notifications (
            id, partner_id, event_type, title_ar, title_en, body_ar, body_en
          ) VALUES (?, ?, 'level_reevaluated', ?, ?, ?, ?)
        `)
        .bind(
          `pn-${crypto.randomUUID().slice(0, 12)}`,
          input.partnerId,
          `تحديث مستواك إلى ${targetLevel.name_ar}`,
          `Your partner level was updated to ${targetLevel.name_en}`,
          `تم تحديث مستواك من قِبل الإدارة إلى ${targetLevel.name_ar} (عمولة ${targetLevel.commission_rate}%). السبب: ${input.reason.trim()}`,
          `Administration updated your level to ${targetLevel.name_en} (${targetLevel.commission_rate}% commission). Reason: ${input.reason.trim()}`
        )
    );
  }

  stmts.push(
    db
      .prepare(`
        INSERT INTO partner_audit_logs (id, actor_id, action, target_type, target_id, reason, payload_json)
        VALUES (?, ?, 'admin_partner_override', 'partner', ?, ?, ?)
      `)
      .bind(
        `pal-${crypto.randomUUID().slice(0, 12)}`,
        input.adminId,
        input.partnerId,
        input.reason.trim(),
        JSON.stringify({ target_level_id: input.targetLevelId || null, fraud_review_flag: input.fraudReviewFlag })
      )
  );

  await db.batch(stmts);
  return { ok: true, status: 200 };
}

/**
 * LEVEL-017: Super Admin Levels Analytics & Reports (100% live SQL aggregation, zero mock numbers).
 */
export async function getAdminPartnerLevelsReport(db: D1Like) {
  await ensurePartnersLevelsSchema(db);
  const [levels, settings, versions, partnersRes, monthPromos, commByLevel, countriesRes, recentHistoryRes] = await Promise.all([
    listPartnerLevels(db),
    getPartnerSystemSettings(db),
    db.prepare('SELECT id, version_number, summary_note, created_by, created_at FROM partner_level_rule_versions ORDER BY version_number DESC LIMIT 15').all<any>(),
    db.prepare('SELECT * FROM partners ORDER BY qualified_customers_count DESC, created_at DESC LIMIT 200').all<any>(),
    db.prepare("SELECT COUNT(*) AS cnt FROM partner_level_history WHERE change_type = 'auto_promotion' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')").first<{ cnt: number }>(),
    db.prepare(`
      SELECT level_id,
             COALESCE(SUM(CASE WHEN status IN ('confirmed','paid') THEN gross_amount ELSE 0 END), 0) AS total_sales,
             COALESCE(SUM(CASE WHEN status IN ('confirmed','paid') THEN commission_amount ELSE 0 END), 0) AS total_commissions,
             COUNT(CASE WHEN status IN ('confirmed','paid') THEN 1 END) AS tx_count
      FROM partner_commissions
      GROUP BY level_id
    `).all<any>(),
    db.prepare('SELECT country, COUNT(*) AS cnt FROM partners GROUP BY country ORDER BY cnt DESC').all<any>(),
    db.prepare(`
      SELECT h.*, p.full_name, p.email
      FROM partner_level_history h
      LEFT JOIN partners p ON p.id = h.partner_id
      ORDER BY h.created_at DESC
      LIMIT 40
    `).all<any>(),
  ]);

  const partners = partnersRes.results || [];
  const commMap = new Map<string, { total_sales: number; total_commissions: number; tx_count: number }>();
  let grandSales = 0;
  let grandCommissions = 0;
  for (const row of commByLevel.results || []) {
    const s = Number(row.total_sales || 0);
    const c = Number(row.total_commissions || 0);
    grandSales += s;
    grandCommissions += c;
    commMap.set(String(row.level_id), { total_sales: s, total_commissions: c, tx_count: Number(row.tx_count || 0) });
  }

  const levelBreakdown = levels.map((lvl) => {
    const inLevel = partners.filter((p: any) => p.current_level_id === lvl.id);
    const financial = commMap.get(lvl.id) || { total_sales: 0, total_commissions: 0, tx_count: 0 };
    return {
      level: lvl,
      partners_count: inLevel.length,
      total_sales: financial.total_sales,
      total_commissions: financial.total_commissions,
      transactions_count: financial.tx_count,
      avg_qualified_customers: inLevel.length
        ? Math.round((inLevel.reduce((s: number, p: any) => s + Number(p.qualified_customers_count || 0), 0) / inLevel.length) * 10) / 10
        : 0,
    };
  });

  const nearPromotion = partners
    .map((p: any) => {
      const next = levels.find((l) => l.level_number > Number(p.current_level_number));
      if (!next) return null;
      const basis = settings.retention_policy === 'active_paid' ? Number(p.active_paid_customers_count || 0) : Number(p.qualified_customers_count || 0);
      const remaining = next.min_qualified_customers - basis;
      if (remaining > 0 && remaining <= 3) {
        return {
          partner_id: p.id,
          full_name: p.full_name,
          email: p.email,
          current_level_number: Number(p.current_level_number),
          next_level_name_ar: next.name_ar,
          next_level_name_en: next.name_en,
          remaining,
        };
      }
      return null;
    })
    .filter(Boolean);

  const pendingApprovalCount = partners.filter((p: any) => p.approval_status === 'pending_approval').length;
  const pendingVerificationCount = partners.filter((p: any) => !p.approval_status || p.approval_status === 'pending_verification').length;
  const approvedPartnersCount = partners.filter((p: any) => p.approval_status === 'approved').length;
  const rejectedPartnersCount = partners.filter((p: any) => p.approval_status === 'rejected').length;

  return {
    summary: {
      total_partners: partners.length,
      approved_partners_count: approvedPartnersCount,
      pending_approval_count: pendingApprovalCount,
      pending_verification_count: pendingVerificationCount,
      rejected_partners_count: rejectedPartnersCount,
      promotions_this_month: Number(monthPromos?.cnt || 0),
      total_sales_egp: grandSales,
      total_commissions_egp: grandCommissions,
      commission_to_revenue_pct: grandSales > 0 ? Math.round((grandCommissions / grandSales) * 1000) / 10 : 0,
      avg_qualified_per_partner: partners.length
        ? Math.round((partners.reduce((s: number, p: any) => s + Number(p.qualified_customers_count || 0), 0) / partners.length) * 10) / 10
        : 0,
    },
    levels,
    level_breakdown: levelBreakdown,
    near_promotion: nearPromotion,
    country_distribution: (countriesRes.results || []).map((c: any) => ({
      country: String(c.country || 'EG'),
      count: Number(c.cnt || 0),
    })),
    partners,
    recent_history: recentHistoryRes.results || [],
    rule_versions: versions.results || [],
    settings,
  };
}

export interface PartnerVerificationInput {
  full_name: string;
  phone: string;
  whatsapp?: string;
  country: string;
  city: string;
  national_id_number: string;
  id_front_file_id: string;
  id_back_file_id?: string | null;
  payout_method: string;
  payout_account: string;
  marketing_channels: string;
  marketing_bio?: string;
}

const ALLOWED_PAYOUT_METHODS = new Set(['instapay', 'vodafone_cash', 'bank_transfer']);

export function validatePartnerVerificationInput(input: Partial<PartnerVerificationInput>): {
  valid: boolean;
  error?: string;
  cleaned?: PartnerVerificationInput;
} {
  const fullName = String(input.full_name || '').trim();
  const phone = String(input.phone || '').replace(/[^\d+\s-]/g, '').trim();
  const whatsapp = String(input.whatsapp || phone).replace(/[^\d+\s-]/g, '').trim();
  const country = String(input.country || 'EG').trim().toUpperCase().slice(0, 8);
  const city = String(input.city || '').trim().slice(0, 80);
  const nationalId = String(input.national_id_number || '').replace(/\s+/g, '').trim().slice(0, 32);
  const idFront = String(input.id_front_file_id || '').trim();
  const idBack = input.id_back_file_id ? String(input.id_back_file_id).trim() : null;
  const payoutMethod = String(input.payout_method || '').trim().toLowerCase();
  const payoutAccount = String(input.payout_account || '').trim().slice(0, 140);
  const marketingChannels = String(input.marketing_channels || '').trim().slice(0, 240);
  const marketingBio = String(input.marketing_bio || '').trim().slice(0, 800);

  if (fullName.length < 3 || fullName.length > 120) {
    return { valid: false, error: 'يرجى كتابة الاسم الكامل كما في البطاقة (3 أحرف على الأقل).' };
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 8 || phoneDigits.length > 16) {
    return { valid: false, error: 'يرجى إدخال رقم هاتف صحيح.' };
  }
  if (city.length < 2) {
    return { valid: false, error: 'يرجى إدخال المحافظة أو المدينة.' };
  }
  if (nationalId.length < 6) {
    return { valid: false, error: 'يرجى إدخال الرقم القومي أو رقم الهوية بشكل صحيح.' };
  }
  if (!idFront) {
    return { valid: false, error: 'يرجى رفع صورة الهوية / البطاقة الشخصية (الوجه الأمامي).' };
  }
  if (!ALLOWED_PAYOUT_METHODS.has(payoutMethod)) {
    return { valid: false, error: 'يرجى اختيار وسيلة استلام العمولات (إنستا باي، فودافون كاش، أو تحويل بنكي).' };
  }
  if (payoutAccount.length < 4) {
    return { valid: false, error: 'يرجى إدخال بيانات حساب استلام العمولات (الرقم أو العنوان البنكي).' };
  }
  if (marketingChannels.length < 2) {
    return { valid: false, error: 'يرجى تحديد قناة تسويق واحدة على الأقل.' };
  }

  return {
    valid: true,
    cleaned: {
      full_name: fullName,
      phone,
      whatsapp: whatsapp || phone,
      country: country || 'EG',
      city,
      national_id_number: nationalId,
      id_front_file_id: idFront,
      id_back_file_id: idBack,
      payout_method: payoutMethod,
      payout_account: payoutAccount,
      marketing_channels: marketingChannels,
      marketing_bio: marketingBio,
    },
  };
}

export async function submitPartnerVerification(
  db: D1Like,
  partnerId: string,
  input: Partial<PartnerVerificationInput>,
  origin: string,
  locale: 'ar' | 'en' = 'ar'
): Promise<{ ok: boolean; status: number; error?: string; partner?: PartnerProfile }> {
  await ensurePartnersLevelsSchema(db);
  const checked = validatePartnerVerificationInput(input);
  if (!checked.valid || !checked.cleaned) {
    return { ok: false, status: 400, error: checked.error };
  }
  const c = checked.cleaned;

  // Verify file ownership in partner_verification_files
  const frontRow = await db
    .prepare('SELECT id FROM partner_verification_files WHERE id = ? AND partner_id = ? LIMIT 1')
    .bind(c.id_front_file_id, partnerId)
    .first<{ id: string }>();
  if (!frontRow) {
    return { ok: false, status: 400, error: 'ملف صورة الهوية الأمامية غير صالح أو لا يخص هذا الحساب.' };
  }

  if (c.id_back_file_id) {
    const backRow = await db
      .prepare('SELECT id FROM partner_verification_files WHERE id = ? AND partner_id = ? LIMIT 1')
      .bind(c.id_back_file_id, partnerId)
      .first<{ id: string }>();
    if (!backRow) {
      return { ok: false, status: 400, error: 'ملف صورة الهوية الخلفية غير صالح.' };
    }
  }

  const existing = await db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(partnerId).first<any>();
  if (!existing) return { ok: false, status: 404, error: 'حساب الشريك غير موجود.' };
  if (existing.approval_status === 'suspended') {
    return { ok: false, status: 403, error: 'تم إيقاف هذا الحساب من قِبل الإدارة.' };
  }

  const nextStatus = existing.approval_status === 'approved' ? 'approved' : 'pending_approval';
  const nextPartnerStatus = nextStatus === 'approved' ? 'active' : 'pending_review';

  await db.batch([
    db
      .prepare(`
        UPDATE partners
        SET full_name = ?, phone = ?, whatsapp = ?, country = ?, city = ?,
            national_id_number = ?, id_front_file_id = ?, id_back_file_id = ?,
            payout_method = ?, payout_account = ?, marketing_channels = ?, marketing_bio = ?,
            approval_status = ?, status = ?, verification_submitted_at = datetime('now'),
            rejection_reason = NULL, updated_at = datetime('now')
        WHERE id = ?
      `)
      .bind(
        c.full_name,
        c.phone,
        c.whatsapp || c.phone,
        c.country,
        c.city,
        c.national_id_number,
        c.id_front_file_id,
        c.id_back_file_id || null,
        c.payout_method,
        c.payout_account,
        c.marketing_channels,
        c.marketing_bio || null,
        nextStatus,
        nextPartnerStatus,
        partnerId
      ),
    db
      .prepare(`
        INSERT INTO partner_notifications (
          id, partner_id, event_type, title_ar, title_en, body_ar, body_en
        ) VALUES (?, ?, 'policy_notice', ?, ?, ?, ?)
      `)
      .bind(
        `pn-${crypto.randomUUID().slice(0, 12)}`,
        partnerId,
        'تم استلام طلب توثيق حسابك',
        'Partner verification submitted',
        'تم استلام بيانات ووثائق توثيق حسابك بنجاح، وسيتم مراجعتها والرد عليك من إدارة دعيدر قريبًا.',
        'Your partner verification details and documents have been received and are now pending admin approval.'
      ),
    db
      .prepare(`
        INSERT INTO partner_audit_logs (id, actor_id, action, target_type, target_id, reason, payload_json)
        VALUES (?, ?, 'submit_verification', 'partner', ?, 'Partner submitted KYC verification documents', ?)
      `)
      .bind(
        `pal-${crypto.randomUUID().slice(0, 12)}`,
        partnerId,
        partnerId,
        JSON.stringify({ payout_method: c.payout_method, city: c.city, country: c.country })
      ),
  ]);

  const updated = await db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(partnerId).first<any>();
  return { ok: true, status: 200, partner: serializePartnerProfile(updated, origin, locale) };
}

export async function adminReviewPartnerApproval(
  db: D1Like,
  input: {
    partnerId: string;
    decision: 'approve' | 'reject' | 'suspend' | 'reactivate';
    reason?: string;
    adminId: string;
  }
): Promise<{ ok: boolean; status: number; error?: string }> {
  await ensurePartnersLevelsSchema(db);
  const partner = await db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(input.partnerId).first<any>();
  if (!partner) return { ok: false, status: 404, error: 'حساب الشريك غير موجود.' };

  const reason = String(input.reason || '').trim();
  if ((input.decision === 'reject' || input.decision === 'suspend') && reason.length < 4) {
    return { ok: false, status: 400, error: 'يرجى كتابة سبب واضح للرفض أو الإيقاف (4 أحرف على الأقل).' };
  }

  let approvalStatus: PartnerApprovalStatus = 'approved';
  let status: 'active' | 'pending_review' | 'suspended' = 'active';
  let notifTitleAr = '';
  let notifTitleEn = '';
  let notifBodyAr = '';
  let notifBodyEn = '';

  if (input.decision === 'approve' || input.decision === 'reactivate') {
    approvalStatus = 'approved';
    status = 'active';
    notifTitleAr = 'مبارك! تمت الموافقة على حسابك في شركاء دعيدر';
    notifTitleEn = 'Congratulations! Your Daidar Partner account is approved';
    notifBodyAr = 'تم توثيق واعتماد حسابك بنجاح. رابط الإحالة الخاص بك وأكاديمية الشركاء متاحان الآن بالكامل.';
    notifBodyEn = 'Your verification has been approved. Your referral link and Partner Academy are now active.';
  } else if (input.decision === 'reject') {
    approvalStatus = 'rejected';
    status = 'pending_review';
    notifTitleAr = 'تحديث بخصوص طلب توثيق حسابك';
    notifTitleEn = 'Update on your partner verification';
    notifBodyAr = `يرجى تعديل بيانات التوثيق وإعادة الإرسال. ملاحظة الإدارة: ${reason}`;
    notifBodyEn = `Please update and re-submit your verification details. Admin note: ${reason}`;
  } else {
    approvalStatus = 'suspended';
    status = 'suspended';
    notifTitleAr = 'تم إيقاف حساب الشريك مؤقتًا';
    notifTitleEn = 'Your partner account has been suspended';
    notifBodyAr = `تم إيقاف حسابك من قِبل الإدارة. السبب: ${reason}`;
    notifBodyEn = `Your account has been suspended by administration. Reason: ${reason}`;
  }

  await db.batch([
    db
      .prepare(`
        UPDATE partners
        SET approval_status = ?,
            status = ?,
            approved_at = CASE WHEN ? = 'approved' THEN datetime('now') ELSE approved_at END,
            approved_by = CASE WHEN ? = 'approved' THEN ? ELSE approved_by END,
            rejection_reason = CASE WHEN ? IN ('rejected', 'suspended') THEN ? ELSE NULL END,
            updated_at = datetime('now')
        WHERE id = ?
      `)
      .bind(
        approvalStatus,
        status,
        approvalStatus,
        approvalStatus,
        input.adminId,
        approvalStatus,
        reason || null,
        input.partnerId
      ),
    db
      .prepare(`
        INSERT INTO partner_notifications (
          id, partner_id, event_type, title_ar, title_en, body_ar, body_en
        ) VALUES (?, ?, 'policy_notice', ?, ?, ?, ?)
      `)
      .bind(
        `pn-${crypto.randomUUID().slice(0, 12)}`,
        input.partnerId,
        notifTitleAr,
        notifTitleEn,
        notifBodyAr,
        notifBodyEn
      ),
    db
      .prepare(`
        INSERT INTO partner_audit_logs (id, actor_id, action, target_type, target_id, reason, payload_json)
        VALUES (?, ?, ?, 'partner', ?, ?, ?)
      `)
      .bind(
        `pal-${crypto.randomUUID().slice(0, 12)}`,
        input.adminId,
        `partner_${input.decision}`,
        input.partnerId,
        reason || `Partner ${input.decision}`,
        JSON.stringify({ previous_approval_status: partner.approval_status, next_approval_status: approvalStatus })
      ),
  ]);

  return { ok: true, status: 200 };
}

export async function getAdminPartnerDetail(
  db: D1Like,
  partnerId: string,
  origin: string,
  locale: 'ar' | 'en' = 'ar'
): Promise<PartnerAdminDetailPayload | null> {
  await ensurePartnersLevelsSchema(db);
  const partnerRow = await db.prepare('SELECT * FROM partners WHERE id = ? LIMIT 1').bind(partnerId).first<any>();
  if (!partnerRow) return null;

  const partner = serializePartnerProfile(partnerRow, origin, locale);
  const [levels, settings, commAgg, customersRes, commissionsRes, historyRes, auditRes, agreementsRes] = await Promise.all([
    listPartnerLevels(db),
    getPartnerSystemSettings(db),
    db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN status IN ('confirmed','paid') THEN commission_amount ELSE 0 END), 0) AS total_confirmed_egp,
          COALESCE(SUM(CASE WHEN status = 'paid' THEN commission_amount ELSE 0 END), 0) AS total_paid_egp,
          COALESCE(SUM(CASE WHEN status IN ('confirmed','paid') THEN gross_amount ELSE 0 END), 0) AS total_sales_egp,
          COUNT(CASE WHEN status IN ('confirmed','paid') THEN 1 END) AS transactions_count
        FROM partner_commissions
        WHERE partner_id = ?
      `)
      .bind(partnerId)
      .first<any>(),
    db
      .prepare('SELECT * FROM partner_qualified_customers WHERE partner_id = ? ORDER BY created_at DESC LIMIT 100')
      .bind(partnerId)
      .all<any>(),
    db
      .prepare('SELECT * FROM partner_commissions WHERE partner_id = ? ORDER BY created_at DESC LIMIT 100')
      .bind(partnerId)
      .all<any>(),
    db
      .prepare('SELECT * FROM partner_level_history WHERE partner_id = ? ORDER BY created_at DESC LIMIT 40')
      .bind(partnerId)
      .all<any>(),
    db
      .prepare("SELECT id, actor_id, action, reason, created_at FROM partner_audit_logs WHERE target_id = ? OR payload_json LIKE ? ORDER BY created_at DESC LIMIT 40")
      .bind(partnerId, `%${partnerId}%`)
      .all<any>(),
    db
      .prepare(`
        SELECT id, service_scope, commission_rate, priority_mode, reason, ends_at
        FROM partner_special_agreements
        WHERE partner_id = ? AND is_active = 1 AND (ends_at IS NULL OR datetime(ends_at) > datetime('now'))
      `)
      .bind(partnerId)
      .all<any>(),
  ]);

  // Academy stats for this specific partner (gracefully handles uninitialized academy tables)
  let academySummary = {
    completed_articles: 0,
    total_articles: 0,
    completion_percent: 0,
    passed_quizzes: 0,
    certificates_count: 0,
    total_learning_minutes: 0,
  };
  try {
    const [totArt, progAgg, quizAgg, certAgg] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS cnt FROM academy_articles WHERE is_published = 1').first<{ cnt: number }>(),
      db
        .prepare(`
          SELECT
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_cnt,
            COALESCE(SUM(active_seconds), 0) AS total_secs
          FROM academy_article_progress
          WHERE partner_id = ?
        `)
        .bind(partnerId)
        .first<any>(),
      db
        .prepare('SELECT COUNT(DISTINCT quiz_id) AS cnt FROM academy_quiz_attempts WHERE partner_id = ? AND passed = 1')
        .bind(partnerId)
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM academy_certificates WHERE partner_id = ?')
        .bind(partnerId)
        .first<{ cnt: number }>(),
    ]);
    const totalArticles = Number(totArt?.cnt || 0);
    const completedArticles = Number(progAgg?.completed_cnt || 0);
    academySummary = {
      completed_articles: completedArticles,
      total_articles: totalArticles,
      completion_percent: totalArticles > 0 ? Math.round((completedArticles / totalArticles) * 100) : 0,
      passed_quizzes: Number(quizAgg?.cnt || 0),
      certificates_count: Number(certAgg?.cnt || 0),
      total_learning_minutes: Math.round(Number(progAgg?.total_secs || 0) / 60),
    };
  } catch {
    // Academy tables may not be initialized yet
  }

  const currentLevel =
    levels.find((l) => l.id === partner.current_level_id) ||
    levels.find((l) => l.level_number === partner.current_level_number) ||
    levels[0] ||
    DEFAULT_PARTNER_LEVELS[0];
  const nextLevel = levels.find((l) => l.level_number > currentLevel.level_number) || null;
  const basisCount =
    settings.retention_policy === 'active_paid'
      ? partner.active_paid_customers_count
      : partner.qualified_customers_count;
  const isMax = !nextLevel;
  const currentFloor = currentLevel.min_qualified_customers;
  const nextThreshold = nextLevel ? nextLevel.min_qualified_customers : null;
  const remaining = nextThreshold !== null ? Math.max(0, nextThreshold - basisCount) : 0;
  const span = nextThreshold !== null ? Math.max(1, nextThreshold - currentFloor) : 1;
  const percent = isMax ? 100 : Math.max(0, Math.min(100, Math.round(((basisCount - currentFloor) / span) * 100)));

  const totalConfirmed = Number(commAgg?.total_confirmed_egp || 0);
  const totalPaid = Number(commAgg?.total_paid_egp || 0);

  return {
    partner,
    current_level: currentLevel,
    next_level: nextLevel,
    progress: {
      qualified_count: basisCount,
      current_floor: currentFloor,
      next_threshold: nextThreshold,
      remaining_for_next: remaining,
      percent,
      is_max_level: isMax,
    },
    commissions_summary: {
      total_confirmed_egp: totalConfirmed,
      total_paid_egp: totalPaid,
      pending_payout_egp: Math.max(0, Math.round((totalConfirmed - totalPaid) * 100) / 100),
      total_sales_egp: Number(commAgg?.total_sales_egp || 0),
      transactions_count: Number(commAgg?.transactions_count || 0),
    },
    academy_summary: academySummary,
    customers: (customersRes.results || []).map((c: any) => ({
      id: String(c.id),
      global_user_id: String(c.global_user_id),
      customer_email: c.customer_email || null,
      service_key: String(c.service_key || 'matjari'),
      paid_amount: Number(c.paid_amount || 0),
      currency: String(c.currency || 'EGP'),
      status: String(c.status || 'qualified'),
      subscription_active: Number(c.subscription_active || 0),
      qualified_at: c.qualified_at || null,
      created_at: String(c.created_at),
    })),
    commissions: (commissionsRes.results || []).map((c: any) => ({
      id: String(c.id),
      payment_id: String(c.payment_id),
      payment_type: String(c.payment_type || 'initial'),
      service_key: String(c.service_key || 'matjari'),
      gross_amount: Number(c.gross_amount || 0),
      commission_rate: Number(c.commission_rate || 0),
      commission_amount: Number(c.commission_amount || 0),
      currency: String(c.currency || 'EGP'),
      level_number: Number(c.level_number || 1),
      status: String(c.status || 'confirmed'),
      created_at: String(c.created_at),
    })),
    history: (historyRes.results || []).map((r: any) => ({
      id: String(r.id),
      from_level_number: r.from_level_number === null ? null : Number(r.from_level_number),
      to_level_number: Number(r.to_level_number),
      from_commission_rate: r.from_commission_rate === null ? null : Number(r.from_commission_rate),
      to_commission_rate: Number(r.to_commission_rate),
      qualified_customers_at_change: Number(r.qualified_customers_at_change || 0),
      change_type: String(r.change_type),
      reason: r.reason || null,
      created_at: String(r.created_at),
    })),
    audit_logs: (auditRes.results || []).map((a: any) => ({
      id: String(a.id),
      actor_id: String(a.actor_id),
      action: String(a.action),
      reason: a.reason || null,
      created_at: String(a.created_at),
    })),
    special_agreements: (agreementsRes.results || []).map((a: any) => ({
      id: String(a.id),
      service_scope: String(a.service_scope),
      commission_rate: Number(a.commission_rate),
      priority_mode: String(a.priority_mode),
      reason: String(a.reason),
      ends_at: a.ends_at || null,
    })),
  };
}
