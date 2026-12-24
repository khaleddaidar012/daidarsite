import React, { useEffect, useState } from 'react';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  captureGrowthContext,
  growthConsent,
  setGrowthConsent,
  type GrowthConsent,
} from '../../../shared/growth-context';
import { trackMatjariEvent } from '../services/analytics';

interface CookieConsentBannerProps {
  isArabic: boolean;
  onConsentChange?: (consent: GrowthConsent) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  isArabic: ar,
  onConsentChange,
}) => {
  const [consent, setConsent] = useState<GrowthConsent | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const existing = growthConsent(document.cookie);
    setConsent(existing);
    if (!existing) {
      setOpen(true);
    }
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const locale = ar ? 'ar' : 'en';
  const text = (a: string, e: string) => (ar ? a : e);

  const choose = (value: GrowthConsent) => {
    setGrowthConsent(value);
    setConsent(value);
    onConsentChange?.(value);
    const context = captureGrowthContext();
    if (context) {
      trackMatjariEvent('campaign_visit', { meta: { locale } });
    }
    setOpen(false);
  };

  if (!open) {
    return (
      <div
        dir={ar ? 'rtl' : 'ltr'}
        className="fixed bottom-4 start-4 z-40"
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={text('خيارات الخصوصية وملفات الارتباط', 'Privacy & cookie settings')}
          className="inline-flex items-center gap-1.5 h-9 rounded-full border border-slate-200/90 bg-white/95 hover:bg-slate-50 px-3.5 text-xs font-semibold text-[#081525] shadow-md backdrop-blur-sm cursor-pointer transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#08BCD4]" />
          <span>{text('الخصوصية', 'Privacy')}</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      dir={ar ? 'rtl' : 'ltr'}
      role="dialog"
      aria-label={text('خيارات الخصوصية وملفات الارتباط', 'Cookie & measurement privacy')}
      className="fixed bottom-4 start-4 end-4 sm:end-auto sm:w-[400px] z-50 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl text-[#081525] space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-cyan-50 text-[#066C7F] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <strong className="text-sm font-bold text-[#081525]">
            {text('خيارات الخصوصية والقياس', 'Privacy & Cookie Preferences')}
          </strong>
        </div>
        {consent && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={text('إغلاق', 'Close')}
            className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-xs text-slate-600 leading-relaxed">
        {text(
          'اختر مستوى القياس الذي يناسبك: ملفات التشغيل الأساسية فقط، أو قياس أداء المنصة، أو قياس المنصة والإعلانات.',
          'Choose your preferred privacy level: essential cookies only, platform analytics, or analytics and ad measurement.'
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['essential', text('الأساسية فقط', 'Essential only')],
            ['analytics', text('قياس المنصة', 'Platform analytics')],
            ['marketing', text('المنصة والإعلانات', 'Analytics & ads')],
          ] as const
        ).map(([value, label]) => {
          const active = consent === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => choose(value)}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                active || (!consent && value === 'analytics')
                  ? 'bg-[#081525] text-white border-[#081525]'
                  : 'bg-[#F5F8FA] text-[#081525] border-slate-200 hover:border-[#08BCD4]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
