import { getStorePlan } from './subscription-plans';
import { isPaidStoreSubscription, isTrialStoreSubscription, parseSubscriptionNotes, parseSubscriptionTimestamp } from './store-status';

const eligible = "is_internal=0 AND (is_demo=0 OR event_name='demo_opened')";
const ratio = (num: number, den: number | null | undefined) => den && den > 0 ? Math.round(num / den * 10000) / 100 : null;
const cost = (spend: number | null, count: number) => spend == null || !count ? null : Math.round(spend / count) / 100;

export async function growthReport(db: any, cutoff: string, includeTest: boolean) {
  const filter = eligible + (includeTest ? '' : ' AND is_test=0');
  const period = `datetime(created_at) >= datetime(${cutoff}) AND datetime(created_at) <= datetime('now')`;
  const cte = `WITH scoped AS (SELECT * FROM conversion_events WHERE ${period} AND ${filter}),
    facts AS (
      SELECT e.*, COALESCE(x.visitor_id, origin.visitor_id) visitor_id, x.session_id,
        COALESCE(x.last_touch,origin.last_touch) touch, x.device, x.browser
      FROM scoped e
      LEFT JOIN growth_event_context x ON x.dedupe_key=e.dedupe_key
      LEFT JOIN growth_event_context origin ON origin.dedupe_key='store_created:'||e.store_id
    )`;
  const totals = await db.prepare(cte + ` SELECT COUNT(*) events, COUNT(DISTINCT CASE WHEN event_name='campaign_visit' THEN visitor_id END) visitors,
    COUNT(DISTINCT CASE WHEN event_name='campaign_visit' THEN session_id END) sessions,
    SUM(CASE WHEN event_name='campaign_visit' THEN 1 ELSE 0 END) visits FROM facts`).first();
  const groups = await db.prepare(cte + `, touches AS (
      SELECT *, COALESCE(json_extract(touch,'$.utm_source'),utm_source,'direct') campaign_source,
        COALESCE(json_extract(touch,'$.utm_campaign'),utm_campaign,json_extract(touch,'$.campaign_id'),'none') campaign_name FROM facts
    ), campaign_keys AS (
      SELECT campaign_source source,campaign_name campaign FROM touches
      UNION SELECT source,campaign FROM growth_campaign_spend WHERE day >= date(${cutoff})
    )
    SELECT k.source,k.campaign,
      COUNT(DISTINCT CASE WHEN t.event_name='campaign_visit' THEN visitor_id END) visitors,
      SUM(CASE WHEN t.event_name='campaign_visit' THEN 1 ELSE 0 END) visits,
      COUNT(DISTINCT CASE WHEN t.event_name='start_clicked' THEN visitor_id END) starts,
      COUNT(DISTINCT CASE WHEN t.event_name='registration_completed' THEN t.dedupe_key END) registrations,
      COUNT(DISTINCT CASE WHEN t.event_name='auth_succeeded' THEN actor_id END) signins,
      COUNT(DISTINCT CASE WHEN t.event_name='store_created' THEN store_id END) stores,
      COUNT(DISTINCT CASE WHEN t.event_name='first_product_added' THEN store_id END) products,
      COUNT(DISTINCT CASE WHEN t.event_name='trial_published' THEN store_id END) trials,
      COUNT(DISTINCT CASE WHEN t.event_name='store_published' THEN store_id END) published,
      COUNT(DISTINCT CASE WHEN t.event_name='paid_activated' THEN store_id END) paid,
      SUM(CASE WHEN t.event_name IN ('paid_activated','subscription_renewed') AND json_valid(t.meta_json) THEN json_extract(t.meta_json,'$.value_egp') END) revenue,
      (SELECT SUM(spend_piasters) FROM growth_campaign_spend WHERE source=k.source AND campaign=k.campaign AND day>=date(${cutoff})) spend
    FROM campaign_keys k LEFT JOIN touches t ON t.campaign_source=k.source AND t.campaign_name=k.campaign
    GROUP BY k.source,k.campaign ORDER BY visitors DESC, visits DESC LIMIT 50`).all();
  const journey = await db.prepare(cte + `, landing AS (
      SELECT visitor_id,MIN(created_at) land FROM facts WHERE visitor_id IS NOT NULL AND event_name='campaign_visit' GROUP BY visitor_id
    ), started AS (
      SELECT l.*, (SELECT MIN(created_at) FROM facts f WHERE f.visitor_id=l.visitor_id AND f.event_name='start_clicked' AND f.created_at>=l.land) started FROM landing l
    ), created AS (
      SELECT s.*, (SELECT MIN(created_at) FROM facts f WHERE f.visitor_id=s.visitor_id AND f.event_name='store_created' AND f.created_at>=s.started) created FROM started s
    ), trial AS (
      SELECT c.*, (SELECT MIN(created_at) FROM facts f WHERE f.visitor_id=c.visitor_id AND f.event_name='trial_published' AND f.created_at>=c.created) trial FROM created c
    )
    SELECT COUNT(*) landing,COUNT(started) started,COUNT(created) created,COUNT(trial) trial,
      AVG(CASE WHEN created IS NOT NULL THEN (julianday(created)-julianday(started))*1440 END) create_minutes FROM trial`).first();
  const devices = await db.prepare(cte + ` SELECT device,browser,
    COUNT(DISTINCT CASE WHEN event_name='campaign_visit' THEN visitor_id END) visitors,
    COUNT(DISTINCT CASE WHEN event_name='auth_succeeded' THEN actor_id END) signed_in
    FROM facts WHERE device IS NOT NULL GROUP BY device,browser ORDER BY visitors DESC LIMIT 20`).all();
  const failures = await db.prepare(cte + ` SELECT json_extract(meta_json,'$.reason') reason, COUNT(*) count
    FROM facts WHERE event_name='auth_failed' AND json_valid(meta_json) GROUP BY reason`).all();
  const inventory = await db.prepare(` SELECT b.*,s.id AS sid,s.name AS store_name,s.is_active,
    EXISTS(SELECT 1 FROM products p WHERE p.store_id=s.id) has_product,
    EXISTS(SELECT 1 FROM conversion_events c WHERE c.store_id=s.id AND c.event_name='share_used' AND c.is_test=0 AND c.is_internal=0) shared,
    EXISTS(SELECT 1 FROM orders o WHERE o.store_id=s.id) ordered,
    EXISTS(SELECT 1 FROM conversion_events c WHERE c.store_id=s.id AND c.event_name='subscription_renewed' AND c.is_test=0) renewed,
    (SELECT MIN(t.start_date) FROM subscriptions t WHERE t.store_id=s.id AND (t.status='trial' OR (json_valid(t.notes) AND json_extract(t.notes,'$.is_trial')=1))) trial_origin,
    (SELECT MIN(t.end_date) FROM subscriptions t WHERE t.store_id=s.id AND (t.status='trial' OR (json_valid(t.notes) AND json_extract(t.notes,'$.is_trial')=1))) trial_end
    FROM stores s LEFT JOIN subscriptions b ON b.id=(SELECT z.id FROM subscriptions z WHERE z.store_id=s.id ORDER BY CASE WHEN datetime(z.start_date)<=datetime('now') AND datetime(z.end_date)>datetime('now') THEN 0 ELSE 1 END,z.created_at DESC,z.rowid DESC LIMIT 1)
    WHERE NOT EXISTS(SELECT 1 FROM deleted_stores d WHERE d.store_id=s.id AND d.restored_at IS NULL)
      AND NOT EXISTS(SELECT 1 FROM users u WHERE u.store_id=s.id AND u.is_active=0)
    LIMIT 10001`).all();
  const rows = inventory.results || [];
  const cohorts = new Map<string, any>();
  const now = Date.now();
  let paidActive = 0, activeStores = 0, mrr = 0;
  const followup: { store: string; name: string; state: string; trial_end: string | null }[] = [];
  for (const row of rows) {
    const active = row.is_active === 1 && parseSubscriptionTimestamp(row.start_date) <= now && parseSubscriptionTimestamp(row.end_date) > now && ['active','trial'].includes(row.status);
    const paid = isPaidStoreSubscription(row);
    if (active) activeStores++;
    if (active && paid) {
      const notes = parseSubscriptionNotes(row.notes);
      if (notes.kashier_mode !== 'test') {
        paidActive++;
        const plan = getStorePlan(notes.plan_id);
        const months = Number(notes.months || notes.renewal_months) || 1;
        mrr += plan?.monthlyPrice ?? Math.max(0, (Number(row.price) - (Number(notes.annual_domain_fee) || 0)) / months);
      }
    }
    if (!row.trial_origin) continue;
    const month = row.trial_origin.slice(0, 7);
    const group = cohorts.get(month) || { month, trials:0, no_products:0, unpublished:0, unshared:0, ordered:0, ending_soon:0, converted:0, renewed:0, ended:0, ended_unconverted:0 };
    const trialEnd = isTrialStoreSubscription(row) ? row.end_date : row.trial_end;
    const end = parseSubscriptionTimestamp(trialEnd);
    group.trials++;
    group.no_products += Number(!row.has_product);
    group.unpublished += Number(row.is_active !== 1);
    group.unshared += Number(!row.shared);
    group.ordered += Number(Boolean(row.ordered));
    group.ending_soon += Number(!paid && end > now && end - now <= 3*86400000);
    group.converted += Number(paid);
    group.renewed += Number(Boolean(row.renewed));
    group.ended += Number(end <= now);
    group.ended_unconverted += Number(!paid && end <= now);
    cohorts.set(month, group);
    if (!paid && (end <= now || end-now <= 3*86400000 || !row.has_product || !row.shared)) {
      followup.push({ store:row.sid,name:row.store_name,trial_end:trialEnd,
        state:end <= now ? 'expired' : end-now <= 3*86400000 ? 'ending' : !row.has_product ? 'missing_products' : 'unshared' });
    }
  }
  return {
    totals: { ...totals, mrr_egp:rows.length > 10000 ? null : mrr, active_stores:rows.length > 10000 ? null : activeStores, active_paid:rows.length > 10000 ? null : paidActive },
    journey: { ...journey, start_rate:ratio(journey.started,journey.landing), create_rate:ratio(journey.created,journey.started), trial_rate:ratio(journey.trial,journey.created) },
    campaigns: (groups.results || []).map((g:any) => ({
      ...g, cost_per_visit:cost(g.spend,g.visits), cost_per_registration:cost(g.spend,g.registrations),
      cost_per_trial:cost(g.spend,g.trials), cost_per_published:cost(g.spend,g.published), cac:cost(g.spend,g.paid),
      roas:g.revenue != null && g.spend > 0 ? Math.round(g.revenue * 10000 / g.spend) / 100 : null,
    })),
    devices:devices.results || [], failures:failures.results || [],
    followup:followup.sort((a,b) => (a.trial_end || '').localeCompare(b.trial_end || '')).slice(0, 50),
    cohorts:rows.length > 10000 ? [] : [...cohorts.values()].sort((a,b) => b.month.localeCompare(a.month)).slice(0, 18),
  };
}
