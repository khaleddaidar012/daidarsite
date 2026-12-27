import { croPreviewEnv } from '../../../shared/cro-preview';
import {canAccessHubService} from '../../../shared/hub-service-registry'
import { accountEntitlements, ecoUser } from '../../../shared/ecosystem';
import { handleSocialRequest, type SocialActor } from '../../lib/social';
import { hash, json, sameOrigin, type Env } from '../../lib/store';

function readCookie(request: Request, name: string): string | null {
  const pair = (request.headers.get('Cookie') || '')
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

async function resolveSocialActor(request: Request, env: Env): Promise<SocialActor | null | false> {
  if (env.ECOSYSTEM_DB) {
    const eco = await ecoUser(request, env as any);
    if (eco) {
      const decision=canAccessHubService('d_social',{authenticated:true,platformAdmin:!!eco.platform_admin,entitlements:await accountEntitlements(env,eco)})
      if(!decision.allowed)return false
      return {
        id: eco.id,
        displayName: eco.name || 'عضو دعيدر',
        isAdmin: Boolean(eco.platform_admin),
      };
    }
  }

  if(env.ECOSYSTEM_DB)return null
  const token = readCookie(request, 'daidar_hub_session');
  if (token && env.DB) {
    // Legacy sessions require a current unified subscription as well.
    const row = await env.DB.prepare(
      `SELECT u.id,u.name FROM hub_sessions s JOIN hub_users u ON u.id=s.user_id
      WHERE s.token=? AND s.expires_at>? AND u.active=1 AND EXISTS(
        SELECT 1 FROM hub_subscriptions h WHERE h.user_id=u.id AND h.product_id='daidar-flow'
        AND h.status='active' AND h.starts_at<=? AND h.expires_at>? AND json_extract(h.snapshot,'$.plan')='d_hub')`
    )
      .bind(await hash(token), Date.now(),Date.now(),Date.now())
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
  if(request.method==='GET' && new URL(request.url).pathname==='/api/social/channels')return handleSocialRequest(request,env,null)
  const actor = await resolveSocialActor(request, env);
  if(actor===false)return json({error:'D Social غير متاح لهذا الحساب'},403)
  return handleSocialRequest(request, env, actor);
}
