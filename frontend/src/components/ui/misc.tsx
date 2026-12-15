import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

export const Spinner = ({ label = 'Đang tải…' }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
    <Loader2 className="h-4 w-4 animate-spin" /> {label}
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{children}</div>
);

export const PageHeader = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <h1 className="text-xl font-semibold">{title}</h1>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
);
