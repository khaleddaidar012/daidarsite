'use client'

import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Globe,
  Lock,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
} from 'lucide-react'
import type { AdminLocale, AdminTab, HubCatalog, HubRelease } from '../types'
import { adminApi } from '../api'
import { servicePaymentNumbers } from '@/lib/system-management'
import { ErrorBanner, PageHeader, SectionTabs, StatusBadge } from '../ui/Primitives'

type SettingsTab = 'general' | 'payment' | 'integrations' | 'security'

export function SettingsView({
  locale,
  onNavigate,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  onNavigate: (tab: AdminTab) => void
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [tab, setTab] = useState<SettingsTab>('general')
  const [catalog, setCatalog] = useState<HubCatalog | null>(null)
  const [releases, setReleases] = useState<HubRelease[]>([])
  const [ecoConfig, setEcoConfig] = useState<{ google?: boolean; hubOrigin?: string; storeOrigin?: string } | null>(null)
  const [domainConnected, setDomainConnected] = useState<boolean | null>(null)
  const [commercialDraft, setCommercialDraft] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadAll = async () => {
    setLoading(true)
    setError('')
    try {
      const [cat, rels, cfg, dom] = await Promise.all([
        adminApi.getHubCatalog(),
        adminApi.getHubReleases().catch(() => []),
        adminApi.getEcosystemConfig().catch(() => null),
        adminApi.getDomainSettings().catch(() => null),
      ])
      setCatalog(cat)
      setCommercialDraft(!!cat.commercialEnabled)
      setReleases(rels)
      setEcoConfig(cfg)
      setDomainConnected(dom ? !!dom.connected : null)
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل إعدادات النظام' : 'Failed to load settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dirty = catalog !== null && commercialDraft !== !!catalog.commercialEnabled
  const hasPublishedRelease = releases.some((r) => r.published === 1)
  const flowAvailable = !!catalog?.products.find((p) => p.id === 'daidar-flow')?.available
  const canEnableCommercial = hasPublishedRelease && flowAvailable

  const saveGeneralSettings = async () => {
    if (!catalog) return
    setSaving(true)
    try {
      const res = await adminApi.saveHubCatalog({
        ...catalog,
        commercialEnabled: commercialDraft,
      })
      setCatalog(res.catalog)
      setCommercialDraft(!!res.catalog.commercialEnabled)
      notify('success', ar ? 'تم حفظ إعدادات التشغيل التجاري بنجاح' : 'Commercial settings saved')
      onDataChanged()
    } catch (e) {
      notify('error', ar ? 'تعذر حفظ الإعدادات' : 'Failed to save settings', e instanceof Error ? e.message : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'إعدادات النظام' : 'System Settings'}
        description={
          ar
            ? 'إعدادات التشغيل التجاري، قنوات الدفع، حالة التكامل والمصادقة، وضوابط الأمان — بدون أي تكرار لأقسام أخرى.'
            : 'Commercial mode, payment channels, SSO/Cloudflare status, and security controls.'
        }
        actions={
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{ar ? 'تحديث' : 'Refresh'}</span>
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadAll()} />}

      <SectionTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'general', label: ar ? 'التشغيل التجاري' : 'Commercial Mode' },
          { id: 'payment', label: ar ? 'قنوات الدفع' : 'Payment Info' },
          { id: 'integrations', label: ar ? 'التكامل والمصادقة' : 'Integrations & SSO' },
          { id: 'security', label: ar ? 'الأمان والحماية' : 'Security & Policies' },
        ]}
      />

      {tab === 'general' && catalog && (
        <div className="max-w-3xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#008CCF]/10 text-[#008CCF]">
                <Settings className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {ar ? 'تفعيل البيع التجاري للأنظمة البرمجية' : 'Enable Commercial Software Sales'}
                </h2>
                <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
                  {ar
                    ? 'عند التفعيل، تتحول طلبات دعيدر فلو من الوضع التجريبي (Demo) إلى طلبات دفع حقيقي (InstaPay) قابلة للاعتماد وإصدار التراخيص.'
                    : 'When enabled, Daidar Flow orders switch from Demo mode to commercial InstaPay orders.'}
                </p>
              </div>
            </div>
            <StatusBadge
              status={catalog.commercialEnabled ? 'active' : 'demo'}
              locale={locale}
              labelOverride={catalog.commercialEnabled ? (ar ? 'تجاري مفعل' : 'Commercial Live') : ar ? 'وضع تجريبي' : 'Demo Mode'}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
              <span className="font-bold">{ar ? 'توفر منتج Daidar Flow' : 'Daidar Flow Available'}</span>
              <StatusBadge status={flowAvailable ? 'active' : 'draft'} locale={locale} />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
              <span className="font-bold">{ar ? 'وجود إصدار منشور على R2' : 'Published R2 Release'}</span>
              <StatusBadge status={hasPublishedRelease ? 'published' : 'unpublished'} locale={locale} />
            </div>
          </div>

          {!canEnableCommercial && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {ar
                  ? 'لا يمكن تفعيل البيع التجاري على الخادم قبل إتاحة منتج Daidar Flow ونشر إصدار واحد على الأقل من قسم «الإصدارات».'
                  : 'Server enforces both Daidar Flow availability and a published release before enabling commercial sales.'}
              </span>
            </div>
          )}

          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-4 hover:border-[#008CCF]/50 dark:border-slate-800">
            <div>
              <p className="text-sm font-black text-slate-900 dark:text-white">
                {ar ? 'تفعيل البيع التجاري المباشر' : 'Commercial Mode Toggle'}
              </p>
              <p className="text-xs text-slate-500">
                {ar ? 'إلغاء التفعيل يعيد الطلبات الجديدة إلى الوضع التجريبي الآمن.' : 'Disabling returns new orders to Demo mode.'}
              </p>
            </div>
            <input
              type="checkbox"
              disabled={!canEnableCommercial && !commercialDraft}
              checked={commercialDraft}
              onChange={(e) => setCommercialDraft(e.target.checked)}
              className="h-5 w-5 accent-[#008CCF]"
            />
          </label>

          {dirty && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 dark:border-sky-900 dark:bg-sky-950/30">
              <span className="text-xs font-extrabold text-[#008CCF] dark:text-[#38BDF8]">
                {ar ? 'لديك تغييرات غير محفوظة.' : 'You have unsaved changes.'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCommercialDraft(!!catalog.commercialEnabled)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {ar ? 'تراجع' : 'Discard'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveGeneralSettings()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#008CCF] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? '...' : ar ? 'حفظ التغييرات' : 'Save Changes'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'payment' && (
        <div className="max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-[#008CCF]" />
            <h2 className="text-base font-black">{ar ? 'قنوات التحصيل المعتمدة' : 'Configured Payment Channels'}</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs font-bold text-slate-500">InstaPay</p>
              <p className="mt-1 font-mono text-lg font-black text-slate-900 dark:text-white" dir="ltr">
                {servicePaymentNumbers.instapay}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-xs font-bold text-slate-500">{ar ? 'فودافون كاش' : 'Vodafone Cash'}</p>
              <p className="mt-1 font-mono text-lg font-black text-slate-900 dark:text-white" dir="ltr">
                {servicePaymentNumbers.vodafone}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-extrabold">{ar ? 'إعدادات تسعير الدومينات وسعر الصرف' : 'Domain FX & Margin Settings'}</p>
              <p className="text-xs text-slate-500">
                {ar ? 'تُدار من قسم الدومينات للحفاظ على فصل المسؤوليات.' : 'Managed inside the Domains section.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('domains')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#008CCF] hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{ar ? 'فتح إعدادات الدومينات' : 'Open Domains'}</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'integrations' && (
        <div className="max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <h2 className="text-base font-black">{ar ? 'حالة التكامل والمصادقة الموحدة' : 'SSO & Platform Integrations'}</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <div className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-bold">{ar ? 'تسجيل الدخول عبر Google (OIDC + PKCE)' : 'Google Sign-In (OIDC + PKCE)'}</p>
                <p className="text-xs text-slate-500">{ar ? 'مفاتيح العميل محفوظة على الخادم فقط.' : 'Credentials stored strictly server-side.'}</p>
              </div>
              <StatusBadge status={ecoConfig?.google ? 'active' : 'unpublished'} locale={locale} labelOverride={ecoConfig?.google ? (ar ? 'مفعل' : 'Configured') : ar ? 'غير مضبوط' : 'Not set'} />
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-bold">{ar ? 'تكامل Cloudflare DNS / Domains' : 'Cloudflare DNS / Domains'}</p>
                <p className="text-xs text-slate-500">{ar ? 'لا تُعرض أي مفاتيح API أو رموز سرية في المتصفح.' : 'Zero tokens or keys exposed to the client.'}</p>
              </div>
              <StatusBadge status={domainConnected ? 'active' : 'unpublished'} locale={locale} labelOverride={domainConnected ? (ar ? 'متصل' : 'Connected') : ar ? 'بحاجة ضبط' : 'Check server'} />
            </div>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="max-w-3xl space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0D1D33]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-black">{ar ? 'قواعد الأمان المفعّلة على الخادم' : 'Server-Enforced Security Controls'}</h2>
          </div>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300">
            {[
              ar ? 'فحص صلاحيات platform_admin + Origin CSRF على كل طلب إداري.' : 'platform_admin + same-origin CSRF enforcement on all admin routes.',
              ar ? 'منع الدمج التلقائي للحسابات القديمة بالاسم أو الهاتف أو البريد — الربط يتم بإثبات ملكية صريح فقط.' : 'No auto-merging legacy accounts by name/phone/email — explicit proof only.',
              ar ? 'منع اعتماد الطلبات التجريبية (Demo) كمدفوعات حقيقية.' : 'Demo orders cannot be approved as real payments.',
              ar ? 'توقيع تراخيص الأنظمة بخوارزمية Ed25519 وقفل الجهاز + سجل تدقيق كامل.' : 'Ed25519 signed licenses, device binding, and full audit logging.',
              ar ? 'إيقاف حساب العميل يحتفظ بكامل السجلات والاشتراكات بدون حذف تدميري.' : 'Customer deactivation retains all subscriptions and audit records.',
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs font-semibold dark:bg-slate-900/60">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008CCF]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 pt-2 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>{ar ? 'جميع قواعد الأمان محمية ومختبرة في الخادم.' : 'All security invariants verified by automated tests.'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
