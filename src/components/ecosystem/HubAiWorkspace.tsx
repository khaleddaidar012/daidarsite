'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  EmptyStateCard,
  IntegrationRequirementCard,
  PageSectionHeader,
  StatCard,
  StatusBadge,
  WorkspaceSkeleton,
} from '../../../shared/DaidarPrimitives';
import type { HubAuthStatus } from '@/components/providers/HubAuthProvider';

export function HubAiWorkspace({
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

  const [taskType, setTaskType] = useState<'product_description' | 'seo_meta' | 'social_ad_copy' | 'customer_reply'>('product_description');
  const [title, setTitle] = useState('');
  const [specs, setSpecs] = useState('');
  const [price, setPrice] = useState('');
  const [drafts, setDrafts] = useState<any[]>([]);
  const [quota, setQuota] = useState({ used: 0, limit: 30, remaining: 30, estimated_cost_usd: 0 });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    try {
      const res = await fetch('/api/ai/drafts', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setDrafts(data.drafts || []);
        if (data.quota) setQuota(data.quota);
      }
    } finally {
      setLoading(false);
    }
  }, [authStatus]);

  useEffect(() => {
    if (authStatus === 'authenticated') void load();
  }, [authStatus, load]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_type: taskType, title, specs, price, locale }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || text('تعذر إنشاء المسودة.', 'Could not generate draft.'));
      setNotice(
        text(
          'تم إنشاء مسودة هيكلية قابلة للتعديل والمراجعة البشرية (لم يتم النشر أو الإرسال تلقائيًا).',
          'Editable structured draft created for human review (never auto-published).'
        )
      );
      setTitle('');
      setSpecs('');
      setPrice('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('حدث خطأ.', 'Error occurred.'));
    } finally {
      setBusy(false);
    }
  };

  const handleReview = async (id: string, reviewStatus: 'accepted' | 'discarded') => {
    await fetch(`/api/ai/drafts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ review_status: reviewStatus }),
    });
    await load();
  };

  const integrationBanner = (
    <IntegrationRequirementCard
      isArabic={ar}
      title={text('متطلبات تفعيل الذكاء الاصطناعي التوليدي (D AI — LLM Provider)', 'AI Model API Integration Requirements (D AI)')}
      summary={text(
        'بنية المسودات والمراجعة البشرية وحماية بيانات المشترين (PII Redaction) ومنع Prompt Injection وسجل الحصص تعمل الآن محليًا عبر قوالب هيكلية آمنة بدون تكلفة. لتوليد نصوص ذكاء اصطناعي حية يلزم إضافة مفتاح مزوّد نموذج (Gemini / OpenAI) واعتماد سقف التكلفة الشهرية:',
        'Draft governance, buyer PII redaction, prompt-injection defense, quotas & human-review workflow work locally today via safe structured templates. Live LLM generation requires an AI provider API key and budget cap:'
      )}
      worksNow={text(
        'إنشاء مسودات هيكلية آمنة لأوصاف المنتجات وSEO والمنشورات والردود (دون اختراع مواصفات وهمية)، تنقية أرقام الهواتف والإيميلات تلقائيًا، حصص استهلاك شهرية، ومراجعة بشرية (قبول/تجاهل).',
        'Safe non-hallucinating structured drafts for product descriptions, SEO, ads & replies, automatic buyer PII redaction, monthly quotas & human review.'
      )}
      requirements={[
        {
          provider: text('Google Gemini API (المزوّد المفضّل)', 'Google Gemini API (Recommended)'),
          requirement: text('مفتاح Gemini API خادمي + تحديد النموذج وسقف التكلفة الشهري لكل باقة.', 'Server-only Gemini API key + model selection & per-plan monthly cost cap.'),
          envOrScope: 'GEMINI_API_KEY · AI_MODEL · AI_MONTHLY_BUDGET_USD',
        },
        {
          provider: text('OpenAI API (بديل عبر طبقة التجريد)', 'OpenAI API (Alternative via Provider Abstraction)'),
          requirement: text('مفتاح OpenAI API خادمي كبديل قابل للتبديل دون تغيير واجهة التاجر.', 'Server-only OpenAI key swappable via Daidar provider abstraction.'),
          envOrScope: 'OPENAI_API_KEY · AI_PROVIDER=openai',
        },
      ]}
      costNote={text(
        'تكلفة مزودي الذكاء الاصطناعي تُحتسب لكل Token؛ لا يتم تفعيل أي استهلاك مدفوع قبل موافقة صاحب المشروع وتحديد سقف إنفاق شهري.',
        'LLM APIs are billed per token; zero paid usage is activated until owner approval and monthly spend cap configuration.'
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
              <Bot className="w-3.5 h-3.5" />
              <span>{text('المساعد الذكي للتاجر · D AI', 'Merchant AI Assistant · D AI')}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
              {text('صياغة أوصاف المنتجات ومحتوى التسويق بإشرافك وبضوابط خصوصية صارمة', 'Draft product copy, SEO & replies under human review and strict privacy guards')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {text(
                'مساعد مقيد بحصص استهلاك واضحة وتنقية تلقائية لبيانات العملاء ومراجعة بشرية إلزامية قبل أي نشر — بلا استوديو صور وبلا إرسال تلقائي.',
                'Quota-governed assistant with automatic buyer PII redaction and mandatory human review before saving or publishing — zero auto-posting.'
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={loginHref} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]">
                <Lock className="w-4 h-4" />
                <span>{text('سجّل الدخول لفتح D AI', 'Sign In to Open D AI')}</span>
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
        title={text('المساعد الذكي للتاجر (D AI)', 'Merchant AI Assistant (D AI)')}
        subtitle={text('صياغة مسودات المنتجات وSEO والمنشورات مع تنقية PII والمراجعة البشرية الإلزامية.', 'Draft product copy, SEO & social posts with automatic PII redaction and human review.')}
      />

      {integrationBanner}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={text('الحصة المستخدمة هذا الشهر', 'Monthly Usage')} value={`${quota.used} / ${quota.limit}`} icon={Sparkles} tone="info" />
        <StatCard label={text('المتبقي من الحصة', 'Remaining Quota')} value={String(quota.remaining)} icon={ShieldCheck} tone="success" />
        <StatCard label={text('المسودات المحفوظة', 'Saved Drafts')} value={String(drafts.length)} icon={FileText} tone="neutral" />
        <StatCard label={text('النشر التلقائي', 'Auto-Publish')} value={text('مغلق (مراجعة بشرية)', 'Off (Human Gate)')} icon={Bot} tone="warning" />
      </div>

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

      <form onSubmit={handleGenerate} className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select value={taskType} onChange={(e) => setTaskType(e.target.value as any)} className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-bold text-[#081525] dark:text-white">
            <option value="product_description">{text('وصف منتج', 'Product Description')}</option>
            <option value="seo_meta">{text('عنوان ووصف SEO', 'SEO Title & Meta')}</option>
            <option value="social_ad_copy">{text('نص منشور أو إعلان', 'Social / Ad Copy')}</option>
            <option value="customer_reply">{text('اقتراح رد للعميل', 'Customer Reply Draft')}</option>
          </select>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={text('اسم المنتج أو الموضوع', 'Product Name / Topic')} className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
          <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder={text('السعر (اختياري مثال: 350 ج.م)', 'Price (optional e.g. 350 EGP)')} className="min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white" />
        </div>
        <textarea
          rows={3}
          value={specs}
          onChange={(e) => setSpecs(e.target.value)}
          placeholder={text('المواصفات الحقيقية للمنتج (الخامة، المقاسات، الألوان)... أي أرقام هواتف أو إيميلات تُنقّى تلقائيًا.', 'Actual verified specs (material, sizes, colors)... Any buyer phones/emails are auto-redacted.')}
          className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-xs text-[#081525] dark:text-white"
        />
        <button type="submit" disabled={busy} className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer">
          <Sparkles className="w-4 h-4" />
          <span>{text('إنشاء مسودة للمراجعة البشرية', 'Generate Draft for Human Review')}</span>
        </button>
      </form>

      {loading ? (
        <WorkspaceSkeleton />
      ) : drafts.length === 0 ? (
        <EmptyStateCard icon={Bot} title={text('لا توجد مسودات منشأة بعد', 'No drafts generated yet')} description={text('جرّب إنشاء أول مسودة وصف منتج أو SEO من النموذج أعلاه.', 'Try creating your first product or SEO draft above.')} />
      ) : (
        <div className="space-y-3">
          {drafts.map((d) => (
            <article key={d.id} className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm font-bold text-[#081525] dark:text-white">{d.source_title}</strong>
                <div className="flex items-center gap-2">
                  <StatusBadge tone="neutral" label={d.generation_mode === 'external_llm' ? d.provider_name : text('قالب هيكلي محلي', 'Local Structured Template')} />
                  <StatusBadge
                    tone={d.review_status === 'accepted' ? 'success' : d.review_status === 'discarded' ? 'danger' : 'warning'}
                    label={d.review_status === 'accepted' ? text('مقبول', 'Accepted') : d.review_status === 'discarded' ? text('مُتجاهل', 'Discarded') : text('بانتظار مراجعتك', 'Pending Review')}
                  />
                </div>
              </div>
              <pre className="rounded-xl bg-[#F5F8FA] dark:bg-[#081525] p-3.5 text-xs text-[#081525] dark:text-slate-100 whitespace-pre-wrap font-sans leading-relaxed">
                {d.output_text}
              </pre>
              {d.review_status === 'pending_review' && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => void handleReview(d.id, 'accepted')} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-600 text-white px-3.5 text-xs font-bold cursor-pointer">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{text('اعتماد المسودة', 'Accept Draft')}</span>
                  </button>
                  <button type="button" onClick={() => void handleReview(d.id, 'discarded')} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 px-3.5 text-xs font-bold cursor-pointer">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{text('تجاهل', 'Discard')}</span>
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
