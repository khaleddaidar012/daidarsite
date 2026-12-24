'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Edit3,
  FileText,
  Globe,
  Image as ImageIcon,
  Info,
  Link2,
  Lock,
  Megaphone,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  EmptyStateCard,
  FilterPills,
  IntegrationRequirementCard,
  PageSectionHeader,
  StatCard,
  StatusBadge,
  WorkspaceSkeleton,
} from '../../../shared/DaidarPrimitives';
import {
  ADS_COUNTRIES,
  ADS_CURRENCIES,
  ADS_MIN_DAILY_BUDGET,
  ADS_OBJECTIVES,
  ADS_OBJECTIVE_SPECS,
  ADS_PROVIDERS,
  ADS_PROVIDER_SPECS,
  evaluateAdsCampaign,
  type AdsCurrency,
  type AdsObjectiveId,
} from '../../../shared/ads-campaign-rules';
import type { HubAuthStatus } from '@/components/providers/HubAuthProvider';

interface StoreImportProduct {
  id: string;
  store_id: string;
  store_name: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  image_url: string;
  link_url: string;
  active: number;
}

interface AdsCampaignRecord {
  id: string;
  provider: 'meta_ads' | 'google_ads' | 'tiktok_ads';
  workspace_type: 'standalone' | 'store';
  store_id: string | null;
  source_product_id: string | null;
  source_product_name: string | null;
  campaign_name: string;
  ad_account_ref: string;
  ad_account_currency: string;
  ad_account_has_payment_method: boolean;
  page_ref: string;
  objective: AdsObjectiveId;
  target_country: string;
  audience_summary: string;
  age_min: number;
  age_max: number;
  gender: 'all' | 'male' | 'female';
  headline: string;
  primary_text: string;
  creative_url: string;
  destination_url: string;
  tracking_pixel_id: string;
  currency: AdsCurrency;
  daily_budget: number;
  duration_days: number;
  total_budget: number;
  spend_cap: number;
  daidar_platform_fee: number;
  actual_spent: number;
  start_date: string | null;
  end_date: string | null;
  status: 'draft' | 'ready_pending_oauth' | 'cancelled';
  external_execution_status: 'not_submitted' | 'pending_meta_oauth';
  spend_confirmed: boolean;
  approved_by_name: string | null;
  updated_at: number;
}

interface HubAdsWorkspaceProps {
  locale: 'ar' | 'en';
  authStatus: HubAuthStatus;
  accountName: string;
  loginHref: string;
  servicesHref: string;
}

export function HubAdsWorkspace({
  locale,
  authStatus,
  accountName,
  loginHref,
  servicesHref,
}: HubAdsWorkspaceProps) {
  const ar = locale === 'ar';
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const [activeTab, setActiveTab] = useState<'wizard' | 'campaigns' | 'accounts'>('wizard');
  const [campaigns, setCampaigns] = useState<AdsCampaignRecord[]>([]);
  const [products, setProducts] = useState<StoreImportProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Wizard State (Screens 096–100)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftIdempotencyKey, setDraftIdempotencyKey] = useState(() => `idem_${Date.now().toString(36)}`);
  const [workspaceType, setWorkspaceType] = useState<'standalone' | 'store'>('standalone');
  const [sourceProduct, setSourceProduct] = useState<StoreImportProduct | null>(null);

  const [campaignName, setCampaignName] = useState('');
  const [adAccountRef, setAdAccountRef] = useState('');
  const [adAccountCurrency, setAdAccountCurrency] = useState<AdsCurrency>('EGP');
  const [adAccountHasPayment, setAdAccountHasPayment] = useState(false);
  const [pageRef, setPageRef] = useState('');
  const [objective, setObjective] = useState<AdsObjectiveId>('traffic');

  const [targetCountry, setTargetCountry] = useState('EG');
  const [audienceSummary, setAudienceSummary] = useState('');
  const [ageMin, setAgeMin] = useState('18');
  const [ageMax, setAgeMax] = useState('50');
  const [gender, setGender] = useState<'all' | 'male' | 'female'>('all');

  const [headline, setHeadline] = useState('');
  const [primaryText, setPrimaryText] = useState('');
  const [creativeUrl, setCreativeUrl] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [trackingPixelId, setTrackingPixelId] = useState('');

  const [currency, setCurrency] = useState<AdsCurrency>('EGP');
  const [dailyBudget, setDailyBudget] = useState('100');
  const [durationDays, setDurationDays] = useState('7');
  const [spendCap, setSpendCap] = useState('700');
  const [spendConfirmed, setSpendConfirmed] = useState(false);

  // Dashboard Filter
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'ready_pending_oauth' | 'cancelled'>('all');

  const loadData = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    setError('');
    try {
      const [cRes, pRes] = await Promise.all([
        fetch('/api/ads/campaigns', { cache: 'no-store' }),
        fetch('/api/ads/products', { cache: 'no-store' }),
      ]);
      const cData = await cRes.json().catch(() => ({}));
      const pData = await pRes.json().catch(() => ({}));
      if (!cRes.ok) {
        throw new Error(cData.error || text('تعذر تحميل مسودات الحملات الإعلانية.', 'Could not load ad campaign drafts.'));
      }
      setCampaigns(Array.isArray(cData.campaigns) ? cData.campaigns : []);
      setProducts(Array.isArray(pData.products) ? pData.products : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحميل البيانات.', 'Error loading data.'));
    } finally {
      setLoading(false);
    }
  }, [authStatus, text]);

  useEffect(() => {
    if (authStatus === 'authenticated') void loadData();
  }, [authStatus, loadData]);

  // Real-time financial & pre-flight evaluation matching backend 1:1
  const preflight = useMemo(
    () =>
      evaluateAdsCampaign({
        provider: 'meta_ads',
        adAccountRef,
        adAccountCurrency,
        adAccountHasPaymentMethod: adAccountHasPayment,
        pageRef,
        objective,
        currency,
        dailyBudget: Number(dailyBudget) || 0,
        durationDays: Number(durationDays) || 0,
        spendCap: Number(spendCap) || 0,
        headline,
        primaryText,
        creativeUrl,
        destinationUrl,
        trackingPixelId,
      }),
    [
      adAccountRef,
      adAccountCurrency,
      adAccountHasPayment,
      pageRef,
      objective,
      currency,
      dailyBudget,
      durationDays,
      spendCap,
      headline,
      primaryText,
      creativeUrl,
      destinationUrl,
      trackingPixelId,
    ]
  );

  const resetWizard = () => {
    setEditingId(null);
    setDraftIdempotencyKey(`idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
    setWorkspaceType('standalone');
    setSourceProduct(null);
    setCampaignName('');
    setAdAccountRef('');
    setAdAccountCurrency('EGP');
    setAdAccountHasPayment(false);
    setPageRef('');
    setObjective('traffic');
    setTargetCountry('EG');
    setAudienceSummary('');
    setAgeMin('18');
    setAgeMax('50');
    setGender('all');
    setHeadline('');
    setPrimaryText('');
    setCreativeUrl('');
    setDestinationUrl('');
    setTrackingPixelId('');
    setCurrency('EGP');
    setDailyBudget('100');
    setDurationDays('7');
    setSpendCap('700');
    setSpendConfirmed(false);
    setError('');
    setNotice('');
  };

  const handleImportProduct = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setWorkspaceType('store');
    setSourceProduct(prod);
    setCampaignName(ar ? `حملة منتج: ${prod.name}` : `Product Campaign: ${prod.name}`);
    setHeadline(prod.name);
    setPrimaryText(
      ar
        ? `${prod.name} بسعر ${prod.price} ${prod.currency}${prod.description ? ` — ${prod.description}` : ''}`
        : `${prod.name} for ${prod.price} ${prod.currency}${prod.description ? ` — ${prod.description}` : ''}`
    );
    if (prod.image_url) setCreativeUrl(prod.image_url);
    setDestinationUrl(prod.link_url);
    setNotice(
      text(
        `تم استيراد بيانات «${prod.name}» من متجرك بنجاح بدون استوديو تصميم.`,
        `Imported "${prod.name}" assets directly from your store.`
      )
    );
  };

  const handleSave = async (targetStatus: 'draft' | 'ready_pending_oauth') => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        idempotency_key: editingId ? undefined : draftIdempotencyKey,
        provider: 'meta_ads',
        workspace_type: workspaceType,
        store_id: sourceProduct?.store_id || null,
        source_product_id: sourceProduct?.id || null,
        source_product_name: sourceProduct?.name || null,
        campaign_name: campaignName || (ar ? 'مسودة حملة Meta' : 'Meta Ad Draft'),
        ad_account_ref: adAccountRef,
        ad_account_currency: adAccountCurrency,
        ad_account_has_payment_method: adAccountHasPayment,
        page_ref: pageRef,
        objective,
        target_country: targetCountry,
        audience_summary: audienceSummary,
        age_min: Number(ageMin) || 18,
        age_max: Number(ageMax) || 55,
        gender,
        headline,
        primary_text: primaryText,
        creative_url: creativeUrl,
        destination_url: destinationUrl,
        tracking_pixel_id: trackingPixelId,
        currency,
        daily_budget: Number(dailyBudget) || 0,
        duration_days: Number(durationDays) || 1,
        spend_cap: Number(spendCap) || preflight.cost.merchantAdBudgetTotal,
        status: targetStatus,
        spend_confirmed: spendConfirmed,
      };

      const endpoint = editingId
        ? `/api/ads/campaigns/${encodeURIComponent(editingId)}`
        : '/api/ads/campaigns';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || text('تعذر حفظ مسودة الحملة.', 'Could not save campaign draft.'));
      }

      setEditingId(data.campaign?.id || editingId);
      setNotice(
        targetStatus === 'draft'
          ? text(
              'تم حفظ المسودة بنجاح — لم يتم تفعيل أي حملة أو خصم أي مبلغ.',
              'Draft saved safely — no campaign activated and zero funds charged.'
            )
          : text(
              'تم اعتماد المسودة للربط (حالتها: بانتظار Meta Marketing API OAuth — الإنفاق الفعلي الآن = 0).',
              'Draft marked ready (status: Pending Meta Marketing API OAuth — actual spend right now = 0).'
            )
      );
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر حفظ المسودة.', 'Save failed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleEditCampaign = (c: AdsCampaignRecord) => {
    setEditingId(c.id);
    setWorkspaceType(c.workspace_type);
    setSourceProduct(
      c.source_product_id
        ? {
            id: c.source_product_id,
            store_id: c.store_id || '',
            store_name: '',
            name: c.source_product_name || '',
            description: '',
            price: 0,
            currency: c.currency,
            image_url: c.creative_url,
            link_url: c.destination_url,
            active: 1,
          }
        : null
    );
    setCampaignName(c.campaign_name);
    setAdAccountRef(c.ad_account_ref);
    setAdAccountCurrency((c.ad_account_currency as AdsCurrency) || 'EGP');
    setAdAccountHasPayment(c.ad_account_has_payment_method);
    setPageRef(c.page_ref);
    setObjective(c.objective);
    setTargetCountry(c.target_country);
    setAudienceSummary(c.audience_summary);
    setAgeMin(String(c.age_min));
    setAgeMax(String(c.age_max));
    setGender(c.gender);
    setHeadline(c.headline);
    setPrimaryText(c.primary_text);
    setCreativeUrl(c.creative_url);
    setDestinationUrl(c.destination_url);
    setTrackingPixelId(c.tracking_pixel_id);
    setCurrency(c.currency);
    setDailyBudget(String(c.daily_budget));
    setDurationDays(String(c.duration_days));
    setSpendCap(String(c.spend_cap));
    setSpendConfirmed(c.spend_confirmed);
    setActiveTab('wizard');
    setNotice('');
    setError('');
  };

  const handleCancelCampaign = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/ads/campaigns/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (!res.ok) throw new Error();
      setNotice(text('تم إلغاء المسودة بنجاح.', 'Campaign draft cancelled.'));
      await loadData();
    } catch {
      setError(text('تعذر إلغاء المسودة.', 'Could not cancel draft.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/ads/campaigns/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      if (editingId === id) resetWizard();
      setNotice(text('تم حذف مسودة الحملة نهائيًا.', 'Campaign draft deleted.'));
      await loadData();
    } catch {
      setError(text('تعذر حذف المسودة.', 'Could not delete draft.'));
    } finally {
      setBusy(false);
    }
  };

  const filteredCampaigns = useMemo(
    () => campaigns.filter((c) => statusFilter === 'all' || c.status === statusFilter),
    [campaigns, statusFilter]
  );

  // 1. Loading State (Strict 3-state auth)
  if (authStatus === 'loading') {
    return <WorkspaceSkeleton />;
  }

  // 2. Guest State — Transparent Overview + Sign-in returning to /hub/ads
  if (authStatus === 'unauthenticated') {
    return (
      <section className="overflow-hidden rounded-3xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xs">
        <div className="bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] p-6 sm:p-9 text-white space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4DD8E8]/35 bg-[#08BCD4]/15 px-3 py-1 text-xs font-bold text-[#4DD8E8]">
              <Megaphone className="w-3.5 h-3.5" />
              <span>{text('إعلانات دعيدر · D Ads', 'Campaign Builder · D Ads')}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
              {text('متاح حتى بدون متجر · بلا صرف قبل موافقتك', 'No store required · Zero spend without approval')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
            {text(
              'جهّز حملتك الإعلانية على Meta بضوابط الميزانية وسقف الإنفاق الواضح',
              'Plan Meta ad campaigns with clear spend caps and financial safety checks'
            )}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {text(
              'اختر منتجًا من متجرك أو رابطًا لنشاطك المستقل، وحدد الجمهور والميزانية وسقف الإنفاق مع فصل تام بين ميزانيتك الإعلانية ورسوم المنصة (0 ج.م). حفظ المسودة لا يخصم أي أموال، بينما ينتظر الإطلاق التلقائي اعتماد Meta Marketing API الرسمي.',
              'Import a store product or promote any standalone URL, configure audience and spend caps with 0 Daidar surcharge, and verify currency/billing rules before launch. Saving drafts never spends money; live execution awaits Meta Marketing API OAuth.'
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={loginHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
            >
              <Lock className="w-4 h-4" />
              <span>{text('سجّل الدخول لفتح معالج D Ads', 'Sign In to Open D Ads')}</span>
              <Arrow className="w-4 h-4" />
            </Link>
            <Link
              href={servicesHref}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-5 text-sm font-semibold text-white"
            >
              {text('تصفح جميع الخدمات', 'Browse All Services')}
            </Link>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {ADS_PROVIDERS.map((pid) => {
            const spec = ADS_PROVIDER_SPECS[pid];
            return (
              <div
                key={pid}
                className="rounded-2xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm font-bold text-[#081525] dark:text-white">
                    {ar ? spec.labelAr : spec.labelEn}
                  </strong>
                  <StatusBadge
                    tone={spec.wizardEnabled ? 'info' : 'neutral'}
                    withDot
                    label={
                      spec.wizardEnabled
                        ? text('المعالج جاهز · الربط قيد الاعتماد', 'Wizard Ready · OAuth Pending')
                        : text('المرحلة الثانية (292)', 'Phase 2 (292)')
                    }
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ar ? spec.noteAr : spec.noteEn}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // 3. Authenticated Workspace
  const draftsCount = campaigns.filter((c) => c.status === 'draft').length;
  const readyCount = campaigns.filter((c) => c.status === 'ready_pending_oauth').length;

  return (
    <div className="space-y-6">
      <PageSectionHeader
        title={text('إعداد ومسودات الحملات الإعلانية (D Ads)', 'Ad Campaign Drafts & Safety Wizard (D Ads)')}
        subtitle={text(
          'جهّز حملات Meta لمنتجك أو نشاطك المستقل مع فحص العملة ووسيلة الدفع والرابط وسقف الإنفاق — دون أي خصم مالي.',
          'Configure Meta ad drafts for your store or standalone business with strict currency, billing, URL & spend-cap guards.'
        )}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-4 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{text('تحديث', 'Refresh')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetWizard();
                setActiveTab('wizard');
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
              <span>{text('حملة جديدة', 'New Draft')}</span>
            </button>
          </div>
        }
      />

      {/* Financial Protection & External Integration Notice */}
      <IntegrationRequirementCard
        isArabic={ar}
        title={text('متطلبات الإطلاق الفعلي للحملات الإعلانية (D Ads)', 'Live Campaign Launch Requirements (D Ads)')}
        summary={text(
          'حفظ المسودات وفحص الميزانية وسقف الإنفاق يعمل الآن مجانًا وبدون أي خصم مالي. لإطلاق الحملات فعليًا على حساب التاجر الإعلاني يلزم اعتماد واجهات الإعلانات الرسمية.',
          'Drafting and financial safety checks work right now with zero spend. Live campaign execution requires official Ads API OAuth approval.'
        )}
        worksNow={text(
          'معالج إعداد الحملات، استيراد منتجات متجري أو رابط مستقل، فحص اختلاف العملة وغياب وسيلة الدفع والرابط المعطل والحد الأدنى للميزانية وسقف الإنفاق، وفصل رسوم دعيدر (= 0) تعمل الآن.',
          'Campaign wizard, store product import or standalone URL, currency/billing/URL/budget/spend-cap validation, and 0 Daidar fee separation work today.'
        )}
        requirements={[
          {
            provider: text('Meta Marketing API (إعلانات فيسبوك وإنستجرام)', 'Meta Marketing API (Facebook & Instagram Ads)'),
            requirement: text(
              'اعتماد Meta Business App لصلاحية ads_management + ربط حساب التاجر الإعلاني ووسيلة الدفع داخل Meta Business.',
              'Meta Business App approval for ads_management + merchant ad account with active billing inside Meta Business.'
            ),
            envOrScope: 'META_APP_ID · META_APP_SECRET · ads_management · ads_read',
          },
          {
            provider: text('Google Ads API & TikTok Marketing API (المرحلة الثانية — 292)', 'Google Ads API & TikTok Marketing API (Phase 2 — 292)'),
            requirement: text(
              'مفتاح مطوّر Google Ads (Developer Token) واعتماد TikTok Marketing API للحملات متعددة المنصات.',
              'Google Ads Developer Token & TikTok Marketing API approval for cross-network campaigns.'
            ),
            envOrScope: 'GOOGLE_ADS_DEVELOPER_TOKEN · TIKTOK_ADS_APP_ID',
          },
        ]}
        costNote={text('تُخصم الميزانية الإعلانية مباشرة من حساب التاجر لدى المنصة الإعلانية فقط بعد موافقته الصريحة؛ رسوم دعيدر الإضافية = 0.', 'Ad spend is billed directly by the ad network to the merchant only after explicit approval; Daidar surcharge = 0.')}
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={text('مسودات الحملات', 'Campaign Drafts')} value={String(draftsCount)} icon={FileText} tone="neutral" />
        <StatCard label={text('جاهز بانتظار Meta OAuth', 'Ready (Pending OAuth)')} value={String(readyCount)} icon={Target} tone="info" />
        <StatCard label={text('الإنفاق الفعلي الآن', 'Actual Spend Now')} value="0" icon={Coins} tone="success" />
        <StatCard label={text('رسوم دعيدر الإضافية', 'Daidar Ad Fee')} value="0" icon={CreditCard} tone="success" />
      </div>

      <FilterPills
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as 'wizard' | 'campaigns' | 'accounts')}
        options={[
          { id: 'wizard', label: text('معالج إعداد الإعلان', 'Campaign Setup Wizard') },
          { id: 'campaigns', label: text('لوحة مسودات الحملات', 'Saved Campaigns'), count: campaigns.length },
          { id: 'accounts', label: text('الحسابات الإعلانية والتكامل', 'Ad Accounts & Integration') },
        ]}
      />

      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-center gap-3 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 flex items-center gap-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: CAMPAIGN WIZARD + LIVE COST/SAFETY SUMMARY (Screens 096–100) */}
      {activeTab === 'wizard' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Guided Steps */}
          <section className="xl:col-span-7 rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 space-y-6 shadow-xs">
            {/* Step 1: Source & Meta Account */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-bold text-[#081525] dark:text-white flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#08BCD4]" />
                  <span>{text('1. مصدر الإعلان وحساب Meta الإعلاني', '1. Source & Meta Ad Account')}</span>
                </h2>
                {editingId && (
                  <button type="button" onClick={resetWizard} className="text-xs font-bold text-[#066C7F] dark:text-[#4DD8E8] hover:underline cursor-pointer">
                    {text('بدء مسودة جديدة', 'Start new draft')}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceType('standalone');
                    setSourceProduct(null);
                  }}
                  className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                    workspaceType === 'standalone'
                      ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                      : 'border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {text('نشاط مستقل / رابط مباشر (بدون متجر)', 'Standalone Business / Direct URL')}
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceType('store')}
                  className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                    workspaceType === 'store'
                      ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                      : 'border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {text('استيراد منتج من متجري', 'Import Store Product')} ({products.length})
                </button>
              </div>

              {workspaceType === 'store' && products.length > 0 && (
                <select
                  aria-label={text('اختر منتجًا من متجرك', 'Select store product')}
                  value={sourceProduct?.id || ''}
                  onChange={(e) => handleImportProduct(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-sm text-[#081525] dark:text-white"
                >
                  <option value="">{text('— اختر منتجًا لاستيراد صورته ورابطه —', '— Pick a product to import its image & URL —')}</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.price} {p.currency}
                    </option>
                  ))}
                </select>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder={text('اسم الحملة (مثال: عرض الشتاء - مصر)', 'Campaign Name (e.g. Winter Offer - Egypt)')}
                  className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs sm:text-sm text-[#081525] dark:text-white"
                />
                <input
                  type="text"
                  value={pageRef}
                  onChange={(e) => setPageRef(e.target.value)}
                  placeholder={text('صفحة فيسبوك المرتبطة', 'Facebook Page Name / ID')}
                  className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs sm:text-sm text-[#081525] dark:text-white"
                />
                <input
                  type="text"
                  value={adAccountRef}
                  onChange={(e) => setAdAccountRef(e.target.value)}
                  placeholder={text('معرّف الحساب الإعلاني (act_...)', 'Meta Ad Account ID (act_...)')}
                  className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs sm:text-sm text-[#081525] dark:text-white"
                />
                <div className="flex items-center gap-2">
                  <select
                    aria-label={text('عملة الحساب الإعلاني', 'Ad account billing currency')}
                    value={adAccountCurrency}
                    onChange={(e) => setAdAccountCurrency(e.target.value as AdsCurrency)}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-bold text-[#081525] dark:text-white"
                  >
                    {ADS_CURRENCIES.map((cur) => (
                      <option key={cur} value={cur}>
                        {text(`عملة الحساب: ${cur}`, `Account: ${cur}`)}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#081525] dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adAccountHasPayment}
                      onChange={(e) => setAdAccountHasPayment(e.target.checked)}
                      className="h-4 w-4 accent-[#08BCD4]"
                    />
                    <span>{text('وسيلة دفع مفعّلة', 'Billing Active')}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Step 2: Objective & Audience */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#1E3A5F]">
              <h2 className="text-sm sm:text-base font-bold text-[#081525] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#08BCD4]" />
                <span>{text('2. الهدف الإعلاني والجمهور المستهدف', '2. Objective & Target Audience')}</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ADS_OBJECTIVES.map((oid) => {
                  const spec = ADS_OBJECTIVE_SPECS[oid];
                  const active = objective === oid;
                  return (
                    <button
                      key={oid}
                      type="button"
                      onClick={() => setObjective(oid)}
                      className={`text-start rounded-xl border p-3 cursor-pointer transition-all ${
                        active
                          ? 'border-[#08BCD4] bg-cyan-50/70 dark:bg-[#08BCD4]/10 ring-1 ring-[#08BCD4]'
                          : 'border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525]'
                      }`}
                    >
                      <strong className="block text-xs font-bold text-[#081525] dark:text-white">
                        {ar ? spec.labelAr : spec.labelEn}
                      </strong>
                      <span className="text-[11px] text-slate-600 dark:text-slate-400">
                        {ar ? spec.descAr : spec.descEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  aria-label={text('الدولة المستهدفة', 'Target Country')}
                  value={targetCountry}
                  onChange={(e) => setTargetCountry(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-semibold text-[#081525] dark:text-white"
                >
                  {ADS_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {ar ? c.labelAr : c.labelEn}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={text('الفئة', 'Gender')}
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'all' | 'male' | 'female')}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-semibold text-[#081525] dark:text-white"
                >
                  <option value="all">{text('الجميع', 'All')}</option>
                  <option value="male">{text('رجال', 'Men')}</option>
                  <option value="female">{text('نساء', 'Women')}</option>
                </select>
                <input
                  type="number"
                  min="18"
                  max="65"
                  value={ageMin}
                  onChange={(e) => setAgeMin(e.target.value)}
                  placeholder={text('من عمر', 'Min Age')}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs text-[#081525] dark:text-white"
                />
                <input
                  type="number"
                  min="18"
                  max="65"
                  value={ageMax}
                  onChange={(e) => setAgeMax(e.target.value)}
                  placeholder={text('إلى عمر', 'Max Age')}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs text-[#081525] dark:text-white"
                />
              </div>

              <input
                type="text"
                value={audienceSummary}
                onChange={(e) => setAudienceSummary(e.target.value)}
                placeholder={text('ملاحظات الاهتمامات والمدن (مثال: القاهرة والجيزة — مهتمون بالتسوق أونلاين)', 'Cities & interests (e.g. Cairo & Giza — Online shoppers)')}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
              />
            </div>

            {/* Step 3: Ad Copy, Existing Creative & Destination Link */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#1E3A5F]">
              <h2 className="text-sm sm:text-base font-bold text-[#081525] dark:text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#08BCD4]" />
                <span>{text('3. محتوى الإعلان والرابط والتتبع', '3. Ad Copy, Existing Creative & Tracking')}</span>
              </h2>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={text('عنوان الإعلان الجذاب', 'Ad Headline')}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-sm text-[#081525] dark:text-white"
              />
              <textarea
                rows={3}
                value={primaryText}
                onChange={(e) => setPrimaryText(e.target.value)}
                placeholder={text('النص الأساسي للإعلان...', 'Primary ad text...')}
                className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-sm text-[#081525] dark:text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  dir="ltr"
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  placeholder="https://daidarsoluations.com/..."
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
                />
                <input
                  type="url"
                  dir="ltr"
                  value={creativeUrl}
                  onChange={(e) => setCreativeUrl(e.target.value)}
                  placeholder={text('رابط صورة جاهزة (JPG/PNG/WEBP)', 'Existing image URL (JPG/PNG/WEBP)')}
                  className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
                />
              </div>
              <input
                type="text"
                dir="ltr"
                value={trackingPixelId}
                onChange={(e) => setTrackingPixelId(e.target.value)}
                placeholder={text('معرّف Meta Pixel للتتبع (اختياري)', 'Meta Pixel ID for conversion tracking (optional)')}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
              />
            </div>

            {/* Step 4: Budget, Duration, Spend Cap & Currency */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-[#1E3A5F]">
              <h2 className="text-sm sm:text-base font-bold text-[#081525] dark:text-white flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#08BCD4]" />
                <span>{text('4. الميزانية والعملة وسقف الإنفاق', '4. Budget, Currency & Spend Cap')}</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">{text('العملة', 'Currency')}</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as AdsCurrency)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-bold text-[#081525] dark:text-white"
                  >
                    {ADS_CURRENCIES.map((cur) => (
                      <option key={cur} value={cur}>
                        {cur} (min {ADS_MIN_DAILY_BUDGET[cur]}/d)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">{text('الميزانية اليومية', 'Daily Budget')}</label>
                  <input
                    type="number"
                    min="0"
                    value={dailyBudget}
                    onChange={(e) => {
                      setDailyBudget(e.target.value);
                      const nextTotal = (Number(e.target.value) || 0) * (Number(durationDays) || 1);
                      setSpendCap(String(nextTotal));
                    }}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-mono font-bold text-[#081525] dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">{text('المدة (أيام)', 'Days (1–90)')}</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={durationDays}
                    onChange={(e) => {
                      setDurationDays(e.target.value);
                      const nextTotal = (Number(dailyBudget) || 0) * (Number(e.target.value) || 1);
                      setSpendCap(String(nextTotal));
                    }}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-mono font-bold text-[#081525] dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">{text('سقف الإنفاق', 'Spend Cap')}</label>
                  <input
                    type="number"
                    min="0"
                    value={spendCap}
                    onChange={(e) => setSpendCap(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-mono font-bold text-[#081525] dark:text-white"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Right 5 cols: Live Cost Breakdown, Separation & Safety Review (Screen 100) */}
          <aside className="xl:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-4 shadow-xs">
              <h3 className="text-sm sm:text-base font-bold text-[#081525] dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#08BCD4]" />
                <span>{text('ملخص التكلفة والمراجعة الصريحة', 'Cost Summary & Explicit Review')}</span>
              </h3>

              {/* Strict Separation of Merchant Ad Spend vs Daidar Platform Fee */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">
                    {text('ميزانية التاجر الإعلانية (تدفع لـ Meta)', 'Merchant Ad Budget (Paid to Meta)')}
                  </span>
                  <strong dir="ltr" className="text-sm font-mono text-[#081525] dark:text-white">
                    {preflight.cost.merchantAdBudgetTotal.toLocaleString()} {preflight.cost.currency}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">
                    {text('سقف الإنفاق الأقصى للحملة', 'Hard Campaign Spend Cap')}
                  </span>
                  <strong dir="ltr" className="font-mono text-[#066C7F] dark:text-[#4DD8E8]">
                    {preflight.cost.spendCap.toLocaleString()} {preflight.cost.currency}
                  </strong>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 dark:border-[#1E3A5F]">
                  <span className="text-slate-600 dark:text-slate-300">
                    {text('رسوم منصة دعيدر الإضافية على الإعلان', 'Daidar Platform Ad Surcharge')}
                  </span>
                  <strong className="font-mono text-emerald-700 dark:text-emerald-300">
                    0 {preflight.cost.currency}
                  </strong>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{text('صاحب صلاحية التأكيد', 'Approval Authority')}</span>
                  <span className="font-bold text-[#081525] dark:text-slate-200">{accountName}</span>
                </div>
              </div>

              {/* Pre-Flight Blockers & Warnings */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-[#081525] dark:text-slate-200">
                  {text('نتيجة الفحص الوقائي قبل الإطلاق:', 'Pre-Flight Safety Check:')}
                </span>
                {preflight.blockers.length === 0 ? (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{text('جميع فحوصات الميزانية والعملة والرابط ووسيلة الدفع سليمة.', 'All budget, currency, billing & URL checks passed.')}</span>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {preflight.blockers.map((b) => (
                      <li
                        key={b.code}
                        className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2"
                      >
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{ar ? b.messageAr : b.messageEn}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {(ar ? preflight.warningsAr : preflight.warningsEn).map((w, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>

              {/* Explicit Confirmation Gate */}
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-xs font-semibold text-[#081525] dark:text-slate-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spendConfirmed}
                  onChange={(e) => setSpendConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#08BCD4]"
                />
                <span>
                  {text(
                    'أؤكد مراجعة الميزانية والعملة وسقف الإنفاق وأعلم أنه لن يتم خصم أي مبلغ قبل ربط Meta Marketing API وتأكيد الإطلاق.',
                    'I confirm reviewing the budget, currency & spend cap, and understand zero money is charged prior to Meta API OAuth.'
                  )}
                </span>
              </label>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSave('draft')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#081525] hover:bg-slate-50 dark:hover:bg-[#132945] px-4 text-xs sm:text-sm font-bold text-[#081525] dark:text-white cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>{text('حفظ كمسودة (بلا تشغيل أو خصم)', 'Save as Draft (Zero Charge)')}</span>
                </button>
                <button
                  type="button"
                  disabled={busy || !spendConfirmed || !preflight.readyForSubmission}
                  onClick={() => void handleSave('ready_pending_oauth')}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] disabled:opacity-45 disabled:cursor-not-allowed px-4 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{text('اعتماد المسودة (بانتظار Meta OAuth)', 'Approve Draft (Pending Meta OAuth)')}</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: SAVED CAMPAIGNS DASHBOARD (Screen 094) */}
      {activeTab === 'campaigns' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'draft', 'ready_pending_oauth', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] rounded-xl px-3.5 text-xs font-bold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                    : 'border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] text-slate-600 dark:text-slate-300'
                }`}
              >
                {st === 'all'
                  ? text('الكل', 'All')
                  : st === 'draft'
                    ? text('مسودة', 'Draft')
                    : st === 'ready_pending_oauth'
                      ? text('جاهز بانتظار Meta OAuth', 'Ready (Pending OAuth)')
                      : text('ملغي', 'Cancelled')}
              </button>
            ))}
          </div>

          {loading ? (
            <WorkspaceSkeleton />
          ) : filteredCampaigns.length === 0 ? (
            <EmptyStateCard
              icon={Megaphone}
              title={text('لا توجد مسودات حملات إعلانية بعد', 'No ad campaign drafts yet')}
              description={text(
                'استخدم معالج D Ads لتجهيز مسودة حملة Meta ومراجعة سقف الإنفاق والعملة قبل الربط الرسمي.',
                'Use the D Ads wizard to configure a Meta campaign draft with spend caps and pre-flight validation.'
              )}
              actions={
                <button
                  type="button"
                  onClick={() => setActiveTab('wizard')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <Megaphone className="w-4 h-4" />
                  <span>{text('افتح معالج الإعلانات', 'Open Ad Wizard')}</span>
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCampaigns.map((c) => (
                <article
                  key={c.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-sm font-bold text-[#081525] dark:text-white">{c.campaign_name}</strong>
                    <StatusBadge
                      tone={c.status === 'ready_pending_oauth' ? 'warning' : c.status === 'cancelled' ? 'neutral' : 'info'}
                      withDot
                      label={
                        c.status === 'ready_pending_oauth'
                          ? text('جاهز · بانتظار Meta OAuth', 'Ready · Pending Meta OAuth')
                          : c.status === 'cancelled'
                            ? text('ملغي', 'Cancelled')
                            : text('مسودة (لا صرف)', 'Draft (0 Spend)')
                      }
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F5F8FA] dark:bg-[#081525] p-3 text-xs">
                    <div>
                      <span className="block text-[10px] text-slate-500">{text('الميزانية المخططة', 'Planned Budget')}</span>
                      <strong dir="ltr" className="font-mono text-[#081525] dark:text-white">
                        {c.total_budget.toLocaleString()} {c.currency}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500">{text('سقف الإنفاق', 'Spend Cap')}</span>
                      <strong dir="ltr" className="font-mono text-[#066C7F] dark:text-[#4DD8E8]">
                        {c.spend_cap.toLocaleString()} {c.currency}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500">{text('الإنفاق الفعلي', 'Actual Spend')}</span>
                      <strong dir="ltr" className="font-mono text-emerald-700 dark:text-emerald-300">
                        0 {c.currency}
                      </strong>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-[#1E3A5F]">
                    <button
                      type="button"
                      onClick={() => handleEditCampaign(c)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A5F] px-3 text-xs font-bold text-[#081525] dark:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{text('تعديل ومراجعة', 'Edit & Review')}</span>
                    </button>
                    {c.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => void handleCancelCampaign(c.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-200 dark:border-amber-800 px-3 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{text('إلغاء', 'Cancel')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteCampaign(c.id)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{text('حذف', 'Delete')}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: AD ACCOUNTS & PROVIDER INTEGRATION STATUS */}
      {activeTab === 'accounts' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ADS_PROVIDERS.map((pid) => {
            const spec = ADS_PROVIDER_SPECS[pid];
            return (
              <div
                key={pid}
                className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#081525] dark:text-white">
                    {ar ? spec.labelAr : spec.labelEn}
                  </h3>
                  <StatusBadge
                    tone={spec.wizardEnabled ? 'warning' : 'neutral'}
                    withDot
                    label={spec.wizardEnabled ? text('بانتظار OAuth', 'Pending OAuth') : text('المرحلة 2', 'Phase 2')}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ar ? spec.noteAr : spec.noteEn}
                </p>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
