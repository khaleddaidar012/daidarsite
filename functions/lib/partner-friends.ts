import type { Database } from './store'

export const friendSchema = [
  'CREATE INDEX IF NOT EXISTS partner_commissions_payment ON partner_commissions(payment_id)',
  `CREATE TABLE IF NOT EXISTS partner_friend_links (
  partner_id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE
)`,
  `CREATE TABLE IF NOT EXISTS partner_friend_attributions (
  friend_id TEXT PRIMARY KEY,
  inviter_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (friend_id <> inviter_id)
)`,
  `CREATE INDEX IF NOT EXISTS partner_friend_by_inviter ON partner_friend_attributions(inviter_id)`,
  `CREATE TABLE IF NOT EXISTS partner_friend_rewards (
  commission_id TEXT NOT NULL,
  payment_id TEXT NOT NULL,
  inviter_id TEXT NOT NULL,
  friend_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('credit','reversal')),
  amount_piasters INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (commission_id, kind),
  UNIQUE (payment_id, kind),
  CHECK (inviter_id <> friend_id),
  CHECK ((kind='credit' AND amount_piasters>0) OR (kind='reversal' AND amount_piasters<0))
)`,
  `CREATE INDEX IF NOT EXISTS partner_friend_rewards_owner ON partner_friend_rewards(inviter_id)`,
]

export function validFriendCode(code: string) {
  return /^PF-[0-9A-F]{24}$/.test(code)
}

export function activeInviter(db: Database, code: string) {
  return db.prepare(`SELECT i.partner_id FROM partner_friend_links i JOIN partners p ON p.id=i.partner_id
    WHERE i.code=? AND p.status='active' AND p.approval_status='approved'`).bind(code).first<{ partner_id: string }>()
}

// Part of the new profile batch. Existing accounts cannot be reassigned.
export function attributeFriend(db: Database, newId: string, code: string) {
  return db.prepare(`INSERT OR IGNORE INTO partner_friend_attributions(friend_id, inviter_id)
    SELECT f.id, p.id FROM partner_friend_links i JOIN partners p ON p.id=i.partner_id JOIN partners f ON f.id=?
    WHERE i.code=? AND p.status='active' AND p.approval_status='approved'
      AND f.approval_status='pending_verification' AND p.global_user_id<>f.global_user_id
      AND lower(trim(p.email))<>lower(trim(f.email))`).bind(newId, code)
}

// Only the newly inserted sale commission can earn a reward. A reward never earns another reward.
export function creditFriendReward(db: Database, commissionId: string) {
  return db.prepare(`INSERT OR IGNORE INTO partner_friend_rewards
    (commission_id, payment_id, inviter_id, friend_id, kind, amount_piasters)
    SELECT c.id, c.payment_id, p.id, f.id, 'credit', CAST((CAST(ROUND(c.commission_amount*100) AS INTEGER)+10)/20 AS INTEGER)
    FROM partner_commissions c JOIN partner_friend_attributions a ON a.friend_id=c.partner_id
    JOIN partners p ON p.id=a.inviter_id JOIN partners f ON f.id=a.friend_id
    WHERE c.id=? AND c.status IN ('confirmed','paid') AND c.currency='EGP'
      AND c.commission_amount>=0.10 AND c.payment_type IN ('initial','renewal')
      AND p.approval_status='approved' AND p.status='active'
      AND f.approval_status='approved' AND f.status='active'
      AND c.customer_global_user_id NOT IN (p.global_user_id, f.global_user_id)`).bind(commissionId)
}

export function reverseFriendReward(db: Database, paymentId: string) {
  return db.prepare(`INSERT OR IGNORE INTO partner_friend_rewards
    (commission_id, payment_id, inviter_id, friend_id, kind, amount_piasters)
    SELECT commission_id, payment_id, inviter_id, friend_id, 'reversal', -amount_piasters
    FROM partner_friend_rewards WHERE payment_id=? AND kind='credit'`).bind(paymentId)
}

export async function friendSummary(db: Database, partnerId: string, origin: string, locale: 'ar' | 'en') {
  let link = await db.prepare('SELECT code FROM partner_friend_links WHERE partner_id=?').bind(partnerId).first<{ code: string }>()
  if (!link) {
    const code = 'PF-' + crypto.randomUUID().replace(/-/g, '').slice(0, 24).toUpperCase()
    await db.prepare('INSERT OR IGNORE INTO partner_friend_links(partner_id,code) VALUES (?,?)').bind(partnerId, code).run()
    link = await db.prepare('SELECT code FROM partner_friend_links WHERE partner_id=?').bind(partnerId).first<{ code: string }>()
  }
  if (!link) throw new Error('Could not allocate partner invitation')
  const summary = await db.prepare(`SELECT COUNT(*) AS referred,
    COUNT(CASE WHEN f.status='active' AND f.approval_status='approved' THEN 1 END) AS approved,
    (SELECT COALESCE(SUM(amount_piasters),0) FROM partner_friend_rewards WHERE inviter_id=?) AS bonus_piasters
    FROM partner_friend_attributions a JOIN partners f ON f.id=a.friend_id WHERE a.inviter_id=?`)
    .bind(partnerId, partnerId).first<{ referred: number; approved: number; bonus_piasters: number }>()
  if (!summary) throw new Error('Could not read invitation summary')
  return { ...summary, url: origin + '/api/partners/friend/' + link.code + '?locale=' + locale }
}
