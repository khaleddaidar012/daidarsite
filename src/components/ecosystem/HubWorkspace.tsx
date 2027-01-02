'use client';

import { BusinessSettings } from './BusinessSettings'
import dynamic from 'next/dynamic'
import { CustomerShell } from './hub-ui/CustomerShell'
import {useHubNavigation} from './useHubNavigation'
import type {DaidarAppShellProps} from '../../../shared/DaidarAppShell'
import WebPOS from '../hub/WebPOS'
import { PlanComparison } from './hub-ui/PlanComparison'
import Membership from '../hub/Membership'
import { appAccess } from './hub-ui/appAccess'
import { useFavorites } from './hub-ui/useFavorites'
import { AppFolders } from './hub-ui/AppFolders'
import { Overview } from './hub-ui/Overview'
import { Welcome, membershipSummary } from './hub-ui/Welcome'
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  CheckCircle2,
  Compass,
  CreditCard,
  GraduationCap,
  HelpCircle,
  Home,
  LogOut,
  Bell,
  Link2,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import { type HubSection } from '../../../shared/hub-navigation';
import { getHubServiceBySlug,canAccessHubService,subscribedHubKeys,HUB_SERVICE_REGISTRY,resolveSmartServiceAction } from '../../../shared/hub-service-registry';
import {
  type AppShellNotification,
  type AppShellNavGroup,
} from '../../../shared/DaidarAppShell';
import {
  ErrorStateCard,
  PageSectionHeader,
  WorkspaceSkeleton,
} from '../../../shared/DaidarPrimitives';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useHubAuth } from '@/components/providers/HubAuthProvider';
import { EntryLoading, HubEntry, PublicHub } from './HubEntry';
import { afterEntry } from './hubEntryRouting';
import { ResumeSetup } from './HubSetup';
import { safeHubReturn } from '../../../shared/hub-navigation';
import SystemManagementService from '@/components/hub/SystemManagementService';
import UnifiedAdmin from './UnifiedAdmin';
import { AdminV2App } from '@/components/admin-v2/AdminV2App';
import { PartnersPortal } from '@/components/partners/PartnersPortal';
import EcosystemPanel from '../../../shared/EcosystemPanel';
import FloatingWhatsAppButton from '../../../shared/FloatingWhatsAppButton';
import { buildDaidarSupportWhatsAppUrl } from '../../../shared/whatsapp';
import { HubGuestHome } from './HubGuestHome';
import { HubAuthHome } from './HubAuthHome';
import { HubServicesCatalog } from './HubServicesCatalog';
import { customerAppIcon } from './hub-ui/HubControls';
import { ConnectedAccounts } from './ConnectedAccounts';
import { HubMyServices } from './HubMyServices';
import { HubSystemsLanding } from './HubSystemsLanding';
import { HubServiceModulePage } from './HubServiceModulePage';
import { HubCommunityWorkspace } from './HubCommunityWorkspace';
import { HubSocialWorkspace } from './HubSocialWorkspace';
import { HubAdsWorkspace } from './HubAdsWorkspace';
import { HubAcademyWorkspace } from './HubAcademyWorkspace';
import { HubInboxWorkspace } from './HubInboxWorkspace';
import { HubShippingWorkspace } from './HubShippingWorkspace';
import { HubPaymentsWorkspace } from './HubPaymentsWorkspace';
import { HubAiWorkspace } from './HubAiWorkspace';

const StorePanel=dynamic(()=>import('./StorePanel'),{ssr:false,loading:()=> <div role="status" className="h-1 animate-pulse bg-cyan-500"/>})
const LABELS: Record<string, [string, string]> = {
  free: ['مجاني', 'Free'],
  basic: ['الأساسية', 'Basic'],
  silver: ['الفضية', 'Silver'],
  gold: ['الذهبية', 'Gold'],
  active: ['نشط', 'Active'],
  trial: ['تجريبي', 'Trial'],
  pending: ['قيد المراجعة', 'Pending'],
  awaiting_activation: ['بانتظار التفعيل', 'Awaiting activation'],
  awaiting_transfer: ['بانتظار التحويل', 'Awaiting transfer'],
  under_review: ['قيد المراجعة', 'Under review'],
  needs_info: ['مطلوب معلومات', 'Information required'],
  approved: ['تمت الموافقة', 'Approved'],
  rejected: ['مرفوض', 'Rejected'],
  expired: ['منتهي', 'Expired'],
  cancelled: ['ملغي', 'Cancelled'],
  suspended: ['موقوف', 'Suspended'],
  monthly: ['شهري', 'Monthly'],
  yearly: ['سنوي', 'Yearly'],
};

const DEDICATED_EXISTING_SECTIONS = new Set<string>([
  'home',
  'services',
  'dashboard',
  'my-services',
  'subscriptions',
  'partners',
  'account',
  'stores',
  'systems',
  'other-services',
  'login',
  'admin',
  'community',
  'social',
  'ads',
  'academy',
  'inbox',
  'shipping',
  'payments',
  'ai',
]);

export default function HubWorkspace(props: Parameters<typeof Workspace>[0]) {
  const { account } = useHubAuth()
  // No cached store callbacks, visited views or search terms may survive an identity change.
  const store = account?.services.find(service => service.system === 'store' && service.can_access)
  return <Workspace key={JSON.stringify([account?.user.id, store?.id, account?.user.partner, account?.user.platform_admin])} {...props}/>
}

function Workspace({
  locale,
  section:initialSection = 'home',
  adminTab,
}: {
  locale: 'ar' | 'en';
  section?: HubSection;
  adminTab?: string;
}) {
  const router = useRouter();
  const ar = locale === 'ar';
  const text = (a: string, b: string) => (ar ? a : b);
  const href = (s: HubSection) => `/${locale}/hub${s === 'home' ? '' : '/' + s}`;
  const { theme, toggleTheme } = useTheme();

  // Single persistent 3-state Auth Source of Truth (survives navigation with ZERO refetches!)
  const {
    status: authStatus, state, expired,
    account,
    config,
    error,
    setError,
    refreshSession,
    logout: authLogout,
  } = useHubAuth();

  const [appFilter, setAppFilter] = useState<string | null>(null)
  const [hubSearch, setHubSearch] = useState('');
  const [flowApproval, setFlowApproval] = useState(false);
  const [requestNotice, setRequestNotice] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);
  const [consultationKey, setConsultationKey] = useState('');

  const storeOrigin = config?.store || 'https://daidarsoluations.com';
  const storeAppUrl = new URL(`/${locale}/hub/stores/`, storeOrigin).toString();

  const setup = state === 'ONBOARDING_REQUIRED' || state === 'ONBOARDING_IN_PROGRESS';
  const owned=account?.services.find(s=>s.system==='store'&&s.can_access)
  const nextExpiry = account?.entitlements?.map(item=>item.expires_at)
    .filter((end): end is number => !!end && end > Date.now()).sort((a,b)=>a-b)[0]
  const pins = useFavorites(account?.user.id, owned?.id, nextExpiry)
  const nav=useHubNavigation(locale,initialSection,!!account&&!setup&&!['admin','login'].includes(initialSection),!!owned)
  const partner=account?.user.partner===true
  const applying=typeof window!=='undefined' && new URLSearchParams(window.location.search).get('apply')==='1'
  const section=nav.section==='partners' && account && !partner && !applying ? 'services' : nav.section
  useEffect(() => { setHubSearch('') }, [section])
  const inStore=section==='stores'&&!!owned
  const [storeShell,publish]=useState<DaidarAppShellProps>()
  const [visited,setVisited]=useState({store:false,flow:false})
  useEffect(()=>{
    if(inStore||section==='systems')setVisited(v=>({store:v.store||inStore,flow:v.flow||section==='systems'}))
  },[inStore,section])
  useEffect(()=>{if(!owned)return;const id=setTimeout(()=>void import('./StorePanel').catch(()=>{}),600);return ()=>clearTimeout(id)},[owned?.id])
  const publicPage = ['home','services','systems','other-services','tools'].includes(section);
  const ready = state !== 'AUTH_LOADING';
  const query = new URLSearchParams(ready ? window.location.search : '');
  const needsLogin = state === 'GUEST' && section !== 'login' && (!publicPage || query.has('flow_code'));
  const passwordReset = query.has('token');
  const returnAfterLogin = ready && account && !setup && !passwordReset && !query.has('ecosystem_link') &&
    (section === 'login' || (section === 'home' && (query.has('return_to') || query.has('ecosystem_resume'))));
  const redirectReset = section !== 'login' && passwordReset;
  const destination = ready ? safeHubReturn(location.pathname + location.search) || safeHubReturn(location.pathname) : null;

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setFlowApproval(q.has('flow_code'));
    if (!ready || error) return;
    if (redirectReset) router.replace('/'+locale+'/hub/login'+location.search);
    else if (needsLogin) {
      const params = new URLSearchParams({return_to:destination || '/'+locale+'/hub'});
      if (expired) params.set('expired','1');
      router.replace('/'+locale+'/hub/login?'+params);
    } else if (returnAfterLogin) {
      const url = afterEntry(locale);
      if (section === 'home' || url.startsWith('/api/') || url.includes('/hub/stores') || url.includes('/tools')) location.replace(url);
      else router.replace(url);
    }
  }, [ready, error, redirectReset, needsLogin, destination, expired, locale, router, returnAfterLogin, section]);

  async function saveRequest(body: unknown) {
    const r = await fetch('/api/ecosystem/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error);
    setRequestNotice(text('تم حفظ طلبك للمتابعة برقم: ', 'Your request was saved with ID: ') + d.number);
  }

  const adminHref = adminTab && adminTab !== 'overview' ? `/${locale}/hub/admin/${adminTab}` : href('admin');
  const loginHref = (destination: HubSection) =>
    href('login') + '?return_to=' + encodeURIComponent(destination === 'admin' ? adminHref : href(destination));
  const storeLogin = account && config ? '/api/store/ecosystem/login?via=hub&locale=' + locale : href('stores') + '?view=landing';
  const storeAccess = owned ? href("dashboard")+"?workspace=store" : storeLogin;
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const formatStatus = (status: string) => LABELS[status]?.[ar ? 0 : 1] || text('قيد المتابعة', 'In review');
  const formatPlan = (plan: string) => LABELS[plan]?.[ar ? 0 : 1] || plan;
  const formatDate = (value: number | null) =>
    value ? new Date(value).toLocaleDateString(ar ? 'ar-EG' : 'en-US', { timeZone: 'Africa/Cairo' }) : '—';

  const isAuthLoading = authStatus === 'loading';
  const isAuthenticated = authStatus === 'authenticated' && Boolean(account);

  // Fullscreen Super Admin app when platform admin is verified
  if (!setup && !redirectReset && section === 'admin' && isAuthenticated && account?.user.platform_admin) {
    return <AdminV2App locale={locale} account={account} initialTab={adminTab} />;
  }

  if (isAuthLoading) return <EntryLoading locale={locale}/>;
  if (error && !account) return <HubEntry locale={locale} unavailable/>;
  if (needsLogin || redirectReset || returnAfterLogin) return <EntryLoading locale={locale}/>;
  if (section === 'login' && (!setup || passwordReset || query.has('ecosystem_link'))) return <HubEntry locale={locale}/>;
  if (setup) return <HubEntry locale={locale} setup/>;

  // Resolve independent service definition if this route is a dedicated service slug
  const activeServiceDef = !DEDICATED_EXISTING_SECTIONS.has(section)
    ? getHubServiceBySlug(section)
    : null;

  const userStoreCount = (account?.services || []).filter(
    (s) => s.system === 'store' && ['active', 'trial'].includes(s.status)
  ).length;
  const accessContext = {
    nowMs: Date.now(),
    partner,authenticated:isAuthenticated,platformAdmin:!!account?.user.platform_admin,hasStore:userStoreCount>0,
    entitlements:[...(account?.entitlements||[]),...(account?.services||[]).filter(s=>['store','flow'].includes(s.system)).map(s=>({system:s.system,resource_id:s.id,status:s.status,starts_at:s.start,expires_at:s.end}))]
  }
  const subscribedKeys = subscribedHubKeys(accessContext)
  const included = new Set(subscribedKeys)
  const membership = account && membershipSummary(account, Date.now())
  const linked=(account?.services || []).map(service =>
    membership?.status === 'active' && service.status === 'expired' && ['store','flow'].includes(service.system)
      ? { ...service, coveredByHub: true } : service)
  const modules=HUB_SERVICE_REGISTRY.filter(s=>included.has(s.key) &&
    !linked.some(row=>('d_'+row.system)===s.key && ['active','trial'].includes(row.status)))
    .map(def=>{
      const action=resolveSmartServiceAction(def,{authenticated:true,storeCount:userStoreCount,subscribedKeys:included},locale)
      return {system:def.key,id:def.key,title:text(def.labelAr,def.labelEn),status:'active',plan:'',start:null,end:null,
        can_access:action.kind!=='create_store',module:{def,action}}
    })
  const displayedServices=[...linked,...modules]
  const activeServiceCount=displayedServices.length
  const hubSectionMeta: Record<string, { ar: string; en: string; subAr: string; subEn: string }> = {
    home: {
      ar: isAuthenticated && account ? `مرحبًا، ${account.user.name}` : 'دعيدر هب',
      en: isAuthenticated && account ? `Welcome, ${account.user.name}` : 'Daidar Hub',
      subAr:
        isAuthenticated && account
          ? activeServiceCount ? `لديك ${activeServiceCount} خدمة مرتبطة بحسابك` : 'اختار أول خدمة تناسب نشاطك'
          : 'منظومة الأعمال والتجارة الإلكترونية الموحدة',
      subEn:
        isAuthenticated && account
          ? activeServiceCount ? `${activeServiceCount} service(s) linked to your account` : 'Choose your first service'
          : 'Unified business & e-commerce ecosystem',
    },
    dashboard: {
      ar: 'خدماتي',
      en: 'My Services',
      subAr: 'متاجرك وأنظمتك واشتراكاتك الفعلية',
      subEn: 'Your active stores, systems, and subscriptions',
    },
    'my-services': {
      ar: 'خدماتي',
      en: 'My Services',
      subAr: 'متاجرك وأنظمتك واشتراكاتك الفعلية',
      subEn: 'Your active stores, systems, and subscriptions',
    },
    services: {
      ar: 'استكشف الخدمات',
      en: 'Explore Services',
      subAr: 'دليل وحدات منظومة دعيدر الـ 16',
      subEn: 'Directory of all 16 Daidar Ecosystem modules',
    },
    subscriptions: {
      ar: 'الاشتراكات والطلبات',
      en: 'Subscriptions & Requests',
      subAr: 'الباقات، التواريخ، وسجل الطلبات',
      subEn: 'Plans, renewal dates, and request history',
    },
    partners: {
      ar: 'شركاء دعيدر',
      en: 'Daidar Partners',
      subAr: 'برنامج الشركاء والمستويات والأكاديمية',
      subEn: 'Partner tiers, commissions, and Academy',
    },
    account: {
      ar: 'الإعدادات والحساب',
      en: 'Account Settings',
      subAr: 'بيانات حسابك وربط الخدمات',
      subEn: 'Your profile and linked services',
    },
    stores: {
      ar: 'متجري · D Store',
      en: 'Matjari · D Store',
      subAr: 'منصة المتاجر الإلكترونية بدون عمولة',
      subEn: 'Zero-commission e-commerce platform',
    },
    systems: {
      ar: 'الحسابات',
      en: 'Accounts',
      subAr: 'أنظمة المبيعات والمخزون والفواتير',
      subEn: 'POS, inventory, and invoicing systems',
    },
    'other-services': {
      ar: 'مركز المساعدة والخدمات المخصصة',
      en: 'Help & Custom Services',
      subAr: 'الدعم الفني والاستشارات البرمجية',
      subEn: 'Technical support and custom software requests',
    },
    community: {
      ar: 'مجتمع دعيدر للتجار',
      en: 'Daidar Community',
      subAr: 'الأسئلة، النقاشات، وتصويت اقتراحات المزايا',
      subEn: 'Merchant Q&A, discussions & feature voting',
    },
    social: {
      ar: 'النشر المتزامن (D Social)',
      en: 'D Social Publishing',
      subAr: 'محرر موحّد ومعاينة حية لفيسبوك وإنستجرام وتقويم المحتوى',
      subEn: 'Unified post composer, channel previews & content calendar',
    },
    ads: {
      ar: 'الإعلانات (D Ads)',
      en: 'D Ads Campaigns',
      subAr: 'معالج مسودات الحملات الإعلانية وضوابط الميزانية وسقف الإنفاق',
      subEn: 'Guided ad drafts with spend caps and financial safety checks',
    },
    academy: {
      ar: 'أكاديمية التجار (D Academy)',
      en: 'D Academy',
      subAr: 'مسارات عملية لتشغيل متجري ودعيدر فلو وتنمية المبيعات',
      subEn: 'Practical tracks to run Matjari & D Flow and grow sales',
    },
    inbox: {
      ar: 'صندوق المحادثات الموحد (D Inbox)',
      en: 'D Inbox',
      subAr: 'محادثات المتجر الداخلية، الردود السريعة، وتكامل قنوات التواصل',
      subEn: 'Store messaging, quick replies & multi-channel adapters',
    },
    shipping: {
      ar: 'الشحن والتوصيل (D Ship)',
      en: 'D Ship',
      subAr: 'مناطق وأسعار الشحن وCOD وإدارة الشحنات والمرتجعات',
      subEn: 'Shipping zones, weight/COD quotes & shipment lifecycle',
    },
    payments: {
      ar: 'المدفوعات (D Pay)',
      en: 'D Pay',
      subAr: 'وسائل تحصيل عملاء المتجر، التسويات، والاسترداد منفصلًا عن دعيدر',
      subEn: 'Merchant customer payment methods, settlements & refunds',
    },
    ai: {
      ar: 'المساعد الذكي (D AI)',
      en: 'D AI Assistant',
      subAr: 'مسودات الأوصاف وSEO بإشراف بشري وتنقية PII وحدود استهلاك واضحة',
      subEn: 'Human-reviewed copy & SEO drafts with PII redaction and quotas',
    },
  };

  const activeMeta = activeServiceDef
    ? {
        ar: activeServiceDef.labelAr,
        en: activeServiceDef.labelEn,
        subAr: activeServiceDef.taglineAr,
        subEn: activeServiceDef.taglineEn,
      }
    : hubSectionMeta[section] || hubSectionMeta.home;

  const connections = section === 'account' && (nav.tab === 'connections' || (typeof window !== 'undefined' && location.hash === '#connections'))
  const center = href('account') + '?tab=connections'
  const centerLabel = text('مركز الحسابات','Accounts Center')
  const billing = text('الاشتراكات والفواتير','Subscriptions & billing')
  const flow = section === 'systems'
  const services = HUB_SERVICE_REGISTRY.flatMap(def => {
    const access = canAccessHubService(def.key, accessContext)
    const target = appAccess(def, access, {
      locale, storeCount: userStoreCount, storeHref: owned ? storeAccess : undefined, subscribedKeys: included,
      platformAdmin: accessContext.platformAdmin, expired: membership?.status === 'expired',
    })
    if (!target) return []
    return [{
      ...target, id: def.key, brand: def.labelEn.split(' (')[0], icon: customerAppIcon(def.key),
      label: text(def.labelAr,def.labelEn), active: !inStore && section === def.slug,
    }]
  })
  const inventoryTab = nav.tab === 'inventory' || nav.tab === 'store-stock'
  const apps = services.flatMap(app => {
    if (app.id !== 'd_flow' || !owned || app.state !== 'open') return [app]
    return [{ ...app, active: app.active && !inventoryTab && nav.tab !== 'pos' }, {
      ...app, id: 'inventory' as const, label: text('المخزون','Inventory'), brand: 'Inventory',
      icon: customerAppIcon('inventory'), href: href('systems')+'?tab=inventory&from=store',
      active: flow && inventoryTab,
    }, {
      ...app, id: 'cashier' as const, label: text('الكاشير','Cashier'), brand: 'POS',
      icon: customerAppIcon('cashier'), href: href('systems')+'?tab=pos',
      active: flow && nav.tab === 'pos',
    }]
  })
  const pinnable = apps.filter(app => ['open','booking','external','select'].includes(app.state) &&
    (pins.ready ? pins.eligible.includes(app.id) : (app.id === 'd_store' ? !!owned : included.has(app.id === 'inventory' || app.id === 'cashier' ? 'd_flow' : app.id))))
  const favorites = pins.ids.flatMap(key => pinnable.filter(app=>app.id === key))
    .map(app=>({...app,label:app.label.split(' (')[0]}))
  const notices: AppShellNotification[] = inStore ? storeShell?.notifications || [] : linked
    .filter(s => (s.status === 'expired' && !s.coveredByHub) || (s.status === 'active' && s.end && s.end > Date.now() && s.end <= Date.now()+7*86400000))
    .map(s => ({
      id:s.system+'-'+s.id, title:s.status === 'expired' ? text('انتهى الاشتراك','Subscription expired') : text('اقترب موعد التجديد','Renewal due soon'),
      body:s.title + (s.end ? ' · '+formatDate(s.end) : ''), onClick:()=>nav.go(href('subscriptions')),
    }))
  const unread = inStore ? storeShell?.unreadCount || 0 : notices.length
  const hubNavGroups: AppShellNavGroup[] = [
    { id:'workspace', label:text('مساحة العمل','Workspace'), items:[
      { id:'home', label:text('الرئيسية','Home'), icon:Home, href:href('home'), active:section==='home' },
      { id:'dashboard', label:text('خدماتي','My Services'), icon:Blocks, href:href('my-services'), active:section==='dashboard'||section==='my-services' },
      { id:'services', label:text('استكشف الخدمات','Explore services'), icon:Compass, href:href('services'), active:section==='services'||(!!activeServiceDef && !favorites.slice(0,4).some(f=>f.active)) },
      { id:'connections', label:centerLabel, icon:Link2, href:center, active:connections },
      { id:'subscriptions', label:billing, icon:CreditCard, href:href('subscriptions'), active:section==='subscriptions' },
    ] },
    ...(inStore && storeShell ? storeShell.navGroups.map(group=>({...group, id:'store-'+group.id,
      items:group.items.filter(item=>!['hub','my-services'].includes(item.id))})) : []),
    { id:'favorites', label:text('المفضلة','Favorites'), items:favorites.slice(0,4) },
    { id:'support', label:text('الدعم والإعدادات','Support & settings'), items:[
      ...(partner ? [{ id:'partners', label:text('شركاء دعيدر','Daidar Partners'), icon:Sparkles, href:href('partners'), active:section==='partners' }] : []),
      { id:'alerts', label:text('الإشعارات','Notifications'), icon:Bell, badge:unread || undefined },
      { id:'help', label:text('مركز المساعدة','Help Center'), icon:HelpCircle, href:href('other-services'), active:section==='other-services' },
      { id:'account', label:text('الإعدادات','Settings'), icon:Settings, href:href('account'), active:section==='account' && !connections },
      ...(account?.user.platform_admin ? [{id:'admin', label:text('الإدارة المركزية','Administration'), icon:ShieldCheck, href:href('admin')}] : []),
    ] },
  ]

  // True Client-Side SPA Navigation for all Hub routes (keeps HubAuthProvider mounted -> 0 refetches!)
  const handleSpaNavigate = (targetUrl: string) => {
    if(nav.go(targetUrl))return;
    // /hub/stores is the embedded Matjari SPA (loads external bundle script) — full navigation ensures script boot
    if (/^\/(ar|en)\/hub\/stores(\/|\?|$)/.test(targetUrl) || /^\/(ar|en)\/tools(\/|\?|$)/.test(targetUrl)) {
      window.location.assign(targetUrl);
      return;
    }
    router.push(targetUrl);
  };

  const handleToggleLanguage = () => {
    const targetLocale = ar ? 'en' : 'ar';
    if(flow && nav.tab!=='overview'){router.push('/'+targetLocale+'/hub/systems?tab='+(nav.tab==='store-stock'?'inventory&from=store':nav.tab==='store-products'?'products&from=store':nav.tab));return}
    if(inStore){router.push('/'+targetLocale+'/hub/dashboard?workspace=store&tab='+nav.tab);return}
    const qs = typeof window !== 'undefined' ? window.location.search + window.location.hash : '';
    const target = `/${targetLocale}/hub${section === 'home' ? '' : '/' + section}${qs}`;
    router.push(target);
  };

  if (!isAuthenticated) {
    if (section === 'home') return <HubGuestHome locale={locale} expired={expired}
      switchLanguage={handleToggleLanguage} dark={theme === 'dark'} toggleTheme={toggleTheme}/>
    return <PublicHub lang={locale} switchLanguage={handleToggleLanguage}>
      {expired && <p role="alert" className="he-note mb-4">{text('انتهت جلستك. سجّل الدخول للمتابعة.','Session expired. Sign in to continue.')}</p>}
      {section === 'services' && <HubServicesCatalog locale={locale} authenticated={false} platformAdmin={false}
        storeCount={0} subscribedServiceKeys={[]} dashboardHref={href('dashboard')} searchQuery={hubSearch} onSearchChange={setHubSearch}/>}
      {section === 'systems' && <HubSystemsLanding locale={locale} authenticated={false} loginHref={loginHref('systems')}/>}
      {section === 'tools' && activeServiceDef && <HubServiceModulePage locale={locale} service={activeServiceDef}
        authStatus={authStatus} account={null} storeAccessHref={storeAccess} servicesHref={href('services')}
        subscriptionsHref={href('subscriptions')} otherServicesHref={href('other-services')}
        loginHrefForService={loginHref(section)} createStoreHref={href('stores')}/>}
      {section === 'other-services' && <div className="he-card">
        <h1 className="text-2xl font-bold">{text('الخدمات المخصصة','Custom services')}</h1>
        <p>{text('اطلب استشارة تقنية أو نظامًا مخصصًا لنشاطك وتابع الطلب من حسابك.','Request consulting or custom software and track the request from your account.')}</p>
        <Link href={loginHref(section)} className="he-primary">{text('سجّل الدخول لتقديم طلب','Sign in to request a service')}</Link>
      </div>}
    </PublicHub>
  }

  const title = section==='home' ? text('الرئيسية','Home') : connections ? centerLabel :
    section==='subscriptions' ? billing : inStore && storeShell ? storeShell.pageTitle : text(activeMeta.ar,activeMeta.en)
  const storeName = owned?.title || text('متجري','D Store')
  const flowLabel = text('الحسابات','Accounts')
  return (
    <CustomerShell
      ar={ar} dark={theme==='dark'} title={title} user={account!.user.name?.trim() || text('حسابي','My account')}
      workspace={flow ? flowLabel : inStore ? storeShell?.currentWorkspaceName || storeName : owned?.title || account!.user.name?.trim() || text('حسابي','My account')}
      spaces={[
        {label:text('دعيدر هب','Daidar Hub'),href:href('home'),active:!inStore&&!flow},
        ...(owned ? [{label:storeName,href:storeAccess,active:inStore}] : []),
        {label:flowLabel,href:href('systems'),active:flow},
      ]}
      actions={[
        {label:text('إعدادات الحساب','Account Settings'),href:href('account')},
        {label:centerLabel,href:center},
        {label:text('خدماتي','My Services'),href:href('my-services')},
        {label:billing,href:href('subscriptions')},
        {label:text('اطلب خدمة جديدة','New service'),href:href('services')},
      ]}
      groups={hubNavGroups} apps={apps} notices={notices} unread={unread}
      route={section+':'+nav.tab} navigate={handleSpaNavigate} toggleLanguage={handleToggleLanguage}
      toggleTheme={toggleTheme} logout={()=>void authLogout(href('home'))}
      storeActions={inStore ? storeShell?.headerAction : undefined}
      storeSearch={inStore && storeShell?.onSearchChange ? {
        value:storeShell.searchQuery || '',change:storeShell.onSearchChange,
        label:storeShell.searchPlaceholder || text('ابحث في المتجر','Search store'),
      } : undefined}
    >
      <div className="space-y-6 pb-8" onClickCapture={nav.capture}>
        {owned&&(inStore||visited.store)&&<div hidden={!inStore}><StorePanel key={owned.id} locale={locale} storeId={owned.id} tab={inStore?nav.tab:'overview'} publish={publish} fallback={storeLogin}/></div>}
        {isAuthenticated && (section==='subscriptions'||(section==='account'&&!connections)||section==='my-services'||section==='dashboard') && <Membership ar={ar} offer={account?.hubOffer} verifiedUntil={membership?.status === 'active' ? membership.end : null} />}
        {process.env.NODE_ENV === 'development' && isAuthenticated && section === 'subscriptions' && <PlanComparison ar={ar} partner={partner} />}
        {/* Non-blocking Error Banner */}
        {error && (
          <ErrorStateCard
            message={error}
            onRetry={() => void refreshSession(true)}
            retryLabel={text('إعادة المحاولة', 'Retry')}
          />
        )}

        {flowApproval && <EcosystemPanel system="hub" ar={ar} />}

        {/* ── ROUTE CONTENT ── */}
        {section === 'home' && account && <Welcome account={account} ar={ar} billingHref={href('subscriptions')}/>}
        {section === 'home' && account && <Overview ar={ar} viewer={account.user.id} store={owned?.id}
          flow={canAccessHubService('d_flow',accessContext).allowed}
          inbox={canAccessHubService('d_inbox',accessContext).allowed}/>}
        {section === 'home' && account && <AppFolders ar={ar} apps={apps} favorites={favorites} pinnable={pinnable} pins={pins} filter={appFilter} onFilter={setAppFilter}
          counts={{ d_store: storeShell?.unreadCount }}/>}
        {(section === 'home' || section === 'account') && <ResumeSetup lang={locale}/>}
        {section === 'home' && account && appFilter === null && (
            <HubAuthHome
              locale={locale}
              services={displayedServices}
              subscribedKeys={subscribedKeys}
              goals={account.onboarding?.goals}
              storeAccessHref={storeAccess}
              dashboardHref={href('dashboard')}
              servicesHref={href('services')}
              subscriptionsHref={href('subscriptions')}
              systemsHref={href('systems')+'?tab=pos'}
              partnersHref={href('partners')}
              otherServicesHref={href('other-services')}
              searchQuery={hubSearch}
              formatStatus={formatStatus}
              formatPlan={formatPlan}
              formatDate={formatDate}
            />
          )}

        {section === 'services' && (
          <HubServicesCatalog
            locale={locale}
            authenticated={isAuthenticated}
            platformAdmin={Boolean(account?.user.platform_admin)}
            storeCount={userStoreCount}
            subscribedServiceKeys={subscribedKeys}
            dashboardHref={href('dashboard')}
            searchQuery={hubSearch}
            onSearchChange={setHubSearch}
          />
        )}

        {/* Independent Dedicated Service Routes (/hub/tools, /academy, /marketing, /analytics, /crm, /social, /ads, /inbox, /shipping, /payments, /ai, /booking) */}
        {activeServiceDef && (
          <HubServiceModulePage
            locale={locale}
            service={activeServiceDef}
            authStatus={authStatus}
            account={account}
            storeAccessHref={storeAccess}
            servicesHref={href('services')}
            subscriptionsHref={href('subscriptions')}
            otherServicesHref={href('other-services')}
            loginHrefForService={loginHref(section)}
            createStoreHref={`${href('stores')}?view=store_owner&return_service=${encodeURIComponent(activeServiceDef.slug)}`}
          />
        )}

        {section === 'community' && (
          <HubCommunityWorkspace
            locale={locale}
            authStatus={authStatus}
            isAdmin={Boolean(account?.user.platform_admin)}
            loginHref={loginHref('community')}
            servicesHref={href('services')}
          />
        )}

        {account && (section==='inbox'||section==='ads') &&
          <ConnectedAccounts key={account.user.id+section} ar={ar} source={section}/>}
        {section === 'social' && account && !included.has('d_social') && !account.user.platform_admin ? (
          <a className="block rounded-xl bg-cyan-100 p-5 font-bold text-slate-900" href={href('subscriptions')}>{text('راجع اشتراكك لاستخدام D Social','Review your subscription to use D Social')}</a>
        ) : section === 'social' && (
          <HubSocialWorkspace key={account?.user.id}
            locale={locale}
            authStatus={authStatus}
            loginHref={loginHref('social')}
            servicesHref={href('services')}
          />
        )}

        {section === 'ads' && (
          <HubAdsWorkspace
            locale={locale}
            authStatus={authStatus}
            accountName={account?.user.name || text('صاحب الحساب', 'Account Owner')}
            loginHref={loginHref('ads')}
            servicesHref={href('services')}
          />
        )}

        {section === 'academy' && (
          <HubAcademyWorkspace
            locale={locale}
            authStatus={authStatus}
            loginHref={loginHref('academy')}
          />
        )}

        {section === 'inbox' && (
          <HubInboxWorkspace
            locale={locale}
            authStatus={authStatus}
            loginHref={loginHref('inbox')}
            servicesHref={href('services')}
          />
        )}

        {section === 'shipping' && (
          <HubShippingWorkspace
            locale={locale}
            authStatus={authStatus}
            loginHref={loginHref('shipping')}
            servicesHref={href('services')}
          />
        )}

        {section === 'payments' && (
          <HubPaymentsWorkspace
            locale={locale}
            authStatus={authStatus}
            loginHref={loginHref('payments')}
            servicesHref={href('services')}
          />
        )}

        {section === 'ai' && (
          <HubAiWorkspace
            locale={locale}
            authStatus={authStatus}
            loginHref={loginHref('ai')}
            servicesHref={href('services')}
          />
        )}

        {(section === 'dashboard' || section === 'my-services' || section === 'subscriptions') &&
          (isAuthLoading ? (
            <WorkspaceSkeleton />
          ) : (
            <HubMyServices
              locale={locale}
              authenticated={isAuthenticated}
              showOrdersSection={section === 'subscriptions'}
              services={displayedServices}
              orders={account?.orders || []}
              unavailableNotice={Boolean(account?.unavailable.length)}
              storeAccessHref={storeAccess}
              servicesHref={href('services')}
              subscriptionsHref={href('subscriptions')}
              accountHref={href('account')}
              loginHref={loginHref(section)}
              formatStatus={formatStatus}
              formatPlan={formatPlan}
              formatDate={formatDate}
            />
          ))}

        {account?.services.some(s=>s.system==='flow' && s.status==='active') ? (section==='systems'||visited.flow)&&<div hidden={section!=='systems'}><WebPOS tab={flow?nav.tab:undefined} store={owned?.id} ar={ar} key={account.user.id}/></div> : section==='systems' && (
          <HubSystemsLanding
            locale={locale}
            authenticated={isAuthenticated}
            loginHref={loginHref('systems')}
          />
        )}

        {section === 'partners' &&
          (isAuthLoading ? (
            <WorkspaceSkeleton />
          ) : isAuthenticated ? (
            <PartnersPortal applicationOnly={!partner} key={account!.user.id} locale={locale} />
          ) : (
            <section className="overflow-hidden rounded-3xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xs">
              <div className="bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] p-6 sm:p-9 text-white space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#4DD8E8]/30 bg-[#08BCD4]/15 px-3.5 py-1 text-xs font-bold text-[#4DD8E8]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{text('برنامج شركاء دعيدر المعتمدين', 'Daidar Official Partners Program')}</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
                  {text('سجّل كشريك لدعيدر واربح عمولة من 20% إلى 30%', 'Join Daidar Partners & Earn 20%–30% Commissions')}
                </h1>
                <p className="text-sm text-slate-200/90 max-w-2xl leading-relaxed">
                  {text(
                    'سوّق لمنصة متجري ومواقع وأنظمة دعيدر، واحصل على ترقيات تلقائية في نسبة العمولة وأكاديمية تدريبية مجانية بالكامل — بدون الحاجة لامتلاك متجر.',
                    'Promote Matjari stores, websites, and Daidar business systems with automatic level promotions and a free Partner Academy — no store required.'
                  )}
                </p>
              </div>
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    {
                      icon: Sparkles,
                      title: text('أنشئ حسابك مجانًا', 'Create Free Account'),
                      desc: text('سجّل عبر Google أو البريد الإلكتروني في أقل من دقيقة.', 'Sign up with Google or email in under a minute.'),
                    },
                    {
                      icon: ShieldCheck,
                      title: text('وثّق حسابك ووسيلة القبض', 'Verify Identity & Payout'),
                      desc: text('حدد وسيلة استلام عمولاتك (InstaPay / Vodafone Cash / بنك).', 'Choose InstaPay, Vodafone Cash, or bank payout.'),
                    },
                    {
                      icon: GraduationCap,
                      title: text('موافقة الإدارة والانطلاق', 'Admin Approval & Launch'),
                      desc: text('بمجرد الموافقة يُفعّل رابط الإحالة الخاص بك وبوابة الشركاء والأكاديمية.', 'Once approved, your referral link and Academy unlock immediately.'),
                    },
                  ].map((s, i) => (
                    <div key={i} className="rounded-2xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#081525] text-[#4DD8E8]">
                        <s.icon className="w-4 h-4" />
                      </span>
                      <strong className="block text-sm font-bold text-[#081525] dark:text-white">{s.title}</strong>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={(loginHref('partners')+'%3Fapply%3D1') + '&mode=signup'}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
                  >
                    <span>{text('إنشاء حساب شريك جديد', 'Register as a Partner')}</span>
                    <Arrow className="w-4 h-4" />
                  </Link>
                  <Link
                    href={(loginHref('partners')+'%3Fapply%3D1')}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100"
                  >
                    {text('تسجيل الدخول', 'Sign In')}
                  </Link>
                  {config?.google && (
                    <a
                      href={'/api/ecosystem/google?return_to=' + encodeURIComponent(href('partners')+'?apply=1')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-200 dark:border-[#08BCD4]/30 bg-cyan-50 dark:bg-[#08BCD4]/10 px-5 text-sm font-bold text-[#066C7F] dark:text-[#4DD8E8]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{text('المتابعة بحساب Google', 'Continue with Google')}</span>
                    </a>
                  )}
                </div>
              </div>
            </section>
          ))}

        {connections && account && <ConnectedAccounts key={account.user.id} ar={ar}/>}
        {section === 'account' && !connections &&
          (isAuthLoading ? (
            <WorkspaceSkeleton />
          ) : isAuthenticated && account ? (
            <section className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 space-y-6 shadow-xs max-w-3xl">
              <PageSectionHeader
                title={text('إعدادات الحساب', 'Account Settings')}
                subtitle={text('بيانات حساب D_hub الموحد وربط الحسابات السابقة.', 'Your unified Daidar profile and linked accounts.')}
              />
              <a className="inline-flex items-center gap-2 font-bold text-cyan-800 dark:text-cyan-300" href={center}><Link2 size={17}/>{centerLabel}</a>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4">
                  <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">{text('الاسم', 'Name')}</dt>
                  <dd className="mt-1 text-base font-bold text-[#081525] dark:text-white">{account.user.name}</dd>
                </div>
                <div className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4">
                  <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">{text('البريد الإلكتروني', 'Email')}</dt>
                  <dd dir="ltr" className="mt-1 text-base font-bold text-[#081525] dark:text-white text-start">
                    {account.user.email}
                  </dd>
                </div>
              </dl>
              <BusinessSettings key={account.user.id} viewer={account.user.id} ar={ar}/>
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1E3A5F]">
                <a
                  href={storeAccess}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-sm font-bold text-[#081525]"
                >
                  <Store className="w-4 h-4" />
                  <span>{text('ربط / فتح حساب متجري', 'Connect / Open Matjari')}</span>
                </a>
                <Link
                  href={loginHref('account') + '&ecosystem_link=1'}
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-4 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100"
                >
                  {text('ربط حساب هب سابق بكلمة المرور', 'Link legacy Hub account')}
                </Link>
                {config?.google && (
                  <a
                    href={'/api/ecosystem/google?return_to=' + encodeURIComponent(href('account'))}
                    className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#132945] px-4 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100"
                  >
                    {text('ربط Google', 'Connect Google')}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void authLogout(href('home'))}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-4 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{text('تسجيل الخروج', 'Sign out')}</span>
                </button>
              </div>
            </section>
          ) : (
            <HubMyServices
              locale={locale}
              authenticated={false}
              services={[]}
              orders={[]}
              storeAccessHref={storeAccess}
              servicesHref={href('services')}
              subscriptionsHref={href('subscriptions')}
              accountHref={href('account')}
              loginHref={loginHref('account')}
              formatStatus={formatStatus}
              formatPlan={formatPlan}
              formatDate={formatDate}
            />
          ))}

        {section === 'other-services' && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 space-y-3 shadow-xs">
              <PageSectionHeader
                title={text('مركز المساعدة والخدمات المخصصة', 'Help Center & Custom Services')}
                subtitle={text(
                  'اطلب استشارة تقنية، خدمة إدارة أنظمة، أو نظامًا برمجيًا مخصصًا لنشاطك التجاري.',
                  'Request technical consulting, managed operations, or a custom software system for your business.'
                )}
              />
            </div>

            {isAuthenticated && config && (
              <form
                className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 space-y-4 shadow-xs max-w-2xl"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (requestBusy) return;
                  const form = e.currentTarget;
                  setRequestBusy(true);
                  setError('');
                  const key = consultationKey || crypto.randomUUID();
                  setConsultationKey(key);
                  try {
                    await saveRequest({
                      operation_id: key,
                      kind: 'consultation',
                      note: new FormData(form).get('note'),
                    });
                    setConsultationKey('');
                    form.reset();
                  } catch (err) {
                    setError((err as Error).message);
                  } finally {
                    setRequestBusy(false);
                  }
                }}
              >
                <label className="block space-y-2">
                  <span className="text-sm font-bold text-[#081525] dark:text-white">
                    {text('محتاج استشارة أو خدمة مخصصة في إيه؟', 'What would you like help or a custom quote for?')}
                  </span>
                  <textarea
                    name="note"
                    required
                    maxLength={2000}
                    rows={4}
                    placeholder={text('اكتب تفاصيل مشروعك أو استفسارك باختصار…', 'Briefly describe your project or request…')}
                    className="block w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 text-sm text-[#081525] dark:text-slate-100 focus:border-[#08BCD4] focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={requestBusy}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] disabled:opacity-60 px-5 text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <span>{requestBusy ? text('جارٍ الإرسال…', 'Sending…') : text('إرسال الطلب', 'Send Request')}</span>
                </button>
              </form>
            )}

            {requestNotice && (
              <p
                role="status"
                className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200"
              >
                {requestNotice}
              </p>
            )}

            {isAuthenticated && (
              <SystemManagementService
                ar={ar}
                onRequest={config ? saveRequest : undefined}
                onBack={() => router.push(href('services'))}
              />
            )}
          </section>
        )}

        {section === 'admin' &&
          (isAuthLoading ? (
            <WorkspaceSkeleton />
          ) : isAuthenticated && account ? (
            account.user.platform_admin ? (
              <UnifiedAdmin ar={ar} onLogout={() => void authLogout(href('home'))} storeOrigin={storeAppUrl} />
            ) : (
              <ErrorStateCard
                message={text('هذه الصفحة مخصصة لإدارة المنظومة فقط.', 'This page is restricted to platform administrators.')}
                retryLabel={text('العودة للرئيسية', 'Back to Home')}
                onRetry={() => router.push(href('home'))}
              />
            )
          ) : (
            <HubMyServices
              locale={locale}
              authenticated={false}
              services={[]}
              orders={[]}
              storeAccessHref={storeAccess}
              servicesHref={href('services')}
              subscriptionsHref={href('subscriptions')}
              accountHref={href('account')}
              loginHref={loginHref('admin')}
              formatStatus={formatStatus}
              formatPlan={formatPlan}
              formatDate={formatDate}
            />
          ))}

        {section === 'stores' && !inStore && (
          <section className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-8 space-y-4 shadow-xs">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#081525] text-[#4DD8E8]">
              <Store className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-[#081525] dark:text-white">
              {text('متجرك الإلكتروني، جاهز لشغلك', 'Your online store, built for your business')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {text(
                'اعرض منتجاتك وأسعارك وصورها، وشارك رابط متجرك مع عملائك. تجربه مجانية 14 يومًا بدون عمولة على المبيعات وبباقات تبدأ من 200 جنيه شهريًا.',
                'Showcase your products with 5 storefront themes, a 14-day free trial, zero sales commission, and plans starting at 200 EGP/month.'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={storeAccess}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525]"
              >
                <span>{text('ابدأ متجري مجانًا', 'Start My Store Free')}</span>
                <Arrow className="w-4 h-4" />
              </a>
              <a
                href={storeAppUrl + '?view=explore_stores'}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100"
              >
                {text('استكشف المتاجر', 'Explore Stores')}
              </a>
            </div>
          </section>
        )}

        <footer className="pt-6 border-t border-slate-200/80 dark:border-[#1E3A5F] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{text('دعيدر هب · منظومة الأعمال الموحدة', 'Daidar Hub · Unified Business Ecosystem')}</span>
          <span>{text('جميع الحقوق محفوظة © دعيدر للحلول البرمجية', 'All rights reserved © Daidar Solutions')}</span>
        </footer>
      </div>

      {section !== 'admin' && !inStore && !flow && (
        <FloatingWhatsAppButton
          scope="hub"
          ar={ar}
          href={buildDaidarSupportWhatsAppUrl(
            text('مرحبًا، أحتاج مساعدة في دعيدر هب', 'Hello, I need help with Daidar Hub')
          )}
        />
      )}
    </CustomerShell>
  );
}
