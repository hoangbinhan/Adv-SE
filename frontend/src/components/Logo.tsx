import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl shadow-sm', light ? 'bg-white/15 text-white ring-1 ring-white/25' : 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white')}>
        <GraduationCap className="h-5 w-5" />
      </span>
      <span className={cn('leading-tight', light ? 'text-white' : 'text-slate-900')}>
        <span className="block text-[15px] font-bold tracking-tight">Thi trực tuyến</span>
        <span className={cn('block text-[11px] font-medium', light ? 'text-indigo-100' : 'text-slate-500')}>Kiểm tra và đánh giá</span>
      </span>
    </span>
  );
}
