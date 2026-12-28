import React from 'react';
import { RefreshCw } from 'lucide-react';

const TONE_MAP = {
  emerald: {
    iconWrap: 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]',
    value: 'text-[#0F1F16]',
  },
  lime: {
    iconWrap: 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]',
    value: 'text-[#15803D]',
  },
  cyan: {
    iconWrap: 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]',
    value: 'text-[#0F1F16]',
  },
  amber: {
    iconWrap: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
    value: 'text-[#B45309]',
  },
  rose: {
    iconWrap: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]',
    value: 'text-[#DC2626]',
  },
  indigo: {
    iconWrap: 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]',
    value: 'text-[#0F1F16]',
  },
  slate: {
    iconWrap: 'bg-[#F1F5F1] text-[#52665A] border-[#E2E8E2]',
    value: 'text-[#0F1F16]',
  },
};

export function KpiCard({ label, value, hint, icon: Icon, tone = 'emerald', className = '' }) {
  const styles = TONE_MAP[tone] || TONE_MAP.emerald;
  return (
    <article
      className={`cw-card cw-card-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2 min-w-0 ${className}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <span className="text-xs font-semibold text-[#52665A] leading-snug">{label}</span>
        {Icon && (
          <span
            className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${styles.iconWrap}`}
            aria-hidden="true"
          >
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div className={`font-numeric text-lg xl:text-xl font-bold leading-tight tabular-nums whitespace-nowrap overflow-hidden text-ellipsis ${styles.value}`}>
        {value}
      </div>
      {hint && <div className="text-[11px] text-[#73857A] leading-snug">{hint}</div>}
    </article>
  );
}

export function StatusPill({ children, tone = 'emerald', className = '' }) {
  const badge =
    tone === 'rose'
      ? 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]'
      : tone === 'amber'
      ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
      : tone === 'cyan' || tone === 'info'
      ? 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]'
      : 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge} ${className}`}
    >
      {children}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="space-y-1 min-w-0 flex-1">
        {eyebrow && (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" aria-hidden="true" />
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#0F1F16] leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[#52665A] max-w-2xl leading-relaxed">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="bg-[#F6F8F6] rounded-2xl p-8 text-center flex flex-col items-center justify-center gap-2 border border-dashed border-[#CDD8CD]">
      {Icon && (
        <div
          className="w-11 h-11 rounded-full bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center"
          aria-hidden="true"
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
      <div className="text-sm font-bold text-[#0F1F16]">{title}</div>
      {description && <p className="text-xs text-[#52665A] max-w-sm leading-relaxed">{description}</p>}
    </div>
  );
}

export function RefreshButton({ loading = false, onClick, label = 'Refresh' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="focus-ring inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#F1F5F1] border border-[#E2E8E2] text-xs font-semibold text-[#0F1F16] shadow-xs transition disabled:opacity-60"
      aria-label={label}
    >
      <RefreshCw className={`w-3.5 h-3.5 text-[#15803D] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
      <span>{loading ? 'Refreshing...' : label}</span>
    </button>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`cw-skeleton ${className}`} aria-hidden="true" />;
}

export function KpiRowSkeleton({ count = 4 }) {
  const cols =
    count === 5
      ? 'xl:grid-cols-5'
      : count === 3
      ? 'xl:grid-cols-3'
      : count === 2
      ? 'xl:grid-cols-2'
      : 'xl:grid-cols-4';
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${cols} gap-4`} aria-label="Loading metrics">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="cw-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-3 w-36" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard data">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 cw-card rounded-2xl p-6 space-y-3">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex gap-2 pt-2">
            <Skeleton className="h-7 w-32 rounded-full" />
            <Skeleton className="h-7 w-24 rounded-full" />
          </div>
        </div>
        <div className="lg:col-span-4 cw-card rounded-2xl p-5 space-y-3">
          <Skeleton className="h-3.5 w-32" />
          <div className="grid grid-cols-3 gap-2">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
      </div>

      <KpiRowSkeleton count={4} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 cw-card rounded-2xl p-5 space-y-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-9 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <div className="lg:col-span-7 cw-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-8 w-2/3" />
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Skeleton className="h-16 rounded-xl" />
                <Skeleton className="h-16 rounded-xl" />
              </div>
            </div>
            <Skeleton className="h-32 w-32 rounded-full shrink-0" />
          </div>
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2.5" role="status" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid grid-cols-12 gap-3 items-center py-2">
          <Skeleton className="h-4 col-span-2" />
          <Skeleton className="h-4 col-span-2" />
          <Skeleton className="h-4 col-span-3" />
          <Skeleton className="h-4 col-span-2" />
          <Skeleton className="h-4 col-span-3" />
        </div>
      ))}
    </div>
  );
}
