import React, { useCallback, useEffect, useState } from 'react';
import {
  Copy,
  Check,
  MessageCircle,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export interface StoreReferralSummary {
  code: string;
  invite_url: string;
  target: number;
  gift_days: number;
  current_cycle_progress: number;
  remaining_for_next_reward: number;
  counts: {
    qualified: number;
    unrewarded_qualified: number;
    pending: number;
    under_review: number;
    rejected: number;
    total: number;
  };
  rewards_earned: number;
  rewards: Array<{
    id: string;
    reward_cycle_id: string;
    cycle_number: number;
    gift_days: number;
    previous_end_date: string | null;
    new_end_date: string | null;
    granted_at: string;
  }>;
  referrals: Array<{
    id: string;
    masked_label: string;
    status: 'pending' | 'qualified' | 'under_review' | 'rejected';
    claimed: boolean;
    review_note: string | null;
    created_at: string;
    qualified_at: string | null;
  }>;
}

export const StoreReferralCard: React.FC<{ onSubscriptionUpdated?: () => void }> = ({
  onSubscriptionUpdated,
}) => {
  const { isArabic } = useLanguage();
  const [summary, setSummary] = useState<StoreReferralSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getStoreReferralSummary(isArabic ? 'ar' : 'en');
      setSummary(data);
    } catch (err: any) {
      setError(err?.message || (isArabic ? 'تعذر تحميل بيانات الدعوات' : 'Could not load referral progress'));
    } finally {
      setLoading(false);
    }
  }, [isArabic]);

  useEffect(() => {
    void load();
  }, [load]);

  const copyLink = async () => {
    if (!summary?.invite_url) return;
    try {
      await navigator.clipboard.writeText(summary.invite_url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback
    }
  };

  const shareWhatsApp = () => {
    if (!summary?.invite_url) return;
    const msg = isArabic
      ? `أنشئ متجرك الإلكتروني على منصة متجري من دعيدر بسهولة مع 14 يومًا تجربة مجانية وبدون عمولة على المبيعات:\n${summary.invite_url}`
      : `Launch your online store on Daidar Matjari with a 14-day free trial and 0% commission:\n${summary.invite_url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  if (loading && !summary) {
    return (
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse space-y-3">
        <div className="h-5 w-52 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
        <div className="h-10 w-full rounded-xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-700 flex items-center justify-between gap-2">
        <span>{error}</span>
        <button type="button" onClick={() => void load()} className="underline cursor-pointer">
          {isArabic ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  if (!summary) return null;

  const progressPct = Math.min(100, Math.round((summary.current_cycle_progress / Math.max(1, summary.target)) * 100));

  const statusMeta = {
    qualified: {
      label: isArabic ? 'مؤهل' : 'Qualified',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: CheckCircle2,
    },
    pending: {
      label: isArabic ? 'بانتظار أول منتج' : 'Awaiting 1st product',
      cls: 'bg-amber-50 text-amber-800 border-amber-200',
      Icon: Clock,
    },
    under_review: {
      label: isArabic ? 'قيد المراجعة' : 'Under review',
      cls: 'bg-sky-50 text-sky-800 border-sky-200',
      Icon: AlertCircle,
    },
    rejected: {
      label: isArabic ? 'غير مؤهل' : 'Not eligible',
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      Icon: XCircle,
    },
  } as const;

  return (
    <section
      aria-label={isArabic ? 'ادعُ 5 أصدقاء واحصل على شهر مجاني' : 'Invite 5 friends for a free month'}
      className="rounded-3xl border border-sky-200/80 dark:border-slate-800 bg-gradient-to-br from-white via-[#f7fbff] to-sky-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 p-5 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0084d6] text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-[#0e1f38] dark:text-white">
                {isArabic ? 'ادعُ 5 أصدقاء واحصل على شهر مجاني تلقائيًا' : 'Invite 5 Friends & Get a Free Month Automatically'}
              </h3>
              {summary.rewards_earned > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-black">
                  <Sparkles className="w-3 h-3" />
                  {isArabic
                    ? `حصلت على ${summary.rewards_earned} شهر هدية`
                    : `${summary.rewards_earned} free month(s) earned`}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 font-medium">
              {isArabic
                ? 'عندما ينشئ 5 من أصدقائك متجرهم عبر رابطك ويضيف كل منهم أول منتج، يُضاف +30 يومًا هدية تلقائيًا إلى مدة اشتراكك الحالية دون أي خصم أو تغيير لباقتك.'
                : 'When 5 invited friends create their store via your link and add their first product, +30 gift days are automatically added to your current subscription without charging or altering your plan.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            void load();
            onSubscriptionUpdated?.();
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* 5-Friend Progress Meter */}
      <div className="rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs font-black">
          <span className="text-[#0e1f38] dark:text-white flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#0084d6]" />
            <span>
              {isArabic
                ? `التقدم نحو الشهر المجاني القادم: ${summary.current_cycle_progress} من ${summary.target}`
                : `Progress to next free month: ${summary.current_cycle_progress} of ${summary.target}`}
            </span>
          </span>
          <span className="text-[#0084d6] font-mono tabular-nums">
            {summary.current_cycle_progress}/{summary.target}
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={summary.current_cycle_progress}
          aria-valuemin={0}
          aria-valuemax={summary.target}
          aria-label={isArabic ? 'تقدم الدعوات المؤهلة' : 'Qualified referrals progress'}
          className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#0084d6] to-emerald-500 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-5 gap-2 pt-1">
          {Array.from({ length: summary.target }).map((_, idx) => {
            const done = idx < summary.current_cycle_progress;
            return (
              <div
                key={idx}
                className={`rounded-xl border py-2 text-center text-[11px] font-black transition-colors ${
                  done
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50/70 text-slate-400 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                {done ? '✓' : idx + 1}
              </div>
            );
          })}
        </div>

        {/* Status Summary Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 px-2.5 py-1">
            {isArabic ? `مؤهل: ${summary.counts.qualified}` : `Qualified: ${summary.counts.qualified}`}
          </span>
          <span className="rounded-full border border-amber-200 bg-amber-50 text-amber-800 px-2.5 py-1">
            {isArabic ? `منتظر: ${summary.counts.pending}` : `Pending: ${summary.counts.pending}`}
          </span>
          {summary.counts.under_review > 0 && (
            <span className="rounded-full border border-sky-200 bg-sky-50 text-sky-800 px-2.5 py-1">
              {isArabic ? `قيد المراجعة: ${summary.counts.under_review}` : `Under review: ${summary.counts.under_review}`}
            </span>
          )}
          {summary.counts.rejected > 0 && (
            <span className="rounded-full border border-rose-200 bg-rose-50 text-rose-700 px-2.5 py-1">
              {isArabic ? `مرفوض: ${summary.counts.rejected}` : `Rejected: ${summary.counts.rejected}`}
            </span>
          )}
        </div>
      </div>

      {/* Invite Link & Actions */}
      <div className="space-y-2.5">
        <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200">
          {isArabic ? 'رابط الدعوة الخاص بمتجرك' : 'Your personal store invite link'}
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 min-w-0 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5">
            <span dir="ltr" className="truncate text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
              {summary.invite_url}
            </span>
            <span className="shrink-0 rounded-lg bg-sky-50 dark:bg-sky-950 text-[#0084d6] px-2 py-0.5 text-[11px] font-black font-mono">
              {summary.code}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyLink()}
              className="flex-1 sm:flex-none inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#0e1f38] hover:bg-[#173257] text-white px-4 text-xs font-black cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (isArabic ? 'تم النسخ' : 'Copied') : (isArabic ? 'نسخ الرابط' : 'Copy link')}</span>
            </button>
            <button
              type="button"
              onClick={shareWhatsApp}
              className="flex-1 sm:flex-none inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5b] text-white px-4 text-xs font-black cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isArabic ? 'مشاركة واتساب' : 'WhatsApp'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Earned Rewards Log */}
      {summary.rewards.length > 0 && (
        <div className="space-y-2 pt-1">
          <h4 className="text-xs font-black text-[#0e1f38] dark:text-white">
            {isArabic ? 'سجل الشهور المجانية المكتسبة' : 'Earned Free Months History'}
          </h4>
          <div className="space-y-1.5">
            {summary.rewards.map((rw) => (
              <div
                key={rw.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-900 px-3.5 py-2.5 text-xs"
              >
                <span className="font-black text-emerald-900 dark:text-emerald-200">
                  {isArabic
                    ? `المكافأة #${rw.cycle_number} — +${rw.gift_days} يومًا هدية`
                    : `Reward #${rw.cycle_number} — +${rw.gift_days} gift days`}
                </span>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  {rw.new_end_date
                    ? isArabic
                      ? `الانتهاء الجديد: ${new Date(rw.new_end_date.replace(' ', 'T') + 'Z').toLocaleDateString('ar-EG')}`
                      : `New expiry: ${new Date(rw.new_end_date.replace(' ', 'T') + 'Z').toLocaleDateString('en-US')}`
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Anonymized Referrals List */}
      {summary.referrals.length > 0 && (
        <div className="space-y-2 pt-1">
          <h4 className="text-xs font-black text-slate-700 dark:text-slate-300">
            {isArabic ? 'أحدث الدعوات المسجلة (خصوصية أصدقائك محفوظة)' : 'Recent Invited Friends (Privacy Protected)'}
          </h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/50 overflow-hidden">
            {summary.referrals.slice(0, 8).map((item) => {
              const meta = statusMeta[item.status] || statusMeta.pending;
              const Icon = meta.Icon;
              return (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <span className="font-extrabold text-slate-800 dark:text-slate-100">{item.masked_label}</span>
                    {item.review_note && (
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.review_note}</p>
                    )}
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-black ${meta.cls}`}>
                    <Icon className="w-3 h-3" />
                    <span>{meta.label}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
