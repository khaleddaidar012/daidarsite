import { CRO_PREVIEW_ORIGIN } from './cro-preview';
import { growthConsent, growthContextFromCookies } from './growth-context';

export interface MetaGrowthEnv {
  MATJARI_META_PIXEL_ID?: string;
  MATJARI_META_CAPI_TOKEN?: string;
  MATJARI_META_GRAPH_VERSION?: string;
  MATJARI_META_TEST_EVENT_CODE?: string;
  MATJARI_META_ENABLED?: string;
}

type MetaGrowthEvent = { name: string; eventId: string; pixelId: string; value?: number };
type MetaDeliveryDatabase = {
  prepare(query: string): {
    bind(...values: (string | number)[]): { first(): Promise<unknown>; run(): Promise<unknown> };
  };
};

export function metaLandingEvent(env: MetaGrowthEnv, request: Request, event: string, eventId: string) {
  const names: Record<string, string> = {
    campaign_visit:'PageView', demo_opened:'ViewContent', registration_completed:'CompleteRegistration',
    trial_published:'StartTrial', subscription_checkout_started:'InitiateCheckout',
    subscription_activated:'Subscribe', paid_purchase:'Purchase',
  };
  const name = names[event];
  const pixelId = env.MATJARI_META_PIXEL_ID;
  if (!name || env.MATJARI_META_ENABLED !== '1' || !pixelId || !/^\d{5,24}$/.test(pixelId)) return null;
  if (growthConsent(request.headers.get('Cookie') || '') !== 'marketing') return null;
  return { name, eventId, pixelId };
}

interface MetaDeliveryReceipt {
  events_received?: number;
  error?: { code?: number; error_subcode?: number };
}

export async function sendMetaGrowth(
  env: MetaGrowthEnv, request: Request,
  event: MetaGrowthEvent,
) {
  const token = env.MATJARI_META_CAPI_TOKEN;
  const version = env.MATJARI_META_GRAPH_VERSION;
  const cookie = request.headers.get('Cookie') || '';
  if (!token || !version || !/^v\d+\.\d+$/.test(version) || growthConsent(cookie) !== 'marketing') return false;
  const preview = new URL(request.url).origin === CRO_PREVIEW_ORIGIN;
  if (preview && !env.MATJARI_META_TEST_EVENT_CODE?.trim()) return false;
  const sourceOrigin = preview ? CRO_PREVIEW_ORIGIN : 'https://daidarsoluations.com';
  const context = growthContextFromCookies(cookie);
  if (!context) return false;
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(context.visitor));
    const visitorHash = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
    const response = await fetch(`https://graph.facebook.com/${version}/${event.pixelId}/events`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        data: [{
          event_name:event.name, event_id:event.eventId, event_time:Math.floor(Date.now()/1000),
          event_source_url:sourceOrigin+context.landing, action_source:'website',
          user_data:{ external_id:[visitorHash], client_user_agent:(request.headers.get('User-Agent') || '').slice(0,512) },
          ...(event.value !== undefined ? { custom_data:{value:event.value,currency:'EGP'} } : {}),
        }],
        ...(env.MATJARI_META_TEST_EVENT_CODE ? { test_event_code:env.MATJARI_META_TEST_EVENT_CODE } : {}),
      }),
      signal:AbortSignal.timeout(1800),
    });
    const receipt: MetaDeliveryReceipt | null = await response.json().catch(() => null);
    const received = Number.isInteger(receipt?.events_received) ? receipt?.events_received : null;
    const accepted = response.ok && received === 1;
    const report = {
      event: event.name,
      httpStatus: response.status,
      eventsReceived: received,
      graphCode: typeof receipt?.error?.code === 'number' ? receipt.error.code : null,
      graphSubcode: typeof receipt?.error?.error_subcode === 'number' ? receipt.error.error_subcode : null,
    };
    if (!accepted) console.warn('matjari-meta-delivery', report);
    return accepted;
  } catch (error) {
    const reason = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name) ? 'timeout' : 'request_failed';
    console.warn('matjari-meta-delivery', { event:event.name, reason });
    return false;
  }
}

export async function sendMetaGrowthOnce(
  db: MetaDeliveryDatabase, env: MetaGrowthEnv, request: Request, event: MetaGrowthEvent,
): Promise<boolean | null> {
  const now = Date.now();
  let claim: unknown;
  try {
    claim = await db.prepare(`INSERT INTO growth_meta_delivery(event_id,claimed_at)
      VALUES(?,?) ON CONFLICT(event_id) DO UPDATE SET claimed_at=excluded.claimed_at
      WHERE sent_at IS NULL AND claimed_at<? RETURNING event_id`)
      .bind(event.eventId,now,now-60_000).first();
  } catch {
    return null;
  }
  if (!claim) return null;

  const accepted = await sendMetaGrowth(env,request,event);
  if (accepted) {
    try {
      await db.prepare('UPDATE growth_meta_delivery SET sent_at=? WHERE event_id=?')
        .bind(Date.now(),event.eventId).run();
    } catch {
      // A database error after acceptance must not replace the provider receipt.
    }
  }
  return accepted;
}
