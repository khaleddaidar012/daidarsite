'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Lock,
  RotateCcw,
} from 'lucide-react';
import {
  FilterPills,
  PageSectionHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/DaidarPrimitives';
import {
  ALL_MERCHANT_ACADEMY_LESSONS,
  MERCHANT_ACADEMY_TRACKS,
  type MerchantAcademyLesson,
} from '../../../shared/merchant-academy-catalog';
import type { HubAuthStatus } from '@/components/providers/HubAuthProvider';

interface LessonProgress {
  status: 'in_progress' | 'completed';
  notes: string;
  updated_at: number;
  completed_at: number | null;
}

interface HubAcademyWorkspaceProps {
  locale: 'ar' | 'en';
  authStatus: HubAuthStatus;
  loginHref: string;
}

export function HubAcademyWorkspace({
  locale,
  authStatus,
  loginHref,
}: HubAcademyWorkspaceProps) {
  const ar = locale === 'ar';
  const text = useCallback((a: string, e: string) => (ar ? a : e), [ar]);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const [activeTrackId, setActiveTrackId] = useState<string>('all');
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgress>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const loadProgress = useCallback(async () => {
    try {
      const res = await fetch('/api/academy/tracks', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.tracks)) {
        const next: Record<string, LessonProgress> = {};
        for (const t of data.tracks) {
          for (const l of t.lessons || []) {
            if (l.progress) next[l.id] = l.progress;
          }
        }
        setProgressMap(next);
      }
    } catch {
      // Static curriculum always remains accessible even offline/unauthenticated
    }
  }, []);

  useEffect(() => {
    if (authStatus === 'authenticated') {
      void loadProgress();
    }
  }, [authStatus, loadProgress]);

  const completedCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.status === 'completed').length,
    [progressMap]
  );
  const totalLessons = ALL_MERCHANT_ACADEMY_LESSONS.length;
  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const nextLesson: MerchantAcademyLesson | null = useMemo(
    () => ALL_MERCHANT_ACADEMY_LESSONS.find((l) => progressMap[l.id]?.status !== 'completed') || null,
    [progressMap]
  );

  const visibleTracks = useMemo(
    () =>
      activeTrackId === 'all'
        ? MERCHANT_ACADEMY_TRACKS
        : MERCHANT_ACADEMY_TRACKS.filter((t) => t.id === activeTrackId),
    [activeTrackId]
  );

  const toggleLesson = async (lessonId: string) => {
    if (authStatus !== 'authenticated') return;
    setBusyId(lessonId);
    setNotice('');
    const alreadyDone = progressMap[lessonId]?.status === 'completed';
    try {
      if (alreadyDone) {
        const res = await fetch(`/api/academy/progress/${encodeURIComponent(lessonId)}`, { method: 'DELETE' });
        if (res.ok) {
          setProgressMap((prev) => {
            const copy = { ...prev };
            delete copy[lessonId];
            return copy;
          });
          setNotice(text('تمت إعادة تعيين حالة الدرس.', 'Lesson progress reset.'));
        }
      } else {
        const res = await fetch('/api/academy/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lesson_id: lessonId, status: 'completed' }),
        });
        if (res.ok) {
          setProgressMap((prev) => ({
            ...prev,
            [lessonId]: { status: 'completed', notes: '', updated_at: Date.now(), completed_at: Date.now() },
          }));
          setNotice(text('تم حفظ إتمام الدرس على حسابك لمزامنته بين جميع أجهزتك.', 'Lesson completed & synced to your account across devices.'));
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageSectionHeader
        title={text('أكاديمية التجار وأصحاب الأنشطة (D Academy)', 'Merchant & Business Academy (D Academy)')}
        subtitle={text(
          'أدلة عملية قصيرة لإطلاق متجرك، إدارة منتجاتك وطلباتك، وقراءة تحليلاتك — منفصلة بالكامل عن برامج عمولات الشركاء.',
          'Practical bite-sized guides to launch your store, manage orders, and read analytics — strictly separate from Partner commissions.'
        )}
        action={
          authStatus === 'unauthenticated' ? (
            <Link
              href={loginHref}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525]"
            >
              <Lock className="w-4 h-4" />
              <span>{text('سجّل الدخول لحفظ التقدم', 'Sign In to Save Progress')}</span>
            </Link>
          ) : nextLesson ? (
            <a
              href={`#lesson-${nextLesson.id}`}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-4 text-xs sm:text-sm font-bold text-[#081525]"
            >
              <span>{text('أكمل من حيث توقفت', 'Resume Learning')}</span>
              <Arrow className="w-4 h-4" />
            </a>
          ) : undefined
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={text('المسارات التعليمية', 'Learning Tracks')} value={String(MERCHANT_ACADEMY_TRACKS.length)} icon={GraduationCap} tone="info" />
        <StatCard label={text('إجمالي الدروس العملية', 'Practical Lessons')} value={String(totalLessons)} icon={BookOpen} tone="neutral" />
        <StatCard
          label={text('الدروس المكتملة', 'Completed')}
          value={authStatus === 'authenticated' ? `${completedCount} / ${totalLessons}` : '—'}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label={text('نسبة الإنجاز', 'Completion')}
          value={authStatus === 'authenticated' ? `${pct}%` : text('متاح للزوار', 'Open Access')}
          icon={Award}
          tone="info"
        />
      </div>

      {/* Progress Bar when authenticated */}
      {authStatus === 'authenticated' && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#081525] dark:text-white">
            <span>{text('تقدمك التعليمي المحفوظ بين أجهزتك', 'Your Cross-Device Learning Progress')}</span>
            <span dir="ltr" className="font-mono text-[#066C7F] dark:text-[#4DD8E8]">{pct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#081525] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#08BCD4] to-[#4DD8E8] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {text(
              'ملاحظة: إتمام الدروس التعليمية للتدريب العملي فقط ولا يمنح رتبًا مالية أو اشتراكات مدفوعة تلقائيًا.',
              'Note: Completing lessons is for practical onboarding only and does not automatically grant financial tiers or paid entitlements.'
            )}
          </p>
        </div>
      )}

      <FilterPills
        activeId={activeTrackId}
        onChange={setActiveTrackId}
        options={[
          { id: 'all', label: text('جميع المسارات', 'All Tracks'), count: totalLessons },
          ...MERCHANT_ACADEMY_TRACKS.map((t) => ({
            id: t.id,
            label: ar ? t.titleAr : t.titleEn,
            count: t.lessons.length,
          })),
        ]}
      />

      {notice && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Tracks & Lessons */}
      <div className="space-y-6">
        {visibleTracks.map((track) => (
          <section
            key={track.id}
            className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#1E3A5F]">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#081525] dark:text-white">
                  {ar ? track.titleAr : track.titleEn}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {ar ? track.descAr : track.descEn}
                </p>
              </div>
              <StatusBadge tone="info" label={ar ? track.levelAr : track.levelEn} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {track.lessons.map((lesson) => {
                const done = progressMap[lesson.id]?.status === 'completed';
                return (
                  <article
                    id={`lesson-${lesson.id}`}
                    key={lesson.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                      done
                        ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{lesson.durationMinutes} {text('دقائق', 'min')}</span>
                        </span>
                        {done && (
                          <StatusBadge tone="success" withDot label={text('مكتمل', 'Completed')} />
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[#081525] dark:text-white leading-snug">
                        {ar ? lesson.titleAr : lesson.titleEn}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ar ? lesson.summaryAr : lesson.summaryEn}
                      </p>
                      <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                        {(ar ? lesson.stepsAr : lesson.stepsEn).map((step, idx) => (
                          <li key={idx} className="leading-relaxed">{step}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200/70 dark:border-[#1E3A5F]">
                      <a
                        href={lesson.actionRoute(locale)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525] px-3 text-xs font-bold hover:opacity-90"
                      >
                        <span>{ar ? lesson.actionLabelAr : lesson.actionLabelEn}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      {authStatus === 'authenticated' && (
                        <button
                          type="button"
                          disabled={busyId === lesson.id}
                          onClick={() => void toggleLesson(lesson.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer ${
                            done
                              ? 'border-slate-300 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] text-slate-600 dark:text-slate-300'
                              : 'border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0D1E33] text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {done ? <RotateCcw className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>{done ? text('إعادة تعيين', 'Reset') : text('تم التنفيذ', 'Mark Done')}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
