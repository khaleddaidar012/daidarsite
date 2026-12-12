-- Read-only inventory for a locally restored Matjari D1 snapshot.
-- Do not run this against production from this task; it intentionally avoids
-- payment proofs, credentials, customer contact details, and destructive SQL.
WITH ranked_subscriptions AS (
  SELECT
    b.*,
    ROW_NUMBER() OVER (
      PARTITION BY b.store_id
      ORDER BY b.created_at DESC, b.id DESC
    ) AS subscription_rank
  FROM subscriptions b
)
SELECT
  s.store_id,
  st.name AS store_name,
  s.id AS subscription_id,
  s.subscription_rank = 1 AS is_current_subscription,
  s.plan_name AS recorded_plan_name,
  s.status,
  s.price AS recorded_price,
  s.start_date,
  s.end_date,
  CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.plan_id') END AS explicit_plan_id,
  CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.features') END AS recorded_features,
  CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.payment_request_id') END AS payment_request_id,
  CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.kashier_order_id') END AS kashier_order_id,
  CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.kashier_transaction_id') END AS noted_kashier_transaction_id,
  CASE
    WHEN k.id IS NOT NULL THEN 'kashier'
    WHEN er.id IS NOT NULL THEN 'employee_transfer'
    WHEN r.id IS NOT NULL THEN 'manual_transfer'
    ELSE 'unknown_or_legacy'
  END AS payment_source,
  k.transaction_id AS kashier_transaction_id,
  k.payment_method AS kashier_payment_method,
  k.amount AS kashier_amount,
  k.mode AS kashier_mode,
  k.status AS kashier_status,
  r.status AS manual_request_status,
  r.monthly_total AS manual_monthly_total,
  r.annual_total AS manual_annual_total,
  r.due_now AS manual_due_now,
  r.created_at AS manual_request_created_at,
  er.id AS employee_renewal_request_id,
  er.status AS employee_renewal_status,
  er.months AS employee_renewal_months,
  er.created_at AS employee_renewal_created_at,
  s.created_at AS subscription_record_created_at
FROM ranked_subscriptions s
LEFT JOIN stores st ON st.id = s.store_id
LEFT JOIN subscription_payment_requests r
  ON r.id = CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.payment_request_id') END
LEFT JOIN kashier_payment_sessions k
  ON k.activated_subscription_id = s.id
LEFT JOIN employee_store_renewal_requests er
  ON (er.id = CASE WHEN json_valid(s.notes) THEN json_extract(s.notes, '$.employee_renewal_request_id') END
      OR er.source_payment_request_id = r.id)
 AND er.store_id = s.store_id
ORDER BY s.store_id, s.subscription_rank;
