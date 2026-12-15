import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const styles = {
  error: ['border-red-200 bg-red-50 text-red-800', AlertCircle],
  success: ['border-green-200 bg-green-50 text-green-800', CheckCircle2],
  info: ['border-blue-200 bg-blue-50 text-blue-800', Info],
  warning: ['border-amber-200 bg-amber-50 text-amber-900', AlertCircle],
} as const;

export function Alert({ kind = 'info', children, className }: { kind?: keyof typeof styles; children: ReactNode; className?: string }) {
  const [cls, Icon] = styles[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={cn('flex gap-2 rounded-md border p-3 text-sm', cls, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
