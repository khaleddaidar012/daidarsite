import type { Database } from './store'
import type { PartnerJourneyPayload } from '../../shared/partners-types'

type Notice = PartnerJourneyPayload['notifications'][number]
const fields = 'id,event_type,title_ar,title_en,body_ar,body_en,is_read,created_at'
// Visits are measured per host. Never show a preview visit in the production inbox.
const owned = "partner_id=? AND (event_type!='referral_visits' OR json_extract(meta_json,'$.origin')=?)"

export async function unreadPartnerCount(db: Database, partnerId: string, origin: string) {
  const count = await db.prepare(`SELECT COUNT(*) AS n FROM partner_notifications WHERE ${owned} AND is_read=0`)
    .bind(partnerId, origin).first<{ n: number }>()
  return Number(count?.n || 0)
}

export async function partnerInbox(db: Database, partnerId: string, origin: string, read = false, offset = 0) {
  const [unread_count, rows] = await Promise.all([
    unreadPartnerCount(db, partnerId, origin),
    db.prepare(`SELECT ${fields} FROM partner_notifications WHERE ${owned} AND is_read=?
      ORDER BY created_at DESC, rowid DESC LIMIT 26 OFFSET ?`)
      .bind(partnerId, origin, Number(read), offset).all<Notice>(),
  ])
  return { notifications: rows.results.slice(0, 25), unread_count, has_more: rows.results.length > 25 }
}

export function readPartnerNotice(db: Database, partnerId: string, origin: string, id: string) {
  // Close the group. A later visit, even in the same interval, must create a fresh alert.
  return db.prepare(`UPDATE partner_notifications SET is_read=1,
    idempotency_key=CASE WHEN event_type='referral_visits' THEN NULL ELSE idempotency_key END
    WHERE id=? AND ${owned} RETURNING id`).bind(id, partnerId, origin).first()
}

export function partnerNotice(db: Database, partnerId: string, type: string, key: string,
  titleAr: string, titleEn: string, bodyAr: string, bodyEn: string) {
  return db.prepare(`INSERT OR IGNORE INTO partner_notifications
    (id,idempotency_key,partner_id,event_type,title_ar,title_en,body_ar,body_en)
    VALUES(?,?,?,?,?,?,?,?)`).bind('pn-' + crypto.randomUUID(), type + ':' + partnerId + ':' + key,
      partnerId, type, titleAr, titleEn, bodyAr, bodyEn)
}

// The payout workflow can include this statement in its transaction when a request changes state.
export function withdrawalNotice(db: Database, partnerId: string, requestId: string,
  status: 'submitted' | 'approved' | 'rejected' | 'paid' | 'cancelled') {
  const messages = {
    submitted: ['استلمنا طلب السحب وهو قيد المراجعة.', 'Your withdrawal request is under review.'],
    approved: ['تمت الموافقة على طلب السحب.', 'Your withdrawal request was approved.'],
    rejected: ['تم رفض طلب السحب.', 'Your withdrawal request was declined.'],
    paid: ['تم تحويل مبلغ طلب السحب.', 'Your withdrawal was paid.'],
    cancelled: ['تم إلغاء طلب السحب.', 'Your withdrawal request was cancelled.'],
  }
  return partnerNotice(db, partnerId, 'withdrawal', requestId + ':' + status,
    'طلب سحب الأرباح', 'Withdrawal request', messages[status][0], messages[status][1])
}

export function academyPublication(db: Database, key: string, titleAr: string, titleEn: string) {
  return db.prepare(`INSERT OR IGNORE INTO partner_notifications
    (id,idempotency_key,partner_id,event_type,title_ar,title_en,body_ar,body_en)
    SELECT 'pn-' || lower(hex(randomblob(16))), 'academy:' || id || ':' || ?, id, 'academy_published',
      'جديد في أكاديمية الشركاء', 'New in the academy', ?, ?
    FROM partners WHERE status='active' AND approval_status='approved'`).bind(key, titleAr, titleEn)
}

export function academyResult(db: Database, partnerId: string, id: string, score: number, passed: boolean) {
  return partnerNotice(db, partnerId, 'academy_result', id,
    passed ? 'اجتزت اختبار الأكاديمية' : 'نتيجة اختبار الأكاديمية',
    passed ? 'Academy test passed' : 'Academy test result',
    `نتيجتك ${score}٪. راجع تفاصيل الاختبار في الأكاديمية.`, `You scored ${score}%. Check your results in the academy.`)
}

// Run before recording the visit in the same D1 batch, so duplicate sessions do not change the count.
export function visitNotice(db: Database, partnerId: string, code: string, origin: string, session: string) {
  const key = JSON.stringify(['visits', origin, partnerId, Math.floor(Date.now() / 900000)])
  const next = "(json_extract(partner_notifications.meta_json,'$.count') + 1)"
  return db.prepare(`INSERT INTO partner_notifications
    (id,idempotency_key,partner_id,event_type,title_ar,title_en,body_ar,body_en,meta_json)
    SELECT ?, ?, id, 'referral_visits', 'زيارة جديدة لرابطك', 'New referral visit',
      'وصل زائر إلى متجري من رابط الإحالة الخاص بك.', 'Someone visited Matjari through your link.', ?
    FROM partners WHERE id=? AND referral_code=? AND status='active' AND approval_status='approved'
    AND NOT EXISTS (SELECT 1 FROM partner_referral_visits WHERE scope=? AND partner_id=? AND session_hash=?)
    ON CONFLICT(idempotency_key) DO UPDATE SET
      id=excluded.id, created_at=CURRENT_TIMESTAMP,
      title_ar='زيارات جديدة لرابطك', title_en='New referral visits',
      body_ar='عدد الزيارات الجديدة من رابطك خلال ربع ساعة ' || ${next} || '.',
      body_en=${next} || ' new visits through your link in this 15-minute period.',
      meta_json=json_set(partner_notifications.meta_json,'$.count',${next})`)
    .bind('pn-' + crypto.randomUUID(), key, JSON.stringify({origin, count: 1}), partnerId, code, origin, partnerId, session)
}

export function commissionNotices(db: Database, commissionId: string, reversed: boolean) {
  const type = reversed ? 'commission_reversed' : 'commission_confirmed'
  return [
    db.prepare(`INSERT OR IGNORE INTO partner_notifications
      (id,idempotency_key,partner_id,event_type,title_ar,title_en,body_ar,body_en)
      SELECT ?, ? || id, partner_id, ?, ?, ?, ? || printf('%.2f',commission_amount) || ' ' || currency,
        ? || printf('%.2f',commission_amount) || ' ' || currency
      FROM partner_commissions WHERE id=?`)
      .bind('pn-' + crypto.randomUUID(), type + ':', type,
        reversed ? 'إلغاء عمولة' : 'اعتماد عمولة', reversed ? 'Commission reversed' : 'Commission confirmed',
        reversed ? 'تم عكس عمولة بقيمة ' : 'تم اعتماد عمولة بقيمة ',
        reversed ? 'Commission reversed for ' : 'Commission confirmed for ', commissionId),
    db.prepare(`INSERT OR IGNORE INTO partner_notifications
      (id,idempotency_key,partner_id,event_type,title_ar,title_en,body_ar,body_en)
      SELECT ?, 'bonus:' || kind || ':' || commission_id, inviter_id, 'friend_reward', ?, ?,
        printf('%.2f',abs(amount_piasters)/100.0) || ' ج.م', printf('%.2f',abs(amount_piasters)/100.0) || ' EGP'
      FROM partner_friend_rewards WHERE commission_id=? AND kind=?`)
      .bind('pn-' + crypto.randomUUID(), reversed ? 'إلغاء مكافأة دعوة صديق' : 'مكافأة دعوة صديق',
        reversed ? 'Friend bonus reversed' : 'Friend bonus earned', commissionId, reversed ? 'reversal' : 'credit'),
  ]
}
