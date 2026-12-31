import { canAccessHubService, HUB_SERVICE_REGISTRY, type HubAccessContext, type HubServiceKey } from './hub-service-registry'

export type FavoriteSettings = {
  revision: number
  favorites: HubServiceKey[]
  eligible: HubServiceKey[]
}

export function eligibleFavorites(ctx: HubAccessContext): HubServiceKey[] {
  return HUB_SERVICE_REGISTRY.filter(def => {
    if (def.key === 'd_store' && !ctx.hasStore) return false
    if (def.availabilityStatus === 'coming_soon' || def.availabilityStatus === 'integration_pending') return false
    return canAccessHubService(def.key, ctx).allowed
  }).map(def => def.key)
}

export const defaultFavorites: HubServiceKey[] = ['d_store', 'd_flow', 'd_analytics', 'd_crm']
