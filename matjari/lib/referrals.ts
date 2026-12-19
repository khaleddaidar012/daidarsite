import type { EcoDB } from '../../shared/ecosystem';
import { parseSubscriptionNotes, parseSubscriptionTimestamp } from './store-status';

export const REFERRAL_TARGET_COUNT = 5;
export const REFERRAL_GIFT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

let referralTablesEnsured = false;

export async function ensureReferralTables(db: EcoDB): Promise<void> {
  if (referralTablesEnsured) return;
  try {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS store_referral_codes (
          store_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          created_at TEXT DEFAULT (datetime('now'))
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS store_referrals (
          id TEXT PRIMARY KEY,
          referrer_store_id TEXT NOT NULL,
          referrer_user_id TEXT NOT NULL,
          referral_code TEXT NOT NULL,
          referred_store_id TEXT NOT NULL UNIQUE,
          referred_user_id TEXT NOT NULL UNIQUE,
          referred_global_user_id TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          qualification_reason TEXT,
          review_note TEXT,
          ip_hmac TEXT,
          ip_recorded_at TEXT,
          reward_cycle_id TEXT,
          qualified_at TEXT,
          reviewed_by TEXT,
          reviewed_at TEXT,
          created_at TEXT DEFAULT (datetime('now')),
          updated_at TEXT DEFAULT (datetime('now'))
        )
      `),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_store_referrals_referrer_status ON store_referrals(referrer_store_id, status)`),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_store_referrals_ip_hmac ON store_referrals(ip_hmac, created_at)`),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_store_referrals_cycle ON store_referrals(reward_cycle_id)`),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS store_referral_rewards (
          id TEXT PRIMARY KEY,
          reward_cycle_id TEXT NOT NULL UNIQUE,
          referrer_store_id TEXT NOT NULL,
          referrer_user_id TEXT NOT NULL,
          cycle_number INTEGER NOT NULL,
          qualified_referral_ids_json TEXT NOT NULL,
          gift_days INTEGER NOT NULL DEFAULT 30,
          source TEXT NOT NULL DEFAULT 'referral_5_friends',
          previous_end_date TEXT,
          new_end_date TEXT,
          subscription_id TEXT,
          granted_at TEXT DEFAULT (datetime('now'))
        )
      `),
      db.prepare(`CREATE INDEX IF NOT EXISTS idx_store_referral_rewards_store ON store_referral_rewards(referrer_store_id, granted_at DESC)`),
    ]);
    referralTablesEnsured = true;
  } catch {
    // Allow retry on subsequent request
  }
}

export function normalizeReferralCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
}

export async function hmacIpSignal(request: Request, secret: string): Promise<string | null> {
  const rawIp = (request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0] || '').trim();
  if (!rawIp) return null;
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret || 'daidar-matjari-referral-hmac-v1'),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(rawIp));
    return Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  } catch {
    return null;
  }
}

export async function getOrCreateStoreReferralCode(
  db: EcoDB,
  storeId: string,
  userId: string
): Promise<string> {
  await ensureReferralTables(db);
  const existing = (await db
    .prepare('SELECT code FROM store_referral_codes WHERE store_id = ? LIMIT 1')
    .bind(storeId)
    .first()) as { code: string } | null;
  if (existing?.code) return existing.code;

  for (let attempt = 0; attempt < 6; attempt++) {
    const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
    const code = `MTR-${rand}`;
    try {
      await db
        .prepare('INSERT INTO store_referral_codes (store_id, user_id, code) VALUES (?, ?, ?)')
        .bind(storeId, userId, code)
        .run();
      return code;
    } catch {
      const raced = (await db
        .prepare('SELECT code FROM store_referral_codes WHERE store_id = ? LIMIT 1')
        .bind(storeId)
        .first()) as { code: string } | null;
      if (raced?.code) return raced.code;
    }
  }
  const fallback = `MTR-${storeId.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`;
  await db
    .prepare('INSERT OR IGNORE INTO store_referral_codes (store_id, user_id, code) VALUES (?, ?, ?)')
    .bind(storeId, userId, fallback)
    .run();
  return fallback;
}

export async function attributeStoreReferral(
  db: EcoDB,
  request: Request,
  hmacSecret: string,
  params: {
    referredStoreId: string;
    referredUserId: string;
    referredEmail?: string | null;
    referredGlobalUserId?: string | null;
    referralCode: unknown;
  }
): Promise<{ attributed: boolean; status?: string; reason?: string }> {
  const code = normalizeReferralCode(params.referralCode);
  if (!code || !params.referredStoreId || !params.referredUserId) {
    return { attributed: false, reason: 'missing_code' };
  }
  await ensureReferralTables(db);

  const codeRow = (await db
    .prepare('SELECT store_id, user_id, code FROM store_referral_codes WHERE code = ? LIMIT 1')
    .bind(code)
    .first()) as { store_id: string; user_id: string; code: string } | null;
  if (!codeRow) {
    return { attributed: false, reason: 'invalid_code' };
  }

  // Block self-referral strictly by store_id, user_id, or matching merchant email
  if (codeRow.store_id === params.referredStoreId || codeRow.user_id === params.referredUserId) {
    return { attributed: false, reason: 'self_referral_blocked' };
  }
  const referrerUser = (await db
    .prepare('SELECT id, email FROM users WHERE id = ? LIMIT 1')
    .bind(codeRow.user_id)
    .first()) as { id: string; email?: string | null } | null;
  if (
    referrerUser?.email &&
    params.referredEmail &&
    referrerUser.email.trim().toLowerCase() === params.referredEmail.trim().toLowerCase()
  ) {
    return { attributed: false, reason: 'self_referral_email_blocked' };
  }

  // Never reassign an already-attributed store or user
  const existing = (await db
    .prepare('SELECT id FROM store_referrals WHERE referred_store_id = ? OR referred_user_id = ? LIMIT 1')
    .bind(params.referredStoreId, params.referredUserId)
    .first()) as { id: string } | null;
  if (existing) {
    return { attributed: false, reason: 'already_attributed' };
  }

  // Anti-abuse: HMAC IP signal only (never raw IP). Flag burst velocity for review without blind auto-ban.
  const ipHmac = await hmacIpSignal(request, hmacSecret);
  let initialStatus: 'pending' | 'under_review' = 'pending';
  let reviewNote: string | null = null;
  if (ipHmac) {
    const recentSameIp = (await db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM store_referrals WHERE ip_hmac = ? AND created_at >= datetime('now', '-24 hours')"
      )
      .bind(ipHmac)
      .first()) as { cnt: number } | null;
    if ((recentSameIp?.cnt || 0) >= 2) {
      initialStatus = 'under_review';
      reviewNote = 'تم رصد عدة تسجيلات من نفس الشبكة خلال 24 ساعة — قيد المراجعة الإدارية للتأكد من عدم التكرار.';
    }
  }

  const refId = `ref-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  try {
    await db
      .prepare(`
        INSERT INTO store_referrals (
          id, referrer_store_id, referrer_user_id, referral_code,
          referred_store_id, referred_user_id, referred_global_user_id,
          status, review_note, ip_hmac, ip_recorded_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      `)
      .bind(
        refId,
        codeRow.store_id,
        codeRow.user_id,
        codeRow.code,
        params.referredStoreId,
        params.referredUserId,
        params.referredGlobalUserId || null,
        initialStatus,
        reviewNote,
        ipHmac
      )
      .run();
    return { attributed: true, status: initialStatus };
  } catch {
    return { attributed: false, reason: 'insert_conflict' };
  }
}

function toSqliteUtc(ms: number): string {
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19);
}

export async function evaluateAndGrantFiveFriendsReward(
  db: EcoDB,
  referrerStoreId: string
): Promise<{ granted: boolean; cyclesGranted: number; latestNewEndDate?: string }> {
  await ensureReferralTables(db);
  let cyclesGranted = 0;
  let latestNewEndDate: string | undefined;

  // Loop safely (usually 0 or 1 iteration) in case an admin bulk-approves referrals
  for (let guard = 0; guard < 5; guard++) {
    const unrewarded = (await db
      .prepare(`
        SELECT id, referrer_user_id
        FROM store_referrals
        WHERE referrer_store_id = ? AND status = 'qualified' AND reward_cycle_id IS NULL
        ORDER BY qualified_at ASC, created_at ASC
        LIMIT ?
      `)
      .bind(referrerStoreId, REFERRAL_TARGET_COUNT)
      .all()) as { results?: Array<{ id: string; referrer_user_id: string }> };

    const rows = unrewarded.results || [];
    if (rows.length < REFERRAL_TARGET_COUNT) break;

    const maxCycleRow = (await db
      .prepare('SELECT COALESCE(MAX(cycle_number), 0) AS max_cycle FROM store_referral_rewards WHERE referrer_store_id = ?')
      .bind(referrerStoreId)
      .first()) as { max_cycle: number } | null;
    const nextCycle = Number(maxCycleRow?.max_cycle || 0) + 1;
    const rewardCycleId = `${referrerStoreId}:cycle:${nextCycle}`;
    const rewardId = `rew-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const claimedIds = rows.map((r: { id: string }) => r.id);

    // Concurrency guard: UNIQUE(reward_cycle_id) guarantees at-most-once execution for this cycle
    const lockRes = await db
      .prepare(`
        INSERT OR IGNORE INTO store_referral_rewards (
          id, reward_cycle_id, referrer_store_id, referrer_user_id,
          cycle_number, qualified_referral_ids_json, gift_days, source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'referral_5_friends')
      `)
      .bind(
        rewardId,
        rewardCycleId,
        referrerStoreId,
        rows[0].referrer_user_id,
        nextCycle,
        JSON.stringify(claimedIds),
        REFERRAL_GIFT_DAYS
      )
      .run();

    const inserted = Number(lockRes.meta?.changes ?? (lockRes as any).changes ?? 0);
    if (!inserted) break;

    // Atomically mark the 5 referrals as claimed by this cycle
    const placeholders = claimedIds.map(() => '?').join(',');
    const claimRes = await db
      .prepare(`
        UPDATE store_referrals
        SET reward_cycle_id = ?, updated_at = datetime('now')
        WHERE id IN (${placeholders}) AND reward_cycle_id IS NULL AND status = 'qualified'
      `)
      .bind(rewardCycleId, ...claimedIds)
      .run();
    const claimedCount = Number(claimRes.meta?.changes ?? (claimRes as any).changes ?? 0);
    if (claimedCount < REFERRAL_TARGET_COUNT) {
      // Roll back partial claim if concurrent worker consumed any referral
      await db.batch([
        db.prepare('UPDATE store_referrals SET reward_cycle_id = NULL WHERE reward_cycle_id = ?').bind(rewardCycleId),
        db.prepare('DELETE FROM store_referral_rewards WHERE reward_cycle_id = ?').bind(rewardCycleId),
      ]);
      break;
    }

    // Extend merchant's existing subscription by +30 gift days WITHOUT wiping remaining time,
    // WITHOUT creating a cash/Kashier payment, and WITHOUT auto-upgrading their plan tier.
    const currentSub = (await db
      .prepare('SELECT * FROM subscriptions WHERE store_id = ? ORDER BY created_at DESC LIMIT 1')
      .bind(referrerStoreId)
      .first()) as any;

    const nowMs = Date.now();
    const giftMs = REFERRAL_GIFT_DAYS * DAY_MS;
    let previousEndDate: string | null = currentSub?.end_date || null;
    let newEndDateStr: string;
    let subscriptionId: string;

    if (currentSub) {
      subscriptionId = currentSub.id;
      const existingEndMs = parseSubscriptionTimestamp(currentSub.end_date) || 0;
      const baseMs = existingEndMs > nowMs ? existingEndMs : nowMs;
      newEndDateStr = toSqliteUtc(baseMs + giftMs);
      const notesObj = parseSubscriptionNotes(currentSub.notes);
      const prevGifts = Array.isArray(notesObj.referral_gift_cycles) ? notesObj.referral_gift_cycles : [];
      const nextNotes = JSON.stringify({
        ...notesObj,
        referral_gift_cycles: [
          ...prevGifts,
          {
            cycle_id: rewardCycleId,
            gift_days: REFERRAL_GIFT_DAYS,
            source: 'referral_5_friends',
            granted_at: new Date(nowMs).toISOString(),
          },
        ],
      });
      const nextStatus =
        currentSub.status === 'active'
          ? 'active'
          : currentSub.status === 'trial'
            ? 'trial'
            : 'active';
      const nextStartDate = currentSub.start_date || toSqliteUtc(nowMs);
      await db
        .prepare(`
          UPDATE subscriptions
          SET status = ?, start_date = ?, end_date = ?, notes = ?, updated_at = datetime('now')
          WHERE id = ?
        `)
        .bind(nextStatus, nextStartDate, newEndDateStr, nextNotes, currentSub.id)
        .run();
      await db
        .prepare("UPDATE stores SET is_active = 1, updated_at = datetime('now') WHERE id = ?")
        .bind(referrerStoreId)
        .run();
    } else {
      subscriptionId = `sub-ref-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
      newEndDateStr = toSqliteUtc(nowMs + giftMs);
      const nextNotes = JSON.stringify({
        plan_id: 'basic',
        gift_source: 'referral_5_friends',
        referral_gift_cycles: [
          {
            cycle_id: rewardCycleId,
            gift_days: REFERRAL_GIFT_DAYS,
            source: 'referral_5_friends',
            granted_at: new Date(nowMs).toISOString(),
          },
        ],
      });
      await db
        .prepare(`
          INSERT INTO subscriptions (id, store_id, plan_name, status, start_date, end_date, price, notes)
          VALUES (?, ?, 'هدية دعوة 5 أصدقاء (شهر مجاني)', 'active', ?, ?, 0, ?)
        `)
        .bind(subscriptionId, referrerStoreId, toSqliteUtc(nowMs), newEndDateStr, nextNotes)
        .run();
      await db
        .prepare("UPDATE stores SET is_active = 1, updated_at = datetime('now') WHERE id = ?")
        .bind(referrerStoreId)
        .run();
    }

    await db
      .prepare(`
        UPDATE store_referral_rewards
        SET previous_end_date = ?, new_end_date = ?, subscription_id = ?
        WHERE reward_cycle_id = ?
      `)
      .bind(previousEndDate, newEndDateStr, subscriptionId, rewardCycleId)
      .run();

    cyclesGranted += 1;
    latestNewEndDate = newEndDateStr;
  }

  return { granted: cyclesGranted > 0, cyclesGranted, latestNewEndDate };
}

export async function qualifyStoreReferralIfEligible(
  db: EcoDB,
  referredStoreId: string,
  reason = 'store_created_and_first_product'
): Promise<{ qualified: boolean; rewardGranted: boolean }> {
  if (!referredStoreId) return { qualified: false, rewardGranted: false };
  await ensureReferralTables(db);
  const row = (await db
    .prepare("SELECT id, referrer_store_id, status FROM store_referrals WHERE referred_store_id = ? LIMIT 1")
    .bind(referredStoreId)
    .first()) as { id: string; referrer_store_id: string; status: string } | null;

  if (!row || row.status !== 'pending') {
    return { qualified: false, rewardGranted: false };
  }

  const updateRes = await db
    .prepare(`
      UPDATE store_referrals
      SET status = 'qualified',
          qualification_reason = ?,
          qualified_at = datetime('now'),
          updated_at = datetime('now')
      WHERE id = ? AND status = 'pending'
    `)
    .bind(reason, row.id)
    .run();

  if (!Number(updateRes.meta?.changes ?? (updateRes as any).changes ?? 0)) {
    return { qualified: false, rewardGranted: false };
  }

  const reward = await evaluateAndGrantFiveFriendsReward(db, row.referrer_store_id);
  return { qualified: true, rewardGranted: reward.granted };
}

function anonymizeStoreLabel(name?: string | null): string {
  const clean = String(name || '').trim();
  if (!clean) return 'متجر مدعو';
  const chars = Array.from(clean);
  if (chars.length <= 2) return `${chars[0]}••`;
  return `${chars.slice(0, 2).join('')}•••${chars[chars.length - 1]}`;
}

export async function getStoreReferralSummary(
  db: EcoDB,
  storeId: string,
  userId: string,
  origin: string,
  lang: 'ar' | 'en' = 'ar'
) {
  await ensureReferralTables(db);
  const code = await getOrCreateStoreReferralCode(db, storeId, userId);

  const [refRows, rewardRows] = await Promise.all([
    db
      .prepare(`
        SELECT r.id, r.status, r.review_note, r.reward_cycle_id, r.qualified_at, r.created_at, s.name AS referred_store_name
        FROM store_referrals r
        LEFT JOIN stores s ON s.id = r.referred_store_id
        WHERE r.referrer_store_id = ?
        ORDER BY r.created_at DESC
        LIMIT 100
      `)
      .bind(storeId)
      .all(),
    db
      .prepare(`
        SELECT id, reward_cycle_id, cycle_number, gift_days, source, previous_end_date, new_end_date, granted_at
        FROM store_referral_rewards
        WHERE referrer_store_id = ?
        ORDER BY granted_at DESC
        LIMIT 50
      `)
      .bind(storeId)
      .all(),
  ]);

  const items = refRows.results || [];
  let totalQualified = 0;
  let unrewardedQualified = 0;
  let pendingCount = 0;
  let underReviewCount = 0;
  let rejectedCount = 0;

  for (const r of items) {
    if (r.status === 'qualified') {
      totalQualified += 1;
      if (!r.reward_cycle_id) unrewardedQualified += 1;
    } else if (r.status === 'pending') {
      pendingCount += 1;
    } else if (r.status === 'under_review') {
      underReviewCount += 1;
    } else if (r.status === 'rejected') {
      rejectedCount += 1;
    }
  }

  const inviteUrl = `${origin}/${lang}/hub/stores/?ref=${encodeURIComponent(code)}`;

  return {
    code,
    invite_url: inviteUrl,
    target: REFERRAL_TARGET_COUNT,
    gift_days: REFERRAL_GIFT_DAYS,
    current_cycle_progress: Math.min(unrewardedQualified, REFERRAL_TARGET_COUNT),
    remaining_for_next_reward: Math.max(0, REFERRAL_TARGET_COUNT - unrewardedQualified),
    counts: {
      qualified: totalQualified,
      unrewarded_qualified: unrewardedQualified,
      pending: pendingCount,
      under_review: underReviewCount,
      rejected: rejectedCount,
      total: items.length,
    },
    rewards_earned: (rewardRows.results || []).length,
    rewards: rewardRows.results || [],
    // Strictly anonymized friend entries — zero sensitive PII exposed to referrer
    referrals: items.map((r: any) => ({
      id: r.id,
      masked_label: anonymizeStoreLabel(r.referred_store_name),
      status: r.status,
      claimed: Boolean(r.reward_cycle_id),
      review_note: r.status === 'under_review' || r.status === 'rejected' ? r.review_note || null : null,
      created_at: r.created_at,
      qualified_at: r.qualified_at || null,
    })),
  };
}

export async function adminListStoreReferrals(db: EcoDB) {
  await ensureReferralTables(db);
  const [referrals, rewards] = await Promise.all([
    db
      .prepare(`
        SELECT r.id, r.referrer_store_id, r.referred_store_id, r.referral_code, r.status,
               r.qualification_reason, r.review_note, r.reward_cycle_id, r.qualified_at,
               r.reviewed_by, r.reviewed_at, r.created_at,
               rs.name AS referrer_store_name, fs.name AS referred_store_name
        FROM store_referrals r
        LEFT JOIN stores rs ON rs.id = r.referrer_store_id
        LEFT JOIN stores fs ON fs.id = r.referred_store_id
        ORDER BY CASE r.status WHEN 'under_review' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, r.created_at DESC
        LIMIT 200
      `)
      .all(),
    db
      .prepare(`
        SELECT rw.*, s.name AS referrer_store_name
        FROM store_referral_rewards rw
        LEFT JOIN stores s ON s.id = rw.referrer_store_id
        ORDER BY rw.granted_at DESC
        LIMIT 100
      `)
      .all(),
  ]);

  return {
    referrals: referrals.results || [],
    rewards: rewards.results || [],
  };
}

export async function adminReviewStoreReferral(
  db: EcoDB,
  referralId: string,
  decision: 'qualified' | 'rejected',
  note: string,
  adminId: string
) {
  await ensureReferralTables(db);
  const row = (await db
    .prepare('SELECT id, referrer_store_id, status, reward_cycle_id FROM store_referrals WHERE id = ? LIMIT 1')
    .bind(referralId)
    .first()) as { id: string; referrer_store_id: string; status: string; reward_cycle_id: string | null } | null;
  if (!row) return { ok: false, status: 404, error: 'الإحالة غير موجودة' };
  if (row.reward_cycle_id) {
    return { ok: false, status: 409, error: 'تم احتساب هذه الإحالة بالفعل ضمن مكافأة شهر مجاني ممنوحة.' };
  }

  if (decision === 'rejected') {
    await db
      .prepare(`
        UPDATE store_referrals
        SET status = 'rejected', review_note = ?, reviewed_by = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ?
      `)
      .bind(note.trim() || 'مرفوضة بعد المراجعة الإدارية', adminId, referralId)
      .run();
    return { ok: true, status: 200, referral_status: 'rejected', reward_granted: false };
  }

  await db
    .prepare(`
      UPDATE store_referrals
      SET status = 'qualified',
          qualification_reason = 'admin_approved',
          review_note = ?,
          qualified_at = COALESCE(qualified_at, datetime('now')),
          reviewed_by = ?,
          reviewed_at = datetime('now'),
          updated_at = datetime('now')
      WHERE id = ?
    `)
    .bind(note.trim() || 'معتمدة بعد المراجعة الإدارية', adminId, referralId)
    .run();

  const reward = await evaluateAndGrantFiveFriendsReward(db, row.referrer_store_id);
  return { ok: true, status: 200, referral_status: 'qualified', reward_granted: reward.granted, cycles_granted: reward.cyclesGranted };
}
