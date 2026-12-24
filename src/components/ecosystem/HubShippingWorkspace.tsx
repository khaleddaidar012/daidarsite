'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  Lock,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  EmptyStateCard,
  FilterPills,
  IntegrationRequirementCard,
  PageSectionHeader,
  StatCard,
  StatusBadge,
  WorkspaceSkeleton,
} from '../../../shared/DaidarPrimitives';
import type { HubAuthStatus } from '@/components/providers/HubAuthProvider';

export function HubShippingWorkspace({
  locale,
  authStatus,
  loginHref,
  servicesHref,
}: {
  locale: 'ar' | 'en';
  authStatus: HubAuthStatus;
  loginHref: string;
  servicesHref: string;
}) {
  const ar = locale === 'ar';
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const [tab, setTab] = useState<'zones' | 'shipments'>('zones');
  const [zones, setZones] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total: 0, in_transit: 0, delivered: 0, returned: 0, pending_cod_settlement: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Zone form
  const [zoneCode, setZoneCode] = useState('CAIRO');
  const [zoneName, setZoneName] = useState('');
  const [baseFee, setBaseFee] = useState('55');
  const [extraKgFee, setExtraKgFee] = useState('10');
  const [codFee, setCodFee] = useState('10');

  // Shipment form
  const [orderRef, setOrderRef] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [shipZone, setShipZone] = useState('');
  const [codAmount, setCodAmount] = useState('0');
  const [weightKg, setWeightKg] = useState('1');

  const load = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    try {
      const [zRes, sRes] = await Promise.all([
        fetch('/api/shipping/zones', { cache: 'no-store' }),
        fetch('/api/shipping/shipments', { cache: 'no-store' }),
      ]);
      const zData = await zRes.json().catch(() => ({}));
      const sData = await sRes.json().catch(() => ({}));
      if (zRes.ok) {
        setZones(zData.zones || []);
        if (!shipZone && zData.zones?.[0]?.zone_code) setShipZone(zData.zones[0].zone_code);
      }
      if (sRes.ok) {
        setShipments(sData.shipments || []);
        if (sData.summary) setSummary(sData.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [authStatus, shipZone]);

  useEffect(() => {
    if (authStatus === 'authenticated') void load();
  }, [authStatus, load]);

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = await fetch('/api/shipping/zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        zone_code: zoneCode,
        zone_name: zoneName,
        base_fee: Number(baseFee),
        extra_kg_fee: Number(extraKgFee),
        cod_fee: Number(codFee),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || text('تعذر حفظ المنطقة.', 'Failed to save zone.'));
    setZoneName('');
    setNotice(text('تم حفظ منطقة الشحن وأسعارها بنجاح.', 'Shipping zone saved.'));
    await load();
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = await fetch('/api/shipping/shipments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_ref: orderRef,
        recipient_name: recipientName,
        zone_code: shipZone,
        weight_kg: Number(weightKg) || 1,
        cod_amount: Number(codAmount) || 0,
        idempotency_key: `ship_${orderRef.trim()}_${shipZone}`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || text('تعذر إنشاء الشحنة.', 'Failed to create shipment.'));
    setOrderRef('');
    setRecipientName('');
    setNotice(text(`تم إصدار رقم التتبع ${data.shipment.tracking_number} بنجاح.`, `Tracking ${data.shipment.tracking_number} created.`));
    await load();
  };

  const handleStatusUpdate = async (id: string, patch: Record<string, unknown>) => {
    await fetch(`/api/shipping/shipments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    await load();
  };

  const integrationBanner = (
    <IntegrationRequirementCard
      isArabic={ar}
      title={text('متطلبات الربط الآلي مع شركات الشحن (D Ship)', 'Carrier API Integration Requirements (D Ship)')}
      summary={text(
        'جداول مناطق الشحن والتسعير حسب الوزن وCOD وإنشاء الشحنات وتتبعها وتسوية الدفع عند الاستلام تعمل الآن محليًا. لإصدار بوالص آلية مع شركات الشحن يلزم عقود ومفاتيح التاجر:',
        'Shipping zones, weight/COD rates, shipment tracking & COD settlement work locally today. Automated carrier waybills & live webhooks require your carrier credentials:'
      )}
      worksNow={text(
        'إدارة مناطق وأسعار الشحن (مع منع التحويل الخاطئ للشحن المجاني عند خروج المنطقة عن التغطية)، إنشاء شحنات برقم تتبع فريد ومنع تكرار البوليصة، وتتبع التسليم والمرتجع وتسوية COD.',
        'Custom shipping zones & strict out-of-coverage guard (never silently free!), idempotent tracking generation, delivery/return timeline & COD settlement.'
      )}
      requirements={[
        {
          provider: text('بوسطة (Bosta Egypt)', 'Bosta Egypt'),
          requirement: text('حساب تاجر مفعّل لدى Bosta + مفتاح API + سر Webhook لتحديث حالات التوصيل آليًا.', 'Active Bosta merchant account + API Key + Webhook secret for automated status updates.'),
          envOrScope: 'BOSTA_API_KEY · BOSTA_WEBHOOK_SECRET',
        },
        {
          provider: text('أرامكس (Aramex) ومايلرز (Mylerz)', 'Aramex & Mylerz'),
          requirement: text('عقد شحن تجاري + بيانات API لكل شركة شحن يرغب التاجر في تفعيلها.', 'Commercial shipping contract + merchant API credentials for each carrier.'),
          envOrScope: 'ARAMEX_ACCOUNT_NUMBER · MYLERZ_API_KEY',
        },
      ]}
      costNote={text('تُسعَّر رسوم الشحن وفق عقد التاجر المباشر مع شركة الشحن (دعيدر لا تضيف عمولة على البوالص).', 'Shipping fees follow your direct carrier contract (zero Daidar surcharge per waybill).')}
    />
  );

  if (authStatus === 'loading') return <WorkspaceSkeleton />;

  if (authStatus === 'unauthenticated') {
    return (
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xs">
          <div className="bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] p-6 sm:p-9 text-white space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4DD8E8]/35 bg-[#08BCD4]/15 px-3 py-1 text-xs font-bold text-[#4DD8E8]">
              <Truck className="w-3.5 h-3.5" />
              <span>{text('إدارة الشحن والتوصيل · D Ship', 'Shipping & Logistics · D Ship')}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
              {text('اضبط مناطق وأسعار الشحن وتتبع الشحنات وتحصيل COD بدقة', 'Configure shipping zones, weight/COD rates, and shipment tracking')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {text(
                'إدارة مناطق التغطية وأسعار الكيلو الإضافي ورسوم التحصيل عند الاستلام مع خط زمني للشحنات والمرتجعات — جاهزة الآن للمندوب الداخلي ومهيأة للربط مع Bosta وAramex وMylerz.',
                'Manage coverage zones, extra-kg & COD pricing, and shipment/return timelines — live now for own fleet and adapter-ready for Bosta, Aramex & Mylerz.'
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={loginHref} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]">
                <Lock className="w-4 h-4" />
                <span>{text('سجّل الدخول لفتح D Ship', 'Sign In to Open D Ship')}</span>
                <Arrow className="w-4 h-4" />
              </Link>
              <Link href={servicesHref} className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white">
                {text('تصفح جميع الخدمات', 'Browse All Services')}
              </Link>
            </div>
          </div>
        </section>
        {integrationBanner}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageSectionHeader
        title={text('إدارة الشحن والمناطق (D Ship)', 'Shipping Zones & Operations (D Ship)')}
        subtitle={text('تعريف مناطق التغطية وأسعار الوزن وCOD وإدارة الشحنات والمرتجعات.', 'Manage coverage zones, weight/COD rates, shipments, and returns.')}
      />

      {integrationBanner}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={text('مناطق التغطية', 'Active Zones')} value={String(zones.length)} icon={MapPin} tone="info" />
        <StatCard label={text('شحنات قيد التوصيل', 'In Transit')} value={String(summary.in_transit)} icon={Truck} tone="warning" />
        <StatCard label={text('تم التسليم', 'Delivered')} value={String(summary.delivered)} icon={CheckCircle2} tone="success" />
        <StatCard label={text('COD بانتظار التسوية', 'Unsettled COD')} value={`${summary.pending_cod_settlement}`} icon={Coins} tone="neutral" />
      </div>

      <FilterPills
        activeId={tab}
        onChange={(id) => setTab(id as 'zones' | 'shipments')}
        options={[
          { id: 'zones', label: text('مناطق وأسعار الشحن', 'Zones & Rates'), count: zones.length },
          { id: 'shipments', label: text('الشحنات والتتبع وCOD', 'Shipments & COD'), count: shipments.length },
        ]}
      />

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {tab === 'zones' && (
        <div className="space-y-4">
          <form onSubmit={handleAddZone} className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end shadow-xs">
            <input required value={zoneCode} onChange={(e) => setZoneCode(e.target.value)} placeholder="CAIRO" className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-mono text-[#081525] dark:text-white" />
            <input required value={zoneName} onChange={(e) => setZoneName(e.target.value)} placeholder={text('اسم المحافظة / المنطقة', 'Zone Name')} className="sm:col-span-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input required type="number" min="0" value={baseFee} onChange={(e) => setBaseFee(e.target.value)} placeholder={text('السعر الأساسي', 'Base Fee')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input type="number" min="0" value={codFee} onChange={(e) => setCodFee(e.target.value)} placeholder={text('رسوم COD', 'COD Fee')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <button type="submit" className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs font-bold text-[#081525] cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>{text('إضافة منطقة', 'Add Zone')}</span>
            </button>
          </form>

          {loading ? (
            <WorkspaceSkeleton />
          ) : zones.length === 0 ? (
            <EmptyStateCard icon={MapPin} title={text('لا توجد مناطق شحن مضافة بعد', 'No shipping zones configured')} description={text('أضف أول محافظة وسعر التوصيل لتفعيل حساب الشحن الدقيق.', 'Add your first governorate & shipping rate above.')} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {zones.map((z) => (
                <div key={z.id} className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 flex items-center justify-between gap-3">
                  <div>
                    <strong className="block text-sm font-bold text-[#081525] dark:text-white">{z.zone_name} ({z.zone_code})</strong>
                    <span className="text-xs text-slate-500">
                      {text(`أساسي: ${z.base_fee} · COD: ${z.cod_fee} ${z.currency}`, `Base: ${z.base_fee} · COD: ${z.cod_fee} ${z.currency}`)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/shipping/zones/${encodeURIComponent(z.id)}`, { method: 'DELETE' });
                      void load();
                    }}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    aria-label="Delete zone"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'shipments' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateShipment} className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end shadow-xs">
            <input required value={orderRef} onChange={(e) => setOrderRef(e.target.value)} placeholder={text('رقم الطلب', 'Order Ref')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input required value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder={text('اسم العميل', 'Recipient')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <select required value={shipZone} onChange={(e) => setShipZone(e.target.value)} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs text-[#081525] dark:text-white">
              <option value="">{text('اختر المنطقة', 'Select Zone')}</option>
              {zones.map((z) => (
                <option key={z.id} value={z.zone_code}>{z.zone_name}</option>
              ))}
            </select>
            <input type="number" min="0.5" step="0.5" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder={text('الوزن كجم', 'Weight kg')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input type="number" min="0" value={codAmount} onChange={(e) => setCodAmount(e.target.value)} placeholder={text('مبلغ COD', 'COD Amount')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <button type="submit" className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs font-bold text-[#081525] cursor-pointer">
              <Package className="w-4 h-4" />
              <span>{text('إنشاء شحنة', 'Create Shipment')}</span>
            </button>
          </form>

          {shipments.length === 0 ? (
            <EmptyStateCard icon={Truck} title={text('لا توجد شحنات مسجّلة بعد', 'No shipments yet')} description={text('أضف منطقة شحن أولًا ثم أنشئ أول شحنة لطلب عميل.', 'Add a zone first, then create your first shipment.')} />
          ) : (
            <div className="space-y-3">
              {shipments.map((s) => (
                <article key={s.id} className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong dir="ltr" className="text-xs font-mono font-bold text-[#081525] dark:text-white">{s.tracking_number}</strong>
                      <StatusBadge tone={s.status === 'delivered' ? 'success' : s.status === 'returned' || s.status === 'cancelled' ? 'danger' : 'info'} label={s.status} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {s.recipient_name} · #{s.order_ref} · {s.zone_code} · {text(`شحن: ${s.shipping_fee} | COD: ${s.cod_amount} ${s.currency}`, `Fee: ${s.shipping_fee} | COD: ${s.cod_amount} ${s.currency}`)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {s.status !== 'delivered' && s.status !== 'cancelled' && (
                      <button type="button" onClick={() => void handleStatusUpdate(s.id, { status: 'delivered' })} className="min-h-[34px] rounded-lg bg-emerald-600 text-white px-3 text-xs font-bold cursor-pointer">
                        {text('تم التسليم', 'Mark Delivered')}
                      </button>
                    )}
                    {s.status !== 'returned' && s.status !== 'cancelled' && (
                      <button type="button" onClick={() => void handleStatusUpdate(s.id, { status: 'returned' })} className="min-h-[34px] rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 px-3 text-xs font-bold cursor-pointer">
                        <RotateCcw className="w-3.5 h-3.5 inline me-1" />
                        {text('مرتجع', 'Returned')}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
