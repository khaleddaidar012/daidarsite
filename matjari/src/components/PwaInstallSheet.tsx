import React from 'react';
import { Download, PlusSquare, Share, Smartphone, X, CheckCircle2, Monitor } from 'lucide-react';

interface PwaInstallSheetProps {
  isOpen: boolean;
  onClose: () => void;
  isArabic: boolean;
  isIOS: boolean;
  isMobile: boolean;
  appName?: string;
  appIcon?: string;
}

export const PwaInstallSheet: React.FC<PwaInstallSheetProps> = ({
  isOpen,
  onClose,
  isArabic,
  isIOS,
  isMobile,
  appName,
  appIcon,
}) => {
  if (!isOpen) return null;

  const displayName = appName || (isArabic ? 'منصة متجري' : 'Matjari App');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isArabic ? 'تثبيت التطبيق' : 'Install App'}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 font-cairo"
    >
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-sheetUp pb-safe"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <span className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 rounded-2xl bg-[#071B33] border border-sky-200/40 p-1.5 shrink-0 flex items-center justify-center overflow-hidden shadow-sm">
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
              <p className="text-xs font-bold text-sky-600 dark:text-sky-400 truncate mt-0.5">
                {displayName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isArabic ? 'إغلاق' : 'Close'}
            className="h-10 w-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform-specific visual steps */}
        <div className="p-5 space-y-4">
          {isIOS ? (
            <>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {isArabic
                  ? 'على أجهزة iPhone و iPad، يمكنك تثبيت التطبيق مباشرة عبر متصفح Safari في ٣ خطوات سريعة:'
                  : 'On iPhone & iPad, add this app directly to your Home Screen from Safari in 3 quick steps:'}
              </p>

              <ol className="space-y-3">
                <li className="flex items-start gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-3.5">
                  <span className="h-9 w-9 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0 font-black">
                    <Share className="w-4 h-4" />
                  </span>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <strong className="block text-slate-900 dark:text-white font-extrabold">
                      {isArabic ? '١. اضغط على زر المشاركة (Share)' : '1. Tap the Share button'}
                    </strong>
                    <span className="text-slate-500 dark:text-slate-400">
                      {isArabic ? 'الموجود في الشريط السفلي لمتصفح Safari.' : 'Located at the bottom bar of Safari.'}
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-3.5">
                  <span className="h-9 w-9 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0 font-black">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <strong className="block text-slate-900 dark:text-white font-extrabold">
                      {isArabic ? '٢. اختر «إضافة إلى الشاشة الرئيسية»' : '2. Select "Add to Home Screen"'}
                    </strong>
                    <span className="text-slate-500 dark:text-slate-400">
                      {isArabic ? 'مرّر القائمة للأسفل واضغط على خيار الإضافة.' : 'Scroll down the share sheet and tap Add to Home Screen.'}
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-3.5">
                  <span className="h-9 w-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 font-black">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <div className="text-xs sm:text-sm leading-relaxed">
                    <strong className="block text-slate-900 dark:text-white font-extrabold">
                      {isArabic ? '٣. اضغط «إضافة» بالأعلى' : '3. Tap "Add" at the top'}
                    </strong>
                    <span className="text-slate-500 dark:text-slate-400">
                      {isArabic ? 'سيظهر التطبيق فورًا على شاشتك الرئيسية بوضع شاشة كاملة.' : 'The app icon appears on your Home Screen and launches standalone.'}
                    </span>
                  </div>
                </li>
              </ol>
            </>
          ) : isMobile ? (
            <>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {isArabic
                  ? 'افتح قائمة المتصفح (⋮) في Chrome أو Edge ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» لتشغيله كتطبيق مستقل.'
                  : 'Open your browser menu (⋮) in Chrome or Edge and choose "Install app" or "Add to Home screen" to launch standalone.'}
              </p>
              <div className="flex items-center gap-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-4 text-xs font-bold text-sky-900 dark:text-sky-200">
                <Smartphone className="w-5 h-5 text-sky-600 shrink-0" />
                <span>
                  {isArabic
                    ? 'يدعم التطبيق الفتح السريع من الشاشة الرئيسية مع الاحتفاظ بتسجيل الدخول.'
                    : 'Launches directly from your home screen while keeping your session intact.'}
                </span>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {isArabic
                  ? 'في متصفح Chrome أو Edge على الكمبيوتر، اضغط على أيقونة التثبيت الموجودة في شريط العنوان بالأعلى لتثبيت التطبيق في نافذة مستقلة.'
                  : 'In Chrome or Edge on desktop, click the Install icon in the address bar to run the app in its own standalone window.'}
              </p>
              <div className="flex items-center gap-3 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 p-4 text-xs font-bold text-sky-900 dark:text-sky-200">
                <Monitor className="w-5 h-5 text-sky-600 shrink-0" />
                <span>
                  {isArabic
                    ? 'اختصار مباشر على سطح المكتب ونافذة مستقلة بدون شريط المتصفح.'
                    : 'Creates a desktop shortcut and runs in a clean standalone window.'}
                </span>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-2xl bg-[#0084d6] hover:bg-[#0074bd] text-white font-black text-sm shadow-md shadow-sky-600/20 transition-all active:scale-[0.98]"
          >
            {isArabic ? 'فهمت، شكرًا' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  );
};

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
  if (isInstalled) return null;

  const label = isMobile
    ? isArabic
      ? 'إضافة إلى الشاشة الرئيسية'
      : 'Add to Home Screen'
    : isArabic
      ? 'تثبيت التطبيق'
      : 'Install App';

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-2.5 text-xs font-extrabold text-sky-700 hover:bg-sky-100 active:scale-95 transition-all cursor-pointer ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#071B33] to-[#103C68] hover:brightness-110 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm active:scale-95 transition-all cursor-pointer ${className}`}
    >
      {isMobile ? <Smartphone className="w-4 h-4 text-[#38D5FF] shrink-0" /> : <Download className="w-4 h-4 text-[#38D5FF] shrink-0" />}
      <span>{label}</span>
    </button>
  );
};
