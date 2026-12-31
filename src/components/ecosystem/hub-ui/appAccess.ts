import {
  resolveSmartServiceAction,
  type HubServiceDefinition,
  type ServiceAccessDecision,
} from '../../../../shared/hub-service-registry'

export type AppState = 'open' | 'setup' | 'booking' | 'external' | 'connect' | 'soon' | 'subscribe' | 'renew' | 'select'

type Context = {
  locale: 'ar' | 'en'
  storeCount: number
  storeHref?: string
  subscribedKeys: ReadonlySet<string>
  platformAdmin: boolean
  expired: boolean
}

// Keep permission checks in the registry. This maps a decision to the next useful screen.
export function appAccess(service: HubServiceDefinition, decision: ServiceAccessDecision, ctx: Context):
  { state: AppState; href: string; connections?: string } | null {
  const { locale, storeCount } = ctx
  const base = '/' + locale + '/hub'
  const { key, availabilityStatus } = service
  const setup = decision.reason_code === 'store_required'
  if (!decision.visible && !setup) return null
  if (decision.reason_code === 'role_missing' && !(service.requiresStore && !storeCount)) return null
  if (availabilityStatus === 'coming_soon') return { state: 'soon', href: service.publicDetailsRoute(locale) }
  if (decision.reason_code === 'subscription_expired' || decision.reason_code === 'subscription_required') {
    return { state: decision.reason_code === 'subscription_expired' || ctx.expired ? 'renew' : 'subscribe', href: base + '/subscriptions' }
  }
  if (setup || (service.requiresStore && !storeCount) || (key === 'd_store' && !ctx.storeHref)) {
    return { state: 'setup', href: base + '/stores' }
  }
  if (!decision.allowed) return null
  const action = resolveSmartServiceAction(service, { ...ctx, authenticated: true }, locale)
  if (action.kind === 'create_store') return { state: 'setup', href: action.href }
  if (action.kind === 'select_store' || (storeCount > 1 && (service.requiresStore || key === 'd_booking'))) {
    return { state: 'select', href: action.href }
  }
  const href = key === 'd_store' && ctx.storeHref ? ctx.storeHref
    : key === 'd_tools' ? service.appRoute(locale) : action.href
  if (key === 'd_booking') return { state: 'booking', href }
  const social = ['d_social','d_inbox','d_ads'].includes(key)
  if (availabilityStatus === 'integration_pending') {
    return { state: 'connect', href: social ? base + '/account?tab=connections' : service.publicDetailsRoute(locale) }
  }
  // These workspaces support local tasks even before external providers are connected.
  if (service.integrationRequirements.status === 'pending_provider') {
    return { state: 'external', href, connections: social ? base + '/account?tab=connections' : undefined }
  }
  return { state: 'open', href }
}
