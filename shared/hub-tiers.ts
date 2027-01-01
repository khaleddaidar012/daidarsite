import type { FavoriteKey } from './hub-favorites'

// Display proposal only. Checkout and entitlements use the active Hub offer.
export const proposedTiers = [
  {
    id: 'basic', egp: 250, name: ['الأساسية', 'Basic'],
    purpose: ['للبيع وإدارة يومك', 'Daily sales and operations'],
    apps: ['d_store', 'inventory', 'cashier', 'd_flow', 'd_tools', 'd_community'],
    outcome: [
      'أضف صنف، وبيعه في المحل أو من متجرك. في نهاية اليوم راجع الكمية المتبقية وحسابات العملاء والموردين.',
      'List a product, sell it online or at the till, then check remaining stock and outstanding balances.',
    ],
  },
  {
    id: 'plus', egp: 350, name: ['المتوسطة', 'Plus'],
    purpose: ['للنشر ومتابعة العملاء', 'Publishing and customer follow-up'],
    apps: ['d_social', 'd_marketing', 'd_crm', 'd_booking', 'd_analytics', 'd_academy'],
    outcome: [
      'جهّز عرض، وانشره على كل المنصات المدعومة بعد ربطها. تابع العملاء المهتمين وشوف عدد الطلبات اللي وصلت من العرض.',
      'Create an offer and publish to all supported connected platforms. Follow up with prospects and track orders from the offer.',
    ],
  },
  {
    id: 'gold', egp: 450, name: ['الذهبية', 'Gold'],
    purpose: ['من الإعلان لحد التسليم', 'From campaign to delivery'],
    apps: ['d_inbox', 'd_ads', 'd_ship', 'd_pay', 'd_ai', 'd_partners'],
    outcome: [
      'تابع رسالة العميل من الإعلان، وراجع حالة الدفع والشحن لحد ما الطلب يوصل. استخدم المساعد الذكي لتجهيز محتوى الحملة الجاية.',
      'Follow a conversation from an ad through payment and delivery, then draft your next campaign with the AI assistant.',
    ],
  },
] as const satisfies readonly {
  id: string
  egp: number
  name: readonly [string, string]
  purpose: readonly [string, string]
  apps: readonly FavoriteKey[]
  outcome: readonly [string, string]
}[]

export function proposedApps(id: typeof proposedTiers[number]['id'], partner: boolean): FavoriteKey[] {
  const result: FavoriteKey[] = []
  for (const tier of proposedTiers) {
    for (const app of tier.apps) {
      if (app !== 'd_partners' || partner) result.push(app)
    }
    if (tier.id === id) break
  }
  return result
}
