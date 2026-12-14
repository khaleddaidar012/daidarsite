import type { Env } from './store'

export type StoreRights = {
  store_view: number
  store_create: number
  store_renew: number
  store_toggle: number
  store_trial: number
  store_domains: number
  store_cancel: number
  store_delete: number
}

export const STORE_PERMISSION_KEYS = [
  'store_view',
  'store_create',
  'store_renew',
  'store_toggle',
  'store_trial',
  'store_domains',
  'store_cancel',
  'store_delete',
] as const

export async function ensureStorePermissions(env: Env) {
  await env.DB!.prepare(
    `CREATE TABLE IF NOT EXISTS employee_store_permissions(
      employee_id TEXT PRIMARY KEY REFERENCES employees(id),
      can_view INTEGER NOT NULL DEFAULT 0 CHECK(can_view IN(0,1)),
      can_create INTEGER NOT NULL DEFAULT 0 CHECK(can_create IN(0,1)),
      can_renew INTEGER NOT NULL DEFAULT 0 CHECK(can_renew IN(0,1) AND can_renew<=can_view),
      can_toggle INTEGER NOT NULL DEFAULT 0 CHECK(can_toggle IN(0,1) AND can_toggle<=can_view),
      can_trial INTEGER NOT NULL DEFAULT 0 CHECK(can_trial IN(0,1) AND can_trial<=can_view),
      can_domains INTEGER NOT NULL DEFAULT 0 CHECK(can_domains IN(0,1) AND can_domains<=can_view),
      can_cancel INTEGER NOT NULL DEFAULT 0 CHECK(can_cancel IN(0,1) AND can_cancel<=can_view),
      can_delete INTEGER NOT NULL DEFAULT 0 CHECK(can_delete IN(0,1) AND can_delete<=can_view)
    )`
  ).run()
}

export async function storeRights(
  env: Env,
  employee: { id: string; create_store?: number; manage_store_subscriptions?: number }
): Promise<StoreRights> {
  const legacyCreate = employee.create_store === 1 ? 1 : 0
  const legacyRenew = employee.manage_store_subscriptions === 1 ? 1 : 0
  const fallback: StoreRights = {
    store_view: legacyRenew,
    store_create: legacyCreate,
    store_renew: legacyRenew,
    store_toggle: 0,
    store_trial: 0,
    store_domains: 0,
    store_cancel: 0,
    store_delete: 0,
  }
  try {
    const row = await env.DB!.prepare(
      'SELECT can_view,can_create,can_renew,can_toggle,can_trial,can_domains,can_cancel,can_delete FROM employee_store_permissions WHERE employee_id=?'
    )
      .bind(employee.id)
      .first<{
        can_view: number
        can_create: number
        can_renew: number
        can_toggle: number
        can_trial: number
        can_domains: number
        can_cancel: number
        can_delete: number
      }>()
    if (!row) return fallback
    const canView = row.can_view === 1 ? 1 : 0
    return {
      store_view: canView,
      store_create: row.can_create === 1 ? 1 : 0,
      store_renew: canView && row.can_renew === 1 ? 1 : 0,
      store_toggle: canView && row.can_toggle === 1 ? 1 : 0,
      store_trial: canView && row.can_trial === 1 ? 1 : 0,
      store_domains: canView && row.can_domains === 1 ? 1 : 0,
      store_cancel: canView && row.can_cancel === 1 ? 1 : 0,
      store_delete: canView && row.can_delete === 1 ? 1 : 0,
    }
  } catch (error) {
    if (error instanceof Error && /no such table:.*employee_store_permissions/i.test(error.message)) {
      return fallback
    }
    throw error
  }
}
