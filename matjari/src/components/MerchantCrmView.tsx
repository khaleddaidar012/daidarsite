import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { api as merchantApi,createStoreApi } from '../services/api';
import { normalizeWhatsAppPhone } from '../../../shared/whatsapp';
import type {
  MerchantCrmContact,
  MerchantCrmDeal,
  MerchantCrmDealsSummary,
  MerchantCrmDuplicateSuggestion,
  MerchantCrmFollowup,
  MerchantCrmStage,
  MerchantCrmStageLog,
} from '../types';

const workspaceApi=createStoreApi('/api/ecosystem');
interface Props {
  standalone?:boolean;
  storeId: string;
  currency: string;
  isArabic: boolean;
  onToast?: (msg: string) => void;
}

const STAGE_META: Record<MerchantCrmStage, { ar: string; en: string; badge: string }> = {
  lead: { ar: 'عميل محتمل', en: 'Lead', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  contacted: { ar: 'تم التواصل', en: 'Contacted', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  qualified: { ar: 'مؤهل للشراء', en: 'Qualified', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  proposal: { ar: 'عرض سعر', en: 'Proposal', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  won: { ar: 'صفقة ناجحة', en: 'Won', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  lost: { ar: 'صفقة خاسرة', en: 'Lost', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
};

const ALL_STAGES: MerchantCrmStage[] = ['lead', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

const SOURCE_LABELS: Record<string, { ar: string; en: string }> = {
  manual: { ar: 'إدخال يدوي', en: 'Manual' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
  storefront: { ar: 'المتجر الإلكتروني', en: 'Storefront' },
  social: { ar: 'التواصل الاجتماعي', en: 'Social' },
  import: { ar: 'استيراد', en: 'Import' },
};

export const MerchantCrmView: React.FC<Props> = ({ storeId, currency, isArabic: ar, onToast, standalone }) => {
  const api=standalone?workspaceApi:merchantApi;
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);

  const [subTab, setSubTab] = useState<'pipeline' | 'contacts'>('pipeline');
  const [contacts, setContacts] = useState<MerchantCrmContact[]>([]);
  const [deals, setDeals] = useState<MerchantCrmDeal[]>([]);
  const [summary, setSummary] = useState<MerchantCrmDealsSummary>({
    total_deals: 0,
    pipeline_expected_value: 0,
    confirmed_paid_revenue: 0,
  });
  const [followups, setFollowups] = useState<MerchantCrmFollowup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters & UI state
  const [stageFilter, setStageFilter] = useState<MerchantCrmStage | 'all'>('all');
  const [contactSearch, setContactSearch] = useState('');
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Add Contact state
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSource, setContactSource] = useState('manual');
  const [contactConsent, setContactConsent] = useState(false);
  const [contactNotes, setContactNotes] = useState('');
  const [savingContact, setSavingContact] = useState(false);
  const [duplicateSuggestion, setDuplicateSuggestion] = useState<MerchantCrmDuplicateSuggestion | null>(null);

  // Add Deal state
  const [showDealForm, setShowDealForm] = useState(false);
  const [dealContactId, setDealContactId] = useState('');
  const [dealTitle, setDealTitle] = useState('');
  const [dealStage, setDealStage] = useState<MerchantCrmStage>('lead');
  const [dealExpectedValue, setDealExpectedValue] = useState('');
  const [dealNextAction, setDealNextAction] = useState('');
  const [dealDueAt, setDealDueAt] = useState('');
  const [savingDeal, setSavingDeal] = useState(false);

  // Deal actions state
  const [updatingDealId, setUpdatingDealId] = useState<string | null>(null);
  const [lossPromptDealId, setLossPromptDealId] = useState<string | null>(null);
  const [lossReasonInput, setLossReasonInput] = useState('');
  const [ownerDrafts, setOwnerDrafts] = useState<Record<string, string>>({});
  const [expandedLogsDealId, setExpandedLogsDealId] = useState<string | null>(null);
  const [logsByDeal, setLogsByDeal] = useState<Record<string, MerchantCrmStageLog[]>>({});
  const [loadingLogsId, setLoadingLogsId] = useState<string | null>(null);

  // Follow-up creation per deal
  const [followupDrafts, setFollowupDrafts] = useState<Record<string, { title: string; due_at: string }>>({});
  const [savingFollowupDealId, setSavingFollowupDealId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cList, dealsPayload, fList] = await Promise.all([
        api.getCrmContacts(storeId),
        api.getCrmDeals(storeId),
        api.getCrmFollowups(storeId),
      ]);
      setContacts(cList);
      setDeals(dealsPayload.deals);
      setSummary(dealsPayload.summary);
      setFollowups(fList);
      if (!dealContactId && cList.length > 0) {
        setDealContactId(cList[0].id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحميل بيانات نظام العملاء', 'Failed to load CRM data'));
    } finally {
      setLoading(false);
    }
  }, [storeId, text, dealContactId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const notify = (msg: string) => {
    setNotice(msg);
    onToast?.(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 4000);
  };

  async function submitContact(confirmSeparate = false) {
    setError('');
    if (!contactName.trim() || !contactPhone.trim()) {
      setError(text('أدخل اسم العميل ورقم الهاتف أولًا.', 'Please enter customer name and phone.'));
      return;
    }
    setSavingContact(true);
    try {
      const res = await api.createCrmContact(storeId, {
        full_name: contactName.trim(),
        phone: contactPhone.trim(),
        email: contactEmail.trim(),
        source: contactSource,
        consent_contact: contactConsent,
        notes: contactNotes.trim(),
        confirm_separate_record: confirmSeparate,
      });
      if (res.requires_manual_merge && res.duplicate_suggestion) {
        setDuplicateSuggestion(res.duplicate_suggestion);
        return;
      }
      setDuplicateSuggestion(null);
      setContactName('');
      setContactPhone('');
      setContactEmail('');
      setContactConsent(false);
      setContactNotes('');
      setShowContactForm(false);
      notify(text('تم حفظ ملف العميل بنجاح.', 'Customer contact saved.'));
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر حفظ العميل', 'Could not save contact'));
    } finally {
      setSavingContact(false);
    }
  }

  async function handleExportContacts() {
    setError('');
    setExporting(true);
    try {
      const data = await api.exportCrmContacts(storeId);
      const header = ['id', 'full_name', 'phone', 'source', 'consent_contact', 'assigned_to', 'created_at'];
      const csvLines = [
        header.join(','),
        ...data.rows.map((r) =>
          header
            .map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`)
            .join(',')
        ),
      ];
      const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `crm-contacts-${storeId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      notify(text(`تم تصدير ${data.count} عميل بنجاح.`, `Exported ${data.count} contacts.`));
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر التصدير', 'Export failed'));
    } finally {
      setExporting(false);
    }
  }

  async function submitDeal(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!dealContactId || !dealTitle.trim()) {
      setError(text('اختر العميل وأدخل عنوان الفرصة.', 'Select a contact and enter a deal title.'));
      return;
    }
    setSavingDeal(true);
    try {
      await api.createCrmDeal(storeId, {
        contact_id: dealContactId,
        title: dealTitle.trim(),
        stage: dealStage,
        expected_value: Math.max(0, Number(dealExpectedValue) || 0),
        next_action: dealNextAction.trim(),
        due_at: dealDueAt ? dealDueAt : null,
      });
      setDealTitle('');
      setDealExpectedValue('');
      setDealNextAction('');
      setDealDueAt('');
      setDealStage('lead');
      setShowDealForm(false);
      notify(text('تمت إضافة فرصة البيع بنجاح.', 'Deal added to pipeline.'));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر إنشاء الفرصة', 'Failed to create deal'));
    } finally {
      setSavingDeal(false);
    }
  }

  async function handleStageChange(deal: MerchantCrmDeal, nextStage: MerchantCrmStage) {
    if (nextStage === deal.stage) return;
    if (nextStage === 'lost') {
      setLossPromptDealId(deal.id);
      setLossReasonInput(deal.loss_reason || '');
      return;
    }
    await commitDealUpdate(deal.id, { stage: nextStage });
  }

  async function commitDealUpdate(
    dealId: string,
    payload: { stage?: MerchantCrmStage; loss_reason?: string; owner_id?: string; paid_revenue?: number }
  ) {
    setError('');
    setUpdatingDealId(dealId);
    try {
      const res = await api.updateCrmDeal(storeId, dealId, payload);
      setLossPromptDealId(null);
      setLossReasonInput('');
      if (res.cancelled_reminders > 0) {
        notify(
          text(
            `تم تحديث الفرصة وإلغاء ${res.cancelled_reminders} تذكير متابعة تلقائيًا لإغلاقها.`,
            `Deal updated and ${res.cancelled_reminders} pending reminder(s) cancelled automatically.`
          )
        );
      } else {
        notify(text('تم تحديث الفرصة وتسجيل الحركة في السجل.', 'Deal updated and logged.'));
      }
      await loadAll();
      if (expandedLogsDealId === dealId) {
        const freshLogs = await api.getCrmDealLogs(storeId, dealId);
        setLogsByDeal((prev) => ({ ...prev, [dealId]: freshLogs }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر تحديث الفرصة', 'Could not update deal'));
    } finally {
      setUpdatingDealId(null);
    }
  }

  async function toggleLogs(dealId: string) {
    if (expandedLogsDealId === dealId) {
      setExpandedLogsDealId(null);
      return;
    }
    setExpandedLogsDealId(dealId);
    setLoadingLogsId(dealId);
    try {
      const logs = await api.getCrmDealLogs(storeId, dealId);
      setLogsByDeal((prev) => ({ ...prev, [dealId]: logs }));
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر تحميل السجل', 'Failed to load logs'));
    } finally {
      setLoadingLogsId(null);
    }
  }

  async function handleAddFollowup(deal: MerchantCrmDeal) {
    const draft = followupDrafts[deal.id];
    if (!draft?.title?.trim() || !draft?.due_at?.trim()) {
      setError(text('أدخل عنوان المتابعة وتاريخها.', 'Enter follow-up title and due date.'));
      return;
    }
    setError('');
    setSavingFollowupDealId(deal.id);
    try {
      const idemKey = `${deal.id}_${draft.title.trim().slice(0, 32)}_${draft.due_at}`;
      await api.createCrmFollowup(storeId, {
        deal_id: deal.id,
        title: draft.title.trim(),
        due_at: draft.due_at,
        idempotency_key: idemKey,
      });
      setFollowupDrafts((prev) => ({ ...prev, [deal.id]: { title: '', due_at: '' } }));
      notify(text('تمت جدولة موعد المتابعة.', 'Follow-up reminder scheduled.'));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر إضافة المتابعة', 'Could not add follow-up'));
    } finally {
      setSavingFollowupDealId(null);
    }
  }

  const filteredContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.source.toLowerCase().includes(q)
    );
  }, [contacts, contactSearch]);

  const filteredDeals = useMemo(() => {
    if (stageFilter === 'all') return deals;
    return deals.filter((d) => d.stage === stageFilter);
  }, [deals, stageFilter]);

  const followupsByDeal = useMemo(() => {
    const map: Record<string, MerchantCrmFollowup[]> = {};
    for (const f of followups) {
      (map[f.deal_id] ||= []).push(f);
    }
    return map;
  }, [followups]);

  const copyPhone = async (id: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhoneId(id);
      window.setTimeout(() => setCopiedPhoneId((c) => (c === id ? null : c)), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <section className="space-y-5 font-cairo">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-[#081525] dark:text-white">
              {text('عملاء المتجر ومراحل البيع والمتابعة', 'Customers, Sales & Follow-ups')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {text(
                'سجل عملاء متجرك المستقل، لمتابعة فرص البيع والمواعيد وفصل المبيعات المتوقعة عن الإيراد المؤكد.',
                'Your dedicated store customer workspace to track inquiries, sales stages, and confirmed revenue.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:bg-slate-100 dark:hover:bg-[#1A3558] px-3.5 py-2 text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{text('تحديث', 'Refresh')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('contacts');
                setShowContactForm(true);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[#08BCD4]/40 bg-[#ECFEFF] dark:bg-[#08BCD4]/15 hover:bg-[#08BCD4]/20 px-4 py-2 text-sm font-bold text-[#067A8E] dark:text-[#4DD8E8] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{text('إضافة عميل', 'Add customer')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('pipeline');
                setShowDealForm(true);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 py-2 text-sm font-bold text-[#081525] shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{text('فرصة بيع جديدة', 'New deal')}</span>
            </button>
          </div>
        </div>

        {/* KPI Cards — Clean merchant-friendly labels, Light + Dark */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] p-4">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">{text('إجمالي الفرص المسجلة', 'Total Deals')}</span>
            <p className="mt-1.5 text-3xl font-bold text-[#081525] dark:text-white">{summary.total_deals}</p>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {text(`${contacts.length} عميل مسجل في متجرك`, `${contacts.length} customers in your store`)}
            </span>
          </div>

          <div className="rounded-2xl border border-[#A5F3FC] dark:border-[#08BCD4]/30 bg-[#ECFEFF] dark:bg-[#08BCD4]/10 p-4">
            <span className="text-sm font-semibold text-[#067A8E] dark:text-[#4DD8E8]">
              {text('القيمة المتوقعة للفرص المفتوحة', 'Expected Open Sales')}
            </span>
            <p className="mt-1.5 text-3xl font-bold text-[#081525] dark:text-white">
              {summary.pipeline_expected_value.toLocaleString()} <span className="text-sm font-semibold">{currency}</span>
            </p>
            <span className="text-xs text-[#067A8E] dark:text-[#4DD8E8]/80">
              {text('قيمة تقديرية منفصلة عن المبيعات المحصّلة', 'Estimated value, separate from paid revenue')}
            </span>
          </div>

          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 p-4">
            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              {text('المبيعات المؤكدة المدفوعة', 'Confirmed Paid Sales')}
            </span>
            <p className="mt-1.5 text-3xl font-bold text-emerald-700 dark:text-emerald-400">
              {summary.confirmed_paid_revenue.toLocaleString()} <span className="text-sm font-semibold">{currency}</span>
            </p>
            <span className="text-xs text-emerald-700/80 dark:text-emerald-300/80">
              {text('من الصفقات المغلقة والمدفوعة فقط', 'From closed & paid deals only')}
            </span>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-bold text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('pipeline')}
            className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-black transition-colors cursor-pointer ${
              subTab === 'pipeline' ? 'bg-[#071B33] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {text(`مراحل البيع (${deals.length})`, `Sales Pipeline (${deals.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('contacts')}
            className={`min-h-[40px] rounded-xl px-4 py-2 text-xs sm:text-sm font-black transition-colors cursor-pointer ${
              subTab === 'contacts' ? 'bg-[#071B33] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {text(`ملفات العملاء (${contacts.length})`, `Contacts (${contacts.length})`)}
          </button>
        </div>

        {subTab === 'contacts' && (
          <button
            type="button"
            onClick={() => void handleExportContacts()}
            disabled={exporting || contacts.length === 0}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-3.5 py-2 text-xs font-black text-slate-700 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? text('جارٍ التصدير…', 'Exporting…') : text('تصدير CSV', 'Export CSV')}</span>
          </button>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#0084d6]" />
          <span className="text-xs font-bold">{text('جارٍ تحميل بيانات العملاء والصفقات…', 'Loading CRM records…')}</span>
        </div>
      )}

      {/* ── CONTACTS SUB-TAB (Task 293) ── */}
      {!loading && subTab === 'contacts' && (
        <div className="space-y-4">
          {showContactForm && (
            <div className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-black text-[#071B33]">
                  {text('إضافة ملف عميل جديد', 'Add New Customer Contact')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowContactForm(false);
                    setDuplicateSuggestion(null);
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {text('إغلاق', 'Close')}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder={text('اسم العميل بالكامل *', 'Full name *')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={text('رقم الهاتف (مثال: 01012345678) *', 'Phone number *')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder={text('البريد الإلكتروني (اختياري)', 'Email (optional)')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                />
                <select
                  value={contactSource}
                  onChange={(e) => setContactSource(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm bg-white focus:border-[#0084d6] focus:outline-none"
                >
                  {Object.entries(SOURCE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {ar ? v.ar : v.en}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={2}
                value={contactNotes}
                onChange={(e) => setContactNotes(e.target.value)}
                placeholder={text('ملاحظات حول اهتمام العميل أو طلبه (اختياري)', 'Notes (optional)')}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#0084d6] focus:outline-none"
              />

              <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={contactConsent}
                  onChange={(e) => setContactConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0084d6]"
                />
                <span className="text-xs font-bold text-slate-700 leading-relaxed">
                  {text(
                    'أقرّ بموافقة العميل الصريحة على التواصل معه عبر الهاتف أو واتساب بخصوص عروض وطلبات هذا المتجر.',
                    'Customer explicitly consented to be contacted via phone/WhatsApp regarding this store.'
                  )}
                </span>
              </label>

              {/* Manual Duplicate Merge Suggestion Banner (Never auto-merges!) */}
              {duplicateSuggestion && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
                  <div className="flex items-start gap-2 text-amber-900">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm space-y-1">
                      <p className="font-black">
                        {text(
                          'يوجد عميل بنفس الرقم داخل متجرك — اقتراح دمج يدوي (لا يتم الدمج تلقائيًا)',
                          'Duplicate phone found in your store — manual review required (no auto-merge)'
                        )}
                      </p>
                      <p className="font-semibold">
                        {text('السجل الحالي:', 'Existing record:')}{' '}
                        <strong>{duplicateSuggestion.full_name}</strong> ({duplicateSuggestion.phone})
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDuplicateSuggestion(null);
                        setShowContactForm(false);
                      }}
                      className="min-h-[38px] rounded-xl bg-white border border-amber-300 px-3.5 py-1.5 text-xs font-black text-amber-900 cursor-pointer"
                    >
                      {text('استخدام السجل الموجود', 'Keep existing record')}
                    </button>
                    <button
                      type="button"
                      disabled={savingContact}
                      onClick={() => void submitContact(true)}
                      className="min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      {text('تأكيد إنشاء سجل منفصل', 'Confirm separate record')}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingContact}
                  onClick={() => void submitContact(false)}
                  className="min-h-[42px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-5 py-2 text-xs sm:text-sm font-black text-white cursor-pointer"
                >
                  {savingContact ? text('جارٍ الحفظ…', 'Saving…') : text('حفظ ملف العميل', 'Save Contact')}
                </button>
              </div>
            </div>
          )}

          {/* Search box */}
          <input
            type="search"
            value={contactSearch}
            onChange={(e) => setContactSearch(e.target.value)}
            placeholder={text('ابحث بالاسم أو رقم الهاتف أو المصدر…', 'Search by name, phone, or source…')}
            className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 text-sm focus:border-[#0084d6] focus:outline-none"
          />

          {filteredContacts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <UserIcon className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700">
                {text('لا توجد ملفات عملاء بعد', 'No customer contacts yet')}
              </p>
              <p className="text-xs text-slate-500">
                {text('أضف أول عميل لمتابعة فرص البيع والمواعيد بسهولة.', 'Add your first contact to track deals and follow-ups.')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredContacts.map((c) => {
                const waDigits = normalizeWhatsAppPhone(c.phone);
                const hasConsent = c.consent_contact === 1;
                const src = SOURCE_LABELS[c.source] || { ar: c.source, en: c.source };
                return (
                  <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-black text-[#071B33] truncate">{c.full_name}</h4>
                        <p dir="ltr" className="text-xs font-mono font-bold text-slate-600 mt-0.5">
                          {c.phone}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shrink-0">
                        {ar ? src.ar : src.en}
                      </span>
                    </div>

                    {c.notes && <p className="text-xs text-slate-600 leading-relaxed">{c.notes}</p>}

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                          hasConsent ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {hasConsent
                          ? text('موافقة تواصل مفعّلة', 'Contact consent active')
                          : text('بدون موافقة تواصل', 'No contact consent')}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void copyPhone(c.id, c.phone)}
                          className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedPhoneId === c.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{text('نسخ', 'Copy')}</span>
                        </button>
                        <a
                          href={`tel:${c.phone}`}
                          className="h-9 w-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 grid place-items-center"
                          title={text('اتصال', 'Call')}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        {hasConsent && waDigits ? (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noreferrer"
                            className="h-9 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{text('واتساب', 'WhatsApp')}</span>
                          </a>
                        ) : (
                          <span
                            title={text('يتطلب موافقة العميل للتواصل', 'Requires contact consent')}
                            className="h-9 px-2.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-bold inline-flex items-center gap-1 cursor-not-allowed"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{text('واتساب', 'WhatsApp')}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── PIPELINE SUB-TAB (Task 294) ── */}
      {!loading && subTab === 'pipeline' && (
        <div className="space-y-4">
          {showDealForm && (
            <form onSubmit={(e) => void submitDeal(e)} className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-black text-[#071B33]">
                  {text('إضافة فرصة بيع جديدة', 'Create New Sales Deal')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowDealForm(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {text('إغلاق', 'Close')}
                </button>
              </div>

              {contacts.length === 0 ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs font-bold text-amber-900 flex items-center justify-between gap-2">
                  <span>{text('أضف عميلًا أولًا قبل إنشاء فرصة بيع.', 'Add a contact first before creating a deal.')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDealForm(false);
                      setSubTab('contacts');
                      setShowContactForm(true);
                    }}
                    className="rounded-xl bg-amber-600 px-3 py-1.5 text-white font-black cursor-pointer"
                  >
                    {text('إضافة عميل', 'Add Contact')}
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={dealContactId}
                      onChange={(e) => setDealContactId(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm bg-white focus:border-[#0084d6] focus:outline-none"
                    >
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.full_name} ({c.phone})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={dealTitle}
                      onChange={(e) => setDealTitle(e.target.value)}
                      placeholder={text('عنوان الفرصة (مثال: طلب جملة ملابس صيفي) *', 'Deal title *')}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                    />
                    <select
                      value={dealStage}
                      onChange={(e) => setDealStage(e.target.value as MerchantCrmStage)}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm bg-white focus:border-[#0084d6] focus:outline-none"
                    >
                      {ALL_STAGES.filter((s) => s !== 'lost').map((s) => (
                        <option key={s} value={s}>
                          {ar ? STAGE_META[s].ar : STAGE_META[s].en}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={dealExpectedValue}
                      onChange={(e) => setDealExpectedValue(e.target.value)}
                      placeholder={text(`القيمة المتوقعة (${currency})`, `Expected value (${currency})`)}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={dealNextAction}
                      onChange={(e) => setDealNextAction(e.target.value)}
                      placeholder={text('الخطوة التالية (مثال: إرسال عرض السعر)', 'Next action')}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                    />
                    <input
                      type="date"
                      value={dealDueAt}
                      onChange={(e) => setDealDueAt(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingDeal}
                      className="min-h-[42px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-5 py-2 text-xs sm:text-sm font-black text-white cursor-pointer"
                    >
                      {savingDeal ? text('جارٍ الحفظ…', 'Saving…') : text('حفظ الفرصة', 'Create Deal')}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}

          {/* Stage Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-black border cursor-pointer ${
                stageFilter === 'all'
                  ? 'bg-[#071B33] text-white border-[#071B33]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {text(`الكل (${deals.length})`, `All (${deals.length})`)}
            </button>
            {ALL_STAGES.map((st) => {
              const count = deals.filter((d) => d.stage === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-black border cursor-pointer ${
                    stageFilter === st
                      ? 'bg-[#0084d6] text-white border-[#0084d6]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {ar ? STAGE_META[st].ar : STAGE_META[st].en} ({count})
                </button>
              );
            })}
          </div>

          {filteredDeals.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <Sparkles className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700">
                {text('لا توجد فرص بيع في هذه المرحلة بعد', 'No deals in this stage yet')}
              </p>
              <p className="text-xs text-slate-500">
                {text('أنشئ فرصة بيع جديدة لمتابعة مراحل الإغلاق وتذكيرات المتابعة تلقائيًا.', 'Create a deal to track pipeline stages and follow-up reminders.')}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredDeals.map((deal) => {
                const isClosed = deal.stage === 'won' || deal.stage === 'lost';
                const dealFollowups = followupsByDeal[deal.id] || [];
                const fDraft = followupDrafts[deal.id] || { title: '', due_at: '' };
                const ownerVal = ownerDrafts[deal.id] ?? deal.owner_id;
                const logs = logsByDeal[deal.id] || [];

                return (
                  <div key={deal.id} className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm sm:text-base font-black text-[#071B33]">{deal.title}</h4>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${STAGE_META[deal.stage].badge}`}
                          >
                            {ar ? STAGE_META[deal.stage].ar : STAGE_META[deal.stage].en}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-600">
                          {deal.contact_name || deal.contact_id}
                          {deal.contact_phone ? ` · ${deal.contact_phone}` : ''}
                        </p>
                        {deal.next_action && (
                          <p className="text-xs text-slate-500">
                            {text('الخطوة التالية:', 'Next action:')} <strong>{deal.next_action}</strong>
                            {deal.due_at ? ` (${deal.due_at})` : ''}
                          </p>
                        )}
                        {deal.stage === 'lost' && deal.loss_reason && (
                          <p className="text-xs font-bold text-rose-700">
                            {text('سبب الخسارة:', 'Loss reason:')} {deal.loss_reason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-1.5 shrink-0">
                        <div className="text-xs font-bold text-slate-500">
                          {text('قيمة متوقعة:', 'Expected:')}{' '}
                          <strong className="text-[#0084d6] font-black">
                            {Number(deal.expected_value || 0).toLocaleString()} {currency}
                          </strong>
                        </div>
                        <div className="text-xs font-bold text-slate-500">
                          {text('إيراد مدفوع:', 'Paid:')}{' '}
                          <strong className="text-emerald-700 font-black">
                            {Number(deal.paid_revenue || 0).toLocaleString()} {currency}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Stage Transition & Owner Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-600 shrink-0">
                          {text('المرحلة:', 'Stage:')}
                        </label>
                        <select
                          value={deal.stage}
                          disabled={updatingDealId === deal.id}
                          onChange={(e) => void handleStageChange(deal, e.target.value as MerchantCrmStage)}
                          className="flex-1 min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-800"
                        >
                          {ALL_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {ar ? STAGE_META[st].ar : STAGE_META[st].en}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-600 shrink-0">
                          {text('المسؤول:', 'Owner:')}
                        </label>
                        <input
                          type="text"
                          value={ownerVal}
                          onChange={(e) => setOwnerDrafts((prev) => ({ ...prev, [deal.id]: e.target.value }))}
                          className="flex-1 min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-800"
                        />
                        {ownerVal.trim() && ownerVal !== deal.owner_id && (
                          <button
                            type="button"
                            disabled={updatingDealId === deal.id}
                            onClick={() => void commitDealUpdate(deal.id, { owner_id: ownerVal.trim() })}
                            className="min-h-[38px] rounded-xl bg-[#071B33] px-3 text-xs font-black text-white cursor-pointer"
                          >
                            {text('نقل', 'Reassign')}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mandatory Loss Reason inline box */}
                    {lossPromptDealId === deal.id && (
                      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 space-y-2.5">
                        <p className="text-xs font-black text-rose-900">
                          {text(
                            'حدد سبب الخسارة لإغلاق الفرصة (سيتم إلغاء التذكيرات المفتوحة تلقائيًا):',
                            'Enter loss reason to close deal (open reminders will be cancelled automatically):'
                          )}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={lossReasonInput}
                            onChange={(e) => setLossReasonInput(e.target.value)}
                            placeholder={text('مثال: السعر أعلى من الميزانية', 'e.g. Budget mismatch')}
                            className="flex-1 min-h-[38px] rounded-xl border border-rose-300 bg-white px-3 text-xs"
                          />
                          <button
                            type="button"
                            disabled={lossReasonInput.trim().length < 3 || updatingDealId === deal.id}
                            onClick={() =>
                              void commitDealUpdate(deal.id, { stage: 'lost', loss_reason: lossReasonInput.trim() })
                            }
                            className="min-h-[38px] rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-4 text-xs font-black text-white cursor-pointer"
                          >
                            {text('تأكيد الإغلاق', 'Confirm Lost')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setLossPromptDealId(null)}
                            className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 cursor-pointer"
                          >
                            {text('إلغاء', 'Cancel')}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Follow-ups Section */}
                    <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-700">
                          <Clock className="w-3.5 h-3.5 text-[#0084d6]" />
                          {text(`مواعيد المتابعة (${dealFollowups.length})`, `Follow-up Reminders (${dealFollowups.length})`)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void toggleLogs(deal.id)}
                          className="text-[11px] font-black text-[#0084d6] hover:underline cursor-pointer"
                        >
                          {expandedLogsDealId === deal.id
                            ? text('إخفاء سجل الحركات', 'Hide audit log')
                            : text('سجل المراحل والمسؤولية', 'Stage & owner audit log')}
                        </button>
                      </div>

                      {dealFollowups.length > 0 && (
                        <div className="space-y-1.5">
                          {dealFollowups.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-slate-800">{f.title}</span>
                                <span className="mx-2 text-slate-400">·</span>
                                <span dir="ltr" className="font-mono text-[11px] text-slate-500">
                                  {f.due_at}
                                </span>
                              </div>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-black shrink-0 ${
                                  f.status === 'cancelled'
                                    ? 'bg-slate-100 text-slate-500 line-through'
                                    : f.status === 'completed'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-sky-100 text-sky-800'
                                }`}
                              >
                                {f.status === 'cancelled'
                                  ? text('ملغى تلقائيًا', 'Auto-cancelled')
                                  : f.status === 'completed'
                                    ? text('مكتمل', 'Done')
                                    : text('قائم', 'Pending')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {!isClosed ? (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={fDraft.title}
                            onChange={(e) =>
                              setFollowupDrafts((prev) => ({
                                ...prev,
                                [deal.id]: { ...fDraft, title: e.target.value },
                              }))
                            }
                            placeholder={text('عنوان تذكير المتابعة…', 'Follow-up reminder title…')}
                            className="flex-1 min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
                          />
                          <input
                            type="date"
                            value={fDraft.due_at}
                            onChange={(e) =>
                              setFollowupDrafts((prev) => ({
                                ...prev,
                                [deal.id]: { ...fDraft, due_at: e.target.value },
                              }))
                            }
                            className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
                          />
                          <button
                            type="button"
                            disabled={savingFollowupDealId === deal.id}
                            onClick={() => void handleAddFollowup(deal)}
                            className="min-h-[38px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-3.5 text-xs font-black text-white cursor-pointer"
                          >
                            {savingFollowupDealId === deal.id ? text('جارٍ…', '…') : text('إضافة تذكير', 'Add reminder')}
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] font-bold text-slate-500">
                          {text(
                            'الصفقة مغلقة — تم إيقاف إضافة تذكيرات جديدة وإلغاء التذكيرات المفتوحة تلقائيًا.',
                            'Deal is closed — new reminders are blocked and open reminders were cancelled.'
                          )}
                        </p>
                      )}

                      {/* Audit Log Panel */}
                      {expandedLogsDealId === deal.id && (
                        <div className="mt-2 pt-2.5 border-t border-slate-200 space-y-1.5">
                          <p className="text-[11px] font-black text-slate-700">
                            {text('سجل الانتقالات وتغيير المسؤول:', 'Stage & owner history:')}
                          </p>
                          {loadingLogsId === deal.id ? (
                            <span className="text-xs text-slate-500">{text('جارٍ التحميل…', 'Loading…')}</span>
                          ) : logs.length === 0 ? (
                            <span className="text-xs text-slate-500">{text('لا توجد حركات مسجلة.', 'No logs yet.')}</span>
                          ) : (
                            logs.map((log) => (
                              <div key={log.id} className="text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5">
                                <span className="font-black text-[#071B33]">{log.event_type}</span>
                                {log.from_value && <span>{log.from_value} →</span>}
                                <span className="font-bold text-[#0084d6]">{log.to_value}</span>
                                {log.note && <span className="text-slate-500">({log.note})</span>}
                                <span dir="ltr" className="ms-auto font-mono text-[10px] text-slate-400">
                                  {log.created_at}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
