'use client';

import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';

export type BadgeTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'gold';

const BADGE_CLASSES: Record<BadgeTone, string> = {
  success:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
  info:
    'bg-cyan-50 text-[#066C7F] border-cyan-200 dark:bg-[#08BCD4]/15 dark:text-[#4DD8E8] dark:border-[#08BCD4]/30',
  warning:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80',
  danger:
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80',
  neutral:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-[#132945] dark:text-slate-300 dark:border-[#1E3A5F]',
  gold:
    'bg-amber-50 text-amber-900 border-amber-300 dark:bg-[#B8892D]/20 dark:text-amber-200 dark:border-[#B8892D]/40',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-emerald-500',
  info: 'bg-[#08BCD4]',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  neutral: 'bg-slate-400',
  gold: 'bg-[#B8892D]',
};

export function StatusBadge({
  label,
  tone = 'neutral',
  withDot = false,
  className = '',
}: {
  label: string;
  tone?: BadgeTone;
  withDot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 shrink-0 ${BADGE_CLASSES[tone]} ${className}`}
    >
      {withDot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[tone]}`} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'info',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
}) {
  const iconTone: Record<string, string> = {
    success: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
    info: 'bg-cyan-50 text-[#066C7F] dark:bg-[#08BCD4]/15 dark:text-[#4DD8E8]',
    warning: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
    danger: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
    neutral: 'bg-slate-100 text-slate-600 dark:bg-[#132945] dark:text-slate-300',
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-xs">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{label}</p>
        <p className="mt-1 text-2xl font-bold text-[#081525] dark:text-white tracking-tight">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">{hint}</p>}
      </div>
      <span className={`grid h-11 w-11 place-items-center rounded-xl shrink-0 ${iconTone[tone]}`}>
        <Icon className="w-5 h-5" />
      </span>
    </div>
  );
}

export function PageSectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-xl sm:text-2xl font-bold text-[#081525] dark:text-white tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export interface FilterPillOption {
  id: string;
  label: string;
  count?: number;
}

export function FilterPills({
  options,
  activeId,
  onChange,
  label,
}: {
  options: FilterPillOption[];
  activeId: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 me-1">{label}</span>}
      {options.map((opt) => {
        const active = opt.id === activeId;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer ${
              active
                ? 'bg-[#081525] dark:bg-[#08BCD4] text-white dark:text-[#081525] border-[#081525] dark:border-[#08BCD4]'
                : 'bg-white dark:bg-[#0D1E33] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1E3A5F] hover:border-[#08BCD4]'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                  active
                    ? 'bg-white/20 text-white dark:bg-[#081525]/15 dark:text-[#081525]'
                    : 'bg-slate-100 dark:bg-[#132945] text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyStateCard({
  icon: Icon = Inbox,
  title,
  description,
  actions,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xs">
      <div className="flex items-start gap-4 min-w-0">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-50 dark:bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8] shrink-0">
          <Icon className="w-6 h-6" />
        </span>
        <div className="space-y-1 min-w-0">
          <h3 className="text-lg font-bold text-[#081525] dark:text-white">{title}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            {description}
          </p>
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </section>
  );
}

export function ErrorStateCard({
  message,
  onRetry,
  retryLabel,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/40 p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
        <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 text-xs font-bold text-white cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-24 rounded-2xl border border-slate-200/70 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map((n) => (
          <div
            key={n}
            className="h-48 rounded-2xl border border-slate-200/70 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33]"
          />
        ))}
      </div>
    </div>
  );
}
