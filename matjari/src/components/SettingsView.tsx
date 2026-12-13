import React, { useEffect, useState } from 'react';
import { Save, Check, ShieldCheck, MessageCircle, AlertCircle, Sparkles } from 'lucide-react';
import { Product, Store, StoreThemeId } from '../types';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { resolveStoreThemeId } from '../../../shared/store-themes';
import { normalizeWhatsAppPhone } from '../../../shared/whatsapp';
import { StoreThemePicker } from './StoreThemePicker';
import { StoreLogoUploader } from './StoreLogoUploader';

interface SettingsViewProps {
  store: Store | null;
  products?: Product[];
  onRefresh: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ store, products = [], onRefresh }) => {
  const { t, isArabic } = useLanguage();
  const [name, setName] = useState(store?.name || '');
  const [activityType, setActivityType] = useState(store?.activity_type || '');
  const [whatsapp, setWhatsapp] = useState(store?.whatsapp_number || '');
  const [currency, setCurrency] = useState(store?.currency || (isArabic ? 'ج.م' : '$'));
  const [bio, setBio] = useState(store?.bio || '');
  const [heroEnabled, setHeroEnabled] = useState(store?.hero_enabled !== 0);
  const [heroTitle, setHeroTitle] = useState(store?.hero_title || '');
  const [heroProductId, setHeroProductId] = useState(store?.hero_product_id || '');
  const heroProducts = products.filter((product) => product.store_id === store?.id && product.is_available === 1 && product.image_data);
  const [logoData, setLogoData] = useState(store?.logo_data || '');
  const [themeId, setThemeId] = useState<StoreThemeId>(() => resolveStoreThemeId(store?.theme_id));

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setThemeId(resolveStoreThemeId(store?.theme_id));
  }, [store?.theme_id]);

  useEffect(() => {
    setLogoData(store?.logo_data || '');
  }, [store?.logo_data]);

  useEffect(() => {
    setHeroEnabled(store?.hero_enabled !== 0);
    setHeroTitle(store?.hero_title || '');
    setHeroProductId(store?.hero_product_id || '');
  }, [store?.id, store?.hero_enabled, store?.hero_title, store?.hero_product_id]);

  const handleSaveThemeOnly = async (nextTheme: StoreThemeId) => {
    await api.updateStoreTheme(nextTheme);
    setThemeId(nextTheme);
    await onRefresh();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMessage(
        isArabic
          ? 'لا يوجد اتصال بالإنترنت حاليًا. بياناتك محفوظة في النموذج — أعد المحاولة فور عودة الشبكة.'
          : 'You are offline. Your form edits are preserved — retry once connected.'
      );
      return;
    }
    if (!name.trim()) {
      setErrorMessage(isArabic ? 'يرجى إدخال اسم المتجر' : 'Please enter store name');
      return;
    }
    if (!whatsapp.trim()) {
      setErrorMessage(isArabic ? 'يرجى إدخال رقم الواتساب لضمان عمل مسار الطلبات' : 'Please enter WhatsApp number for checkout');
      return;
    }
    const normalizedWhatsapp = normalizeWhatsAppPhone(whatsapp);
    if (!normalizedWhatsapp) {
      setErrorMessage(
        isArabic
          ? 'رقم الواتساب غير صالح — أدخل رقمًا مصريًا من 11 رقمًا مثل 010xxxxxxxx أو رقمًا دوليًا برمز الدولة مثل 2010xxxxxxxx حتى يظهر زر الواتساب في متجرك.'
          : 'Invalid WhatsApp number — enter an 11-digit Egyptian number (e.g. 010xxxxxxxx) or international number with country code (e.g. 2010xxxxxxxx) so your store WhatsApp button works.'
      );
      return;
    }

    try {
      setIsSaving(true);
      setErrorMessage('');
      setSaveSuccess(false);

      await api.saveStore({
        id: store?.id || 'store-main',
        name: name.trim(),
        activity_type: activityType.trim(),
        whatsapp_number: whatsapp.trim(),
        currency,
        bio: bio.trim(),
        logo_data: logoData,
        theme_id: themeId,
        ...(themeId === 'catalog' && store ? {
          hero_enabled: heroEnabled ? 1 : 0,
          hero_title: heroTitle.trim(),
          hero_product_id: heroProducts.some((product) => product.id === heroProductId) ? heroProductId : null,
        } : {}),
      });

      await onRefresh();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || (isArabic ? 'تعذر حفظ التعديلات. حاول مرة أخرى.' : 'Error updating settings'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn max-w-4xl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 shadow-xs transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#0084d6] dark:text-sky-400 bg-[#e6f4fe] dark:bg-sky-950/60 px-3 py-1 rounded-full w-fit mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#0084d6] dark:text-sky-400" />
              <span>{isArabic ? 'إدارة تكوين المتجر' : 'Store Configuration'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {t('settings')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isArabic ? 'تعديل بيانات المتجر، معلومات التواصل، وإعدادات استلام الطلبات عبر واتساب.' : 'Update store information, contact details, and WhatsApp order settings.'}
            </p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {saveSuccess && (
        <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs">
          <Check className="w-5 h-5 text-[#0084d6] dark:text-sky-400" />
          <span>{isArabic ? 'تم حفظ التعديلات بنجاح!' : 'Changes saved successfully!'}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs">
          <AlertCircle className="w-5 h-5 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-10 shadow-xs space-y-6 transition-colors">

        {/* Store Logo Upload */}
        <StoreLogoUploader
          logoData={logoData}
          storeName={name || store?.name}
          isArabic={isArabic}
          onSaved={async (nextLogo) => {
            setLogoData(nextLogo);
            await onRefresh();
          }}
        />

        {/* Basic Store Info */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2">
            {isArabic ? 'البيانات الأساسية للمتجر' : 'Basic Store Information'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                {t('store_name')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-sm font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                {t('activity_type')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-sm font-medium"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
              {isArabic ? 'نبذة مختصرة عن المتجر (Bio)' : 'Store Bio'}
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-xs sm:text-sm font-medium resize-none"
              placeholder={isArabic ? 'وصف مميزات المتجر وجودة المنتجات...' : 'Store highlights and description...'}
            />
          </div>
        </div>

        {themeId === 'catalog' && (
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
            <legend className="px-2 text-sm font-bold">{isArabic ? 'بانر متجر الكتالوج على الكمبيوتر' : 'Desktop Catalog banner'}</legend>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={heroEnabled} onChange={(event) => setHeroEnabled(event.currentTarget.checked)} />
              {isArabic ? 'عرض البانر' : 'Show banner'}
            </label>
            <label className="block space-y-2 text-sm font-semibold">
              <span>{isArabic ? 'عنوان البانر' : 'Banner title'}</span>
              <input
                value={heroTitle}
                onChange={(event) => setHeroTitle(event.currentTarget.value)}
                maxLength={100}
                placeholder={name}
                className="block w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2"
              />
            </label>
            <label className="block space-y-2 text-sm font-semibold">
              <span>{isArabic ? 'صورة منتج للبانر' : 'Banner product image'}</span>
              <select
                value={heroProducts.some((product) => product.id === heroProductId) ? heroProductId : ''}
                onChange={(event) => setHeroProductId(event.currentTarget.value)}
                className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:bg-slate-800"
              >
                <option value="">{isArabic ? 'بدون صورة منتج' : 'No product image'}</option>
                {heroProducts.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
              <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
                {isArabic ? 'اختر صورة تُظهر المنتج وحده. يستخدم البانر نبذة المتجر كوصف.' : 'Choose a photo that shows the product alone. The banner uses your store bio as its description.'}
              </span>
            </label>
          </fieldset>
        )}

        {/* WhatsApp & Checkout Configuration */}
        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#0084d6] dark:text-sky-400" />
            <span>{isArabic ? 'إعدادات استلام الطلبات والواتساب' : 'WhatsApp Order Receiving Settings'}</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                {t('whatsapp_number')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                dir="ltr"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-sm font-mono text-left"
                placeholder="010xxxxxxxx / 2010xxxxxxxx"
                required
              />
              {(() => {
                const trimmed = whatsapp.trim();
                const normalized = normalizeWhatsAppPhone(trimmed);
                if (!trimmed) {
                  return (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
                      {isArabic
                        ? 'اكتب رقمًا مصريًا من 11 رقمًا (010xxxxxxxx) أو برمز الدولة (2010xxxxxxxx).'
                        : 'Enter an 11-digit Egyptian number (010xxxxxxxx) or full international number (2010xxxxxxxx).'}
                    </span>
                  );
                }
                if (normalized) {
                  return (
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1.5 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isArabic ? 'رقم صالح — سيظهر زر واتساب في متجرك على:' : 'Valid — store WhatsApp button will link to:'}{' '}
                        <strong dir="ltr" className="font-mono">+{normalized}</strong>
                      </span>
                    </span>
                  );
                }
                return (
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 mt-1.5 flex items-start gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {isArabic
                        ? 'الرقم غير صالح لرابط واتساب (قد يوجد رقم ناقص أو زائد) — لن يظهر زر واتساب في متجرك حتى تصححه إلى 11 رقمًا مصريًا أو رقم دولي صحيح.'
                        : 'Invalid WhatsApp format (check for missing or extra digits) — the store WhatsApp button stays hidden until fixed.'}
                    </span>
                  </span>
                );
              })()}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">{t('store_currency')}</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 text-sm font-medium"
              >
                <option value="ج.م">جنيه مصري (ج.م)</option>
                <option value="ر.س">ريال سعودي (ر.س)</option>
                <option value="د.إ">درهم إماراتي (د.إ)</option>
                <option value="د.ك">دينار كويتي (د.ك)</option>
                <option value="$">US Dollar ($)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-4 flex items-center justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] active:scale-95 text-white font-black text-sm shadow-md shadow-sky-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-70 cursor-pointer"
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isArabic ? 'حفظ التعديلات' : 'Save Changes'}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Storefront Theme Picker */}
      <StoreThemePicker
        value={themeId}
        savedValue={resolveStoreThemeId(store?.theme_id)}
        onChange={setThemeId}
        onSave={handleSaveThemeOnly}
        isArabic={isArabic}
        store={store}
        products={products}
        title={isArabic ? 'تصميم (ثيم) واجهة المتجر' : 'Storefront Theme'}
        subtitle={
          isArabic
            ? 'اختر بين 5 ثيمات احترافية وعاين متجرك قبل الحفظ. التغيير ينعكس على واجهة متجرك فقط دون المساس بمنتجاتك أو طلباتك.'
            : 'Choose from 5 professional themes and preview live before saving. Your products, orders, and settings remain intact.'
        }
      />

    </div>
  );
};
