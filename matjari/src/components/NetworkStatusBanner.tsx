import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface NetworkStatusBannerProps {
  isOnline: boolean;
  hasUpdate: boolean;
  onApplyUpdate: () => void;
  isArabic: boolean;
}

export const NetworkStatusBanner: React.FC<NetworkStatusBannerProps> = ({
  isOnline,
  hasUpdate,
  onApplyUpdate,
  isArabic,
}) => {
  if (isOnline && !hasUpdate) return null;

  return (
    <div dir={isArabic ? 'rtl' : 'ltr'} className="sticky top-0 z-[60] w-full font-cairo">
      {!isOnline && (
        <div
          role="alert"
          className="bg-amber-600 text-white px-4 py-2.5 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            {isArabic
              ? 'لا يوجد اتصال بالإنترنت — لن يتم تأكيد أي طلب أو حفظ تعديل حتى يعود الاتصال.'
              : 'You are offline — orders and changes require an active internet connection.'}
          </span>
        </div>
      )}

      {hasUpdate && isOnline && (
        <div
          role="status"
          className="bg-[#071B33] text-white px-4 py-2.5 text-xs font-bold flex flex-wrap items-center justify-center gap-3 border-b border-sky-400/30 shadow-md"
        >
          <span>
            {isArabic
              ? 'يتوفر تحديث جديد لتطبيق متجري لتحسين الأداء.'
              : 'A new version of the Matjari app is ready.'}
          </span>
          <button
            type="button"
            onClick={onApplyUpdate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0099DC] hover:bg-[#14a9ea] px-3 py-1.5 text-xs font-black text-white transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isArabic ? 'تحديث الآن' : 'Update now'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
