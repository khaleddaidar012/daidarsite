import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Globe, LogIn, ShieldCheck, Store as StoreIcon, X } from 'lucide-react';
import {
  normalizeSlugInput,
  readStoreDraft,
  saveStoreDraft,
  suggestSlugFromStoreName,
  validateStoreSlug,
} from '../../../shared/store-draft';

interface StoreDraftModalProps {
  isOpen: boolean;
  isArabic: boolean;
  onClose: () => void;
  onContinueToSignup: () => void;
  onGoToExistingLogin: () => void;
}

export const StoreDraftModal: React.FC<StoreDraftModalProps> = ({
  isOpen,
  isArabic,
  onClose,
  onContinueToSignup,
  onGoToExistingLogin,
}) => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const existing = readStoreDraft();
    if (existing) {
      setName(existing.name);
      setSlug(existing.slug);
      setSlugTouched(Boolean(existing.slug));
    }
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const ArrowIcon = isArabic ? ArrowLeft : ArrowRight;
  const previewOrigin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin.replace(/^https?:\/\//, '')
      : 'daidarsoluations.com';
  const cleanPreviewSlug = normalizeSlugInput(slug || suggestSlugFromStoreName(name)) || 'my-store';
  const avatarInitial = (name.trim().charAt(0) || (isArabic ? 'م' : 'M')).toUpperCase();

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    setError('');
    if (!slugTouched) {
      setSlug(suggestSlugFromStoreName(nextName));
    }
  };

  const handleSlugChange = (nextSlug: string) => {
    setSlugTouched(true);
    setSlug(nextSlug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError(isArabic ? 'اكتب اسم متجرك (حرفان على الأقل).' : 'Enter your store name (at least 2 characters).');
      return;
    }
    const candidateSlug = normalizeSlugInput(slug || suggestSlugFromStoreName(cleanName));
    const check = validateStoreSlug(candidateSlug);
    if (!check.valid) {
      setError(isArabic ? check.errorAr || 'رابط غير صالح' : check.errorEn || 'Invalid link');
      return;
    }
    // Strictly save ONLY store name & slug locally — zero phone/email/secrets, zero server creation yet.
    saveStoreDraft({ name: cleanName, slug: check.slug });
    onContinueToSignup();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-draft-modal-title"
      dir={isArabic ? 'rtl' : 'ltr'}
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 font-cairo"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-sheetUp"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-[#f7fafe] dark:bg-slate-800/70">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#0084d6] text-white font-black text-base shadow-sm">
              {avatarInitial}
            </span>
            <div className="min-w-0">
              <h2 id="store-draft-modal-title" className="text-base sm:text-lg font-black text-[#071B33] dark:text-white truncate">
                {isArabic ? 'جهّز مسودة متجرك في ثوانٍ' : 'Draft your store in seconds'}
              </h2>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {isArabic ? 'خطوة 1 من 2 · لن نطلب بطاقة دفع أو بيانات حساسة الآن' : 'Step 1 of 2 · No payment card or personal details needed yet'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isArabic ? 'إغلاق' : 'Close'}
            className="h-9 w-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div>
            <label htmlFor="draft-store-name" className="block text-xs font-black text-[#071B33] dark:text-slate-200 mb-1.5">
              {isArabic ? 'اسم المتجر' : 'Store name'} <span className="text-rose-500">*</span>
            </label>
            <input
              id="draft-store-name"
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={isArabic ? 'مثال: متجر النخبة للعطور' : 'e.g. Al-Nokhba Perfumes'}
              className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#071B33] dark:text-white text-base sm:text-sm font-bold focus:border-[#0084d6] focus:ring-2 focus:ring-sky-100 outline-none"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="draft-store-slug" className="block text-xs font-black text-[#071B33] dark:text-slate-200 mb-1.5">
              {isArabic ? 'رابط متجرك المقترح (قابل للتعديل)' : 'Suggested store link (editable)'}
            </label>
            <div dir="ltr" className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 overflow-hidden focus-within:border-[#0084d6] focus-within:ring-2 focus-within:ring-sky-100">
              <span className="px-3 py-3 text-xs font-mono font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 select-none whitespace-nowrap">
                {previewOrigin}/s/
              </span>
              <input
                id="draft-store-slug"
                type="text"
                maxLength={48}
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="my-store"
                className="min-w-0 flex-1 min-h-[46px] px-3 bg-white dark:bg-slate-900 text-[#071B33] dark:text-white text-sm font-mono font-bold outline-none"
              />
            </div>
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Globe className="w-3.5 h-3.5 text-[#0084d6] shrink-0" />
              <span dir="ltr" className="truncate font-mono">
                https://{previewOrigin}/s/{cleanPreviewSlug}
              </span>
            </p>
          </div>

          {/* Live mini identity preview (optional logo fallback from name) */}
          <div className="rounded-2xl bg-[#f4f8fc] dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700 p-3.5 flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#071B33] text-white font-black text-lg flex items-center justify-center shrink-0">
              {avatarInitial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-black text-[#071B33] dark:text-white truncate">
                {name.trim() || (isArabic ? 'اسم متجرك يظهر هنا' : 'Your store name appears here')}
              </div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {isArabic
                  ? 'الشعار اختياري — نستخدم حرفًا أنيقًا من الاسم حتى ترفع شعارك لاحقًا'
                  : 'Logo is optional — we show a clean initial badge until you upload yours'}
              </div>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[50px] px-6 py-3 rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] active:scale-[0.99] text-white font-black text-sm shadow-lg shadow-sky-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <StoreIcon className="w-4 h-4 shrink-0" />
            <span>{isArabic ? 'احفظ وكمّل' : 'Save & continue'}</span>
            <ArrowIcon className="w-4 h-4 shrink-0" />
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0084d6]" />
              <span>{isArabic ? 'الخطوة التالية: إنشاء حساب دعيدر هب الموحد' : 'Next: unified Daidar Hub account'}</span>
            </span>
            <button
              type="button"
              onClick={onGoToExistingLogin}
              className="inline-flex items-center gap-1 font-black text-[#0084d6] hover:underline cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isArabic ? 'لدي حساب بالفعل' : 'I already have an account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
