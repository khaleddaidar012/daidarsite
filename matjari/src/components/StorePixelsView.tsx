import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Globe, Loader2, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';

interface PixelConfig {
  meta_pixel_id: string;
  tiktok_pixel_id: string;
  ga4_measurement_id: string;
  gtm_container_id: string;
  google_ads_id: string;
  snap_pixel_id: string;
  require_consent: boolean;
  capi_configured: boolean;
}

export const StorePixelsView: React.FC<{ storeId: string; isArabic: boolean }> = ({
  storeId,
  isArabic: ar,
}) => {
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const [config, setConfig] = useState<PixelConfig>({
    meta_pixel_id: '',
    tiktok_pixel_id: '',
    ga4_measurement_id: '',
    gtm_container_id: '',
    google_ads_id: '',
    snap_pixel_id: '',
    require_consent: true,
    capi_configured: false,
  });
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cfg, logs] = await Promise.all([
        api.getStorePixels(storeId),
        api.getStorePixelDebugEvents(storeId),
      ]);
      if (cfg) setConfig(cfg);
      setEvents(logs || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحميل إعدادات البكسل.', 'Could not load pixel settings.'));
    } finally {
      setLoading(false);
    }
  }, [storeId, text]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await api.updateStorePixels(storeId, { ...config } as Record<string, unknown>);
      setConfig(saved);
      setNotice(
        text(
          'تم حفظ معرّفات التتبع بنجاح مع التحقق الصارم من الصيغ وحماية الخصوصية.',
          'Pixel IDs saved with strict format validation and consent protection.'
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر الحفظ.', 'Save failed.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-8 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin text-[#08BCD4]" />
        <span>{text('جارٍ تحميل إعدادات التتبع والـ Pixels...', 'Loading Pixel settings...')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Clear Integration Requirements Card for Server-Side CAPI */}
      <div className="rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/70 dark:bg-[#162235] p-4 sm:p-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-sm font-bold text-[#081525] dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{text('التتبع عبر المتصفح مجاني الآن · التتبع الخادمي (CAPI) يتطلب مفتاح التاجر', 'Browser Pixels Are Free Now · Server CAPI Requires Merchant Token')}</span>
          </strong>
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {text(
            'أدخل معرّفاتك الرسمية (Meta Pixel / TikTok / GA4 / GTM / Google Ads / Snap) بالأسفل مجانًا وتعمل فورًا مع احترام موافقة الخصوصية وevent_id موحّد بلا أي PII. أما الإرسال الخادمي المباشر (Meta Conversions API / TikTok Events API) فيحتاج لاحقًا إلى Access Token خادمي خاص بكل متجر (META_CAPI_ACCESS_TOKEN / TIKTOK_EVENTS_ACCESS_TOKEN).',
            'Enter your official Pixel/Measurement IDs below for free — they run immediately with Cookie Consent and unified event_id deduplication (zero unauthorized PII). Optional Server-Side CAPI requires a server-side token per store (META_CAPI_ACCESS_TOKEN / TIKTOK_EVENTS_ACCESS_TOKEN).'
          )}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#081525] dark:text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#08BCD4]" />
              <span>{text('معرّفات التتبع الرسمية لمتجرك (بدون حقن أكواد عشوائية)', 'Official Store Tracking IDs (No Arbitrary Scripts)')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {text('الأحداث المدعومة: PageView · ViewContent · AddToCart · InitiateCheckout · Purchase مع منع التكرار بـ event_id.', 'Supported events: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase with event_id deduplication.')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'meta_pixel_id', label: 'Meta Pixel ID', ph: '123456789012345' },
            { key: 'tiktok_pixel_id', label: 'TikTok Pixel ID', ph: 'C1A2B3C4D5E6F7G8' },
            { key: 'ga4_measurement_id', label: 'Google Analytics 4', ph: 'G-XXXXXXXXXX' },
            { key: 'gtm_container_id', label: 'Google Tag Manager', ph: 'GTM-XXXXXXX' },
            { key: 'google_ads_id', label: 'Google Ads ID', ph: 'AW-123456789' },
            { key: 'snap_pixel_id', label: 'Snapchat Pixel ID', ph: '12345678-1234-...' },
          ].map((f) => (
            <div key={f.key} className="space-y-1.5">
              <label className="block text-xs font-bold text-[#081525] dark:text-slate-200">{f.label}</label>
              <input
                type="text"
                dir="ltr"
                value={(config as any)[f.key] || ''}
                onChange={(e) => setConfig((prev) => ({ ...prev, [f.key]: e.target.value }))}
                placeholder={f.ph}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-mono text-[#081525] dark:text-white"
              />
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2.5 text-xs font-semibold text-[#081525] dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={config.require_consent}
            onChange={(e) => setConfig((prev) => ({ ...prev, require_consent: e.target.checked }))}
            className="h-4 w-4 accent-[#08BCD4]"
          />
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>
            {text(
              'عدم إطلاق أي بكسل تسويقي قبل موافقة الزائر عبر شريط الخصوصية (موصى به وإلزامي لخصوصية العملاء)',
              'Require visitor cookie consent before firing marketing pixels (recommended)'
            )}
          </span>
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{text('حفظ معرّفات التتبع', 'Save Tracking IDs')}</span>
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-[#1E3A5F] px-4 text-xs font-bold text-[#081525] dark:text-white cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{text('تحديث سجل الاختبار', 'Refresh Debug Log')}</span>
          </button>
        </div>
      </form>

      {/* Debug Events Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs">
        <h3 className="text-sm font-bold text-[#081525] dark:text-white">
          {text('سجل التحقق من أحداث التحويل (Debug Events)', 'Conversion Events Debug Log')}
        </h3>
        {events.length === 0 ? (
          <p className="text-xs text-slate-500">
            {text('لا توجد أحداث تحويل مسجّلة بعد — ستظهر هنا تلقائيًا مع event_id بعد تفاعل الزوار.', 'No conversion events logged yet — they will appear here with deduplicated event_id.')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-50 dark:bg-[#081525] text-slate-600 dark:text-slate-300 font-bold">
                <tr>
                  <th className="p-2.5">{text('الحدث', 'Event')}</th>
                  <th className="p-2.5">event_id</th>
                  <th className="p-2.5">{text('القيمة', 'Value')}</th>
                  <th className="p-2.5">{text('المصدر', 'Source')}</th>
                  <th className="p-2.5">{text('تنقية PII', 'PII Stripped')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="p-2.5 font-bold text-[#081525] dark:text-white">{ev.event_name}</td>
                    <td dir="ltr" className="p-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{ev.event_id}</td>
                    <td dir="ltr" className="p-2.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {ev.value} {ev.currency}
                    </td>
                    <td className="p-2.5">{ev.source_channel}</td>
                    <td className="p-2.5 font-mono">{ev.pii_stripped_count || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
