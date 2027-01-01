import { accountEntitlements, approvedPartner, ecoUser } from '../../shared/ecosystem'
import { customerOverview } from '../../shared/ecosystem-customer'
import { defaultFavorites, eligibleFavorites, type FavoriteKey } from '../../shared/hub-favorites'
import type { UserEntitlementRecord } from '../../shared/hub-service-registry'
import { json, type Env } from './store'

type Row = { settings: string; revision: number }

export async function hubPreferences(request: Request, env: Env, legacyId?: string) {
  if (!['GET','POST'].includes(request.method)) return json({ error: 'method' }, 405)
  const db = env.DB!
  const user = env.ECOSYSTEM_DB ? await ecoUser(request, env) : null
  if (!user && !legacyId) return json({ error: 'session' }, 401)
  const owner = user ? 'eco:' + user.id : 'hub:' + legacyId
  const params = new URL(request.url).searchParams
  const workspace = params.get('workspace')
  // Never select a different account using a client-provided identifier.
  if (params.get('viewer') !== (user?.id ?? legacyId)) return json({ error: 'session' }, 403)
  let hasStore = false
  let partner = false
  const entitlements: UserEntitlementRecord[] = []
  if (user) {
    const [overview, records, approved] = await Promise.all([
      customerOverview(env,user,{accessOnly:true}), accountEntitlements(env,user), approvedPartner(env,user.id),
    ])
    if (overview.unavailable.length) return json({ error: 'unavailable' }, 503)
    partner = approved
    entitlements.push(...records)
    for (const service of overview.services) {
      if (service.system === 'store' && service.can_access && workspace === 'store:' + service.id) hasStore = true
      if (service.system === 'flow' || (service.system === 'store' && workspace === 'store:' + service.id)) {
        entitlements.push({ system:service.system, resource_id:service.id, status:service.status, starts_at:service.start, expires_at:service.end })
      }
    }
  } else {
    const rows = await db.prepare("SELECT 'flow' AS system, id AS resource_id, status, starts_at, expires_at FROM hub_subscriptions WHERE user_id=? AND product_id='daidar-flow'")
      .bind(legacyId).all<UserEntitlementRecord>()
    entitlements.push(...rows.results)
  }
  if (!hasStore && workspace !== 'personal') return json({ error: 'workspace' }, 403)
  const eligible = eligibleFavorites({ authenticated:true, platformAdmin:user?.platform_admin, hasStore, partner, entitlements })
  const read = async () => {
    const row = await db.prepare('SELECT settings, revision FROM hub_workspace_preferences WHERE owner_id=? AND workspace=?')
      .bind(owner,workspace).first<Row>()
    const saved: FavoriteKey[] = row ? JSON.parse(row.settings).favorites ?? defaultFavorites : defaultFavorites
    return { revision:row?.revision ?? 0, eligible, favorites:saved.filter(key => eligible.includes(key)) }
  }
  if (request.method === 'GET') return json(await read())

  const raw = await request.text()
  if (raw.length > 4096) return json({ error: 'size' }, 413)
  let body
  try { body = JSON.parse(raw) } catch { return json({ error: 'invalid' }, 400) }
  const { favorites, revision } = body ?? {}
  if (!Number.isSafeInteger(revision) || revision < 0 || !Array.isArray(favorites) ||
      favorites.length !== new Set(favorites).size || favorites.some(key => typeof key !== 'string')) {
    return json({ error: 'invalid' }, 400)
  }
  if (favorites.some(key => !eligible.includes(key))) return json({ error: 'ineligible' }, 403)
  // A single conditional write protects against simultaneous first saves and stale devices.
  // Patch just this field so future dashboard layout settings survive favorite edits.
  const written = revision === 0
    ? await db.prepare(`INSERT INTO hub_workspace_preferences(owner_id,workspace,settings,revision,updated_at)
        VALUES(?,?,?,1,?) ON CONFLICT(owner_id,workspace) DO NOTHING RETURNING revision`)
        .bind(owner,workspace,JSON.stringify({ favorites }),Date.now()).first<{ revision:number }>()
    : await db.prepare(`UPDATE hub_workspace_preferences
        SET settings=json_set(settings,'$.favorites',json(?)), revision=revision+1, updated_at=?
        WHERE owner_id=? AND workspace=? AND revision=? RETURNING revision`)
        .bind(JSON.stringify(favorites),Date.now(),owner,workspace,revision).first<{ revision:number }>()
  if (!written) return json(await read(),409)
  return json({ favorites, revision:written.revision, eligible })
}
