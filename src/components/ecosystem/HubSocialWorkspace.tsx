'use client';

import { SocialUpload } from './SocialUpload'
import { SocialStart } from './SocialStart'
import { ConnectedAccounts } from './ConnectedAccounts'
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Info,
  Layers,
  Link2,
  List,
  Lock,
  Package,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  EmptyStateCard,
  ErrorStateCard,
  FilterPills,

  PageSectionHeader,
  StatCard,
  StatusBadge,
  WorkspaceSkeleton,
} from '../../../shared/DaidarPrimitives';
import {
  SOCIAL_CHANNELS,
  SOCIAL_CHANNEL_SPECS,
  evaluateSocialChannel,
  type ProductDriftResult,
  type SocialChannelId,
  type SocialPostStatus,
} from '../../../shared/social-channels';
import type { HubAuthStatus } from '@/components/providers/HubAuthProvider';

interface StoreImportProduct {
  id: string;
  store_id: string;
  store_name: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  image_url: string;
  link_url: string;
  active: number;
}

interface SocialPostRecord {
  id: string;
  workspace_type: 'standalone' | 'store';
  store_id: string | null;
  source_product_id: string | null;
  source_product_name: string | null;
  source_product_price: number | null;
  source_product_currency: string | null;
  base_caption: string;
  link_url: string;
  media_url: string;
  media_mime: string;
  media_width: number | null;
  media_height: number | null;
  status: SocialPostStatus;
  review_confirmed: boolean;
  scheduled_at_utc: string | null;
  scheduled_timezone: string;
  created_at: number;
  updated_at: number;
  targets: Array<{
    id: string;
    channel: SocialChannelId;
    custom_caption: string | null;
    eligible: boolean;
    ineligible_reason: string;
    delivery_status: 'draft' | 'pending_integration' | 'cancelled';
  }>;
  product_drift: ProductDriftResult;
  external_publish_note_ar: string;
  external_publish_note_en: string;
}

interface HubSocialWorkspaceProps {
  locale: 'ar' | 'en';
  authStatus: HubAuthStatus;
  loginHref: string;
  servicesHref: string;
}

function formatDateTime(isoUtc: string | null, tz: string, ar: boolean): string {
  if (!isoUtc) return ar ? 'غير مجدول (مسودة)' : 'Unscheduled (Draft)';
  try {
    return new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: tz || 'Africa/Cairo',
    }).format(new Date(isoUtc));
  } catch {
    return isoUtc;
  }
}

function toLocalDatetimeInputValue(isoUtc: string | null): string {
  if (!isoUtc) return '';
  const d = new Date(isoUtc);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function HubSocialWorkspace({
  locale,
  authStatus,
  loginHref,
  servicesHref,
}: HubSocialWorkspaceProps) {
  const ar = locale === 'ar';
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const [activeTab, setActiveTab] = useState<'compose' | 'calendar' | 'channels'>('compose');
  const [posts, setPosts] = useState<SocialPostRecord[]>([]);
  const [products, setProducts] = useState<StoreImportProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Composer State
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [workspaceType, setWorkspaceType] = useState<'standalone' | 'store'>('standalone');
  const [sourceProduct, setSourceProduct] = useState<StoreImportProduct | null>(null);
  const [editingDrift, setEditingDrift] = useState<ProductDriftResult | null>(null);
  const [selectedChannels, setSelectedChannels] = useState<SocialChannelId[]>(['facebook_page']);
  const [baseCaption, setBaseCaption] = useState('');
  const [customCaptions, setCustomCaptions] = useState<Record<string, string>>({});
  const [linkUrl, setLinkUrl] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploading,setUploading]=useState(false)
  const [extra,setExtra]=useState('')
  const privateImage=mediaUrl.startsWith('/api/social/images/')
  const setImage=(url:string,w='',h='')=>{
    setMediaUrl(url);setMediaWidth(w);setMediaHeight(h);setReviewConfirmed(false)
  }
  const [mediaWidth, setMediaWidth] = useState('');
  const [mediaHeight, setMediaHeight] = useState('');
  const [scheduleInput, setScheduleInput] = useState('');
  const [timezone, setTimezone] = useState('Africa/Cairo');
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const [previewChannel, setPreviewChannel] = useState<SocialChannelId>('facebook_page');

  // Calendar / Drafts Filter State
  const [statusFilter, setStatusFilter] = useState<'all' | SocialPostStatus>('all');
  const [channelFilter, setChannelFilter] = useState<'all' | SocialChannelId>('all');
  const [calendarView, setCalendarView] = useState<'month' | 'list'>('month');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const loadWorkspaceData = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    setError('');
    try {
      const [postsRes, prodsRes] = await Promise.all([
        fetch('/api/social/posts', { cache: 'no-store' }),
        fetch('/api/social/products', { cache: 'no-store' }),
      ]);
      const postsData = await postsRes.json().catch(() => ({}));
      const prodsData = await prodsRes.json().catch(() => ({}));
      if (!postsRes.ok) {
        throw new Error(postsData.error || text('تعذر تحميل مسودات النشر المتزامن.', 'Could not load D Social drafts.'));
      }
      setPosts(Array.isArray(postsData.posts) ? postsData.posts : []);
      setProducts(Array.isArray(prodsData.products) ? prodsData.products : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : text('حدث خطأ أثناء تحميل البيانات.', 'Error loading workspace.'));
    } finally {
      setLoading(false);
    }
  }, [authStatus, text]);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      void loadWorkspaceData();
    }
  }, [authStatus, loadWorkspaceData]);

  // Real-time client evaluation matching backend rules 1:1
  const channelEvaluations = useMemo(() => {
    const selectedSet = new Set(selectedChannels);
    return SOCIAL_CHANNELS.map((ch) =>
      evaluateSocialChannel({
        channel: ch,
        selected: selectedSet.has(ch),
        baseCaption,
        customCaption: customCaptions[ch] || '',
        linkUrl,
        mediaUrl,
        mediaWidth: mediaWidth ? Number(mediaWidth) : null,
        mediaHeight: mediaHeight ? Number(mediaHeight) : null,
      })
    );
  }, [selectedChannels, baseCaption, customCaptions, linkUrl, mediaUrl, mediaWidth, mediaHeight]);

  const eligibleSelectedCount = useMemo(
    () => channelEvaluations.filter((e) => e.selected && e.eligible).length,
    [channelEvaluations]
  );

  const ineligibleChannels = useMemo(
    () => channelEvaluations.filter((e) => !e.eligible),
    [channelEvaluations]
  );

  const activePreview = useMemo(
    () => channelEvaluations.find((e) => e.channel === previewChannel) || channelEvaluations[0],
    [channelEvaluations, previewChannel]
  );

  const resetComposer = () => {
    setEditingPostId(null);
    setWorkspaceType('standalone');
    setSourceProduct(null);
    setEditingDrift(null);
    setSelectedChannels(['facebook_page']);
    setBaseCaption('');
    setCustomCaptions({});
    setLinkUrl('');
    setExtra('');setMediaUrl('');
    setMediaWidth('');
    setMediaHeight('');
    setScheduleInput('');
    setReviewConfirmed(false);
    setNotice('');
    setError('');
  };

  const handleImportProduct = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setWorkspaceType('store');
    setSourceProduct(prod);
    setEditingDrift(null);
    const captionLine = ar
      ? `${prod.name}\nالسعر: ${prod.price} ${prod.currency}${prod.description ? `\n\n${prod.description}` : ''}\nاطلب الآن من متجرنا:`
      : `${prod.name}\nPrice: ${prod.price} ${prod.currency}${prod.description ? `\n\n${prod.description}` : ''}\nOrder now from our store:`;
    setBaseCaption(captionLine);
    setLinkUrl(prod.link_url);
    if (prod.image_url) setImage(prod.image_url);
    setReviewConfirmed(false);
    setNotice(
      text(
        `تم استيراد بيانات «${prod.name}» بنجاح. راجع النص والصورة قبل الحفظ.`,
        `Imported "${prod.name}" successfully. Review caption & media before saving.`
      )
    );
  };

  const toggleChannel = (ch: SocialChannelId) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
  };

  const handleSave = async (targetStatus: 'draft' | 'scheduled_pending_integration') => {
    if(busy||uploading)return
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const scheduledAtUtc = scheduleInput ? new Date(scheduleInput).toISOString() : null;
      const payload = {
        workspace_type: workspaceType,
        store_id: sourceProduct?.store_id || null,
        source_product_id: sourceProduct?.id || null,
        source_product_name: sourceProduct?.name || null,
        source_product_price: sourceProduct?.price ?? null,
        source_product_currency: sourceProduct?.currency || 'EGP',
        base_caption: baseCaption,
        link_url: linkUrl,
        media_url: mediaUrl,
        media_width: mediaWidth ? Number(mediaWidth) : null,
        media_height: mediaHeight ? Number(mediaHeight) : null,
        status: targetStatus,
        review_confirmed: reviewConfirmed,
        scheduled_at_utc: scheduledAtUtc,
        scheduled_timezone: timezone,
        targets: selectedChannels.map((ch) => ({
          channel: ch,
          custom_caption: customCaptions[ch] || null,
        })),
      };

      const endpoint = editingPostId
        ? `/api/social/posts/${encodeURIComponent(editingPostId)}`
        : '/api/social/posts';
      const method = editingPostId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.product_drift) setEditingDrift(data.product_drift);
        throw new Error(data.error || text('تعذر حفظ المنشور.', 'Could not save post.'));
      }

      setNotice(
        targetStatus === 'draft'
          ? text('تم حفظ المسودة داخليًا بنجاح دون نشر خارجي.', 'Draft saved internally without external publishing.')
          : text(
              'تمت جدولة المنشور داخل التقويم (بانتظار تفعيل ربط API الرسمي للمنصات).',
              'Post scheduled in calendar (awaiting official platform API activation).'
            )
      );
      setEditingPostId(data.post?.id || editingPostId);
      setEditingDrift(data.post?.product_drift || null);
      await loadWorkspaceData();
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر حفظ المنشور.', 'Could not save post.'));
    } finally {
      setBusy(false);
    }
  };

  const handleLoadPostIntoComposer = (post: SocialPostRecord) => {
    setEditingPostId(post.id);
    setWorkspaceType(post.workspace_type);
    setSourceProduct(
      post.source_product_id
        ? {
            id: post.source_product_id,
            store_id: post.store_id || '',
            store_name: '',
            name: post.source_product_name || '',
            description: '',
            price: post.source_product_price ?? 0,
            currency: post.source_product_currency || 'EGP',
            image_url: post.media_url,
            link_url: post.link_url,
            active: post.product_drift.status === 'deleted' ? 0 : 1,
          }
        : null
    );
    setEditingDrift(post.product_drift.status !== 'none' && post.product_drift.status !== 'ok' ? post.product_drift : null);
    setExtra('');setPreviewChannel(post.targets.find(t=>SOCIAL_CHANNEL_SPECS[t.channel]?.composerSupported)?.channel||'facebook_page');
    setSelectedChannels(post.targets.map((t) => t.channel));
    setBaseCaption(post.base_caption);
    const nextOverrides: Record<string, string> = {};
    for (const t of post.targets) {
      if (t.custom_caption) nextOverrides[t.channel] = t.custom_caption;
    }
    setCustomCaptions(nextOverrides);
    setLinkUrl(post.link_url);
    setMediaUrl(post.media_url);
    setMediaWidth(post.media_width ? String(post.media_width) : '');
    setMediaHeight(post.media_height ? String(post.media_height) : '');
    setScheduleInput(toLocalDatetimeInputValue(post.scheduled_at_utc));
    setTimezone(post.scheduled_timezone || 'Africa/Cairo');
    setReviewConfirmed(post.review_confirmed);
    setActiveTab('compose');
    setNotice('');
    setError('');
  };

  const handleSyncPrice = async () => {
    if (!editingPostId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/social/posts/${encodeURIComponent(editingPostId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sync_product_price: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      if (data.post) handleLoadPostIntoComposer(data.post);
      setNotice(text('تمت مزامنة السعر الجديد للمنتج بنجاح.', 'Synced latest live product price.'));
      await loadWorkspaceData();
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحديث السعر.', 'Could not sync price.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelPost = async (postId: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/social/posts/${encodeURIComponent(postId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      if (!res.ok) throw new Error('Cancel failed');
      setNotice(text('تم إلغاء الجدولة بنجاح قبل التنفيذ.', 'Scheduled post cancelled before execution.'));
      await loadWorkspaceData();
    } catch {
      setError(text('تعذر إلغاء الجدولة.', 'Could not cancel schedule.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/social/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      if (editingPostId === postId) resetComposer();
      setNotice(text('تم حذف المسودة نهائيًا.', 'Draft deleted permanently.'));
      await loadWorkspaceData();
    } catch {
      setError(text('تعذر حذف المسودة.', 'Could not delete draft.'));
    } finally {
      setBusy(false);
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (channelFilter !== 'all' && !p.targets.some((t) => t.channel === channelFilter)) return false;
      return true;
    });
  }, [posts, statusFilter, channelFilter]);

  const calendarDays = useMemo(() => {
    const [y, m] = calendarMonth.split('-').map(Number);
    if (!y || !m) return [];
    const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const cells: Array<{ day: number | null; dateKey: string; items: SocialPostRecord[] }> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, dateKey: `empty-${i}`, items: [] });
    }
    for (let d = 1; d <= totalDays; d++) {
      const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const items = filteredPosts.filter(
        (p) => p.scheduled_at_utc && p.scheduled_at_utc.slice(0, 10) === key
      );
      cells.push({ day: d, dateKey: key, items });
    }
    return cells;
  }, [calendarMonth, filteredPosts]);

  // 1. Loading State (Strict 3-state auth — zero wrong guest/auth flash!)
  if (authStatus === 'loading') {
    return <WorkspaceSkeleton />;
  }

  // 2. Guest View — Transparent overview + sign-in returning directly to /hub/social
  if (authStatus === 'unauthenticated') {
    return (
      <div className="space-y-6">
        <section className="overflow-hidden rounded-3xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] shadow-xs">
          <div className="bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] p-6 sm:p-9 text-white space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4DD8E8]/35 bg-[#08BCD4]/15 px-3 py-1 text-xs font-bold text-[#4DD8E8]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{text('النشر المتزامن · D Social', 'Multi-Channel Publishing · D Social')}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
                {text('متاح حتى بدون متجر إلكتروني', 'Works with or without a store')}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
              {text(
                'اكتب منشورك مرة واحدة، وعاينه لفيسبوك وإنستجرام، ونظّم تقويمك التسويقي',
                'Compose once, preview for Facebook & Instagram, and plan your content calendar'
              )}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {text(
                'صمّم مسودات منشوراتك وخصص النص لكل منصة مع فحص توافق الصور والروابط واستيراد منتجات متجرك مع تنبيه تغيّر السعر — كل ذلك جاهز الآن، بينما يتفعل النشر التلقائي الخارجي فور اعتماد تطبيقات Meta وTikTok الرسمية.',
                'Draft posts, customize captions per platform, validate image/link compatibility, and import store products with automatic price-change guards. Drafts & calendar work today; external auto-publishing activates upon official Meta & TikTok App Review.'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href={loginHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
              >
                <Lock className="w-4 h-4" />
                <span>{text('سجّل الدخول لفتح محرر D Social', 'Sign In to Open D Social')}</span>
                <Arrow className="w-4 h-4" />
              </Link>
              <Link
                href={servicesHref}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-5 text-sm font-semibold text-white"
              >
                {text('تصفح جميع الخدمات', 'Browse All Services')}
              </Link>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {SOCIAL_CHANNELS.map((ch) => {
              const spec = SOCIAL_CHANNEL_SPECS[ch];
              return (
                <div
                  key={ch}
                  className="rounded-2xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-bold text-[#081525] dark:text-white">
                      {ar ? spec.labelAr : spec.labelEn}
                    </strong>
                    <StatusBadge
                      tone={spec.composerSupported ? 'info' : 'neutral'}
                      withDot
                      label={
                        spec.composerSupported
                          ? text('المحرر جاهز · الربط قيد الاعتماد', 'Composer Ready · OAuth Pending')
                          : text('المرحلة الثانية (288)', 'Phase 2 (288)')
                      }
                    />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ar ? spec.integrationNoteAr : spec.integrationNoteEn}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // 3. Authenticated Workspace
  const draftsCount = posts.filter((p) => p.status === 'draft').length;
  const scheduledCount = posts.filter((p) => p.status === 'scheduled_pending_integration').length;

  return (
    <div className="space-y-6">
      <SocialStart ar={ar} compose={()=>setActiveTab('compose')}/>
      <ConnectedAccounts ar={ar} source="social"/>
      <PageSectionHeader
        title={text('النشر المتزامن وتقويم المحتوى (D Social)', 'Multi-Channel Composer & Calendar (D Social)')}
        subtitle={text(
          'أنشئ مسودات موحّدة مع معاينة حية لفيسبوك وإنستجرام وفحص تلقائي لتوافق الصور وتغيّر أسعار المنتجات.',
          'Create unified drafts with live Facebook & Instagram previews, media checks, and store product price-drift guards.'
        )}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              disabled={loading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-4 text-xs sm:text-sm font-semibold text-[#081525] dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#132945] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{text('تحديث', 'Refresh')}</span>
            </button>
            <button
              type="button"
              disabled={uploading||busy} onClick={() => {
                resetComposer();
                setActiveTab('compose');
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{text('مسودة جديدة', 'New Draft')}</span>
            </button>
          </div>
        }
      />

      {posts.some(p=>p.status==='draft')&&<label className="flex flex-wrap items-center gap-3 text-sm font-bold">
        {text('استكمال مسودة محفوظة','Resume a saved draft')}
        <select data-resume-draft="" className="min-w-0 max-w-full flex-1 basis-48 rounded-xl border border-slate-200 bg-white p-3 dark:bg-slate-900" value="" disabled={busy||uploading}
          onChange={e=>{const p=posts.find(item=>item.id===e.target.value);if(p)handleLoadPostIntoComposer(p)}}>
          <option value="">{text('اختر مسودة…','Choose a draft…')}</option>
          {posts.filter(p=>p.status==='draft').map(p=><option key={p.id} value={p.id}>{p.base_caption.slice(0,70)||text('صورة · ','Image · ')+p.id.slice(-6)}</option>)}
        </select>
      </label>}
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label={text('المسودات المحفوظة', 'Saved Drafts')}
          value={String(draftsCount)}
          icon={FileText}
          tone="neutral"
        />
        <StatCard
          label={text('مجدول بانتظار الربط', 'Scheduled (Pending API)')}
          value={String(scheduledCount)}
          icon={CalendarIcon}
          tone="info"
        />
        <StatCard
          label={text('القنوات المدعومة بالمحرر', 'Composer Channels')}
          value="2 / 3"
          icon={Layers}
          tone="success"
        />
        <StatCard
          label={text('وضع النشاط', 'Workspace Mode')}
          value={products.length > 0 ? text('متجر + مستقل', 'Store + Standalone') : text('نشاط مستقل', 'Standalone')}
          icon={Package}
          tone="info"
        />
      </div>

      {/* Sub-Navigation Pills */}
      <FilterPills
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as 'compose' | 'calendar' | 'channels')}
        options={[
          { id: 'compose', label: text('المحرر والمعاينة الحية', 'Compose & Live Preview') },
          { id: 'calendar', label: text('المسودات والتقويم التسويقي', 'Drafts & Content Calendar'), count: posts.length },
          { id: 'channels', label: text('القنوات وحالة التكامل', 'Channels & Integration Status') },
        ]}
      />

      {error && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-center gap-3 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 flex items-center gap-3 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: COMPOSE & LIVE PREVIEW (Screens 088 + 089) */}
      {activeTab === 'compose' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Unified Composer */}
          <section className="xl:col-span-7 rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[#081525] dark:text-white">
                {editingPostId
                  ? text('تعديل المسودة المحفوظة', 'Edit Saved Draft')
                  : text('إنشاء منشور موحّد جديد', 'Create Unified Post')}
              </h2>
              {editingPostId && (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="text-xs font-bold text-[#066C7F] dark:text-[#4DD8E8] hover:underline cursor-pointer"
                >
                  {text('البدء بمسودة جديدة', 'Start fresh draft')}
                </button>
              )}
            </div>

            {/* Standalone vs Import Store Product Switcher */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceType('standalone');
                    setSourceProduct(null);
                    setEditingDrift(null);
                  }}
                  className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold cursor-pointer transition-colors ${
                    workspaceType === 'standalone'
                      ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                      : 'bg-white dark:bg-[#0D1E33] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#1E3A5F]'
                  }`}
                >
                  {text('منشور لنشاط مستقل (بدون متجر)', 'Standalone Business Post')}
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceType('store')}
                  className={`min-h-[38px] rounded-xl px-3.5 text-xs font-bold cursor-pointer transition-colors ${
                    workspaceType === 'store'
                      ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                      : 'bg-white dark:bg-[#0D1E33] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#1E3A5F]'
                  }`}
                >
                  {text('استيراد منتج من متجري', 'Import Store Product')} ({products.length})
                </button>
              </div>

              {workspaceType === 'store' && (
                <div className="space-y-2">
                  {products.length === 0 ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {text(
                        'لا توجد منتجات متجر مرتبطة بهذا الحساب حاليًا — يمكنك المتابعة بوضع «نشاط مستقل» وكتابة أي منشور ورابط مباشرة.',
                        'No linked store products found for this account yet — you can continue in Standalone mode with any caption & link.'
                      )}
                    </p>
                  ) : (
                    <select
                      aria-label={text('اختر منتجًا للاستيراد', 'Select store product to import')}
                      value={sourceProduct?.id || ''}
                      onChange={(e) => handleImportProduct(e.target.value)}
                      className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-3 text-sm text-[#081525] dark:text-white"
                    >
                      <option value="">{text('— اختر منتجًا لاستيراد صورته وسعره ورابطه —', '— Pick a product to import image, price & link —')}</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.price} {p.currency} ({p.store_name})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Product Price-Drift or Deleted Product Guard */}
              {editingDrift && (editingDrift.status === 'deleted' || editingDrift.status === 'price_changed') && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-2">
                  <div className="flex items-start gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{ar ? editingDrift.messageAr : editingDrift.messageEn}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {editingDrift.status === 'price_changed' && editingPostId && (
                      <button
                        type="button"
                        onClick={() => void handleSyncPrice()}
                        className="min-h-[34px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 text-xs font-bold cursor-pointer"
                      >
                        {text('مزامنة السعر المحدّث', 'Sync Live Price')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSourceProduct(null);
                        setEditingDrift(null);
                        setWorkspaceType('standalone');
                      }}
                      className="min-h-[34px] rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-[#0D1E33] px-3 text-xs font-semibold text-amber-900 dark:text-amber-200 cursor-pointer"
                    >
                      {text('فصل المنتج والمتابعة كمستقل', 'Detach Product')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Destination Selector */}
            <div className="space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {text('1. الوجهات المستهدفة', '1. Target Destinations')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SOCIAL_CHANNELS.map((ch) => {
                  const spec = SOCIAL_CHANNEL_SPECS[ch];
                  const ev = channelEvaluations.find((e) => e.channel === ch)!;
                  const checked = selectedChannels.includes(ch);
                  const disabled = !spec.composerSupported;
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        toggleChannel(ch);
                        if (!checked) {setExtra('');setPreviewChannel(ch)}
                      }}
                      className={`text-start rounded-xl border p-3 transition-all ${
                        disabled
                          ? 'opacity-65 cursor-not-allowed border-dashed border-slate-300 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#081525]'
                          : checked
                            ? 'cursor-pointer border-[#08BCD4] bg-cyan-50/70 dark:bg-[#08BCD4]/10 ring-1 ring-[#08BCD4]'
                            : 'cursor-pointer border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081525] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#081525] dark:text-white">
                          {ar ? spec.labelAr : spec.labelEn}
                        </span>
                        {disabled ? (
                          <span className="text-[10px] font-bold text-slate-500">{text('مستبعد', 'Excluded')}</span>
                        ) : checked ? (
                          <CheckCircle2 className="w-4 h-4 text-[#08BCD4]" />
                        ) : (
                          <span className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-600" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {disabled
                          ? text('المرحلة 2 (288)', 'Phase 2 (288)')
                          : ev.eligible
                            ? text('متوافق وجاهز للمسودة', 'Valid for draft')
                            : text('يحتاج مراجعة المتطلبات', 'Check requirements')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shared Base Caption */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#081525] dark:text-slate-200">
                  {text('2. النص المشترك للمنشور', '2. Shared Post Caption')}
                </label>
                <span dir="ltr" className="text-[11px] font-mono text-slate-500">
                  {baseCaption.length} chars
                </span>
              </div>
              <textarea
                rows={4}
                id="social-caption" aria-label={text('نص المنشور','Post caption')} value={baseCaption}
                onChange={(e) => setBaseCaption(e.target.value)}
                placeholder={text(
                  'اكتب وصف العرض أو المنتج هنا... يمكنك تخصيص نسخة مختلفة لكل قناة بالأسفل.',
                  'Write your post or offer caption here... You can customize per channel below.'
                )}
                className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3.5 text-sm text-[#081525] dark:text-white focus:border-[#08BCD4] focus:outline-none"
              />
            </div>

            {/* Per-Channel Caption Overrides */}
            {selectedChannels.some((ch) => SOCIAL_CHANNEL_SPECS[ch].composerSupported) && (
              <div className="space-y-3 rounded-2xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA]/70 dark:bg-[#081525]/60 p-4">
                <span className="block text-xs font-bold text-[#081525] dark:text-slate-200">
                  {text('تخصيص نص مختلف لكل قناة (اختياري)', 'Customize Caption Per Channel (Optional)')}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedChannels
                    .filter((ch) => SOCIAL_CHANNEL_SPECS[ch].composerSupported)
                    .map((ch) => {
                      const spec = SOCIAL_CHANNEL_SPECS[ch];
                      const val = customCaptions[ch] || '';
                      return (
                        <div key={ch} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-[#081525] dark:text-slate-200">
                              {ar ? spec.labelAr : spec.labelEn}
                            </span>
                            <span dir="ltr" className="font-mono text-slate-500">
                              {(val || baseCaption).length}/{spec.maxCaptionLength}
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            value={val}
                            onChange={(e) =>
                              setCustomCaptions((prev) => ({ ...prev, [ch]: e.target.value }))
                            }
                            placeholder={text('اتركه فارغًا لاستخدام النص المشترك', 'Leave empty to inherit shared caption')}
                            className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-2.5 text-xs text-[#081525] dark:text-white focus:border-[#08BCD4] focus:outline-none"
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Media URL & Link URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <SocialUpload ar={ar} disabled={busy} onBusy={setUploading} onChange={setImage}/>
                {privateImage?<div className="space-y-2 rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">
                  <img src={mediaUrl} alt={text('الصورة المرفوعة','Uploaded image')} className="max-h-40 w-full rounded-lg object-contain"/>
                  <p>{mediaWidth} × {mediaHeight} px · {text('خاصة بالمسودة، تحتاج مراجعة قبل الجدولة','Private draft · Review required before scheduling')}</p>
                  <button type="button" disabled={busy||uploading} className="font-bold text-red-600 dark:text-red-300" onClick={()=>setImage('')}>{text('إزالة الصورة','Remove image')}</button>
                </div>:<fieldset disabled={uploading||busy} className="min-w-0 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#081525] dark:text-slate-200">
                  <ImageIcon className="w-3.5 h-3.5 text-[#08BCD4]" />
                  <span>{text('رابط الصورة الحالية (HTTPS / JPG-PNG-WEBP)', 'Existing Image URL (HTTPS / JPG-PNG-WEBP)')}</span>
                </label>
                <input
                  type="url"
                  dir="ltr"
                  aria-label={text('رابط الصورة','Image URL')} value={mediaUrl}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://daidarsoluations.com/..."
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white focus:border-[#08BCD4] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="1"
                    value={mediaWidth}
                    onChange={(e) => setMediaWidth(e.target.value)}
                    placeholder={text('العرض px (اختياري)', 'Width px (opt.)')}
                    className="min-h-[36px] rounded-lg border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081525] px-2.5 text-xs text-[#081525] dark:text-white"
                  />
                  <input
                    type="number"
                    min="1"
                    value={mediaHeight}
                    onChange={(e) => setMediaHeight(e.target.value)}
                    placeholder={text('الارتفاع px (اختياري)', 'Height px (opt.)')}
                    className="min-h-[36px] rounded-lg border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081525] px-2.5 text-xs text-[#081525] dark:text-white"
                  />
                </div>
                </fieldset>}
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#081525] dark:text-slate-200">
                  <Link2 className="w-3.5 h-3.5 text-[#08BCD4]" />
                  <span>{text('رابط المنتج أو العرض (اختياري)', 'Product / Offer Link (Optional)')}</span>
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://daidarsoluations.com/ar/hub/stores/..."
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white focus:border-[#08BCD4] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="datetime-local"
                    aria-label={text('موعد الجدولة', 'Schedule Date & Time')}
                    id="social-time" value={scheduleInput}
                    onChange={(e) => setScheduleInput(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081525] px-2 text-xs text-[#081525] dark:text-white"
                  />
                  <select
                    aria-label={text('المنطقة الزمنية', 'Timezone')}
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#081525] px-2 text-xs text-[#081525] dark:text-white"
                  >
                    <option value="Africa/Cairo">Africa/Cairo</option>
                    <option value="Asia/Riyadh">Asia/Riyadh</option>
                    <option value="Asia/Amman">Asia/Amman</option>
                    <option value="Asia/Dubai">Asia/Dubai</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Review Gate Checkbox + Action Buttons */}
            <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold text-[#081525] dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={reviewConfirmed}
                  onChange={(e) => setReviewConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#08BCD4]"
                />
                <span>
                  {text(
                    'أؤكد مراجعة النص والصور والسعر والوجهات المختارة — وأعلم أن الجدولة تُحفظ في التقويم بانتظار اعتماد API الرسمي قبل أي نشر خارجي.',
                    'I confirm reviewing the caption, image, price, and selected destinations — scheduling saves to calendar pending official API approval.'
                  )}
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={busy||uploading} data-save-draft=""
                  onClick={() => void handleSave('draft')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] hover:bg-slate-50 dark:hover:bg-[#132945] px-5 text-xs sm:text-sm font-bold text-[#081525] dark:text-white cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>{text('حفظ كمسودة (دون نشر)', 'Save as Draft (No Publish)')}</span>
                </button>

                <button
                  type="button"
                  disabled={
                    busy ||
                    uploading || privateImage || !reviewConfirmed ||
                    eligibleSelectedCount === 0 ||
                    !scheduleInput ||
                    editingDrift?.status === 'deleted' ||
                    editingDrift?.status === 'price_changed'
                  }
                  onClick={() => void handleSave('scheduled_pending_integration')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] disabled:opacity-45 disabled:cursor-not-allowed px-5 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <Clock className="w-4 h-4" />
                  <span>{text('جدولة في التقويم (بانتظار الربط)', 'Schedule in Calendar (Pending API)')}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Right 5 cols: Live Channel Preview + Ineligible Reasons (Screen 089) */}
          <aside id="social-preview" tabIndex={-1} className="xl:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[#081525] dark:text-white">
                  {text('معاينة حية حسب القناة', 'Live Preview by Channel')}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['facebook_page', 'instagram_business'] as SocialChannelId[]).map((ch) => {
                    const spec = SOCIAL_CHANNEL_SPECS[ch];
                    return (
                      <button
                        key={ch}
                        type="button"
                        aria-pressed={!extra&&previewChannel===ch} onClick={() => {setExtra('');setPreviewChannel(ch)}}
                        className={`min-h-[34px] rounded-lg px-3 text-xs font-bold cursor-pointer ${
                          !extra && previewChannel === ch
                            ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                            : 'bg-slate-100 dark:bg-[#132945] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {ar ? spec.labelAr : spec.labelEn}
                      </button>
                    );
                  })}
                  {['LinkedIn','X','TikTok'].map(name=><button key={name} type="button" aria-pressed={extra===name}
                    onClick={()=>setExtra(name)} className="min-h-9 rounded-lg bg-slate-100 px-3 text-xs font-bold text-slate-700 aria-pressed:bg-cyan-400 aria-pressed:text-slate-950">{name}</button>)}
                </div>
              </div>

              {/* Channel Preview Frame */}
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200/80 dark:border-[#1E3A5F] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-[#081525] text-[#4DD8E8] text-xs font-bold">
                      D
                    </span>
                    <div>
                      <strong className="block text-xs font-bold text-[#081525] dark:text-white">
                        {sourceProduct?.store_name || text('نشاطك التجاري', 'Your Business')}
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        {extra|| (ar
                          ? SOCIAL_CHANNEL_SPECS[activePreview.channel].labelAr
                          : SOCIAL_CHANNEL_SPECS[activePreview.channel].labelEn)}
                        {' · '}
                        {text('معاينة مسودة', 'Draft Preview')}
                      </span>
                    </div>
                  </div>
                  <span dir="ltr" className="text-[11px] font-mono text-slate-500">
                    {extra ? baseCaption.length : activePreview.captionLength+'/'+activePreview.maxCaptionLength}
                  </span>
                </div>

                <div data-social-preview={extra||activePreview.channel} className="flex flex-col gap-3 p-4">
                  {extra&&<p className="text-xs text-cyan-700 dark:text-cyan-200">{text('معاينة للنص المشترك فقط، بدون جدولة أو نشر','Shared caption preview only · No scheduling or publishing')}</p>}
                  {mediaUrl ? (
                    <div className={"rounded-xl overflow-hidden border border-slate-200 dark:border-[#1E3A5F] flex items-center justify-center "+(extra==="TikTok"?"aspect-[9/16] max-h-80 mx-auto bg-slate-950":!extra&&previewChannel==="instagram_business"?"aspect-square":"aspect-video")}>
                      <img
                        src={mediaUrl}
                        alt={text('معاينة صورة المنشور', 'Post media preview')}
                        className="max-h-56 w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#1E3A5F] p-5 text-center text-xs text-slate-500">
                      {extra?text('بدون صورة','No image'):activePreview.channel === 'instagram_business'
                        ? text('لم تُرفق صورة بعد — إنستجرام يتطلب صورة متوافقة.', 'No image attached — Instagram requires a compatible image.')
                        : text('منشور نصي بدون صورة (مسموح على فيسبوك).', 'Text-only post (allowed on Facebook Page).')}
                    </div>
                  )}

                  <p className={"text-sm text-[#081525] dark:text-slate-100 whitespace-pre-wrap leading-relaxed break-words "+(extra==="TikTok"||(!extra&&previewChannel==="instagram_business")?"":"order-first")}>
                    {(extra?baseCaption:activePreview.effectiveCaption) ||
                      text('اكتب النص في المحرر لتظهر المعاينة هنا فورًا...', 'Type your caption on the left to preview live...')}
                  </p>

                  {linkUrl && (
                    <div className="rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <span dir="ltr" className="truncate font-mono text-[#066C7F] dark:text-[#4DD8E8]">
                        {linkUrl}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    </div>
                  )}

                  {!extra && !activePreview.eligible && (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-start gap-2">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{ar ? activePreview.ineligibleReasonAr : activePreview.ineligibleReasonEn}</span>
                    </div>
                  )}

                  {!extra && (ar ? activePreview.warningsAr : activePreview.warningsEn).map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Excluded / Ineligible Channels Card */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs">
              <h3 className="text-sm font-bold text-[#081525] dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#08BCD4]" />
                <span>{text('القنوات غير المؤهلة وأسباب الاستبعاد', 'Ineligible Channels & Reasons')}</span>
              </h3>
              {ineligibleChannels.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                  {text('جميع القنوات المؤهلة متوافقة مع المحتوى الحالي.', 'All supported channels are compatible with this content.')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {ineligibleChannels.map((ev) => {
                    const spec = SOCIAL_CHANNEL_SPECS[ev.channel];
                    return (
                      <li
                        key={ev.channel}
                        className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-xs space-y-1"
                      >
                        <strong className="block text-[#081525] dark:text-white">
                          {ar ? spec.labelAr : spec.labelEn}
                        </strong>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {ar ? ev.ineligibleReasonAr : ev.ineligibleReasonEn}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: DRAFTS & CONTENT CALENDAR (Screens 086 + 091) */}
      {activeTab === 'calendar' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={text('تصفية حسب الحالة', 'Filter by status')}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | SocialPostStatus)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-semibold text-[#081525] dark:text-white"
              >
                <option value="all">{text('كل الحالات', 'All Statuses')}</option>
                <option value="draft">{text('مسودة', 'Draft')}</option>
                <option value="scheduled_pending_integration">{text('مجدول بانتظار الربط', 'Scheduled (Pending API)')}</option>
                <option value="cancelled">{text('ملغي', 'Cancelled')}</option>
              </select>

              <select
                aria-label={text('تصفية حسب القناة', 'Filter by channel')}
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value as 'all' | SocialChannelId)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-semibold text-[#081525] dark:text-white"
              >
                <option value="all">{text('كل القنوات', 'All Channels')}</option>
                <option value="facebook_page">{text('صفحة فيسبوك', 'Facebook Page')}</option>
                <option value="instagram_business">{text('إنستجرام للأعمال', 'Instagram Business')}</option>
              </select>

              <input
                type="month"
                aria-label={text('اختر الشهر', 'Select Month')}
                value={calendarMonth}
                onChange={(e) => setCalendarMonth(e.target.value)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs font-semibold text-[#081525] dark:text-white"
              />
            </div>

            <div className="hidden md:flex items-center gap-1 rounded-xl border border-slate-200 dark:border-[#1E3A5F] p-1">
              <button
                type="button"
                onClick={() => setCalendarView('month')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  calendarView === 'month'
                    ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>{text('تقويم شهري', 'Month')}</span>
              </button>
              <button
                type="button"
                onClick={() => setCalendarView('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  calendarView === 'list'
                    ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{text('قائمة', 'List')}</span>
              </button>
            </div>
          </div>

          {loading ? (
            <WorkspaceSkeleton />
          ) : filteredPosts.length === 0 ? (
            <EmptyStateCard
              icon={CalendarIcon}
              title={text('لا توجد مسودات أو منشورات مجدولة بعد', 'No drafts or scheduled posts yet')}
              description={text(
                'ابدأ بإنشاء أول مسودة في المحرر وجرّب معاينة فيسبوك وإنستجرام وتنظيم جدولك الشهري.',
                'Create your first draft in the composer to preview Facebook & Instagram and plan your monthly calendar.'
              )}
              actions={
                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-sm font-bold text-[#081525] cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{text('افتح المحرر الآن', 'Open Composer')}</span>
                </button>
              }
            />
          ) : (
            <div className="space-y-4">
              {/* Monthly Grid (Desktop/Tablet when month view active) */}
              {calendarView === 'month' && (
                <div className="hidden md:grid grid-cols-7 gap-2 rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4">
                  {(ar
                    ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
                    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                  ).map((dayName) => (
                    <div key={dayName} className="text-center text-[11px] font-bold text-slate-500 pb-2">
                      {dayName}
                    </div>
                  ))}
                  {calendarDays.map((cell) => (
                    <div
                      key={cell.dateKey}
                      className={`min-h-[84px] rounded-xl border p-2 text-xs ${
                        cell.day === null
                          ? 'border-transparent bg-transparent'
                          : 'border-slate-200/70 dark:border-[#1E3A5F] bg-[#F5F8FA]/70 dark:bg-[#081525]'
                      }`}
                    >
                      {cell.day !== null && (
                        <>
                          <span className="font-mono text-[11px] font-bold text-slate-500">{cell.day}</span>
                          <div className="mt-1 space-y-1">
                            {cell.items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleLoadPostIntoComposer(item)}
                                className="w-full text-start truncate rounded-md bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8] px-1.5 py-0.5 text-[10px] font-bold hover:bg-[#08BCD4]/25 cursor-pointer"
                              >
                                {item.base_caption.slice(0, 24) || text('مسودة', 'Draft')}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Chronological Cards (All screens, primary mobile view) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPosts.map((post) => (
                  <article
                    key={post.id}
                    className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 sm:p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge
                        tone={
                          post.status === 'scheduled_pending_integration'
                            ? 'warning'
                            : post.status === 'cancelled'
                              ? 'neutral'
                              : 'info'
                        }
                        withDot
                        label={
                          post.status === 'scheduled_pending_integration'
                            ? text('مجدول · بانتظار ربط API', 'Scheduled · Pending API')
                            : post.status === 'cancelled'
                              ? text('ملغي', 'Cancelled')
                              : text('مسودة محفوظة', 'Saved Draft')
                        }
                      />
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatDateTime(post.scheduled_at_utc, post.scheduled_timezone, ar)}
                      </span>
                    </div>

                    <p className="text-sm text-[#081525] dark:text-slate-100 line-clamp-3 leading-relaxed">
                      {post.base_caption || text('(بدون نص مشترك)', '(No shared caption)')}
                    </p>

                    {post.product_drift.status !== 'none' && post.product_drift.status !== 'ok' && (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-2.5 text-[11px] font-semibold text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{ar ? post.product_drift.messageAr : post.product_drift.messageEn}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {post.targets.map((t) => {
                        const spec = SOCIAL_CHANNEL_SPECS[t.channel];
                        return (
                          <span
                            key={t.id}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              t.eligible
                                ? 'bg-cyan-50 dark:bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8]'
                                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {ar ? spec.labelAr : spec.labelEn}
                          </span>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-[#1E3A5F] flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleLoadPostIntoComposer(post)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3A5F] px-3 text-xs font-bold text-[#081525] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132945] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{text('تعديل', 'Edit')}</span>
                      </button>
                      {post.status === 'scheduled_pending_integration' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelPost(post.id)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-200 dark:border-amber-800 px-3 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{text('إلغاء الموعد', 'Cancel Schedule')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeletePost(post.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 px-3 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{text('حذف', 'Delete')}</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: CHANNELS & INTEGRATION READINESS MATRIX (Screen 087 Preview) */}
      {activeTab === 'channels' && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SOCIAL_CHANNELS.map((ch) => {
            const spec = SOCIAL_CHANNEL_SPECS[ch];
            return (
              <div
                key={ch}
                className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#081525] dark:text-white">
                    {ar ? spec.labelAr : spec.labelEn}
                  </h3>
                  <StatusBadge
                    tone={spec.composerSupported ? 'warning' : 'neutral'}
                    withDot
                    label={
                      spec.composerSupported
                        ? text('بانتظار OAuth', 'Pending OAuth')
                        : text('المرحلة 2', 'Phase 2')
                    }
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ar ? spec.integrationNoteAr : spec.integrationNoteEn}
                </p>
                <dl className="pt-2 border-t border-slate-100 dark:border-[#1E3A5F] space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{text('الحد الأقصى للنص', 'Max Caption')}</dt>
                    <dd dir="ltr" className="font-mono font-bold text-[#081525] dark:text-white">
                      {spec.maxCaptionLength.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{text('صورة مطلوبة', 'Media Required')}</dt>
                    <dd className="font-bold text-[#081525] dark:text-white">
                      {spec.requiresMedia ? text('نعم (JPG/PNG/WEBP)', 'Yes (JPG/PNG/WEBP)') : text('اختياري', 'Optional')}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">{text('روابط قابلة للنقر', 'Clickable Links')}</dt>
                    <dd className="font-bold text-[#081525] dark:text-white">
                      {spec.clickableLinksInCaption ? text('نعم', 'Yes') : text('لا (بايو فقط)', 'No (Bio only)')}
                    </dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
