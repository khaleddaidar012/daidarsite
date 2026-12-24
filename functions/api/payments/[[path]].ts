import { croPreviewEnv } from '../../../shared/cro-preview';
import { ecoUser } from '../../../shared/ecosystem';
import { handlePaymentsRequest, type PayActor } from '../../lib/payments';
import { hash, json, sameOrigin, type Env } from '../../lib/store';

function readCookie(request: Request, name: string): string | null {
  const pair = (request.headers.get('Cookie') || '')
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

async function resolvePayActor(request: Request, env: Env): Promise<PayActor | null> {
  if (env.ECOSYSTEM_DB) {
    const eco = await ecoUser(request, env as any);
    if (eco) return { id: eco.id, displayName: eco.name || 'تاجر دعيدر', isAdmin: Boolean(eco.platform_admin) };
  }
  const token = readCookie(request, 'daidar_hub_session');
  if (token && env.DB) {
    const row = await env.DB.prepare(
      'SELECT u.id, u.name FROM hub_sessions s JOIN hub_users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ? AND u.active = 1'
    )
      .bind(await hash(token), Date.now())
      .first<{ id: string; name: string }>();
    if (row) return { id: row.id, displayName: row.name || 'تاجر دعيدر', isAdmin: false };
  }
  return null;
}

export async function onRequest({ request, env: bindings }: { request: Request; env: Env }) {
  const env = croPreviewEnv(bindings, new URL(request.url).origin);
  const path = new URL(request.url).pathname;
  // Server-to-server signed webhook bypasses Origin CSRF (verified via HMAC signature)
  if (request.method !== 'GET' && !path.endsWith('/webhook') && !sameOrigin(request)) {
    return json({ error: 'طلب غير مسموح (CSRF).' }, 403);
  }
  const actor = await resolvePayActor(request, env);
  return handlePaymentsRequest(request, env, actor);
}
