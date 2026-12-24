import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { api } from '../services/api';
import type {
  BookingAppointment,
  BookingAuditLog,
  BookingService,
  BookingStatus,
} from '../types';

interface Props {
  storeId: string;
  currency: string;
  isArabic: boolean;
  onToast?: (msg: string) => void;
}

const STATUS_META: Record<BookingStatus, { ar: string; en: string; badge: string }> = {
  pending: { ar: 'بانتظار التأكيد', en: 'Pending', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { ar: 'مؤكد', en: 'Confirmed', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  attended: { ar: 'تم الحضور', en: 'Attended', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  no_show: { ar: 'لم يحضر', en: 'No-show', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  cancelled: { ar: 'ملغي', en: 'Cancelled', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const ALL_STATUSES: BookingStatus[] = ['pending', 'confirmed', 'attended', 'no_show', 'cancelled'];

export const BookingManagementView: React.FC<Props> = ({ storeId, currency, isArabic: ar, onToast }) => {
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);

  const [subTab, setSubTab] = useState<'appointments' | 'services'>('appointments');
  const [services, setServices] = useState<BookingService[]>([]);
  const [appointments, setAppointments] = useState<BookingAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Create Service form
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [svcTitle, setSvcTitle] = useState('');
  const [svcDuration, setSvcDuration] = useState('30');
  const [svcBuffer, setSvcBuffer] = useState('15');
  const [svcPrice, setSvcPrice] = useState('0');
  const [svcStaff, setSvcStaff] = useState('');
  const [svcBranch, setSvcBranch] = useState('');
  const [savingService, setSavingService] = useState(false);

  // Reschedule & Logs
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rescheduleDrafts, setRescheduleDrafts] = useState<Record<string, { date: string; start_time: string }>>({});
  const [expandedLogsId, setExpandedLogsId] = useState<string | null>(null);
  const [logsByAppt, setLogsByAppt] = useState<Record<string, BookingAuditLog[]>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [svcData, appts] = await Promise.all([
        api.getBookingServices(storeId),
        api.getBookingAppointments(storeId),
      ]);
      setServices(svcData.services);
      setAppointments(appts);
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر تحميل بيانات الحجوزات', 'Could not load D Booking data'));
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

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!svcTitle.trim()) {
      setError(text('أدخل اسم الخدمة القابلة للحجز.', 'Enter service title.'));
      return;
    }
    setSavingService(true);
    try {
      await api.createBookingService(storeId, {
        title: svcTitle.trim(),
        duration_minutes: Number(svcDuration) || 30,
        buffer_minutes: Number(svcBuffer) || 0,
        price: Math.max(0, Number(svcPrice) || 0),
        staff_name: svcStaff.trim() || undefined,
        branch_name: svcBranch.trim() || undefined,
        timezone: 'Africa/Cairo',
      });
      setSvcTitle('');
      setSvcPrice('0');
      setShowServiceForm(false);
      notify(text('تمت إضافة خدمة الحجز بنجاح.', 'Booking service created.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر إنشاء الخدمة', 'Failed to create service'));
    } finally {
      setSavingService(false);
    }
  }

  async function handleStatusChange(apptId: string, status: BookingStatus) {
    setBusyId(apptId);
    setError('');
    try {
      await api.updateBookingAppointment(storeId, apptId, { status });
      notify(
        status === 'cancelled'
          ? text('تم إلغاء الحجز وتحرير الموعد وإيقاف التذكير.', 'Booking cancelled, slot released & reminder stopped.')
          : text('تم تحديث حالة الحجز بنجاح.', 'Appointment status updated.')
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('تعذر تحديث الحجز', 'Could not update appointment'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleReschedule(appt: BookingAppointment) {
    const draft = rescheduleDrafts[appt.id];
    if (!draft?.date || !draft?.start_time) {
      setError(text('اختر التاريخ والوقت الجديد أولًا.', 'Select new date and time first.'));
      return;
    }
    setBusyId(appt.id);
    setError('');
    try {
      await api.updateBookingAppointment(storeId, appt.id, {
        date: draft.date,
        start_time: draft.start_time,
      });
      setRescheduleDrafts((prev) => {
        const next = { ...prev };
        delete next[appt.id];
        return next;
      });
      notify(text('تمت إعادة جدولة الموعد ذريًا وتحديث التذكير.', 'Appointment atomically rescheduled.'));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : text('الموعد الجديد محجوز — بقي الموعد الأصلي كما هو.', 'Slot conflict — original slot preserved.'));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleLogs(apptId: string) {
    if (expandedLogsId === apptId) {
      setExpandedLogsId(null);
      return;
    }
    setExpandedLogsId(apptId);
    try {
      const logs = await api.getBookingAppointmentLogs(storeId, apptId);
      setLogsByAppt((prev) => ({ ...prev, [apptId]: logs }));
    } catch {
      // ignore
    }
  }

  return (
    <section className="space-y-5 font-cairo">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-[11px] font-black text-sky-800 mb-2">
              <Clock className="w-3.5 h-3.5" />
              <span>{text('D Booking · نظام الحجوزات والمواعيد', 'D Booking · Services & Appointments')}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#071B33]">
              {text('إدارة الخدمات والأوقات المتاحة والحجوزات', 'Manage Services, Availability & Bookings')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {text(
                'قفل ذري يمنع الحجز المزدوج والتداخل الجزئي بتوقيت القاهرة، مع إعادة جدولة آمنة دون اشتراط دفع مسبق.',
                'Atomic overlap-free slot locking in Cairo time, safe rescheduling, and zero mandatory upfront payment.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2 text-xs font-black text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{text('تحديث', 'Refresh')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('services');
                setShowServiceForm(true);
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#0084d6] hover:bg-[#0070b8] px-4 py-2 text-xs font-black text-white shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{text('خدمة حجز جديدة', 'New service')}</span>
            </button>
          </div>
        </div>

        <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setSubTab('appointments')}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-black cursor-pointer ${
              subTab === 'appointments' ? 'bg-[#071B33] text-white' : 'text-slate-600'
            }`}
          >
            {text(`المواعيد والحجوزات (${appointments.length})`, `Appointments (${appointments.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('services')}
            className={`min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-black cursor-pointer ${
              subTab === 'services' ? 'bg-[#071B33] text-white' : 'text-slate-600'
            }`}
          >
            {text(`الخدمات القابلة للحجز (${services.length})`, `Services (${services.length})`)}
          </button>
        </div>
      </div>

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

      {loading && (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#0084d6]" />
          <span className="text-xs font-bold">{text('جارٍ تحميل جدول الحجوزات…', 'Loading bookings…')}</span>
        </div>
      )}

      {/* SERVICES SUB-TAB */}
      {!loading && subTab === 'services' && (
        <div className="space-y-4">
          {showServiceForm && (
            <form onSubmit={(e) => void handleCreateService(e)} className="rounded-3xl border border-sky-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-black text-[#071B33]">
                  {text('إضافة خدمة جديدة للحجز', 'Add Bookable Service')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowServiceForm(false)}
                  className="text-xs font-bold text-slate-500 cursor-pointer"
                >
                  {text('إغلاق', 'Close')}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={svcTitle}
                  onChange={(e) => setSvcTitle(e.target.value)}
                  placeholder={text('اسم الخدمة (مثال: جلسة معاينة / حجز كشف) *', 'Service title *')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
                <select
                  value={svcDuration}
                  onChange={(e) => setSvcDuration(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
                >
                  {[15, 30, 45, 60, 90, 120].map((m) => (
                    <option key={m} value={m}>
                      {text(`المدة: ${m} دقيقة`, `Duration: ${m} min`)}
                    </option>
                  ))}
                </select>
                <select
                  value={svcBuffer}
                  onChange={(e) => setSvcBuffer(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
                >
                  {[0, 15, 30].map((m) => (
                    <option key={m} value={m}>
                      {text(`فاصل راحة: ${m} دقيقة`, `Buffer: ${m} min`)}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  value={svcPrice}
                  onChange={(e) => setSvcPrice(e.target.value)}
                  placeholder={text(`السعر الاختياري (${currency})`, `Optional price (${currency})`)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
                <input
                  type="text"
                  value={svcStaff}
                  onChange={(e) => setSvcStaff(e.target.value)}
                  placeholder={text('الموظف المسؤول (اختياري)', 'Staff name (optional)')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
                <input
                  type="text"
                  value={svcBranch}
                  onChange={(e) => setSvcBranch(e.target.value)}
                  placeholder={text('الفرع (اختياري)', 'Branch (optional)')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingService}
                  className="min-h-[42px] rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-50 px-5 py-2 text-xs sm:text-sm font-black text-white cursor-pointer"
                >
                  {savingService ? text('جارٍ الحفظ…', 'Saving…') : text('حفظ الخدمة', 'Save Service')}
                </button>
              </div>
            </form>
          )}

          {services.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <Sparkles className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700">{text('لا توجد خدمات حجز بعد', 'No bookable services yet')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {services.map((s) => (
                <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-black text-[#071B33]">{s.title}</h4>
                    <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-black text-sky-800">
                      {s.duration_minutes} {text('د', 'm')}
                      {s.buffer_minutes > 0 ? ` + ${s.buffer_minutes}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {s.branch_name} · {s.staff_name} · <span dir="ltr" className="font-mono">{s.timezone}</span>
                  </p>
                  {s.price > 0 && (
                    <p className="text-xs font-black text-[#0084d6]">
                      {s.price.toLocaleString()} {currency}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* APPOINTMENTS SUB-TAB */}
      {!loading && subTab === 'appointments' && (
        <div className="space-y-3.5">
          {appointments.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
              <Clock className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700">{text('لا توجد مواعيد محجوزة بعد', 'No appointments yet')}</p>
            </div>
          ) : (
            appointments.map((appt) => {
              const draft = rescheduleDrafts[appt.id] || { date: appt.slot_date, start_time: appt.start_time_local };
              const logs = logsByAppt[appt.id] || [];
              return (
                <div key={appt.id} className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm sm:text-base font-black text-[#071B33]">
                          {appt.customer_name} · {appt.service_title || appt.service_id}
                        </h4>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black ${STATUS_META[appt.status].badge}`}>
                          {ar ? STATUS_META[appt.status].ar : STATUS_META[appt.status].en}
                        </span>
                      </div>
                      <p dir="ltr" className="text-xs font-mono font-bold text-slate-600 mt-1">
                        {appt.slot_date} · {appt.start_time_local} – {appt.end_time_local} ({appt.timezone}) · {appt.customer_phone}
                      </p>
                    </div>

                    <select
                      value={appt.status}
                      disabled={busyId === appt.id}
                      onChange={(e) => void handleStatusChange(appt.id, e.target.value as BookingStatus)}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black text-slate-800"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ar ? STATUS_META[st].ar : STATUS_META[st].en}
                        </option>
                      ))}
                    </select>
                  </div>

                  {appt.status !== 'cancelled' && appt.status !== 'attended' && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-xs font-bold text-slate-600">{text('إعادة جدولة ذرية:', 'Reschedule:')}</span>
                      <input
                        type="date"
                        value={draft.date}
                        onChange={(e) =>
                          setRescheduleDrafts((prev) => ({ ...prev, [appt.id]: { ...draft, date: e.target.value } }))
                        }
                        className="min-h-[36px] rounded-xl border border-slate-200 px-2.5 text-xs"
                      />
                      <input
                        type="time"
                        step="900"
                        value={draft.start_time}
                        onChange={(e) =>
                          setRescheduleDrafts((prev) => ({ ...prev, [appt.id]: { ...draft, start_time: e.target.value } }))
                        }
                        className="min-h-[36px] rounded-xl border border-slate-200 px-2.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busyId === appt.id}
                        onClick={() => void handleReschedule(appt)}
                        className="min-h-[36px] rounded-xl bg-[#071B33] hover:bg-slate-800 px-3.5 text-xs font-black text-white cursor-pointer"
                      >
                        {text('نقل الموعد', 'Move slot')}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleLogs(appt.id)}
                        className="ms-auto text-[11px] font-black text-[#0084d6] hover:underline cursor-pointer"
                      >
                        {expandedLogsId === appt.id ? text('إخفاء السجل', 'Hide log') : text('سجل التغييرات', 'Audit log')}
                      </button>
                    </div>
                  )}

                  {expandedLogsId === appt.id && (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                      {logs.map((l) => (
                        <div key={l.id} className="text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5">
                          <span className="font-black text-[#071B33]">{l.action}</span>
                          {l.note && <span>({l.note})</span>}
                          <span dir="ltr" className="ms-auto font-mono text-[10px] text-slate-400">
                            {l.created_at}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};
