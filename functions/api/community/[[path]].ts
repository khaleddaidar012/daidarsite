import { croPreviewEnv } from '../../../shared/cro-preview';
import { ecoUser } from '../../../shared/ecosystem';
import { handleCommunityRequest, type CommunityActor } from '../../lib/community';
import { hash, json, sameOrigin, type Env } from '../../lib/store';

function readCookie(request: Request, name: string): string | null {
  const pair = (request.headers.get('Cookie') || '')
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

async function resolveCommunityActor(request: Request, env: Env): Promise<CommunityActor | null> {
  // 1. Primary: Unified Ecosystem Session
  if (env.ECOSYSTEM_DB) {
    const eco = await ecoUser(request, env as any);
    if (eco) {
      return {
        id: eco.id,
        displayName: eco.name || 'عضو دعيدر',
        isAdmin: Boolean(eco.platform_admin),
      };
    }
  }

  // 2. Fallback: Legacy Hub Session cookie
  const token = readCookie(request, 'daidar_hub_session');
  if (token && env.DB) {
    const row = await env.DB.prepare(
      'SELECT u.id, u.name FROM hub_sessions s JOIN hub_users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ? AND u.active = 1'
    )
      .bind(await hash(token), Date.now())
      .first<{ id: string; name: string }>();
    if (row) {
      return {
        id: row.id,
        displayName: row.name || 'عضو دعيدر',
        isAdmin: false,
      };
    }
  }

  return null;
}

export async function onRequest({ request, env: bindings }: { request: Request; env: Env }) {
  const env = croPreviewEnv(bindings, new URL(request.url).origin);
  if (request.method !== 'GET' && !sameOrigin(request)) {
    return json({ error: 'طلب غير مسموح (CSRF).' }, 403);
  }
  const actor = await resolveCommunityActor(request, env);
  return handleCommunityRequest(request, env, actor);
}
