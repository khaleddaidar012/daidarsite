import { canAccessHubService, HUB_SERVICE_REGISTRY, type HubAccessContext, type HubServiceKey } from './hub-service-registry'

// Inventory and cashier inherit Flow access.
export type FavoriteKey = HubServiceKey | 'inventory' | 'cashier'

export type FavoriteSettings = {
  revision: number
  favorites: FavoriteKey[]
  eligible: FavoriteKey[]
}

export function eligibleFavorites(ctx: HubAccessContext): FavoriteKey[] {
  const eligible: FavoriteKey[] = HUB_SERVICE_REGISTRY.filter(def => {
    if (def.key === 'd_store' && !ctx.hasStore) return false
    if (def.availabilityStatus === 'coming_soon' || def.availabilityStatus === 'integration_pending') return false
    return canAccessHubService(def.key, ctx).allowed
  }).map(def => def.key)
  if (ctx.hasStore && eligible.includes('d_flow')) eligible.push('inventory', 'cashier')
  return eligible
}

export const defaultFavorites: FavoriteKey[] = ['d_store', 'd_flow', 'd_analytics', 'd_crm']
