'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Flag,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  EmptyStateCard,
  ErrorStateCard,
  FilterPills,
  PageSectionHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/DaidarPrimitives';
import type { HubAuthStatus } from '@/components/providers/HubAuthProvider';

interface CommunityPost {
  id: string;
  author_display_name: string;
  is_owner: boolean;
  post_type: 'question' | 'discussion' | 'feature_request';
  category: 'stores' | 'sales' | 'inventory' | 'marketing' | 'feature_ideas' | 'general';
  title: string;
  body: string;
  status: string;
  is_solved: boolean;
  accepted_comment_id: string | null;
  votes_count: number;
  comments_count: number;
  has_voted: boolean;
  created_at: number;
}

interface CommunityComment {
  id: string;
  post_id: string;
  author_display_name: string;
  is_owner: boolean;
  body: string;
  status: string;
  is_solution: boolean;
  created_at: number;
}

interface ModerationData {
  open_reports: Array<{
    id: string;
    target_type: 'post' | 'comment';
    target_id: string;
    reason: string;
    details: string;
    created_at: number;
  }>;
  bans: Array<{ user_id: string; reason: string; created_at: number }>;
  pilot_metrics: {
    participants: number;
    total_posts: number;
    total_questions: number;
    solved_questions: number;
    avg_first_reply_minutes: number | null;
    open_reports_count: number;
  };
}

interface HubCommunityWorkspaceProps {
  locale: 'ar' | 'en';
  authStatus: HubAuthStatus;
  isAdmin: boolean;
  loginHref: string;
  servicesHref: string;
}

const CATEGORIES = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'stores', ar: 'المتاجر', en: 'Stores' },
  { id: 'sales', ar: 'المبيعات', en: 'Sales' },
  { id: 'inventory', ar: 'المخزون', en: 'Inventory' },
  { id: 'marketing', ar: 'التسويق', en: 'Marketing' },
  { id: 'feature_ideas', ar: 'اقتراحات مزايا', en: 'Feature Ideas' },
  { id: 'general', ar: 'عام', en: 'General' },
] as const;

const POST_TYPES = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'question', ar: 'أسئلة', en: 'Questions' },
  { id: 'discussion', ar: 'نقاشات', en: 'Discussions' },
  { id: 'feature_request', ar: 'اقتراحات مزايا', en: 'Feature Requests' },
] as const;

export function HubCommunityWorkspace({
  locale,
  authStatus,
  isAdmin,
  loginHref,
  servicesHref,
}: HubCommunityWorkspaceProps) {
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  // Task 278: Top 3 recurring published merchant guides before posting a new question
  const topGuides = [
    {
      title: text('دليل إنشاء متجر إلكتروني في مصر بدون عمولة', 'Guide: Launch an online store in Egypt with 0% commission'),
      href: `/${locale}/articles`,
    },
    {
      title: text('أدوات التسعير وحساب هامش الربح ونقطة التعادل', 'Pricing, profit margin & break-even calculators'),
      href: `/${locale}/tools`,
    },
    {
      title: text('مقارنة منصات المتاجر الإلكترونية في مصر', 'Objective comparison of e-commerce platforms in Egypt'),
      href: `/${locale}/compare/ecommerce-platforms-egypt`,
    },
  ];

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [postType, setPostType] = useState('all');
  const [sort, setSort] = useState<'newest' | 'votes' | 'solved'>('newest');
  const [viewMode, setViewMode] = useState<'feed' | 'moderation'>('feed');

  // Screen 159: Composer Modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [newType, setNewType] = useState<'question' | 'discussion' | 'feature_request'>('question');
  const [newCategory, setNewCategory] = useState<CommunityPost['category']>('stores');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);
  const [composerError, setComposerError] = useState('');

  // Screen 158: Thread Detail Modal
  const [activePost, setActivePost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [threadNotice, setThreadNotice] = useState('');

  // Report dialog
  const [reportTarget, setReportTarget] = useState<{ type: 'post' | 'comment'; id: string } | null>(null);
  const [reportReason, setReportReason] = useState<'spam' | 'pii_leak' | 'abusive' | 'off_topic' | 'other'>('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  // Admin moderation data
  const [moderation, setModeration] = useState<ModerationData | null>(null);

  const loadPosts = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    setApiError('');
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('q', search.trim());
      if (category !== 'all') qs.set('category', category);
      if (postType !== 'all') qs.set('type', postType);
      qs.set('sort', sort);
      const res = await fetch(`/api/community/posts?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || text('تعذر تحميل المجتمع.', 'Could not load community.'));
      setPosts(Array.isArray(data.posts) ? data.posts : []);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : text('حدث خطأ في الاتصال.', 'Connection error.'));
    } finally {
      setLoading(false);
    }
  }, [authStatus, search, category, postType, sort, ar]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const loadModeration = useCallback(async () => {
    if (!isAdmin || authStatus !== 'authenticated') return;
    try {
      const res = await fetch('/api/community/moderation', { cache: 'no-store' });
      if (res.ok) setModeration(await res.json());
    } catch {}
  }, [isAdmin, authStatus]);

  useEffect(() => {
    if (viewMode === 'moderation') void loadModeration();
  }, [viewMode, loadModeration]);

  async function openThread(post: CommunityPost) {
    setActivePost(post);
    setComments([]);
    setThreadNotice('');
    setLoadingThread(true);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(post.id)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setActivePost(data.post);
      setComments(Array.isArray(data.comments) ? data.comments : []);
    } catch (err) {
      setThreadNotice(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoadingThread(false);
    }
  }

  async function toggleVote(postId: string) {
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, has_voted: data.voted, votes_count: data.votes_count } : p))
      );
      setActivePost((curr) =>
        curr && curr.id === postId ? { ...curr, has_voted: data.voted, votes_count: data.votes_count } : curr
      );
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Vote failed');
    }
  }

  async function submitNewPost(e: React.FormEvent) {
    e.preventDefault();
    if (submittingPost) return;
    setSubmittingPost(true);
    setComposerError('');
    try {
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_type: newType,
          category: newCategory,
          title: newTitle,
          body: newBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish post');
      setComposerOpen(false);
      setNewTitle('');
      setNewBody('');
      setPreviewMode(false);
      setPosts((prev) => [data.post, ...prev]);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmittingPost(false);
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!activePost || submittingComment || !commentBody.trim()) return;
    setSubmittingComment(true);
    setThreadNotice('');
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(activePost.id)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: commentBody }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setComments((prev) => [...prev, data.comment]);
      setCommentBody('');
      setPosts((prev) =>
        prev.map((p) => (p.id === activePost.id ? { ...p, comments_count: p.comments_count + 1 } : p))
      );
    } catch (err) {
      setThreadNotice(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmittingComment(false);
    }
  }

  async function markSolved(commentId: string) {
    if (!activePost) return;
    const res = await fetch(`/api/community/posts/${encodeURIComponent(activePost.id)}/solve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment_id: commentId }),
    });
    if (res.ok) {
      setActivePost({ ...activePost, is_solved: true, accepted_comment_id: commentId });
      setComments((prev) => prev.map((c) => ({ ...c, is_solution: c.id === commentId })));
      setPosts((prev) => prev.map((p) => (p.id === activePost.id ? { ...p, is_solved: true } : p)));
    }
  }

  async function deletePost(postId: string) {
    const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (activePost?.id === postId) setActivePost(null);
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTarget || reporting) return;
    setReporting(true);
    try {
      await fetch('/api/community/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_type: reportTarget.type,
          target_id: reportTarget.id,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      setReportTarget(null);
      setReportDetails('');
      setThreadNotice(text('تم تسجيل البلاغ للمراجعة بواسطة مشرفي المجتمع.', 'Report submitted for moderation review.'));
    } finally {
      setReporting(false);
    }
  }

  async function runModAction(action: string, targetId: string) {
    await fetch('/api/community/moderation/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, target_id: targetId }),
    });
    await loadModeration();
    await loadPosts();
  }

  const formatDate = (ms: number) =>
    new Date(ms).toLocaleDateString(ar ? 'ar-EG' : 'en-US', { timeZone: 'Africa/Cairo' });

  const typeLabel = (t: CommunityPost['post_type']) =>
    t === 'question'
      ? text('سؤال', 'Question')
      : t === 'feature_request'
      ? text('اقتراح ميزة', 'Feature Request')
      : text('نقاش', 'Discussion');

  const catLabel = (c: string) => {
    const found = CATEGORIES.find((x) => x.id === c);
    return found ? (ar ? found.ar : found.en) : c;
  };

  return (
    <div className="space-y-6" data-community-mvp="true">
      {/* ── HEADER ── */}
      <section className="rounded-[24px] border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#081525] text-[#4DD8E8] shrink-0">
              <MessageSquare className="w-6 h-6" />
            </span>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#081525] dark:text-white tracking-tight">
                  {text('مجتمع دعيدر للتجار (D Community)', 'Daidar Merchant Community')}
                </h1>
                <StatusBadge label={text('تجريبي · MVP', 'Beta · MVP')} tone="info" withDot />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {text(
                  'مساحة مغلقة وآمنة لأصحاب الأنشطة التجارية لتبادل الخبرات، طرح الأسئلة، والتصويت على المزايا الجديدة — منفصلة عن أكاديمية المسوّقين وبدون سوق خبراء.',
                  'A safe, closed community for business owners to ask questions, share experiences, and vote on feature ideas — separated from Partners Academy.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {authStatus === 'authenticated' && (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setViewMode(viewMode === 'feed' ? 'moderation' : 'feed')}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-4 text-xs sm:text-sm font-bold text-[#081525] dark:text-slate-100 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#08BCD4]" />
                    <span>{viewMode === 'feed' ? text('لوحة الإشراف', 'Moderation') : text('العودة للمجتمع', 'Back to Feed')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{text('منشور أو سؤال جديد', 'Start Discussion')}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Task 278: Top 3 Published Guides Strip before asking */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#081525] dark:text-white">
            <BookOpen className="w-4 h-4 text-[#08BCD4]" />
            <span>{text('أكثر 3 أدلة مساعدة قبل فتح سؤال جديد:', 'Top 3 published guides before posting a question:')}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {topGuides.map((g, i) => (
              <a
                key={i}
                href={g.href}
                className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-3.5 py-2.5 text-xs font-semibold text-[#081525] dark:text-slate-100 hover:border-[#08BCD4] flex items-center justify-between gap-2 transition-colors"
              >
                <span className="truncate">{g.title}</span>
                <Arrow className="w-3.5 h-3.5 text-[#08BCD4] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRIVACY RULES BANNER (Task 278 & 311) ── */}
      <div className="rounded-2xl border border-cyan-200/90 dark:border-[#08BCD4]/30 bg-cyan-50/60 dark:bg-[#08BCD4]/10 px-4 py-3 flex items-start gap-2.5 text-xs text-[#066C7F] dark:text-[#4DD8E8]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          {text(
            'قواعد المجتمع والخصوصية: يُمنع نشر أرقام هواتف العملاء أو أرقام الطلبات أو العناوين أو الروابط الدعائية المزعجة. لكل عضو صوت واحد فقط لكل اقتراح ميزة.',
            'Community & Privacy Rules: Never share customer phones, order numbers, addresses, or spam links. One vote per member per feature idea.'
          )}
        </span>
      </div>

      {/* ── GUEST GATE (Closed Community per Task 278) ── */}
      {authStatus === 'loading' ? (
        <div className="h-36 rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] animate-pulse" />
      ) : authStatus === 'unauthenticated' ? (
        <section
          data-access-state="auth_required"
          className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-xs"
        >
          <div className="flex items-start gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-50 dark:bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8] shrink-0">
              <Lock className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {text('مجتمع مغلق لأعضاء وتجار دعيدر', 'Closed community for Daidar members')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                {text(
                  'سجّل الدخول بحساب دعيدر الموحد للمشاركة في النقاشات وطرح الأسئلة والتصويت على المزايا الجديدة (لا يشترط امتلاك متجر).',
                  'Sign in with your unified Daidar account to join discussions, ask questions, and vote on roadmap ideas (no store required).'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href={loginHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
            >
              <span>{text('تسجيل الدخول للمجتمع', 'Sign In to Community')}</span>
              <Arrow className="w-4 h-4" />
            </Link>
            <Link
              href={servicesHref}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] px-5 text-sm font-semibold text-[#081525] dark:text-slate-100"
            >
              {text('الرجوع للخدمات', 'Back to Services')}
            </Link>
          </div>
        </section>
      ) : viewMode === 'moderation' && isAdmin ? (
        /* ── ADMIN MODERATION & PILOT METRICS (Tasks 278 & 311) ── */
        <section className="space-y-5">
          <PageSectionHeader
            title={text('إشراف المجتمع ومؤشرات التجربة', 'Community Moderation & Pilot KPIs')}
            subtitle={text(
              'مراقبة البلاغات، عدد المشاركين، الأسئلة المحلولة، ومتوسط زمن أول رد.',
              'Track open reports, active participants, solved questions, and time to first reply.'
            )}
          />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label={text('المشاركون النشطون', 'Participants')}
              value={moderation?.pilot_metrics.participants ?? 0}
              icon={MessageSquare}
              tone="info"
            />
            <StatCard
              label={text('الأسئلة المحلولة', 'Solved Questions')}
              value={moderation?.pilot_metrics.solved_questions ?? 0}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label={text('متوسط أول رد (دقيقة)', 'Avg First Reply (min)')}
              value={moderation?.pilot_metrics.avg_first_reply_minutes ?? '—'}
              icon={Eye}
              tone="neutral"
            />
            <StatCard
              label={text('بلاغات مفتوحة', 'Open Reports')}
              value={moderation?.pilot_metrics.open_reports_count ?? 0}
              icon={Flag}
              tone="warning"
            />
          </div>

          <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs">
            <h3 className="text-base font-bold text-[#081525] dark:text-white">
              {text('البلاغات المفتوحة للمراجعة', 'Open Moderation Queue')}
            </h3>
            {!moderation || moderation.open_reports.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {text('لا توجد بلاغات مفتوحة حاليًا.', 'No open moderation reports.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#1E3A5F]">
                {moderation.open_reports.map((rep) => (
                  <div key={rep.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <p className="font-bold text-[#081525] dark:text-white">
                        {rep.target_type} · {rep.reason}
                      </p>
                      {rep.details && <p className="text-slate-600 dark:text-slate-400">{rep.details}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runModAction(
                            rep.target_type === 'post' ? 'hide_post' : 'hide_comment',
                            rep.target_id
                          )
                        }
                        className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {text('إخفاء المحتوى', 'Hide Content')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void runModAction('resolve_report', rep.id)}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {text('إغلاق البلاغ', 'Resolve')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        /* ── AUTHENTICATED COMMUNITY FEED (Screen 157) ── */
        <div className="space-y-5">
          {apiError && (
            <ErrorStateCard
              message={apiError}
              onRetry={() => void loadPosts()}
              retryLabel={text('إعادة المحاولة', 'Retry')}
            />
          )}

          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 space-y-3.5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={text('ابحث في الأسئلة والنقاشات واقتراحات المزايا…', 'Search questions, discussions, and ideas…')}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] ps-10 pe-3 text-sm text-[#081525] dark:text-slate-100 focus:border-[#08BCD4] focus:outline-none"
                />
              </div>

              <FilterPills
                label={text('الترتيب:', 'Sort:')}
                activeId={sort}
                onChange={(id) => setSort(id as typeof sort)}
                options={[
                  { id: 'newest', label: text('الأحدث', 'Newest') },
                  { id: 'votes', label: text('الأعلى تصويتًا', 'Most Voted') },
                  { id: 'solved', label: text('المحلولة', 'Solved') },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterPills
                label={text('النوع:', 'Type:')}
                activeId={postType}
                onChange={setPostType}
                options={POST_TYPES.map((t) => ({ id: t.id, label: ar ? t.ar : t.en }))}
              />
              <FilterPills
                label={text('التصنيف:', 'Category:')}
                activeId={category}
                onChange={setCategory}
                options={CATEGORIES.map((c) => ({ id: c.id, label: ar ? c.ar : c.en }))}
              />
            </div>
          </div>

          {/* Posts Feed or Honest Real Empty State (ZERO fake posts!) */}
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-28 rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33]" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <EmptyStateCard
              icon={MessageSquare}
              title={text('لا توجد مشاركات في المجتمع بعد', 'No community posts yet')}
              description={text(
                'كن أول من يطرح سؤالًا عمليًا، يشارك تجربة مفيدة للتجار، أو يقترح ميزة جديدة لمنظومة دعيدر.',
                'Be the first to ask a question, share a practical insight, or propose a new feature for Daidar.'
              )}
              actions={
                <button
                  type="button"
                  onClick={() => setComposerOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{text('ابدأ أول مشاركة', 'Create First Post')}</span>
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 flex items-start gap-4 hover:border-[#08BCD4] transition-colors shadow-xs"
                >
                  {/* 1-Vote-Per-User Atomic Upvote Control */}
                  <button
                    type="button"
                    onClick={() => void toggleVote(post.id)}
                    aria-pressed={post.has_voted}
                    aria-label={text('تصويت', 'Upvote')}
                    className={`flex flex-col items-center justify-center min-w-[54px] py-2 px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                      post.has_voted
                        ? 'bg-[#08BCD4] text-[#081525] border-[#08BCD4]'
                        : 'bg-[#F5F8FA] dark:bg-[#081525] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1E3A5F] hover:border-[#08BCD4]'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4 mb-0.5" />
                    <span>{post.votes_count}</span>
                  </button>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={typeLabel(post.post_type)}
                        tone={post.post_type === 'feature_request' ? 'gold' : post.post_type === 'question' ? 'info' : 'neutral'}
                      />
                      <StatusBadge label={catLabel(post.category)} tone="neutral" />
                      {post.is_solved && (
                        <StatusBadge label={text('تم الحل', 'Solved')} tone="success" withDot />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void openThread(post)}
                      className="block text-start w-full group cursor-pointer"
                    >
                      <h3 className="text-base sm:text-lg font-bold text-[#081525] dark:text-white group-hover:text-[#066C7F] dark:group-hover:text-[#4DD8E8]">
                        {post.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {post.body}
                      </p>
                    </button>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{post.author_display_name}</span>
                        <span>{formatDate(post.created_at)}</span>
                        <button
                          type="button"
                          onClick={() => void openThread(post)}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[#08BCD4] cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>
                            {post.comments_count} {text('رد', 'replies')}
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReportTarget({ type: 'post', id: post.id })}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-amber-600 cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                          <span>{text('إبلاغ', 'Report')}</span>
                        </button>
                        {(post.is_owner || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => void deletePost(post.id)}
                            className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{text('حذف', 'Delete')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── SCREEN 159: NEW POST COMPOSER MODAL ── */}
      {composerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#081525]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setComposerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#081525] dark:text-white">
                {text('إنشاء منشور أو سؤال جديد', 'Start a New Discussion')}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132945] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {text(
                  'تنبيه خصوصية مهم: لا تكتب أرقام هواتف العملاء أو بريدهم أو أرقام الطلبات أو أي بيانات شخصية — سيتم رفضها تلقائيًا لحماية عملائك.',
                  'Privacy Notice: Do not include customer phone numbers, emails, order numbers, or private credentials — they are blocked automatically.'
                )}
              </span>
            </div>

            <form onSubmit={submitNewPost} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {text('نوع المشاركة', 'Post Type')}
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as typeof newType)}
                    className="mt-1.5 w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-sm"
                  >
                    <option value="question">{text('سؤال للمجتمع', 'Question')}</option>
                    <option value="discussion">{text('نقاش ومشاركة خبرة', 'Discussion')}</option>
                    <option value="feature_request">{text('اقتراح ميزة جديدة', 'Feature Request')}</option>
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  {text('التصنيف', 'Category')}
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as typeof newCategory)}
                    className="mt-1.5 w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-sm"
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {ar ? c.ar : c.en}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {previewMode ? (
                <div className="rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge label={typeLabel(newType)} tone="info" />
                    <StatusBadge label={catLabel(newCategory)} tone="neutral" />
                  </div>
                  <h3 className="text-base font-bold text-[#081525] dark:text-white">
                    {newTitle || text('(بدون عنوان)', '(No title)')}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {newBody || text('(لا يوجد محتوى)', '(No content)')}
                  </p>
                </div>
              ) : (
                <>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {text('العنوان', 'Title')}
                    <input
                      type="text"
                      required
                      minLength={5}
                      maxLength={140}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder={text('مثال: أفضل طريقة لتنظيم تصنيفات متجر ملابس؟', 'e.g., Best way to structure apparel categories?')}
                      className="mt-1.5 w-full h-11 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3.5 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    {text('التفاصيل', 'Details')}
                    <textarea
                      required
                      minLength={15}
                      maxLength={3000}
                      rows={5}
                      value={newBody}
                      onChange={(e) => setNewBody(e.target.value)}
                      placeholder={text('اشرح سؤالك أو فكرتك بوضوح دون ذكر بيانات عملاء شخصية…', 'Describe your question or idea clearly without customer PII…')}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 text-sm"
                    />
                  </label>
                </>
              )}

              {composerError && (
                <p role="alert" className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  {composerError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode((v) => !v)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] px-4 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>{previewMode ? text('تعديل النص', 'Edit') : text('معاينة قبل النشر', 'Preview')}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setComposerOpen(false)}
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] px-4 text-xs font-semibold cursor-pointer"
                  >
                    {text('إلغاء', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPost}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] disabled:opacity-60 px-5 text-sm font-bold text-[#081525] cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submittingPost ? text('جارٍ النشر…', 'Publishing…') : text('نشر في المجتمع', 'Publish')}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── SCREEN 158: DISCUSSION THREAD MODAL ── */}
      {activePost && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#081525]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge label={typeLabel(activePost.post_type)} tone="info" />
                  <StatusBadge label={catLabel(activePost.category)} tone="neutral" />
                  {activePost.is_solved && <StatusBadge label={text('تم الحل', 'Solved')} tone="success" withDot />}
                </div>
                <h2 className="text-xl font-bold text-[#081525] dark:text-white">{activePost.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activePost.author_display_name} · {formatDate(activePost.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-[#132945] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed rounded-xl bg-[#F5F8FA] dark:bg-[#081525] p-4 border border-slate-200/70 dark:border-[#1E3A5F]">
              {activePost.body}
            </p>

            {threadNotice && (
              <p className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                {threadNotice}
              </p>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#081525] dark:text-white">
                {text(`الردود (${comments.length})`, `Replies (${comments.length})`)}
              </h3>

              {loadingThread ? (
                <div className="h-20 rounded-xl bg-slate-100 dark:bg-[#132945] animate-pulse" />
              ) : comments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {text('لا توجد ردود بعد. شارك برأيك أو حلك أدناه.', 'No replies yet. Share your answer below.')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-4 space-y-2 ${
                        c.is_solution
                          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/25'
                          : 'border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <strong className="text-[#081525] dark:text-white">{c.author_display_name}</strong>
                          <span className="text-slate-500">{formatDate(c.created_at)}</span>
                          {c.is_solution && (
                            <StatusBadge label={text('الإجابة المعتمدة', 'Accepted Solution')} tone="success" withDot />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {(activePost.is_owner || isAdmin) && !c.is_solution && (
                            <button
                              type="button"
                              onClick={() => void markSolved(c.id)}
                              className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                            >
                              {text('اعتماد كحل', 'Mark as Solution')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setReportTarget({ type: 'comment', id: c.id })}
                            className="text-slate-500 hover:text-amber-600 cursor-pointer"
                          >
                            {text('إبلاغ', 'Report')}
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{c.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Comment Form */}
              <form onSubmit={submitComment} className="pt-2 space-y-2">
                <textarea
                  required
                  minLength={3}
                  maxLength={2000}
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={text('اكتب ردًا مفيدًا بدون مشاركة بيانات شخصية…', 'Write a helpful reply without sharing personal data…')}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingComment}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] disabled:opacity-60 px-5 text-sm font-bold text-[#081525] cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submittingComment ? text('جارٍ الإرسال…', 'Sending…') : text('إضافة رد', 'Post Reply')}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── REPORT MODAL ── */}
      {reportTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-[#081525]/60 flex items-center justify-center p-4"
          onClick={() => setReportTarget(null)}
        >
          <form
            onSubmit={submitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-bold text-[#081525] dark:text-white">
              {text('إبلاغ عن مخالفة في المجتمع', 'Report Content')}
            </h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-sm"
            >
              <option value="spam">{text('إعلان مزعج أو سبام', 'Spam / Promotional')}</option>
              <option value="pii_leak">{text('بيانات عملاء أو أرقام شخصية', 'Customer PII / Order Data Leak')}</option>
              <option value="abusive">{text('إساءة أو محتوى غير لائق', 'Abusive / Inappropriate')}</option>
              <option value="off_topic">{text('خارج موضوع المجتمع', 'Off-topic')}</option>
              <option value="other">{text('سبب آخر', 'Other')}</option>
            </select>
            <textarea
              rows={3}
              maxLength={500}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={text('تفاصيل إضافية (اختياري)…', 'Optional details…')}
              className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] px-4 text-xs font-semibold cursor-pointer"
              >
                {text('إلغاء', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={reporting}
                className="min-h-[38px] rounded-xl bg-rose-600 hover:bg-rose-700 px-4 text-xs font-bold text-white cursor-pointer"
              >
                {text('إرسال البلاغ', 'Submit Report')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
