import React, { useCallback, useEffect, useState } from 'react';
import {
  Star,
  AlertCircle,
  EyeOff,
  RotateCcw,
  MessageSquare,
  Clock,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import type { MerchantProductReview, ReviewAuditLog, ReviewHideReasonCategory } from '../types';

interface Props {
  storeId: string;
  isArabic: boolean;
}

const HIDE_REASONS: Array<{ value: ReviewHideReasonCategory; ar: string; en: string }> = [
  { value: 'spam', ar: 'رسالة مزعجة أو إعلان غير مرتبط (Spam)', en: 'Spam or promotional content' },
  { value: 'abusive', ar: 'ألفاظ مسيئة أو سب وقذف', en: 'Abusive or offensive language' },
  { value: 'unrelated', ar: 'محتوى غير مرتبط بالمنتج أو الطلب', en: 'Unrelated to product or order' },
  { value: 'privacy', ar: 'يحتوي على بيانات شخصية أو أرقام حساسة', en: 'Contains personal or private info' },
  { value: 'fraud', ar: 'تقييم احتيالي مؤكد', en: 'Confirmed fraudulent activity' },
];

export const ReviewsManagementView: React.FC<Props> = ({ storeId, isArabic }) => {
  const [filter, setFilter] = useState<'all' | 'published' | 'reported' | 'hidden'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<MerchantProductReview[]>([]);
  const [stats, setStats] = useState({
    total_count: 0,
    published_count: 0,
    hidden_count: 0,
    reported_count: 0,
    average_rating: 0,
  });

  // Inline Reply state
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Policy Hide Modal state
  const [hideTarget, setHideTarget] = useState<MerchantProductReview | null>(null);
  const [hideCategory, setHideCategory] = useState<ReviewHideReasonCategory>('spam');
  const [hideNote, setHideNote] = useState('');

  // Audit Log Drawer state
  const [auditReviewId, setAuditReviewId] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<ReviewAuditLog[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMerchantReviews(storeId, filter);
      setReviews(res.reviews);
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : isArabic ? 'تعذر تحميل التقييمات' : 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [storeId, filter, isArabic]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleReplySubmit = async (reviewId: string) => {
    if (replyText.trim().length < 2) return;
    setBusyId(reviewId);
    setFeedback(null);
    try {
      await api.moderateMerchantReview(storeId, reviewId, {
        action: 'reply',
        reply: replyText.trim(),
      });
      setReplyTargetId(null);
      setReplyText('');
      setFeedback(isArabic ? 'تم حفظ ردك على التقييم بنجاح.' : 'Your reply has been published.');
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  const handleHideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hideTarget) return;
    setBusyId(hideTarget.id);
    setError(null);
    try {
      await api.moderateMerchantReview(storeId, hideTarget.id, {
        action: 'hide',
        reason_category: hideCategory,
        note: hideNote.trim(),
      });
      setHideTarget(null);
      setHideNote('');
      setFeedback(isArabic ? 'تم إخفاء التقييم وتوثيق السبب في سجل المراجعة.' : 'Review hidden and logged to audit trail.');
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (reviewId: string) => {
    setBusyId(reviewId);
    setError(null);
    try {
      await api.moderateMerchantReview(storeId, reviewId, { action: 'restore' });
      setFeedback(isArabic ? 'تمت إعادة نشر التقييم وتحديث المتوسط.' : 'Review restored and average updated.');
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDismissReport = async (reviewId: string) => {
    setBusyId(reviewId);
    setError(null);
    try {
      await api.moderateMerchantReview(storeId, reviewId, { action: 'dismiss_report' });
      setFeedback(isArabic ? 'تم إغلاق البلاغ والإبقاء على التقييم منشورًا.' : 'Report dismissed.');
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusyId(null);
    }
  };

  const toggleAudit = async (reviewId: string) => {
    if (auditReviewId === reviewId) {
      setAuditReviewId(null);
      return;
    }
    setAuditReviewId(reviewId);
    setAuditLoading(true);
    try {
      const logs = await api.getReviewAuditLogs(storeId, reviewId);
      setAuditLogs(logs);
    } catch {
      setAuditLogs([]);
    } finally {
      setAuditLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-[#081525]">
            {isArabic ? 'تقييمات المنتجات والمراجعة' : 'Product Reviews & Moderation'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isArabic
              ? 'جميع التقييمات مرتبطة بطلبات حقيقية ومؤكدة. المتوسط يُحسب من التقييمات المنشورة فقط.'
              : 'All reviews are tied to verified orders. Averages are computed strictly from published reviews.'}
          </p>
        </div>

        <button
          type="button"
          onClick={loadReviews}
          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{isArabic ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">
            {isArabic ? 'متوسط التقييم المنشور' : 'Published average'}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-2xl font-black text-[#081525]">
            <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            <span>{stats.published_count > 0 ? stats.average_rating.toFixed(1) : '—'}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">{isArabic ? 'منشورة' : 'Published'}</div>
          <div className="mt-1.5 text-2xl font-black text-emerald-600">{stats.published_count}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">{isArabic ? 'مُبلّغ عنها' : 'Reported'}</div>
          <div className="mt-1.5 text-2xl font-black text-amber-600">{stats.reported_count}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">{isArabic ? 'مخفية بمخالفة' : 'Hidden (policy)'}</div>
          <div className="mt-1.5 text-2xl font-black text-slate-600">{stats.hidden_count}</div>
        </div>
      </div>

      {/* Anti-censorship Policy Banner */}
      <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 px-4 py-3 text-xs text-[#081525] flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-[#067A8E] shrink-0 mt-0.5" />
        <span>
          {isArabic
            ? 'سياسة الشفافية: لا يُسمح بحذف أو إخفاء تقييم لمجرد كونه سلبيًا؛ يُسمح بالإخفاء فقط عند وجود مخالفة صريحة (إساءة، إعلان، بيانات شخصية، احتيال) مع توثيق السبب في سجل المراجعة.'
            : 'Transparency policy: Reviews cannot be hidden merely for being negative. Hiding is permitted only for documented policy violations and is permanently recorded in the audit log.'}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', ar: `الكل (${stats.total_count})`, en: `All (${stats.total_count})` },
            { id: 'published', ar: `منشورة (${stats.published_count})`, en: `Published (${stats.published_count})` },
            { id: 'reported', ar: `مُبلّغ عنها (${stats.reported_count})`, en: `Reported (${stats.reported_count})` },
            { id: 'hidden', ar: `مخفية (${stats.hidden_count})`, en: `Hidden (${stats.hidden_count})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[#081525] text-white border-[#081525]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {isArabic ? tab.ar : tab.en}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3.5 py-2.5 text-xs font-bold">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{isArabic ? 'جارٍ تحميل التقييمات...' : 'Loading reviews...'}</span>
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-1.5">
          <Star className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            {isArabic ? 'لا توجد تقييمات مطابقة لهذا الفلتر حاليًا' : 'No reviews match this filter yet'}
          </p>
          <p className="text-xs text-slate-500">
            {isArabic
              ? 'ستظهر هنا تقييمات عملائك تلقائيًا فور إرسالها من صفحة المنتج بعد استلام طلباتهم.'
              : 'Verified customer reviews will appear here once buyers submit them after delivery.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-[#081525]">{rev.reviewer_label}</span>
                    {rev.product_name && (
                      <span className="text-xs font-bold text-[#067A8E] bg-cyan-50 px-2 py-0.5 rounded-lg">
                        {rev.product_name}
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        rev.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {rev.status === 'published'
                        ? isArabic ? 'منشور' : 'Published'
                        : isArabic ? 'مخفي' : 'Hidden'}
                    </span>
                    {rev.is_reported === 1 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        <AlertCircle className="w-3 h-3" />
                        {isArabic ? 'مُبلّغ عنه' : 'Reported'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= rev.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-200'}`}
                      />
                    ))}
                    <span className="text-[11px] text-slate-500 ms-1.5">{rev.created_at}</span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => {
                      setReplyTargetId(replyTargetId === rev.id ? null : rev.id);
                      setReplyText(rev.merchant_reply || '');
                    }}
                    className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{isArabic ? 'رد' : 'Reply'}</span>
                  </button>

                  {rev.status === 'published' ? (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => {
                        setHideTarget(rev);
                        setHideCategory('spam');
                        setHideNote('');
                      }}
                      className="min-h-[36px] px-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'إخفاء لمخالفة' : 'Hide (policy)'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleRestore(rev.id)}
                      className="min-h-[36px] px-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'إعادة نشر' : 'Restore'}</span>
                    </button>
                  )}

                  {rev.is_reported === 1 && rev.status === 'published' && (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleDismissReport(rev.id)}
                      className="min-h-[36px] px-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-800 cursor-pointer"
                    >
                      {isArabic ? 'إغلاق البلاغ' : 'Dismiss report'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleAudit(rev.id)}
                    className="min-h-[36px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{isArabic ? 'السجل' : 'Audit'}</span>
                  </button>
                </div>
              </div>

              {rev.comment && (
                <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap break-words">
                  {rev.comment}
                </p>
              )}

              {rev.is_reported === 1 && rev.report_reason && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                  <strong>{isArabic ? 'سبب البلاغ:' : 'Report reason:'}</strong> {rev.report_reason}
                </div>
              )}

              {rev.status === 'hidden' && rev.hide_reason_category && (
                <div className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                  <strong>{isArabic ? 'سبب الإخفاء الموثّق:' : 'Documented hide reason:'}</strong>{' '}
                  {rev.hide_reason_category} — {rev.hide_reason_note}
                </div>
              )}

              {rev.merchant_reply && replyTargetId !== rev.id && (
                <div className="rounded-xl bg-cyan-50/60 border border-cyan-100 px-3 py-2 text-xs text-slate-800">
                  <strong className="text-[#067A8E]">{isArabic ? 'رد المتجر:' : 'Store reply:'}</strong>{' '}
                  {rev.merchant_reply}
                </div>
              )}

              {/* Inline Reply Box */}
              {replyTargetId === rev.id && (
                <div className="pt-1 space-y-2">
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={isArabic ? 'اكتب ردك العام على العميل...' : 'Write your public reply...'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === rev.id || replyText.trim().length < 2}
                      onClick={() => handleReplySubmit(rev.id)}
                      className="min-h-[38px] px-4 rounded-xl bg-[#08BCD4] text-[#081525] font-extrabold text-xs disabled:opacity-50 cursor-pointer"
                    >
                      {isArabic ? 'حفظ الرد' : 'Save reply'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyTargetId(null)}
                      className="min-h-[38px] px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      {isArabic ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}

              {/* Expandable Audit Trail */}
              {auditReviewId === rev.id && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="text-xs font-black text-slate-700">
                    {isArabic ? 'سجل المراجعة (Audit Log)' : 'Moderation Audit Log'}
                  </div>
                  {auditLoading ? (
                    <div className="text-xs text-slate-500">{isArabic ? 'جارٍ التحميل...' : 'Loading...'}</div>
                  ) : auditLogs.length === 0 ? (
                    <div className="text-xs text-slate-500">{isArabic ? 'لا توجد سجلات.' : 'No logs.'}</div>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {auditLogs.map((log) => (
                        <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-1 last:border-0">
                          <span>
                            <strong className="text-[#081525]">{log.action}</strong>
                            {log.reason_category ? ` (${log.reason_category})` : ''}
                            {log.note ? ` — ${log.note}` : ''}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {log.actor_role} · {log.created_at}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Policy Hide Modal */}
      {hideTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleHideSubmit}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black text-[#081525]">
              {isArabic ? 'إخفاء التقييم بسبب مخالفة السياسة' : 'Hide review for policy violation'}
            </h3>
            <p className="text-xs text-slate-600">
              {isArabic
                ? 'لا يجوز إخفاء تقييم لمجرد سلبيته. اختر سبب المخالفة وسجّل ملاحظة توضيحية لحفظها في سجل المراجعة.'
                : 'Negative reviews cannot be hidden without a policy violation. Select the reason and add an audit note.'}
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isArabic ? 'نوع المخالفة' : 'Violation category'}
              </label>
              <select
                value={hideCategory}
                onChange={(e) => setHideCategory(e.target.value as ReviewHideReasonCategory)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                {HIDE_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {isArabic ? r.ar : r.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isArabic ? 'ملاحظة المراجعة (5 أحرف على الأقل)' : 'Moderation note (min 5 chars)'}
              </label>
              <textarea
                required
                minLength={5}
                maxLength={400}
                rows={3}
                value={hideNote}
                onChange={(e) => setHideNote(e.target.value)}
                placeholder={isArabic ? 'اشرح سبب الإخفاء بوضوح...' : 'Explain the policy violation...'}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setHideTarget(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                {isArabic ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busyId === hideTarget.id || hideNote.trim().length < 5}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                {isArabic ? 'تأكيد الإخفاء والتوثيق' : 'Confirm hide & log'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
