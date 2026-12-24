'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Inbox,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  UserCheck,
  Zap,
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

interface InboxThread {
  id: string;
  channel: string;
  customer_name: string;
  customer_contact: string;
  subject: string;
  status: 'open' | 'pending' | 'resolved';
  assigned_to: string;
  unread_count: number;
  tags: string[];
  linked_order_ref: string;
  last_message_preview: string;
  last_message_at: number;
}

interface InboxMessage {
  id: string;
  direction: 'inbound' | 'outbound';
  sender_name: string;
  body: string;
  delivery_status: string;
  created_at: number;
}

interface QuickReply {
  id: string;
  title: string;
  body: string;
}

export function HubInboxWorkspace({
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

  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [selectedThread, setSelectedThread] = useState<InboxThread | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [replyBody, setReplyBody] = useState('');
  const [assignInput, setAssignInput] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newOrderRef, setNewOrderRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const loadInbox = useCallback(async () => {
    if (authStatus !== 'authenticated') return;
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (search.trim()) qs.set('q', search.trim());
      const [tRes, qRes] = await Promise.all([
        fetch(`/api/inbox/threads${qs.toString() ? `?${qs}` : ''}`, { cache: 'no-store' }),
        fetch('/api/inbox/quick-replies', { cache: 'no-store' }),
      ]);
      const tData = await tRes.json().catch(() => ({}));
      const qData = await qRes.json().catch(() => ({}));
      if (tRes.ok) setThreads(tData.threads || []);
      if (qRes.ok) setQuickReplies(qData.quick_replies || []);
    } finally {
      setLoading(false);
    }
  }, [authStatus, statusFilter, search]);

  useEffect(() => {
    if (authStatus === 'authenticated') void loadInbox();
  }, [authStatus, loadInbox]);

  const openThread = async (thread: InboxThread) => {
    setSelectedThread(thread);
    setAssignInput(thread.assigned_to || '');
    const res = await fetch(`/api/inbox/threads/${encodeURIComponent(thread.id)}`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setMessages(data.messages || []);
      if (thread.unread_count > 0) {
        await fetch(`/api/inbox/threads/${encodeURIComponent(thread.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mark_read: true }),
        });
        void loadInbox();
      }
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.trim() || !newMessage.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/inbox/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'store_chat',
          customer_name: newCustomer,
          customer_contact: newContact,
          linked_order_ref: newOrderRef,
          message: newMessage,
        }),
      });
      if (res.ok) {
        setShowNewModal(false);
        setNewCustomer('');
        setNewContact('');
        setNewMessage('');
        setNewOrderRef('');
        setNotice(text('تم تسجيل المحادثة بنجاح داخل صندوق المتجر.', 'Conversation logged inside Store Inbox.'));
        await loadInbox();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !replyBody.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/inbox/threads/${encodeURIComponent(selectedThread.id)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: replyBody }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setReplyBody('');
        await loadInbox();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateThread = async (patch: Record<string, unknown>) => {
    if (!selectedThread) return;
    const res = await fetch(`/api/inbox/threads/${encodeURIComponent(selectedThread.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.thread) {
      setSelectedThread(data.thread);
      void loadInbox();
    }
  };

  const integrationBanner = (
    <IntegrationRequirementCard
      isArabic={ar}
      title={text('متطلبات ربط قنوات التواصل الخارجية (D Inbox)', 'External Channel Integration Requirements (D Inbox)')}
      summary={text(
        'صندوق محادثات المتجر الداخلي وتوزيع الفريق والردود السريعة يعمل الآن محليًا. لربط واتساب الأعمال وماسنجر وإنستجرام والبريد الإلكتروني يلزم اعتماد الواجهات الرسمية التالية:',
        'Internal Store Inbox, team assignment & saved replies work right now. Live external WhatsApp, Messenger, Instagram DM & Email sync require these official integrations:'
      )}
      worksNow={text(
        'محادثات المتجر الداخلية، ربط رقم الطلب بالمحادثة، توزيع المحادثات بين الموظفين، الردود السريعة، والبحث والتصفية تعمل فعليًا الآن.',
        'Internal Store Inbox threads, order-reference linking, staff assignment, quick replies & search work today.'
      )}
      requirements={[
        {
          provider: text('WhatsApp Business Cloud API', 'WhatsApp Business Cloud API'),
          requirement: text('توثيق حساب Meta Business + رقم أعمال + مفتاح Webhook للرسائل الواردة والصادرة.', 'Meta Business Verification + Cloud API Phone ID + Webhook Verify Token.'),
          envOrScope: 'WHATSAPP_ACCESS_TOKEN · WHATSAPP_PHONE_NUMBER_ID · WHATSAPP_WEBHOOK_SECRET',
        },
        {
          provider: text('Facebook Messenger & Instagram DM (Meta)', 'Facebook Messenger & Instagram DM'),
          requirement: text('اجتياز Meta App Review لصلاحيات المحادثات وربط الصفحة وحساب إنستجرام عبر OAuth.', 'Meta App Review for messaging scopes + Page/IG OAuth connection.'),
          envOrScope: 'META_APP_ID · pages_messaging · instagram_manage_messages',
        },
        {
          provider: text('البريد الإلكتروني الموحد (Gmail / Outlook / IMAP)', 'Unified Email (Google / Microsoft OAuth / IMAP)'),
          requirement: text('اعتماد تطبيق Google/Microsoft OAuth أو ربط بيانات خادم IMAP/SMTP للنشاط.', 'Google/Microsoft OAuth verification or authenticated business IMAP/SMTP.'),
          envOrScope: 'EMAIL_OAUTH_CLIENT_ID · IMAP_HOST · SMTP_HOST',
        },
      ]}
      costNote={text(
        'ملاحظة التكلفة: Messenger وInstagram وEmail مجانية؛ أما WhatsApp Cloud API فقد تفرض Meta رسومًا لكل محادثة حسب فئة الرسالة والدولة.',
        'Cost note: Messenger, Instagram & Email APIs are free; WhatsApp Cloud API may incur Meta per-conversation fees by category.'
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
              <Inbox className="w-3.5 h-3.5" />
              <span>{text('صندوق المحادثات الموحد · D Inbox', 'Unified Messaging · D Inbox')}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
              {text('تابع رسائل عملائك ووزّعها على فريقك من شاشة واحدة', 'Manage customer conversations and team replies from one inbox')}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {text(
                'صندوق رسائل معزول لنشاطك مع ردود سريعة وتوزيع للموظفين وربط الطلبات — جاهز الآن للمحادثات الداخلية، ومجهّز بقنوات ربط رسمية لواتساب الأعمال وماسنجر وإنستجرام والبريد.',
                'Isolated business inbox with quick replies, team assignment, and order linking — active today for store threads and adapter-ready for WhatsApp, Messenger, Instagram & Email.'
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={loginHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
              >
                <Lock className="w-4 h-4" />
                <span>{text('سجّل الدخول لفتح D Inbox', 'Sign In to Open D Inbox')}</span>
                <Arrow className="w-4 h-4" />
              </Link>
              <Link
                href={servicesHref}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white"
              >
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
        title={text('صندوق المحادثات الموحد (D Inbox)', 'Unified Messaging Inbox (D Inbox)')}
        subtitle={text(
          'إدارة استفسارات العملاء، تعيين الموظف المسؤول، والردود السريعة مع فصل كامل لكل نشاط.',
          'Handle customer inquiries, staff assignment, and saved quick replies with full tenant isolation.'
        )}
        action={
          <button
            type="button"
            onClick={() => setShowNewModal((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{text('محادثة عميل جديدة', 'New Customer Thread')}</span>
          </button>
        }
      />

      {integrationBanner}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={text('إجمالي المحادثات', 'Total Threads')} value={String(threads.length)} icon={Inbox} tone="info" />
        <StatCard label={text('مفتوحة حاليًا', 'Open')} value={String(threads.filter((t) => t.status === 'open').length)} icon={MessageSquare} tone="warning" />
        <StatCard label={text('تم الحل', 'Resolved')} value={String(threads.filter((t) => t.status === 'resolved').length)} icon={CheckCircle2} tone="success" />
        <StatCard label={text('الردود السريعة', 'Quick Replies')} value={String(quickReplies.length)} icon={Zap} tone="neutral" />
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {showNewModal && (
        <form
          onSubmit={handleCreateThread}
          className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-3 shadow-xs"
        >
          <h3 className="text-sm font-bold text-[#081525] dark:text-white">
            {text('تسجيل محادثة عميل داخلية', 'Log Internal Customer Thread')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
              placeholder={text('اسم العميل', 'Customer Name')}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
            />
            <input
              value={newContact}
              onChange={(e) => setNewContact(e.target.value)}
              placeholder={text('رقم الهاتف أو البريد (اختياري)', 'Phone or Email (optional)')}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
            />
            <input
              value={newOrderRef}
              onChange={(e) => setNewOrderRef(e.target.value)}
              placeholder={text('رقم الطلب المرتبط (اختياري)', 'Linked Order Ref (optional)')}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
            />
          </div>
          <textarea
            required
            rows={2}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={text('نص استفسار العميل...', 'Customer inquiry message...')}
            className="w-full rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-3 text-xs text-[#081525] dark:text-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-[40px] rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-5 text-xs font-bold text-[#081525] cursor-pointer"
          >
            {text('حفظ المحادثة', 'Save Thread')}
          </button>
        </form>
      )}

      {/* Split Inbox View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={text('ابحث باسم العميل أو الطلب...', 'Search customer or order...')}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] ps-9 pe-3 text-xs text-[#081525] dark:text-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2.5 text-xs font-semibold text-[#081525] dark:text-white"
            >
              <option value="all">{text('الكل', 'All')}</option>
              <option value="open">{text('مفتوحة', 'Open')}</option>
              <option value="pending">{text('قيد المتابعة', 'Pending')}</option>
              <option value="resolved">{text('محلولة', 'Resolved')}</option>
            </select>
          </div>

          {loading ? (
            <WorkspaceSkeleton />
          ) : threads.length === 0 ? (
            <EmptyStateCard
              icon={Inbox}
              title={text('صندوق المحادثات فارغ حاليًا', 'Your inbox is empty')}
              description={text('سجّل أول محادثة عميل أو اربط قنوات التواصل عند تفعيل مفاتيحها.', 'Log your first customer inquiry or connect external channels once configured.')}
            />
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto">
              {threads.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void openThread(t)}
                  className={`w-full text-start rounded-xl border p-3 transition-colors cursor-pointer ${
                    selectedThread?.id === t.id
                      ? 'border-[#08BCD4] bg-cyan-50/70 dark:bg-[#08BCD4]/10'
                      : 'border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA]/60 dark:bg-[#081525] hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-[#081525] dark:text-white truncate">{t.customer_name}</strong>
                    <StatusBadge
                      tone={t.status === 'resolved' ? 'success' : t.status === 'pending' ? 'warning' : 'info'}
                      label={t.status === 'resolved' ? text('محلولة', 'Resolved') : t.status === 'pending' ? text('متابعة', 'Pending') : text('مفتوحة', 'Open')}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">{t.last_message_preview}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 flex flex-col justify-between min-h-[420px] shadow-xs">
          {!selectedThread ? (
            <EmptyStateCard
              icon={MessageSquare}
              title={text('اختر محادثة لعرض الرسائل والرد', 'Select a thread to view & reply')}
              description={text('يمكنك تعيين الموظف المسؤول، تحديث الحالة، واستخدام الردود السريعة.', 'Assign a staff member, update status, and send quick replies.')}
            />
          ) : (
            <>
              <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-[#1E3A5F]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#081525] dark:text-white">{selectedThread.customer_name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {selectedThread.customer_contact || text('محادثة متجر داخلية', 'Internal Store Chat')}
                      {selectedThread.linked_order_ref ? ` · #${selectedThread.linked_order_ref}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={assignInput}
                      onChange={(e) => setAssignInput(e.target.value)}
                      onBlur={() => void handleUpdateThread({ assigned_to: assignInput })}
                      placeholder={text('تعيين موظف...', 'Assign staff...')}
                      className="min-h-[34px] w-32 rounded-lg border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-2 text-xs text-[#081525] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateThread({
                          status: selectedThread.status === 'resolved' ? 'open' : 'resolved',
                        })
                      }
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525] px-3 text-xs font-bold cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{selectedThread.status === 'resolved' ? text('إعادة فتح', 'Reopen') : text('إغلاق كمحلولة', 'Resolve')}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="py-4 space-y-2.5 flex-1 max-h-[300px] overflow-y-auto">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3 text-xs max-w-[85%] ${
                      m.direction === 'outbound'
                        ? 'ms-auto bg-[#081525] text-white dark:bg-[#08BCD4]/20 dark:text-slate-100'
                        : 'me-auto bg-[#F5F8FA] dark:bg-[#081525] text-[#081525] dark:text-slate-100 border border-slate-200/80 dark:border-[#1E3A5F]'
                    }`}
                  >
                    <strong className="block text-[10px] opacity-75 mb-1">{m.sender_name}</strong>
                    <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} className="pt-3 border-t border-slate-100 dark:border-[#1E3A5F] flex gap-2">
                <input
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={text('اكتب ردك للعميل...', 'Write your reply...')}
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] px-3 text-xs text-[#081525] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy || !replyBody.trim()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs font-bold text-[#081525] cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{text('إرسال', 'Send')}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
