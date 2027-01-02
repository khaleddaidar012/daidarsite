import { companyName, type HubBusiness } from '../../shared/hub-business'
import { json, type Env } from './store'

type BusinessRow = { settings: string; revision: number }
const workspace = 'business'

// This record describes the signed-in owner's own business. It never grants roles or access.
async function readBusiness(env: Env, owner: string): Promise<HubBusiness> {
  const row = await env.DB!.prepare('SELECT settings,revision FROM hub_workspace_preferences WHERE owner_id=? AND workspace=?')
    .bind(owner, workspace).first<BusinessRow>()
  const data = row ? JSON.parse(row.settings) : {}
  return { companyName: companyName(data.companyName), multiBranch: data.multiBranch === true, revision: row?.revision ?? 0 }
}

export async function businessSettings(request: Request, env: Env, viewer?: string) {
  if (!viewer) return json({ error: 'session' }, 401)
  if (new URL(request.url).searchParams.get('viewer') !== viewer) return json({ error: 'session' }, 403)
  const owner = (env.ECOSYSTEM_DB ? 'eco:' : 'hub:') + viewer
  if (request.method === 'GET') return json(await readBusiness(env, owner))
  if (request.method !== 'POST') return json({ error: 'method' }, 405)
  const raw = await request.text()
  if (raw.length > 2048) return json({ error: 'size' }, 413)
  let body
  try { body = JSON.parse(raw) } catch { return json({ error: 'invalid' }, 400) }
  const name = companyName(body?.companyName)
  const { revision, multiBranch } = body ?? {}
  if (!name || typeof multiBranch !== 'boolean' || !Number.isSafeInteger(revision) || revision < 0) {
    return json({ error: 'invalid' }, 422)
  }
  const settings = JSON.stringify({ companyName: name, multiBranch })
  const written = revision === 0
    ? await env.DB!.prepare(`INSERT INTO hub_workspace_preferences(owner_id,workspace,settings,revision,updated_at)
        VALUES(?,?,?,1,?) ON CONFLICT(owner_id,workspace) DO NOTHING RETURNING revision`)
        .bind(owner,workspace,settings,Date.now()).first<{revision:number}>()
    : await env.DB!.prepare(`UPDATE hub_workspace_preferences SET settings=json_patch(settings,?),revision=revision+1,updated_at=?
        WHERE owner_id=? AND workspace=? AND revision=? RETURNING revision`)
        .bind(settings,Date.now(),owner,workspace,revision).first<{revision:number}>()
  if (!written) return json({error:'stale'},409)
  return json({companyName:name, multiBranch, revision:written.revision})
}

// Called only after successful authentication. Ordinary sign-ins must never reset a previous choice.
export async function saveBusinessAtEntry(env: Env, response: Response, system: 'hub'|'store', localId: string,
  body: Record<string,unknown>, signup = false) {
  if (!response.ok || body.link_identity === true) return response
  const name = signup ? companyName(body.companyName) : ''
  if (!name && body.multiBranch !== true) return response
  try {
    let owner = 'hub:' + localId
    if (env.ECOSYSTEM_DB) {
      const link = await env.ECOSYSTEM_DB.prepare('SELECT user_id FROM ec_links WHERE system=? AND local_id=?')
        .bind(system,localId).first<{user_id:string}>()
      if (!link) throw new Error('missing identity')
      owner = 'eco:' + link.user_id
    }
    const patch = JSON.stringify({ ...(name ? {companyName:name} : {}), ...(body.multiBranch === true ? {multiBranch:true} : {}) })
    await env.DB!.prepare(`INSERT INTO hub_workspace_preferences(owner_id,workspace,settings,revision,updated_at)
      VALUES(?,?,?,1,?) ON CONFLICT(owner_id,workspace) DO UPDATE SET
      settings=json_patch(settings,excluded.settings),revision=revision+1,updated_at=excluded.updated_at
      WHERE settings<>json_patch(settings,excluded.settings)`).bind(owner,workspace,patch,Date.now()).run()
  } catch {
    // Account creation is already committed. Keep the session and offer recovery in settings.
    response.headers.set('X-Hub-Business', 'retry')
  }
  return response
}
