'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Wallet,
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

export function HubPaymentsWorkspace({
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

  const [tab, setTab] = useState<'methods' | 'transactions'>('methods');
  const [methods, setMethods] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, paid: 0, net_collected: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Method form
  const [methodCode, setMethodCode] = useState('instapay');
  const [accountHandle, setAccountHandle] = useState('');
  const [instructions, setInstructions] = useState('');

  // Transaction form
  const [orderRef, setOrderRef] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [expectedAmount, setExpectedAmount] = useState('');
  const [txMethod, setTxMethod] = useState('instapay');

  const load = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    try {
      const [mRes, tRes] = await Promise.all([
        fetch('/api/payments/methods', { cache: 'no-store' }),
        fetch('/api/payments/transactions', { cache: 'no-store' }),
      ]);
      const mData = await mRes.json().catch(() => ({}));
      const tData = await tRes.json().catch(() => ({}));
      if (mRes.ok) setMethods(mData.methods || []);
      if (tRes.ok) {
        setTransactions(tData.transactions || []);
        if (tData.summary) setSummary(tData.summary);
      }
    } finally {
      setLoading(false);
    }
  }, [authStatus]);

  useEffect(() => {
    if (authStatus === 'authenticated') void load();
  }, [authStatus, load]);

  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = await fetch('/api/payments/methods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method_code: methodCode, account_handle: accountHandle, instructions, enabled: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || text('تعذر حفظ الوسيلة.', 'Failed to save method.'));
    setAccountHandle('');
    setInstructions('');
    setNotice(text('تم حفظ وسيلة تحصيل التاجر بنجاح.', 'Merchant payment method saved.'));
    await load();
  };

  const handleCreateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const res = await fetch('/api/payments/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_ref: orderRef,
        customer_name: customerName,
        expected_amount: Number(expectedAmount),
        method_code: txMethod,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || text('تعذر إنشاء سجل التحصيل.', 'Could not create payment request.'));
    setOrderRef('');
    setCustomerName('');
    setExpectedAmount('');
    setNotice(text('تم تسجيل مطالبة التحصيل بحالة «بانتظار التأكيد».', 'Payment request created as pending verification.'));
    await load();
  };

  const integrationBanner = (
    <IntegrationRequirementCard
      isArabic={ar}
      title={text('متطلبات بوابات الدفع الإلكتروني المباشر لعملاء التاجر (D Pay)', 'Online Payment Gateway Requirements (D Pay)')}
      summary={text(
        'وسائل التحصيل اليدوية (الدفع عند الاستلام، InstaPay، فودافون كاش، والتحويل البنكي) وسجل التسويات والاسترداد الجزئي تعمل فعليًا الآن — ومفصولة بالكامل عن اشتراكك في دعيدر وعن محفظة الشركاء. لتفعيل الدفع بالبطاقات الإلكترونية تلقائيًا يلزم مفاتيح حساب التاجر:',
        'Manual payment methods (COD, InstaPay, Vodafone Cash, Bank Transfer) & reconciliation/refund ledgers work today — strictly separated from Daidar billing & partner wallets. Automated card checkout requires merchant gateway keys:'
      )}
      worksNow={text(
        'تفعيل وسائل التحصيل اليدوية، تسجيل مطالبات التحصيل للطلبات، تأكيد التحويل اليدوي، الاسترداد الكلي/الجزئي، ومنع تخزين بيانات البطاقات البنكية أو أي رسوم ربوية.',
        'Manual payment methods, order payment requests, manual transfer verification, partial/full refunds, zero card storage & zero usurious fees.'
      )}
      requirements={[
        {
          provider: text('كاشير (Kashier — حساب التاجر)', 'Kashier Merchant Account'),
          requirement: text('حساب تاجر مستقل للتاجر لدى كاشير + API Key + سر توقيع HMAC-SHA256 للـ Webhook.', 'Dedicated merchant Kashier account + API Key + Webhook HMAC secret.'),
          envOrScope: 'MERCHANT_KASHIER_ID · MERCHANT_KASHIER_API_KEY',
        },
        {
          provider: text('باي موب (Paymob) وفوري (Fawry)', 'Paymob & Fawry Merchant'),
          requirement: text('تعاقد تاجر رسمي + Integration ID + HMAC Secret للتحقق الخادمي من المبلغ والعملة.', 'Official merchant contract + Integration ID + Webhook HMAC Secret.'),
          envOrScope: 'PAYMOB_API_KEY · PAYMOB_HMAC_SECRET · FAWRY_SECURITY_KEY',
        },
      ]}
      costNote={text(
        'تُحوَّل مدفوعات البطاقات مباشرة إلى حساب التاجر وفق عمولة بوابة الدفع المعتمدة، دون أي فوائد أو غرامات ربوية ودون خلط باشتراك دعيدر.',
        'Card settlements go directly to the merchant per gateway terms — zero interest/late fees and strictly isolated from Daidar subscriptions.'
      )}
    />
  );

  if (authStatus === 'loading') return <WorkspaceSkeleton />;

  if (authStatus === 'unauthenticated') {
    return (
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xs">
          <div className="bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] p-6 sm:p-9 text-white space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4DD8E8]/35 bg-[#08BCD4]/15 px-3 py-1 text-xs font-bold text-[#4DD8E8]">
              <CreditCard className="w-3.5 h-3.5" />
              <span>{text('مدفوعات عملاء التاجر · D Pay', 'Merchant Payments · D Pay')}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
              {text('نظّم وسائل تحصيل عملاء متجرك وسجل التسويات والاسترداد بدقة', 'Manage store payment methods, settlements & refunds cleanly')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {text(
                'فصل كامل بين تحصيل عملاء متجرك وبين اشتراك منصة دعيدر، بدعم فوري لـ COD وInstaPay وفودافون كاش والتحويل البنكي وبنية موثّقة بالـ Webhook لـ Kashier وPaymob وFawry.',
                'Strictly separated from Daidar subscription billing — ready today for COD, InstaPay, mobile wallets & bank transfers, and webhook-ready for Kashier, Paymob & Fawry.'
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={loginHref} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]">
                <Lock className="w-4 h-4" />
                <span>{text('سجّل الدخول لفتح D Pay', 'Sign In to Open D Pay')}</span>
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
        title={text('مدفوعات عملاء المتجر (D Pay)', 'Merchant Customer Payments (D Pay)')}
        subtitle={text('وسائل التحصيل، سجل المعاملات، والاسترداد الجزئي/الكلي — مفصول بالكامل عن اشتراك دعيدر.', 'Payment methods, collection ledger & refunds — strictly separated from Daidar billing.')}
      />

      {integrationBanner}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={text('وسائل التحصيل المفعّلة', 'Active Methods')} value={String(methods.filter((m) => m.enabled).length)} icon={Wallet} tone="info" />
        <StatCard label={text('بانتظار التأكيد', 'Pending')} value={String(summary.pending)} icon={CreditCard} tone="warning" />
        <StatCard label={text('معاملات محصّلة', 'Paid')} value={String(summary.paid)} icon={CheckCircle2} tone="success" />
        <StatCard label={text('صافي التحصيل', 'Net Collected')} value={String(summary.net_collected)} icon={Coins} tone="success" />
      </div>

      <FilterPills
        activeId={tab}
        onChange={(id) => setTab(id as 'methods' | 'transactions')}
        options={[
          { id: 'methods', label: text('وسائل التحصيل', 'Payment Methods'), count: methods.length },
          { id: 'transactions', label: text('سجل التحصيل والاسترداد', 'Transactions & Refunds'), count: transactions.length },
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

      {tab === 'methods' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveMethod} className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end shadow-xs">
            <select value={methodCode} onChange={(e) => setMethodCode(e.target.value)} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-semibold text-[#081525] dark:text-white">
              <option value="cod">{text('الدفع عند الاستلام (COD)', 'Cash on Delivery (COD)')}</option>
              <option value="instapay">{text('إنستا باي (InstaPay)', 'InstaPay')}</option>
              <option value="vodafone_cash">{text('فودافون كاش / محفظة', 'Vodafone Cash / Wallet')}</option>
              <option value="bank_transfer">{text('تحويل بنكي مباشر', 'Bank Transfer')}</option>
            </select>
            <input value={accountHandle} onChange={(e) => setAccountHandle(e.target.value)} placeholder={text('عنوان InstaPay / رقم المحفظة', 'InstaPay handle / Wallet no.')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder={text('تعليمات للعميل (اختياري)', 'Customer instructions (opt.)')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <button type="submit" className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs font-bold text-[#081525] cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>{text('تفعيل الوسيلة', 'Save Method')}</span>
            </button>
          </form>

          {loading ? (
            <WorkspaceSkeleton />
          ) : methods.length === 0 ? (
            <EmptyStateCard icon={Wallet} title={text('لم تُفعَّل وسائل تحصيل مخصصة بعد', 'No custom payment methods saved')} description={text('أضف InstaPay أو فودافون كاش أو COD ليظهر للعملاء بوضوح.', 'Configure InstaPay, mobile wallets, or COD above.')} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {methods.map((m) => (
                <div key={m.id} className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-bold text-[#081525] dark:text-white">{m.display_label}</strong>
                    <StatusBadge tone="success" withDot label={text('مفعّلة', 'Active')} />
                  </div>
                  {m.account_handle && <p dir="ltr" className="text-xs font-mono text-[#066C7F] dark:text-[#4DD8E8]">{m.account_handle}</p>}
                  {m.instructions && <p className="text-xs text-slate-500">{m.instructions}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'transactions' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateTx} className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end shadow-xs">
            <input required value={orderRef} onChange={(e) => setOrderRef(e.target.value)} placeholder={text('رقم الطلب', 'Order Ref')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder={text('اسم العميل', 'Customer Name')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <input required type="number" min="1" value={expectedAmount} onChange={(e) => setExpectedAmount(e.target.value)} placeholder={text('المبلغ', 'Amount')} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
            <select value={txMethod} onChange={(e) => setTxMethod(e.target.value)} className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs text-[#081525] dark:text-white">
              <option value="instapay">InstaPay</option>
              <option value="vodafone_cash">Vodafone Cash</option>
              <option value="cod">COD</option>
              <option value="bank_transfer">{text('تحويل بنكي', 'Bank Transfer')}</option>
            </select>
            <button type="submit" className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs font-bold text-[#081525] cursor-pointer">
              <Plus className="w-4 h-4" />
              <span>{text('تسجيل مطالبة', 'Log Payment')}</span>
            </button>
          </form>

          {transactions.length === 0 ? (
            <EmptyStateCard icon={ShieldCheck} title={text('لا توجد معاملات مسجّلة بعد', 'No transactions yet')} description={text('سجّل أول مطالبة تحصيل يدوية أو رابط دفع أعلاه.', 'Create your first payment record above.')} />
          ) : (
            <div className="space-y-3">
              {transactions.map((t) => (
                <article key={t.id} className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-xs font-bold text-[#081525] dark:text-white">#{t.order_ref} · {t.customer_name || t.method_code}</strong>
                      <StatusBadge tone={t.status === 'paid' ? 'success' : t.status === 'refunded' ? 'danger' : 'warning'} label={t.status} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {text(`المطلوب: ${t.expected_amount} | المحصّل: ${t.paid_amount} | المسترد: ${t.refunded_amount} ${t.currency}`, `Expected: ${t.expected_amount} | Paid: ${t.paid_amount} | Refunded: ${t.refunded_amount} ${t.currency}`)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {t.status === 'pending' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/payments/transactions/${encodeURIComponent(t.id)}/confirm-manual`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: '{}',
                          });
                          void load();
                        }}
                        className="min-h-[34px] rounded-lg bg-emerald-600 text-white px-3 text-xs font-bold cursor-pointer"
                      >
                        {text('تأكيد الاستلام اليدوي', 'Confirm Manual Receipt')}
                      </button>
                    )}
                    {(t.status === 'paid' || t.status === 'partially_refunded') && (
                      <button
                        type="button"
                        onClick={async () => {
                          const rem = Math.max(0, Number(t.paid_amount) - Number(t.refunded_amount));
                          if (rem <= 0) return;
                          await fetch(`/api/payments/transactions/${encodeURIComponent(t.id)}/refund`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ amount: rem }),
                          });
                          void load();
                        }}
                        className="min-h-[34px] rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 px-3 text-xs font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 inline me-1" />
                        {text('استرداد المتبقي', 'Refund Remaining')}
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
