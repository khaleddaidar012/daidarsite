import React, { useEffect, useState } from 'react';

interface CatalogServiceItem {
  key: string;
  label: string;
  tagline: string;
  route: string;
  allowed: boolean;
  is_subscribed: boolean;
  reason: string;
}

interface CatalogResponse {
  my_services: CatalogServiceItem[];
  discover_services: CatalogServiceItem[];
  request_custom_service: { label: string; route: string };
}

interface Props {
  locale: 'ar' | 'en';
  apiBase?: string;
}

/**
 * Reusable Hub Service Catalog component (Task 282 — aligned with screens 011–016).
 * Displays active subscriber services first, then discoverable services, then the gold
 * "Request custom service" CTA (#B8892D per DESIGN_SYSTEM.md).
 */
export const HubServiceCatalogCard: React.FC<Props> = ({
  locale,
  apiBase = '/api/ecosystem',
}) => {
  const isAr = locale === 'ar';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`${apiBase}/catalog?locale=${locale}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data?.success) throw new Error(data?.error || 'Error');
        setCatalog(data);
      })
      .catch(() => {
        if (active) setError(isAr ? 'تعذر تحميل كتالوج خدمات دعيدر هب' : 'Could not load Daidar Hub catalog');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiBase, locale, isAr]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs font-bold text-slate-500">
        {isAr ? 'جارٍ تحميل خدماتك...' : 'Loading your services...'}
      </div>
    );
  }

  if (error || !catalog) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-700">
        {error || (isAr ? 'حدث خطأ أثناء تحميل الخدمات' : 'Error loading services')}
      </div>
    );
  }

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-6">
      {catalog.my_services.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-black text-[#081525]">
            {isAr ? 'خدماتي المفعّلة' : 'My active services'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalog.my_services.map((svc) => (
              <a
                key={svc.key}
                href={svc.route}
                className="rounded-2xl border border-[#08BCD4]/40 bg-[#F0FAFC] p-4 space-y-1.5 hover:shadow-md transition-shadow block"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm font-black text-[#081525]">{svc.label}</strong>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {isAr ? 'مفعّلة' : 'Active'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{svc.tagline}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-[#081525]">
            {isAr ? 'استكشف خدمات دعيدر هب' : 'Explore Daidar Hub services'}
          </h3>
          <a
            href={catalog.request_custom_service.route}
            className="min-h-[40px] px-4 rounded-xl bg-[#B8892D] hover:bg-[#9E7423] text-white text-xs font-extrabold inline-flex items-center"
          >
            {catalog.request_custom_service.label}
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {catalog.discover_services.map((svc) => (
            <div
              key={svc.key}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1">
                <strong className="text-sm font-black text-[#081525] block">{svc.label}</strong>
                <p className="text-xs text-slate-600 leading-relaxed">{svc.tagline}</p>
              </div>
              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">{svc.reason}</span>
                {svc.allowed && (
                  <a
                    href={svc.route}
                    className="text-xs font-extrabold text-[#067A8E] hover:underline"
                  >
                    {isAr ? 'فتح' : 'Open'}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
