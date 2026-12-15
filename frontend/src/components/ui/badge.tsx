import type { HTMLAttributes } from 'react';
import { EXAM_STATUS } from '@/lib/format';
import { cn } from '@/lib/utils';

export const Badge = ({ className, ...p }: HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn('inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700', className)} {...p} />
);

export function StatusBadge({ status }: { status: string }) {
  const s = EXAM_STATUS[status] ?? { label: status, className: '' };
  return <Badge className={s.className}>{s.label}</Badge>;
}
