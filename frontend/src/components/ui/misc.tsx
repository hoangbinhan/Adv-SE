import { Inbox, Loader2, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const Spinner = ({ label = 'Đang tải…' }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
    <Loader2 className="h-4 w-4 animate-spin text-indigo-600" /> {label}
  </div>
);

export const Empty = ({ children, icon: Icon = Inbox, title, action }: { children?: ReactNode; icon?: LucideIcon; title?: string; action?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center">
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
      <Icon className="h-6 w-6" />
    </span>
    {title && <p className="font-semibold text-slate-800">{title}</p>}
    {children && <div className="max-w-sm text-sm text-slate-500">{children}</div>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export const PageHeader = ({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);

/** Number with an icon, for result and dashboard summaries. */
export const StatCard = ({ icon: Icon, label, value, hint, tone = 'indigo' }: { icon: LucideIcon; label: string; value: ReactNode; hint?: ReactNode; tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' }) => {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    sky: 'bg-sky-50 text-sky-600',
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.03]">
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', tones[tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-bold tracking-tight text-slate-900">{value}</p>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
};

/** Initials of a full name: "Nguyễn Văn An" -> "VA". */
export function initials(name?: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts.length > 1 ? parts[parts.length - 2][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase();
}

export const Avatar = ({ name, className }: { name?: string | null; className?: string }) => (
  <span aria-hidden className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-semibold text-white', className)}>
    {initials(name)}
  </span>
);
