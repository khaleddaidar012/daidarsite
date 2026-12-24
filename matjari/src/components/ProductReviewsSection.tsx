import React, { useEffect, useState } from 'react';
import { Star, ShieldCheck, AlertCircle, MessageSquare, CheckCircle2, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../services/api';
import type { PublicProductReview, StoreThemeId } from '../types';

interface Props {
  storeId: string;
  productId: string;
  isArabic: boolean;
  theme: StoreThemeId;
  isDemo?: boolean;
  onSummaryChange?: (productId: string, summary: { average_rating: number; published_count: number }) => void;
}

export const ProductReviewsSection: React.FC<Props> = ({
  storeId,
  productId,
  isArabic,
  theme,
  isDemo = false,
  onSummaryChange,
}) => {
  const isTech = theme === 'tech';
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<PublicProductReview[]>([]);
  const [summary, setSummary] = useState<{
    average_rating: number;
    published_count: number;
    distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  }>({
    average_rating: 0,
    published_count: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });

  // Submission form state
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [orderId, setOrderId] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Report state
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    if (isDemo) {
      setLoading(false);
      setReviews([]);
      setSummary({ average_rating: 0, published_count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
      return;
    }

    setLoading(true);
    setError(null);
    setSubmitSuccess(false);
    setSubmitError(null);
    setShowForm(false);

    api
      .getProductReviews(storeId, productId)
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews);
        setSummary(res.summary);
        onSummaryChange?.(productId, {
          average_rating: res.summary.average_rating,
          published_count: res.summary.published_count,
        });
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : isArabic ? 'تعذر تحميل التقييمات' : 'Could not load reviews');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId, productId, isDemo, isArabic]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemo) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api.submitProductReview(storeId, productId, {
        order_id: orderId.trim(),
        customer_phone: customerPhone.trim(),
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setSummary(res.summary);
      onSummaryChange?.(productId, {
        average_rating: res.summary.average_rating,
        published_count: res.summary.published_count,
      });
      setSubmitSuccess(true);
      setShowForm(false);
      setOrderId('');
      setCustomerPhone('');
      setComment('');
      setRating(5);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : isArabic ? 'تعذر إرسال التقييم' : 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (reviewId: string) => {
    if (reportReason.trim().length < 3) return;
    setReportSending(true);
    try {
      await api.reportProductReview(storeId, reviewId, reportReason.trim());
      setReportedIds((prev) => ({ ...prev, [reviewId]: true }));
      setReportingId(null);
      setReportReason('');
    } catch {
      // Keep form open if failed
    } finally {
      setReportSending(false);
    }
  };

  const surfaceCls = isTech
    ? 'bg-slate-900/90 border-slate-800 text-slate-100'
    : 'bg-slate-50/80 border-slate-200 text-slate-900';

  const cardCls = isTech
    ? 'bg-slate-950/70 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const inputCls = isTech
    ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400';

  return (
    <section
      aria-label={isArabic ? 'تقييمات المنتج' : 'Product reviews'}
      className={`rounded-2xl border p-4 space-y-3.5 ${surfaceCls}`}
    >
      {/* Header & Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-amber-500" aria-hidden="true">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
          </div>
          <h4 className="text-sm font-black">
            {isArabic ? 'تقييمات المشترين' : 'Customer reviews'}
          </h4>
          {summary.published_count > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 text-xs font-extrabold">
              {summary.average_rating.toFixed(1)} · ({summary.published_count})
            </span>
          )}
        </div>

        {!isDemo && (
          <button
            type="button"
            onClick={() => {
              setShowForm((v) => !v);
              setSubmitError(null);
            }}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
              isTech
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25'
                : 'border-[#08BCD4]/40 bg-[#08BCD4]/10 text-[#067A8E] hover:bg-[#08BCD4]/20'
            }`}
          >
            {isArabic ? 'أضف تقييمك' : 'Write a review'}
            {showForm ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Success Banner */}
      {submitSuccess && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 px-3 py-2.5 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>
            {isArabic
              ? 'شكرًا لك! تم التحقق من طلبك ونشر تقييمك بنجاح.'
              : 'Thank you! Your purchase was verified and your review is now published.'}
          </span>
        </div>
      )}

      {/* Verified Buyer Review Form */}
      {showForm && !isDemo && (
        <form onSubmit={handleSubmit} className={`rounded-xl border p-3.5 space-y-3 ${cardCls}`}>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold opacity-75">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>
              {isArabic
                ? 'متاح للمشترين المؤكدين فقط — رقم الطلب والهاتف للتحقق ولا يظهران للعامة.'
                : 'Verified buyers only — order ID & phone are strictly for verification and never shown publicly.'}
            </span>
          </div>

          {/* 1-5 Star Selector */}
          <div className="space-y-1">
            <label className="block text-xs font-bold">
              {isArabic ? 'تقييمك للمنتج' : 'Your rating'}
            </label>
            <div className="flex items-center gap-1" role="radiogroup" aria-label={isArabic ? 'التقييم بالنجوم' : 'Star rating'}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} / 5`}
                  onClick={() => setRating(star)}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating
                        ? 'fill-amber-400 text-amber-500'
                        : isTech
                        ? 'text-slate-600'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-extrabold opacity-80 ms-1">{rating} / 5</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold mb-1">
                {isArabic ? 'رقم الطلب' : 'Order ID'}
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="ORD-..."
                className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-medium ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                {isArabic ? 'رقم الهاتف المسجل بالطلب' : 'Order phone number'}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="010..."
                className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-medium ${inputCls}`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">
              {isArabic ? 'رأيك في المنتج (اختياري)' : 'Your comment (optional)'}
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                isArabic
                  ? 'شارك تجربتك مع جودة المنتج والتوصيل...'
                  : 'Share your experience with the product quality...'
              }
              className={`w-full px-3 py-2 rounded-xl border text-xs resize-none ${inputCls}`}
            />
          </div>

          {submitError && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 text-rose-700 px-3 py-2 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525] font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isArabic ? 'إرسال التقييم الموثّق' : 'Submit verified review'}</span>
          </button>
        </form>
      )}

      {/* Loading / Error / Empty / Reviews List */}
      {loading ? (
        <div className="py-4 flex items-center justify-center gap-2 text-xs opacity-70">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{isArabic ? 'جارٍ تحميل التقييمات...' : 'Loading reviews...'}</span>
        </div>
      ) : error ? (
        <div className="text-xs text-rose-600 font-semibold py-2">{error}</div>
      ) : reviews.length === 0 ? (
        <div className="py-3 text-center text-xs opacity-70">
          {isArabic
            ? 'لا توجد تقييمات منشورة لهذا المنتج بعد. كن أول من يقيّم بعد استلام طلبك.'
            : 'No published reviews for this product yet. Be the first to review after delivery.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {reviews.map((rev) => (
            <article key={rev.id} className={`rounded-xl border p-3 space-y-2 ${cardCls}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold">{rev.reviewer_label}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      {isArabic ? 'مشتري مؤكد' : 'Verified buyer'}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5" aria-label={`${rev.rating} / 5`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {!isDemo && !reportedIds[rev.id] && (
                  <button
                    type="button"
                    onClick={() => {
                      setReportingId(reportingId === rev.id ? null : rev.id);
                      setReportReason('');
                    }}
                    title={isArabic ? 'إبلاغ عن مخالفة' : 'Report review'}
                    className="text-[11px] opacity-60 hover:opacity-100 inline-flex items-center gap-1 px-2 py-1 rounded-lg cursor-pointer"
                  >
                    <AlertCircle className="w-3 h-3" />
                    <span>{isArabic ? 'إبلاغ' : 'Report'}</span>
                  </button>
                )}
                {reportedIds[rev.id] && (
                  <span className="text-[10px] font-bold text-amber-600">
                    {isArabic ? 'تم الإبلاغ' : 'Reported'}
                  </span>
                )}
              </div>

              {rev.comment && (
                <p className="text-xs leading-relaxed opacity-90 whitespace-pre-wrap break-words">
                  {rev.comment}
                </p>
              )}

              {rev.merchant_reply && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs space-y-1 ${
                    isTech
                      ? 'bg-slate-900 border-slate-700 text-slate-200'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#067A8E]">
                    <MessageSquare className="w-3 h-3" />
                    <span>{isArabic ? 'رد المتجر' : 'Store reply'}</span>
                  </div>
                  <p className="leading-relaxed break-words">{rev.merchant_reply}</p>
                </div>
              )}

              {reportingId === rev.id && (
                <div className="pt-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder={isArabic ? 'سبب الإبلاغ (محتوى مسيء، إعلان...)' : 'Reason for reporting...'}
                    className={`flex-1 min-h-[36px] px-2.5 rounded-lg border text-xs ${inputCls}`}
                  />
                  <button
                    type="button"
                    disabled={reportSending || reportReason.trim().length < 3}
                    onClick={() => handleReport(rev.id)}
                    className="min-h-[36px] px-3 rounded-lg bg-rose-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {isArabic ? 'إرسال' : 'Send'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
