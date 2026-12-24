import React, { useEffect, useState } from 'react';
import { Search, Globe, ExternalLink, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import type { StoreSeoBundle } from '../types';

interface Props {
  storeId: string;
  storeName: string;
  isArabic: boolean;
}

export const StoreSeoSettingsCard: React.FC<Props> = ({ storeId, storeName, isArabic }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bundle, setBundle] = useState<StoreSeoBundle | null>(null);
  const [previewLang, setPreviewLang] = useState<'ar' | 'en'>(isArabic ? 'ar' : 'en');

  const [titleAr, setTitleAr] = useState('');
  const [descAr, setDescAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descEn, setDescEn] = useState('');
  const [ogImage, setOgImage] = useState('');
  const [allowIndexing, setAllowIndexing] = useState(true);
  const [gscToken, setGscToken] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getStoreSeo(storeId)
      .then((res) => {
        if (!active || !res) return;
        setBundle(res);
        setTitleAr(res.seo.seo_title_ar || '');
        setDescAr(res.seo.seo_description_ar || '');
        setTitleEn(res.seo.seo_title_en || '');
        setDescEn(res.seo.seo_description_en || '');
        setOgImage(res.seo.og_image_url || '');
        setAllowIndexing(res.seo.allow_indexing !== 0);
        setGscToken(res.seo.gsc_verification_token || '');
      })
      .catch(() => {
        if (active) setError(isArabic ? 'تعذر تحميل إعدادات SEO' : 'Could not load SEO settings');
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
    setSaved(false);
    try {
      const next = await api.updateStoreSeo(storeId, {
        seo_title_ar: titleAr.trim(),
        seo_description_ar: descAr.trim(),
        seo_title_en: titleEn.trim(),
        seo_description_en: descEn.trim(),
        og_image_url: ogImage.trim(),
        allow_indexing: allowIndexing,
        gsc_verification_token: gscToken.trim(),
      });
      setBundle(next);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : isArabic ? 'تعذر الحفظ' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const previewTitle =
    previewLang === 'ar'
      ? titleAr.trim() || bundle?.meta_ar.title || storeName
      : titleEn.trim() || bundle?.meta_en.title || storeName;

  const previewDesc =
    previewLang === 'ar'
      ? descAr.trim() || bundle?.meta_ar.description || ''
      : descEn.trim() || bundle?.meta_en.description || '';

  const previewUrl = bundle?.base_url || `https://daidarsoluations.com/s/${storeId}`;
  const sitemapHref = `/api/store/stores/${encodeURIComponent(storeId)}/seo/sitemap.xml`;
  const robotsHref = `/api/store/stores/${encodeURIComponent(storeId)}/seo/robots.txt`;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[#067A8E]" />
            <h3 className="text-base font-black text-[#081525]">
              {isArabic ? 'تحسين محركات البحث للمتجر (Custom SEO)' : 'Store Custom SEO'}
            </h3>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {isArabic
              ? 'خصص عنوان ووصف متجرك بالعربية والإنجليزية وخريطة الموقع (Sitemap) والبيانات المنظمة (JSON-LD) مع عزل كامل لمتجرك.'
              : 'Customize your store title, description, OG image, sitemap, and Product JSON-LD isolated to your store.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={sitemapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5 text-[#067A8E]" />
            <span>sitemap.xml</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>
          <a
            href={robotsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <span>robots.txt</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>
        </div>
      </div>

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isArabic ? 'جارٍ تحميل إعدادات SEO...' : 'Loading SEO settings...'}</span>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {/* Live Google SERP Preview */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-700">
                {isArabic ? 'معاينة نتيجة البحث في Google' : 'Search result preview'}
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewLang('ar')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    previewLang === 'ar' ? 'bg-[#081525] text-white' : 'text-slate-600'
                  }`}
                >
                  العربية
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    previewLang === 'en' ? 'bg-[#081525] text-white' : 'text-slate-600'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            <div
              dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
              className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-1"
            >
              <div dir="ltr" className="text-[11px] text-emerald-700 font-mono truncate">
                {previewUrl}
              </div>
              <div className="text-sm font-bold text-[#1a0dab] line-clamp-1">{previewTitle}</div>
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{previewDesc}</p>
            </div>
          </div>

          {/* AR / EN Meta Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                  <label>{isArabic ? 'عنوان SEO (عربي)' : 'SEO Title (Arabic)'}</label>
                  <span className="text-[11px] text-slate-500">{titleAr.length}/70</span>
                </div>
                <input
                  type="text"
                  maxLength={70}
                  value={titleAr}
                  onChange={(e) => {
                    setTitleAr(e.target.value);
                    setSaved(false);
                  }}
                  placeholder={bundle?.meta_ar.title || storeName}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                  <label>{isArabic ? 'وصف SEO (عربي)' : 'Meta Description (Arabic)'}</label>
                  <span className="text-[11px] text-slate-500">{descAr.length}/165</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={165}
                  value={descAr}
                  onChange={(e) => {
                    setDescAr(e.target.value);
                    setSaved(false);
                  }}
                  placeholder={bundle?.meta_ar.description || ''}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs resize-none"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                  <label>{isArabic ? 'عنوان SEO (إنجليزي)' : 'SEO Title (English)'}</label>
                  <span className="text-[11px] text-slate-500">{titleEn.length}/70</span>
                </div>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={70}
                  value={titleEn}
                  onChange={(e) => {
                    setTitleEn(e.target.value);
                    setSaved(false);
                  }}
                  placeholder={bundle?.meta_en.title || storeName}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                  <label>{isArabic ? 'وصف SEO (إنجليزي)' : 'Meta Description (English)'}</label>
                  <span className="text-[11px] text-slate-500">{descEn.length}/165</span>
                </div>
                <textarea
                  rows={2}
                  dir="ltr"
                  maxLength={165}
                  value={descEn}
                  onChange={(e) => {
                    setDescEn(e.target.value);
                    setSaved(false);
                  }}
                  placeholder={bundle?.meta_en.description || ''}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs resize-none"
                />
              </div>
            </div>
          </div>

          {/* OG Image & Optional GSC Verification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isArabic ? 'رابط صورة المشاركة OG Image (https اختياري)' : 'Open Graph Image URL (https optional)'}
              </label>
              <input
                type="url"
                dir="ltr"
                value={ogImage}
                onChange={(e) => {
                  setOgImage(e.target.value);
                  setSaved(false);
                }}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isArabic ? 'رمز تحقق Google Search Console (اختياري)' : 'Google Search Console Token (optional)'}
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={128}
                value={gscToken}
                onChange={(e) => {
                  setGscToken(e.target.value);
                  setSaved(false);
                }}
                placeholder="google-site-verification token"
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          {/* Safe Indexing Switch */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-[#081525]">
                {isArabic ? 'السماح لمحركات البحث بفهرسة الصفحات العامة للمتجر' : 'Allow search engines to index public store pages'}
              </div>
              <div className="text-[11px] text-slate-600">
                {isArabic
                  ? 'صفحات السلة وإتمام الطلب ولوحة الإدارة مستبعدة تلقائيًا من الفهرسة لحماية الخصوصية.'
                  : 'Cart, checkout, account, and admin pages are automatically excluded from indexing.'}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allowIndexing}
                onChange={(e) => {
                  setAllowIndexing(e.target.checked);
                  setSaved(false);
                }}
                className="w-5 h-5 accent-[#08BCD4] rounded cursor-pointer"
              />
              <span className="text-xs font-extrabold text-[#081525]">
                {allowIndexing ? 'index, follow' : 'noindex, nofollow'}
              </span>
            </label>
          </div>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isArabic
                ? 'تساعد إعدادات SEO محركات البحث على قراءة متجرك ومنتجاتك بدقة، ولا تضمن ترتيبًا محددًا في نتائج Google.'
                : 'SEO settings help search engines understand your store accurately; they do not guarantee specific Google rankings.'}
            </span>
          </p>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-xs font-bold">
              {error}
            </div>
          )}

          {saved && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-3 py-2 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isArabic ? 'تم حفظ إعدادات SEO وتحديث بيانات المتجر.' : 'SEO settings saved successfully.'}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525] font-extrabold text-xs inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isArabic ? 'حفظ إعدادات SEO' : 'Save SEO settings'}</span>
          </button>
        </form>
      )}
    </section>
  );
};
