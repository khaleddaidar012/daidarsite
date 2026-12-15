import type { Database } from './store'

export async function paidStoreRevenue(db: Database, excludedIds = '') {
  // Approval creates one paid month. A manual extension must not extend receipt coverage.
  const result = await db.prepare(`
    WITH covered AS (
      SELECT p.id, CAST(ROUND(p.monthly_total * 100) AS INTEGER) AS monthly_piastres
      FROM stores s
      JOIN subscriptions b ON b.id = (
        SELECT x.id FROM subscriptions x WHERE x.store_id = s.id
        ORDER BY x.created_at DESC, x.id DESC LIMIT 1
      )
      JOIN subscription_payment_requests p ON p.id = json_extract(
        CASE WHEN json_valid(b.notes) THEN b.notes ELSE '{}' END, '$.payment_request_id'
      ) AND p.store_id = s.id
      JOIN users u ON u.id = p.user_id AND u.store_id = s.id
      WHERE s.is_active = 1 AND u.is_active = 1 AND u.role = 'merchant'
        AND b.status = 'active' AND b.price > 0
        AND date(b.start_date) <= date('now') AND date(b.end_date) > date('now')
        AND p.status = 'approved' AND p.review_token IS NOT NULL
        AND length(p.proof_base64) > 0 AND p.monthly_total > 0
        AND p.annual_total >= 0 AND ROUND(p.due_now * 100) >= ROUND((p.monthly_total + p.annual_total) * 100)
        AND date(p.reviewed_at) = date(b.start_date)
        AND date('now') < date(p.reviewed_at, '+1 month')
        AND s.id NOT IN (SELECT value FROM json_each(?))
    )
    SELECT COUNT(*) AS active_paid_stores, COALESCE(SUM(monthly_piastres), 0) AS monthly_piastres
    FROM covered
  `).bind(JSON.stringify(excludedIds.split(',').map((id) => id.trim()).filter(Boolean)))
    .first<{ active_paid_stores: number; monthly_piastres: number }>()

  if (!result) throw new Error('Could not calculate paid store revenue')
  return result
}
