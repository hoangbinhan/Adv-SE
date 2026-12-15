import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const styles = {
  error: ['border-rose-200 bg-rose-50 text-rose-800', AlertCircle],
  success: ['border-emerald-200 bg-emerald-50 text-emerald-800', CheckCircle2],
  info: ['border-indigo-200 bg-indigo-50 text-indigo-800', Info],
  warning: ['border-amber-200 bg-amber-50 text-amber-900', AlertCircle],
} as const;

export function Alert({ kind = 'info', children, className }: { kind?: keyof typeof styles; children: ReactNode; className?: string }) {
  const [cls, Icon] = styles[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={cn('flex gap-2.5 rounded-xl border p-3.5 text-sm', cls, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
