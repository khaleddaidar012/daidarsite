import React, { useEffect, useState } from 'react';
import { ShieldCheck, Sparkles, Globe, AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { api } from '../services/api';
import type { StoreBrandingSettings } from '../types';

interface Props {
  storeId: string;
  storeName: string;
  isArabic: boolean;
  onOpenUpgrade: () => void;
  onOpenDomains: () => void;
}

export const BrandingSettingsCard: React.FC<Props> = ({
  storeId,
  storeName,
  isArabic,
  onOpenUpgrade,
  onOpenDomains,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [branding, setBranding] = useState<StoreBrandingSettings | null>(null);
  const [hideBranding, setHideBranding] = useState(false);
  const [customFooter, setCustomFooter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getStoreBranding(storeId)
      .then((res) => {
        if (!active || !res) return;
        setBranding(res);
        setHideBranding(res.hide_daidar_branding_requested);
        setCustomFooter(res.custom_footer_text || '');
      })
      .catch(() => {
        if (active) setError(isArabic ? 'تعذر تحميل إعدادات الهوية' : 'Could not load branding settings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId, isArabic]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const next = await api.updateStoreBranding(storeId, {
        hide_daidar_branding: hideBranding,
        custom_footer_text: customFooter.trim(),
      });
      setBranding(next);
      setHideBranding(next.hide_daidar_branding_requested);
      setCustomFooter(next.custom_footer_text || '');
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : isArabic ? 'تعذر الحفظ' : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const eligible = Boolean(branding?.eligible);
  const previewHidden = eligible && hideBranding;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-black text-[#081525]">
              {isArabic ? 'هوية واجهة المتجر (Remove Branding) والدومين' : 'Storefront Branding & Custom Domain'}
            </h3>
            {!loading && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  eligible
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {eligible ? <ShieldCheck className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                {eligible
                  ? isArabic ? 'مفعّلة (الباقة الذهبية)' : 'Active (Gold Plan)'
                  : isArabic ? 'متاحة في الباقة الذهبية' : 'Available on Gold Plan'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {isArabic
              ? 'إخفاء عبارة «developed by daidarsoluations» من تذييل واجهة المشتري فقط عبر الثيمات الخمسة، مع بقاء علامة دعيدر داخل لوحة الإدارة.'
              : 'Hide "developed by daidarsoluations" from the buyer storefront footer across all 5 themes. Admin dashboard branding remains unchanged.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDomains}
          className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#067A8E]" />
          <span>{isArabic ? 'إدارة الدومين المخصص' : 'Manage custom domain'}</span>
        </button>
      </div>

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isArabic ? 'جارٍ تحميل حالة الصلاحية...' : 'Loading entitlement...'}</span>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {/* Automatic Expiry Fallback Notice */}
          {branding?.fallback_active && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                {isArabic
                  ? 'تمت إعادة إظهار علامة دعيدر مؤقتًا لعدم نشاط الباقة الذهبية. بمجرد التجديد سيعود إخفاء العلامة تلقائيًا دون فقدان إعداداتك.'
                  : 'Daidar attribution is temporarily restored because the Gold plan is inactive. Renewing will automatically re-enable your saved preference.'}
              </span>
            </div>
          )}

          {/* Toggle Row */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 max-w-md">
              <div className="text-sm font-bold text-[#081525]">
                {isArabic ? 'إخفاء علامة دعيدر من واجهة المتجر' : 'Hide Daidar branding on storefront'}
              </div>
              <div className="text-xs text-slate-600">
                {isArabic
                  ? 'يعمل على جميع الثيمات الخمسة ولا يغيّر روابط المتجر أو الـ Canonical أو PWA.'
                  : 'Applies across all 5 themes without altering store URLs, canonicals, or PWA manifest.'}
              </div>
            </div>

            {eligible ? (
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideBranding}
                  onChange={(e) => {
                    setHideBranding(e.target.checked);
                    setSavedNotice(false);
                  }}
                  className="w-5 h-5 accent-[#08BCD4] rounded cursor-pointer"
                />
                <span className="text-xs font-extrabold text-[#081525]">
                  {hideBranding ? (isArabic ? 'مُفعّل' : 'Enabled') : (isArabic ? 'غير مُفعّل' : 'Off')}
                </span>
              </label>
            ) : (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="min-h-[40px] px-4 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isArabic ? 'الترقية للباقة الذهبية' : 'Upgrade to Gold'}</span>
              </button>
            )}
          </div>

          {/* Optional Custom Footer Text (when eligible) */}
          {eligible && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isArabic ? 'نص حقوق التذييل المخصص (اختياري)' : 'Custom storefront footer copyright (optional)'}
              </label>
              <input
                type="text"
                maxLength={120}
                value={customFooter}
                onChange={(e) => {
                  setCustomFooter(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder={isArabic ? `© جميع الحقوق محفوظة لـ ${storeName}` : `© All rights reserved to ${storeName}`}
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          )}

          {/* Live Mini-Preview */}
          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600 flex items-center justify-between">
              <span>{isArabic ? 'معاينة تذييل واجهة المشتري' : 'Storefront footer preview'}</span>
              <span>{previewHidden ? (isArabic ? 'هوية المتجر فقط' : 'Merchant-only') : 'Daidar Attribution'}</span>
            </div>
            <div className="bg-[#081525] text-white/80 py-3 px-4 text-center text-xs">
              {previewHidden ? (
                <span>{customFooter.trim() || `© ${storeName}`}</span>
              ) : (
                <span>
                  developed by <strong className="underline text-white">daidarsoluations</strong>
                </span>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-xs font-bold">
              {error}
            </div>
          )}

          {savedNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isArabic ? 'تم حفظ إعدادات هوية المتجر بنجاح.' : 'Storefront branding settings saved.'}</span>
            </div>
          )}

          {eligible && (
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] px-5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525] font-extrabold text-xs inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isArabic ? 'حفظ إعدادات الهوية' : 'Save branding settings'}</span>
            </button>
          )}
        </form>
      )}
    </section>
  );
};
