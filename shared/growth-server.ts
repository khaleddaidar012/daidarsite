import { growthContextFromCookies } from './growth-context';

type GrowthDatabase = { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };

export async function saveGrowthContext(db: GrowthDatabase, request: Request, dedupeKey: string) {
  const context = growthContextFromCookies(request.headers.get('Cookie') || '');
  if (!context) return;
  try {
    await db.prepare(
      'INSERT OR IGNORE INTO growth_event_context(dedupe_key,visitor_id,session_id,first_touch,last_touch,referrer,landing_path,device,browser) VALUES(?,?,?,?,?,?,?,?,?)',
    ).bind(dedupeKey, context.visitor, context.session, JSON.stringify(context.first), JSON.stringify(context.last), context.referrer, context.landing, context.device, context.browser).run();
  } catch {
    // Measurement cannot block authentication or commerce if a deployment lacks the migration.
  }
}

export async function recordGrowthAuth(
  db: GrowthDatabase | undefined,
  request: Request,
  event: 'auth_succeeded' | 'auth_failed' | 'registration_completed',
  details: { actor?: string; store?: string | null; attempt?: string; reason?: 'cancelled' | 'unavailable' | 'conflict' | 'failed' } = {},
) {
  if (!db) return;
  const context = growthContextFromCookies(request.headers.get('Cookie') || '');
  if (event === 'auth_failed' && !context) return;
  const subject = [details.actor, context?.session].filter(Boolean).join(':');
  const key = event + ':' + (details.attempt || subject || crypto.randomUUID()) +
    (details.reason ? ':' + details.reason : '');
  try {
    await db.prepare(`INSERT OR IGNORE INTO conversion_events(id,dedupe_key,event_name,source,actor_type,actor_id,store_id,utm_source,utm_campaign,meta_json)
      VALUES(?,?,?,'server',?,?,?,?,?,?)`).bind(
        crypto.randomUUID(), key, event, details.actor ? 'merchant' : 'visitor', details.actor || null,
        details.store || null, context?.last.utm_source || null, context?.last.utm_campaign || null,
        details.reason ? JSON.stringify({ reason: details.reason }) : null,
      ).run();
    await saveGrowthContext(db, request, key);
  } catch {}
}
