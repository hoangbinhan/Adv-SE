import type { HTMLAttributes } from 'react';
import { EXAM_STATUS, LEVEL_STYLE } from '@/lib/format';
import { cn } from '@/lib/utils';

export const Badge = ({ className, ...p }: HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn('inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-slate-700 ring-1 ring-slate-900/5 ring-inset', className)}
    {...p}
  />
);

export function StatusBadge({ status }: { status: string }) {
  const s = EXAM_STATUS[status] ?? { label: status, className: '' };
  return (
    <Badge className={s.className}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} aria-hidden />
      {s.label}
    </Badge>
  );
}

/** Cognitive level shown by name, one colour per level (never the raw code). */
export function LevelBadge({ levelId, name }: { levelId?: string | null; name?: string | null }) {
  if (!levelId && !name) return null;
  const s = (levelId && LEVEL_STYLE[levelId]) || { label: name ?? levelId ?? '', className: 'bg-slate-100 text-slate-700' };
  return <Badge className={s.className}>{name || s.label}</Badge>;
}
