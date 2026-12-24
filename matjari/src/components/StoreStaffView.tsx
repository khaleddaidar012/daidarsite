import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../services/api';
import type {
  StoreStaffAuditLog,
  StoreStaffEntitlement,
  StoreStaffMember,
  StoreStaffPermission,
} from '../types';

interface Props {
  storeId: string;
  isArabic: boolean;
  onUpgrade: () => void;
  onToast?: (msg: string) => void;
}

const PERMISSION_OPTIONS: { id: StoreStaffPermission; ar: string; en: string }[] = [
  { id: 'orders:view', ar: 'عرض الطلبات', en: 'View orders' },
  { id: 'orders:manage', ar: 'تحديث حالات الطلبات', en: 'Manage order status' },
  { id: 'products:view', ar: 'عرض المنتجات', en: 'View products' },
  { id: 'products:manage', ar: 'إضافة وتعديل المنتجات', en: 'Manage products' },
  { id: 'crm:view', ar: 'عرض عملاء المتجر', en: 'View store CRM' },
  { id: 'crm:export', ar: 'تصدير بيانات العملاء', en: 'Export CRM contacts' },
  { id: 'settings:view', ar: 'عرض إعدادات المتجر', en: 'View store settings' },
];

export const StoreStaffView: React.FC<Props> = ({ storeId, isArabic: ar, onUpgrade, onToast }) => {
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);

  const [entitlement, setEntitlement] = useState<StoreStaffEntitlement | null>(null);
  const [staff, setStaff] = useState<StoreStaffMember[]>([]);
  const [auditLogs, setAuditLogs] = useState<StoreStaffAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create form
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<StoreStaffPermission[]>(['orders:view', 'products:view']);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getStoreStaff(storeId);
      setEntitlement(data.entitlement);
      setStaff(data.staff);
      setAuditLogs(data.audit_logs);
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحميل بيانات موظفي المتجر', 'Could not load store staff'));
    } finally {
      setLoading(false);
    }
  }, [storeId, text]);

  useEffect(() => {
    void load();
  }, [load]);

  const notify = (msg: string) => {
    setNotice(msg);
    onToast?.(msg);
    window.setTimeout(() => setNotice((curr) => (curr === msg ? '' : curr)), 4000);
  };

  const togglePerm = (perm: StoreStaffPermission) => {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.trim() || password.length < 8) {
      setError(text('أدخل الاسم والبريد الإلكتروني وكلمة مرور من 8 أحرف على الأقل.', 'Enter name, valid email, and password (8+ chars).'));
      return;
    }
    setSaving(true);
    try {
      await api.createStoreStaff(storeId, {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        permissions: selectedPerms,
      });
      setFullName('');
      setEmail('');
      setPassword('');
      setSelectedPerms(['orders:view', 'products:view']);
      setShowForm(false);
      notify(text('تم إنشاء حساب الموظف وحجز المقعد بنجاح.', 'Staff account created and seat allocated.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر إضافة الموظف', 'Failed to add staff member'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(member: StoreStaffMember) {
    const nextStatus = member.status === 'active' ? 'disabled' : 'active';
    setBusyId(member.id);
    setError('');
    try {
      await api.updateStoreStaff(storeId, member.id, { status: nextStatus });
      notify(
        nextStatus === 'disabled'
          ? text('تم تعطيل الموظف وتحرير المقعد فورًا.', 'Staff disabled and seat released immediately.')
          : text('تمت إعادة تفعيل الموظف بنجاح.', 'Staff reactivated successfully.')
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر تحديث حالة الموظف', 'Could not update staff status'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(member: StoreStaffMember) {
    setBusyId(member.id);
    setError('');
    try {
      await api.removeStoreStaff(storeId, member.id);
      notify(text('تمت إزالة الموظف وتحرير المقعد.', 'Staff removed and seat released.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر إزالة الموظف', 'Could not remove staff member'));
    } finally {
      setBusyId(null);
    }
  }

  const seatLimit = entitlement?.seat_limit ?? 0;
  const activeSeats = entitlement?.active_seats ?? 0;
  const remainingSeats = entitlement?.remaining_seats ?? 0;
  const canAddSeat = seatLimit > 0 && remainingSeats > 0;

  return (
    <section className="space-y-5 font-cairo">
      {/* Header & Seat Usage Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-[#081525] dark:text-white">
              {text('فريق عمل المتجر والصلاحيات', 'Store Team & Permissions')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {text(
                'حسابك كمالك للمتجر لا يُحتسب ضمن عدد الموظفين. حدود المقاعد: أساسي (0)، فضي (1)، ذهبي (3).',
                'Your owner account is excluded from staff seats. Limits: Basic (0), Silver (1), Gold (3).'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1E3A5F] bg-slate-50 dark:bg-[#132945] hover:bg-slate-100 dark:hover:bg-[#1A3558] px-3.5 py-2 text-sm font-semibold text-[#081525] dark:text-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{text('تحديث', 'Refresh')}</span>
            </button>
            {canAddSeat ? (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 py-2 text-sm font-bold text-[#081525] shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{text('إضافة موظف', 'Add team member')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onUpgrade}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#B8892D] hover:bg-[#CCA043] px-4 py-2 text-sm font-bold text-[#081525] shadow-xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{text('ترقية الباقة لزيادة المقاعد', 'Upgrade for more seats')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Seat Quota Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#132945] p-4">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">{text('الباقة الحالية', 'Current Plan')}</span>
            <p className="mt-1.5 text-2xl font-bold text-[#081525] dark:text-white">
              {entitlement ? (ar ? entitlement.plan_name_ar : entitlement.plan_name_en) : '—'}
            </p>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {text('التحقق يتم تلقائيًا على الخادم', 'Verified automatically on server')}
            </span>
          </div>

          <div className="rounded-2xl border border-[#A5F3FC] dark:border-[#08BCD4]/30 bg-[#ECFEFF] dark:bg-[#08BCD4]/10 p-4">
            <span className="text-sm font-semibold text-[#067A8E] dark:text-[#4DD8E8]">
              {text('مقاعد الموظفين النشطة', 'Active Staff Seats')}
            </span>
            <p className="mt-1.5 text-3xl font-bold text-[#081525] dark:text-white">
              {activeSeats} / {seatLimit}
            </p>
            <span className="text-xs text-[#067A8E] dark:text-[#4DD8E8]/80">
              {text('مالك المتجر مستثنى من العد', 'Store owner excluded')}
            </span>
          </div>

          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 p-4">
            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">{text('المقاعد المتاحة', 'Available Seats')}</span>
            <p className="mt-1.5 text-3xl font-bold text-emerald-700 dark:text-emerald-400">{remainingSeats}</p>
            <span className="text-xs text-emerald-700/80 dark:text-emerald-300/80">
              {text('تعطيل الموظف يحرر المقعد فورًا', 'Disabling frees the seat immediately')}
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

      {/* Create Staff Form */}
      {showForm && (
        <form onSubmit={(e) => void handleCreate(e)} className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-black text-[#071B33]">
              {text('إنشاء حساب موظف جديد', 'Create Store Staff Account')}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {text('إغلاق', 'Close')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={text('الاسم الكامل للموظف *', 'Staff full name *')}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
            />
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={text('البريد الإلكتروني للدخول *', 'Login email *')}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
            />
            <input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={text('كلمة المرور (8 أحرف فأكثر) *', 'Password (8+ chars) *')}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:border-[#0084d6] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-black text-slate-700">
              {text('صلاحيات الموظف داخل متجرك (لا تشمل الفوترة أو إدارة الموظفين):', 'Staff permissions (excludes billing & team management):')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {PERMISSION_OPTIONS.map((opt) => {
                const checked = selectedPerms.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold cursor-pointer ${
                      checked ? 'border-[#0084d6] bg-sky-50 text-sky-900' : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePerm(opt.id)}
                      className="h-4 w-4 rounded border-slate-300 text-[#0084d6]"
                    />
                    <span>{ar ? opt.ar : opt.en}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-5 py-2 text-xs sm:text-sm font-black text-white cursor-pointer"
            >
              {saving ? text('جارٍ الإنشاء…', 'Creating…') : text('إنشاء الحساب وتخصيص المقعد', 'Create Staff Account')}
            </button>
          </div>
        </form>
      )}

      {/* Loading State */}
      {loading && (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#0084d6]" />
          <span className="text-xs font-bold">{text('جارٍ تحميل فريق المتجر…', 'Loading store staff…')}</span>
        </div>
      )}

      {/* Staff List */}
      {!loading && staff.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <UserIcon className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700">
            {seatLimit === 0
              ? text('باقتك الحالية لا تتضمن مقاعد لموظفين إضافيين', 'Your current plan includes 0 additional staff seats')
              : text('لا يوجد موظفون مضافون بعد', 'No staff members added yet')}
          </p>
          <p className="text-xs text-slate-500">
            {seatLimit === 0
              ? text('قم بالترقية إلى الباقة الفضية (موظف واحد) أو الذهبية (3 موظفين) لإضافة فريقك.', 'Upgrade to Silver (1 seat) or Gold (3 seats) to invite your team.')
              : text('أضف أول موظف وحدد صلاحياته بدقة لمتابعة الطلبات والمنتجات.', 'Add your first staff member with granular permissions.')}
          </p>
        </div>
      )}

      {!loading && staff.length > 0 && (
        <div className="space-y-3">
          {staff.map((m) => (
            <div key={m.id} className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm sm:text-base font-black text-[#071B33]">{m.full_name}</h4>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${
                        m.status === 'active'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {m.status === 'active'
                        ? text(`نشط · مقعد #${m.seat_slot ?? 1}`, `Active · Seat #${m.seat_slot ?? 1}`)
                        : text('معطّل (المقعد محرّر)', 'Disabled (seat released)')}
                    </span>
                  </div>
                  <p dir="ltr" className="text-xs font-mono font-bold text-slate-500 mt-0.5">
                    {m.email}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => void handleToggleStatus(m)}
                    className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-black border cursor-pointer disabled:opacity-50 ${
                      m.status === 'active'
                        ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {m.status === 'active'
                      ? text('تعطيل وتحرير المقعد', 'Disable & free seat')
                      : text('إعادة التفعيل', 'Reactivate')}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === m.id}
                    onClick={() => void handleRemove(m)}
                    aria-label={text('إزالة الموظف', 'Remove staff')}
                    className="h-[38px] w-[38px] rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 grid place-items-center cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                {m.permissions.map((perm) => {
                  const meta = PERMISSION_OPTIONS.find((p) => p.id === perm);
                  return (
                    <span
                      key={perm}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                    >
                      {meta ? (ar ? meta.ar : meta.en) : perm}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Audit Log */}
      {!loading && auditLogs.length > 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-700">
            <Clock className="w-4 h-4 text-[#0084d6]" />
            <span>{text('سجل عمليات فريق المتجر', 'Staff Activity Audit Log')}</span>
          </div>
          <div className="space-y-1.5">
            {auditLogs.slice(0, 10).map((log) => (
              <div key={log.id} className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 border-b border-slate-100 pb-1.5 last:border-0">
                <span className="font-black text-[#071B33]">{log.action}</span>
                <span className="font-mono text-slate-500">{log.staff_id}</span>
                <span dir="ltr" className="ms-auto font-mono text-[10px] text-slate-400">
                  {log.created_at}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
