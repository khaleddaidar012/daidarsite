export const hubSections = ['services','dashboard','my-services','subscriptions','account','stores','systems','other-services','login','admin'] as const;
export const hubAdminSubroutes = ['customers','stores','domains','systems','releases','licenses','services','subscriptions','payments','requests','pricing','settings','audit-logs','analytics'] as const;
export type HubSection = typeof hubSections[number] | 'home';
export type HubAdminSubroute = typeof hubAdminSubroutes[number];
export function safeHubReturn(value: unknown, locale='ar') {
  if(typeof value!=='string'||value.includes('\\')||value.includes('%')||value.includes('#'))return null;
  const allowed = new Set([
    ...['ar','en'].flatMap(lang=>['',...hubSections].map(section=>`/${lang}/hub${section?'/'+section:''}`)),
    ...['ar','en'].flatMap(lang=>hubAdminSubroutes.map(sub=>`/${lang}/hub/admin/${sub}`)),
    ...['ar','en'].flatMap(lang=>[
      `/${lang}/hub/stores/?view=store_owner&tab=subscription`,
      `/${lang}/hub/stores?view=store_owner&tab=subscription`,
      `/${lang}/hub/stores/?view=store_owner&onboarding=1`,
      `/${lang}/hub/stores?view=store_owner&onboarding=1`,
      `/${lang}/hub/stores/?view=store_owner`,
      `/${lang}/hub/stores?view=store_owner`,
    ]),
  ]);
  return allowed.has(value)?value:null;
}

export function storeOwnerLoginUrl(locale='ar'){const lang=locale==='en'?'en':'ar';return '/'+lang+'/hub/login?'+new URLSearchParams({return_to:'/'+lang+'/hub/stores?view=store_owner'}).toString()}
