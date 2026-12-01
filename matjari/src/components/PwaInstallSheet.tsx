import React, { useState } from 'react';
import {
  Download,
  PlusSquare,
  Share,
  Smartphone,
  X,
  CheckCircle2,
  Monitor,
  Compass,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';

async function copyCurrentUrl(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const url = window.location.href;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const input = document.createElement('input');
    input.value = url;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(input);
    return ok;
  } catch {
    return false;
  }
}

/* ── 0. Top Banner for WhatsApp / Social In-App Browsers ── */
interface InAppBrowserBannerProps {
  visible: boolean;
  isArabic: boolean;
  isAndroid: boolean;
  isIOS: boolean;
  appName: string;
  externalChromeUrl: string;
  onDismiss: () => void;
}

export const InAppBrowserBanner: React.FC<InAppBrowserBannerProps> = ({
  visible,
  isArabic,
  isAndroid,
  isIOS,
  appName,
  externalChromeUrl,
  onDismiss,
}) => {
  const [copied, setCopied] = useState(false);

  if (!visible) return null;

  const sourceLabel = appName || (isArabic ? 'المتصفح الداخلي' : 'in-app browser');

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      role="region"
      aria-label={isArabic ? 'افتح في متصفح خارجي' : 'Open in external browser'}
      dir={isArabic ? 'rtl' : 'ltr'}
      className="sticky top-0 z-[65] w-full bg-gradient-to-l from-[#071B33] via-[#0b2749] to-[#103C68] text-white border-b border-[#FFD700]/45 px-3 py-2.5 shadow-md font-cairo"
    >
      <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#FFD700]/20 border border-[#FFD700]/45 text-[#FFD700]">
            <Smartphone className="w-4 h-4" />
          </span>
          <p className="text-[11.5px] sm:text-xs font-bold leading-snug text-white">
            {isAndroid
              ? isArabic
                ? `أنت تتصفح من داخل ${sourceLabel} — افتح الرابط في Chrome لإضافة الاختصار بضغطة واحدة.`
                : `You are browsing inside ${sourceLabel} — open in Chrome to install with one tap.`
              : isIOS
                ? isArabic
                  ? `أنت تتصفح من داخل ${sourceLabel} — افتح الرابط في Safari لإضافة الاختصار على الشاشة.`
                  : `You are browsing inside ${sourceLabel} — open in Safari to add to your Home Screen.`
                : isArabic
                  ? `أنت تتصفح من داخل ${sourceLabel} — افتح الرابط في متصفحك لإضافة الاختصار بضغطة واحدة.`
                  : `You are browsing inside ${sourceLabel} — open in your main browser to install.`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAndroid && externalChromeUrl ? (
            <a
              href={externalChromeUrl}
              className="btn-gold-install inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>{isArabic ? 'فتح في Chrome' : 'Open in Chrome'}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="btn-gold-install inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
              <span>
                {copied
                  ? isArabic
                    ? 'تم النسخ'
                    : 'Copied'
                  : isArabic
                    ? 'نسخ الرابط'
                    : 'Copy Link'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label={isArabic ? 'إغلاق' : 'Dismiss'}
            className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── 1. Illustrated Phone + Laptop Standalone Preview Graphic ── */
const DevicesIllustration: React.FC<{ appIcon?: string; appName: string; isArabic: boolean }> = ({
  appIcon,
  appName,
  isArabic,
}) => (
  <div className="relative mx-auto flex items-end justify-center gap-3 py-2 select-none" aria-hidden="true">
    {/* Desktop Standalone Window Mock */}
    <div className="w-40 rounded-2xl border border-amber-300/45 bg-gradient-to-b from-[#0c2442] to-[#071B33] p-2 shadow-lg">
      <div className="flex items-center justify-between px-1 pb-1.5 border-b border-white/10">
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400/80" />
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300/80" />
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
        </div>
        <span className="text-[8px] font-bold text-[#FFF1A6] truncate max-w-[82px]">{appName}</span>
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-xl bg-white/10 p-2">
        <img
          src={appIcon || '/matjari/icons/icon-192.png'}
          alt=""
          className="h-7 w-7 rounded-lg object-cover bg-[#071B33] shrink-0"
        />
        <div className="flex-1 space-y-1 min-w-0">
          <div className="h-1.5 w-3/4 rounded-full bg-[#FFD700]/80" />
          <div className="h-1.5 w-1/2 rounded-full bg-white/30" />
        </div>
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        <div className="h-6 rounded-lg bg-white/10" />
        <div className="h-6 rounded-lg bg-[#0099DC]/30" />
      </div>
    </div>

    {/* Phone Home Screen Standalone App Mock */}
    <div className="w-20 rounded-[20px] border-2 border-[#FFD700]/70 bg-gradient-to-b from-[#103C68] to-[#071B33] p-1.5 shadow-xl -ms-4 relative z-10">
      <div className="mx-auto mb-1.5 h-1 w-6 rounded-full bg-white/25" />
      <div className="rounded-xl bg-white/10 p-2 flex flex-col items-center gap-1">
        <img
          src={appIcon || '/matjari/icons/icon-192.png'}
          alt=""
          className="h-8 w-8 rounded-xl object-cover bg-[#071B33] ring-1 ring-[#FFD700]/70"
        />
        <span className="text-[7.5px] font-black text-white truncate max-w-full">
          {isArabic ? 'تطبيق مستقل' : 'Standalone'}
        </span>
      </div>
      <div className="mt-1.5 mx-auto h-1 w-8 rounded-full bg-[#FFD700]/60" />
    </div>
  </div>
);

/* ── 2. First-Visit Smart Install Modal (Triggered after 3s or immediately after Chrome handoff) ── */
interface SmartPwaPromptModalProps {
  isOpen: boolean;
  onInstall: () => void;
  onDismiss: () => void;
  isArabic: boolean;
  appName?: string;
  appIcon?: string;
  canPromptNatively?: boolean;
  isAndroid?: boolean;
  isInAppBrowser?: boolean;
  inAppName?: string;
  externalChromeUrl?: string;
}

export const SmartPwaPromptModal: React.FC<SmartPwaPromptModalProps> = ({
  isOpen,
  onInstall,
  onDismiss,
  isArabic,
  appName,
  appIcon,
  canPromptNatively = false,
  isAndroid = false,
  isInAppBrowser = false,
  inAppName = '',
  externalChromeUrl = '',
}) => {
  if (!isOpen) return null;

  const displayName = appName || (isArabic ? 'منصة متجري' : 'Matjari');
  const needsAndroidChromeHandoff = isAndroid && isInAppBrowser && !canPromptNatively && Boolean(externalChromeUrl);
  const sourceLabel = inAppName || (isArabic ? 'المتصفح الداخلي' : 'this in-app browser');

  const features = isArabic
    ? [
        'وصول سريع من الشاشة الرئيسية.',
        'تجربة استخدام تشبه التطبيقات الأصلية.',
        'سهولة الوصول إلى المتجر في أي وقت.',
        'فتح التطبيق في نافذة مستقلة على الموبايل والكمبيوتر.',
      ]
    : [
        'Instant access from your home screen.',
        'Smooth native-like app experience.',
        'Reach your store anytime in one tap.',
        'Runs in its own standalone window on phone and desktop.',
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isArabic ? 'ثبّت التطبيق لسهولة الاستخدام' : 'Install the App for Easier Access'}
      onClick={onDismiss}
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4 font-cairo"
    >
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-amber-300/60 dark:border-amber-500/30 shadow-2xl overflow-hidden animate-sheetUp pb-safe"
      >
        {/* Top Navy-Gold Hero Banner */}
        <div className="relative bg-gradient-to-br from-[#071B33] via-[#0d2c52] to-[#103C68] px-5 pt-4 pb-5 text-white">
          <div className="sm:hidden flex justify-center pb-2">
            <span className="h-1.5 w-12 rounded-full bg-white/25" />
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={isArabic ? 'إغلاق' : 'Close'}
            className="absolute top-3.5 end-3.5 h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-3 pe-10">
            <div className="h-12 w-12 rounded-2xl bg-white/10 border border-[#FFD700]/60 p-1.5 shrink-0 flex items-center justify-center overflow-hidden shadow-md">
              <img
                src={appIcon || '/matjari/icons/icon-192.png'}
                alt={displayName}
                className="h-full w-full object-contain rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD700]/20 border border-[#FFD700]/45 px-2.5 py-0.5 text-[10px] font-black text-[#FFF1A6]">
                <Sparkles className="w-3 h-3" />
                {displayName}
              </span>
              <h3 className="text-base sm:text-lg font-black text-white mt-1 leading-snug">
                {isArabic ? 'ثبّت التطبيق لسهولة الاستخدام' : 'Install the App for Easier Access'}
              </h3>
            </div>
          </div>

          <DevicesIllustration appIcon={appIcon} appName={displayName} isArabic={isArabic} />
        </div>

        {/* Body & Feature List */}
        <div className="p-5 space-y-4">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium text-center">
            {needsAndroidChromeHandoff
              ? isArabic
                ? `متصفح ${sourceLabel} الداخلي لا يسمح بإنشاء اختصار مباشر. اضغط الزر بالأسفل لفتحه في Chrome وإضافة الاختصار بضغطة واحدة.`
                : `${sourceLabel}'s in-app browser cannot create shortcuts directly. Tap below to open in Chrome and install in one tap.`
              : isArabic
                ? 'استمتع بتجربة أسرع وأسهل، وافتح التطبيق مباشرة من جهازك دون الحاجة إلى فتح المتصفح كل مرة.'
                : 'Enjoy a faster, smoother experience and open the app directly from your device without opening the browser every time.'}
          </p>

          <ul className="space-y-2 rounded-2xl bg-amber-50/70 dark:bg-slate-800/80 border border-amber-200/70 dark:border-slate-700 p-3.5">
            {features.map((feat) => (
              <li
                key={feat}
                className="flex items-start gap-2.5 text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100"
              >
                <CheckCircle2 className="w-4 h-4 text-[#B8860B] dark:text-[#FFD700] shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>

          {/* Actions: Shiny Gold CTA + Secondary Later */}
          <div className="space-y-2.5 pt-1">
            {needsAndroidChromeHandoff ? (
              <a
                href={externalChromeUrl}
                onClick={onDismiss}
                className="btn-gold-install w-full min-h-[50px] rounded-2xl px-5 py-3 text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-4 h-4 gold-icon-bob shrink-0" />
                <span>{isArabic ? 'فتح في Chrome للتثبيت المباشر' : 'Open in Chrome to Install'}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={onInstall}
                className="btn-gold-install w-full min-h-[50px] rounded-2xl px-5 py-3 text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 gold-icon-bob shrink-0" />
                <span>{isArabic ? 'ثبّت التطبيق الآن' : 'Install App Now'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
            >
              {isArabic ? 'ربما لاحقًا' : 'Maybe Later'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── 3. Smart Fallback Install Sheet (Chrome Handoff / Live Direct Install / iOS / Desktop) ── */
interface PwaInstallSheetProps {
  isOpen: boolean;
  onClose: () => void;
  isArabic: boolean;
  isIOS: boolean;
  isAndroid?: boolean;
  isMobile: boolean;
  isInAppBrowser?: boolean;
  inAppName?: string;
  canPromptNatively?: boolean;
  externalChromeUrl?: string;
  onDirectInstall?: () => void;
  appName?: string;
  appIcon?: string;
}

export const PwaInstallSheet: React.FC<PwaInstallSheetProps> = ({
  isOpen,
  onClose,
  isArabic,
  isIOS,
  isAndroid = false,
  isMobile,
  isInAppBrowser = false,
  inAppName = '',
  canPromptNatively = false,
  externalChromeUrl = '',
  onDirectInstall,
  appName,
  appIcon,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const displayName = appName || (isArabic ? 'منصة متجري' : 'Matjari App');
  const sourceLabel = inAppName || (isArabic ? 'المتصفح الداخلي' : 'this in-app browser');

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const iosSteps = isArabic
    ? [
        {
          icon: Compass,
          title: '١. افتح الموقع باستخدام Safari',
          desc: 'تأكد من فتح الرابط داخل متصفح Safari على جهاز iPhone أو iPad.',
        },
        {
          icon: Share,
          title: '٢. اضغط على زر المشاركة (Share)',
          desc: 'ستجد أيقونة المشاركة في الشريط السفلي لمتصفح Safari.',
        },
        {
          icon: PlusSquare,
          title: '٣. اختر «إضافة إلى الشاشة الرئيسية»',
          desc: 'مرّر القائمة للأسفل واضغط على خيار الإضافة إلى الشاشة الرئيسية.',
        },
        {
          icon: CheckCircle2,
          title: '٤. اضغط «إضافة» بالأعلى',
          desc: 'سيظهر التطبيق بأيقونته فورًا على شاشتك الرئيسية بوضع شاشة كاملة.',
        },
      ]
    : [
        {
          icon: Compass,
          title: '1. Open this link in Safari',
          desc: 'Make sure you are viewing the page in Safari on your iPhone or iPad.',
        },
        {
          icon: Share,
          title: '2. Tap the Share button',
          desc: 'Located at the bottom bar of Safari.',
        },
        {
          icon: PlusSquare,
          title: '3. Select "Add to Home Screen"',
          desc: 'Scroll down the share sheet and tap Add to Home Screen.',
        },
        {
          icon: CheckCircle2,
          title: '4. Tap "Add" at the top',
          desc: 'The app icon appears right on your Home Screen and launches standalone.',
        },
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isArabic ? 'طريقة تثبيت التطبيق' : 'How to Install App'}
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 font-cairo"
    >
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-sheetUp pb-safe"
      >
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 rounded-2xl bg-[#071B33] border border-[#FFD700]/60 p-1.5 shrink-0 flex items-center justify-center overflow-hidden shadow-sm">
              <img
                src={appIcon || '/matjari/icons/icon-192.png'}
                alt={displayName}
                className="h-full w-full object-contain rounded-xl"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-slate-900 dark:text-white truncate">
                {isMobile
                  ? isArabic
                    ? 'إضافة إلى الشاشة الرئيسية'
                    : 'Add to Home Screen'
                  : isArabic
                    ? 'تثبيت التطبيق على جهازك'
                    : 'Install App on Your Device'}
              </h3>
              <p className="text-xs font-extrabold text-[#B8860B] dark:text-[#FFD700] truncate mt-0.5">
                {displayName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isArabic ? 'إغلاق' : 'Close'}
            className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {canPromptNatively && onDirectInstall ? (
            <>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {isArabic
                  ? 'المتصفح جاهز الآن لتثبيت التطبيق مباشرة على جهازك بضغطة واحدة دون الحاجة إلى قائمة المتصفح.'
                  : 'Your browser is ready to install the app directly in one tap without using the browser menu.'}
              </p>
              <button
                type="button"
                onClick={onDirectInstall}
                className="btn-gold-install w-full min-h-[50px] rounded-2xl font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 gold-icon-bob shrink-0" />
                <span>{isArabic ? 'تثبيت التطبيق الآن بضغطة واحدة' : 'Install App Now (1 Tap)'}</span>
              </button>
            </>
          ) : isIOS ? (
            <>
              {isInAppBrowser && (
                <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-3.5 space-y-2.5">
                  <div className="flex items-start gap-2.5 text-xs font-bold text-amber-950 dark:text-amber-100">
                    <AlertCircle className="w-4 h-4 text-[#B8860B] dark:text-[#FFD700] shrink-0 mt-0.5" />
                    <span>
                      {isArabic
                        ? `أنت تفتح الرابط داخل متصفح ${sourceLabel}. افتح الرابط في متصفح Safari أولًا (اضغط أيقونة Safari أو انسخ الرابط) لتتمكن من إضافته للشاشة الرئيسية.`
                        : `You are inside ${sourceLabel}'s in-app browser. Open this link in Safari first (tap the Safari icon or copy the link) to add it to your Home Screen.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="w-full min-h-[42px] rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-slate-900 dark:text-white flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>
                      {copied
                        ? isArabic
                          ? 'تم نسخ الرابط — الصقه في Safari'
                          : 'Link copied — paste in Safari'
                        : isArabic
                          ? 'نسخ رابط الصفحة لفتحه في Safari'
                          : 'Copy link to open in Safari'}
                    </span>
                  </button>
                </div>
              )}

              <ol className="space-y-2.5">
                {iosSteps.map((step, idx) => {
                  const Icon = step.icon;
                  return (
                    <li
                      key={step.title}
                      className="flex items-start gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-3.5"
                    >
                      <span
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 font-black ios-step-pulse ${
                          idx === 3
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-[#B8860B] dark:text-[#FFD700]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="text-xs sm:text-sm leading-relaxed">
                        <strong className="block text-slate-900 dark:text-white font-extrabold">
                          {step.title}
                        </strong>
                        <span className="text-slate-500 dark:text-slate-400">{step.desc}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <button
                type="button"
                onClick={onClose}
                className="btn-gold-install w-full min-h-[48px] rounded-2xl font-black text-sm cursor-pointer"
              >
                <span>{isArabic ? 'فهمت، شكرًا' : 'Got it'}</span>
              </button>
            </>
          ) : isAndroid || isMobile ? (
            <>
              <div className="flex items-start gap-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 text-xs sm:text-[13px] font-bold text-amber-950 dark:text-amber-200 leading-relaxed">
                <AlertCircle className="w-5 h-5 text-[#B8860B] dark:text-[#FFD700] shrink-0 mt-0.5" />
                <span>
                  {isInAppBrowser
                    ? isArabic
                      ? `المتصفح الداخلي في ${sourceLabel} لا يسمح بإضافة اختصار مباشر على الشاشة الرئيسية. اضغط الزر بالأسفل لفتح الرابط في متصفح Chrome وتثبيت التطبيق بضغطة واحدة.`
                      : `${sourceLabel}'s in-app browser blocks direct Home Screen shortcuts. Tap below to open in Chrome and install in one tap.`
                    : isArabic
                      ? 'لإضافة الاختصار مباشرة بضغطة واحدة دون الحاجة لقائمة المتصفح، افتح الصفحة في متصفح Google Chrome.'
                      : 'To install the shortcut in one tap without using the browser menu, open this page in Google Chrome.'}
                </span>
              </div>

              {externalChromeUrl && (
                <a
                  href={externalChromeUrl}
                  className="btn-gold-install w-full min-h-[50px] rounded-2xl px-4 py-3 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 gold-icon-bob shrink-0" />
                  <span>{isArabic ? 'فتح في Chrome للتثبيت المباشر' : 'Open in Chrome to Install'}</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="w-full min-h-[46px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                <span>
                  {copied
                    ? isArabic
                      ? 'تم نسخ الرابط ✓ الصقه في Chrome'
                      : 'Link copied ✓ Paste in Chrome'
                    : isArabic
                      ? 'نسخ رابط الصفحة'
                      : 'Copy Page Link'}
                </span>
              </button>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center leading-relaxed">
                {isArabic
                  ? 'إذا لم يُفتح Chrome تلقائيًا، اضغط على (⋮) بالأعلى واختر «فتح في Chrome».'
                  : 'If Chrome does not open automatically, tap (⋮) at the top and choose "Open in Chrome".'}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {isArabic
                  ? 'في متصفح Chrome أو Edge على الكمبيوتر أو اللابتوب، يمكنك التثبيت مباشرة بالضغط على زر التثبيت أو أيقونة التثبيت في شريط العنوان بالأعلى لتشغيله في نافذة مستقلة.'
                  : 'In Chrome or Edge on desktop/laptop, click the Install button or the install icon in the address bar to run the app in its own standalone window.'}
              </p>
              <div className="flex items-center gap-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 text-xs font-bold text-amber-950 dark:text-amber-200">
                <Monitor className="w-5 h-5 text-[#B8860B] dark:text-[#FFD700] shrink-0" />
                <span>
                  {isArabic
                    ? 'اختصار مباشر على سطح المكتب ونافذة مستقلة بدون شريط المتصفح.'
                    : 'Creates a desktop shortcut and runs in a clean standalone window.'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                <span>
                  {copied
                    ? isArabic
                      ? 'تم نسخ الرابط ✓'
                      : 'Link copied ✓'
                    : isArabic
                      ? 'نسخ الرابط لفتحه في Chrome أو Edge'
                      : 'Copy link to open in Chrome or Edge'}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="btn-gold-install w-full min-h-[48px] rounded-2xl font-black text-sm cursor-pointer"
              >
                <span>{isArabic ? 'فهمت، شكرًا' : 'Got it'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── 4. Install Celebration Success Toast ── */
export const PwaInstallSuccessToast: React.FC<{
  visible: boolean;
  onDismiss: () => void;
  isArabic: boolean;
}> = ({ visible, onDismiss, isArabic }) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      dir={isArabic ? 'rtl' : 'ltr'}
      className="fixed top-4 inset-x-4 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-[80] mx-auto max-w-md rounded-2xl bg-gradient-to-l from-[#071B33] to-[#103C68] text-white px-4 py-3.5 shadow-2xl border border-[#FFD700]/60 flex items-center justify-between gap-3 animate-sheetUp font-cairo"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="h-9 w-9 rounded-xl bg-[#FFD700]/20 border border-[#FFD700]/50 text-[#FFD700] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </span>
        <p className="text-xs sm:text-sm font-black leading-snug text-white">
          {isArabic
            ? 'تم تثبيت التطبيق بنجاح! يمكنك الآن فتحه مباشرة من جهازك.'
            : 'App installed successfully! You can now open it directly from your device.'}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={isArabic ? 'إغلاق' : 'Close'}
        className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

/* ── 5. Signature Luxury Golden Shimmer Install Button ── */
interface PwaInstallButtonProps {
  isInstalled: boolean;
  isMobile: boolean;
  isArabic: boolean;
  onClick: () => void;
  variant?: 'desktop' | 'mobile' | 'compact' | 'card';
  className?: string;
}

export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  isInstalled,
  isMobile,
  isArabic,
  onClick,
  variant = 'desktop',
  className = '',
}) => {
  const label = isMobile
    ? isArabic
      ? 'إضافة إلى الشاشة الرئيسية'
      : 'Add to Home Screen'
    : isArabic
      ? 'تثبيت التطبيق'
      : 'Install App';

  if (isInstalled) return null;

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className={`btn-gold-install inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-black cursor-pointer ${className}`}
      >
        <Download className="w-4 h-4 gold-icon-bob shrink-0" />
        <span className="hidden sm:inline">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn-gold-install inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-[13px] font-black cursor-pointer ${className}`}
    >
      {isMobile ? (
        <Smartphone className="w-4 h-4 gold-icon-bob shrink-0" />
      ) : (
        <Download className="w-4 h-4 gold-icon-bob shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
};
