import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { api } from '@/api/client';
import { curriculumLookup, useCurriculum } from '@/api/hooks';
import type { Question } from '@/api/types';
import { Badge, LevelBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Empty, Spinner } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

export interface Filters {
  q: string;
  topicId: string;
  lessonId: string;
  levelId: string;
  scope: 'all' | 'mine' | 'shared';
}
export const emptyFilters: Filters = { q: '', topicId: '', lessonId: '', levelId: '', scope: 'all' };

interface Page {
  total: number;
  page: number;
  pageSize: number;
  items: Question[];
}

export function useQuestions(f: Filters, page: number) {
  const params = new URLSearchParams({ page: String(page) });
  for (const [k, v] of Object.entries(f)) if (v) params.set(k, v);
  return useQuery({ queryKey: ['questions', f, page], queryFn: () => api<Page>(`/questions?${params}`), placeholderData: (p) => p });
}

/** Curriculum tree on the left (a select on mobile) plus filters. */
export function FilterBar({ f, setF }: { f: Filters; setF: (f: Filters) => void }) {
  const { data: cur } = useCurriculum();
  const topics = cur?.subjects.flatMap((s) => s.topics) ?? [];
  const lessons = topics.find((t) => t.id === f.topicId)?.lessons ?? [];
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
      <Input className="lg:col-span-2" placeholder="Tìm theo nội dung câu hỏi" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <Select aria-label="Chương" value={f.topicId} onChange={(e) => setF({ ...f, topicId: e.target.value, lessonId: '' })}>
        <option value="">Mọi chương</option>
        {topics.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name} ({t.questionCount})
          </option>
        ))}
      </Select>
      <Select aria-label="Bài" value={f.lessonId} disabled={!lessons.length} onChange={(e) => setF({ ...f, lessonId: e.target.value })}>
        <option value="">Mọi bài</option>
        {lessons.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name} ({l.questionCount})
          </option>
        ))}
      </Select>
      <div className="grid grid-cols-2 gap-2 lg:col-span-2">
        <Select aria-label="Mức độ" value={f.levelId} onChange={(e) => setF({ ...f, levelId: e.target.value })}>
          <option value="">Mọi mức độ</option>
          {cur?.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
        <Select aria-label="Nguồn" value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value as Filters['scope'] })}>
          <option value="all">Tất cả</option>
          <option value="mine">Của tôi</option>
          <option value="shared">Ngân hàng chung</option>
        </Select>
      </div>
    </div>
  );
}

export function QuestionCard({ q, actions, selected, onToggle, showAnswer = true }: { q: Question; actions?: ReactNode; selected?: boolean; onToggle?: () => void; showAnswer?: boolean }) {
  const { data: cur } = useCurriculum();
  const lk = curriculumLookup(cur);
  return (
    <div className={cn('rounded-xl border bg-white p-4 transition-shadow hover:shadow-sm', selected ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200/80')}>
      <div className="flex gap-3">
        {onToggle && <input type="checkbox" aria-label="Chọn câu" className="mt-1 h-5 w-5 shrink-0 accent-indigo-700" checked={!!selected} onChange={onToggle} />}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap gap-1">
            <Badge>{q.type === 'TRUE_FALSE' ? 'Đúng/Sai' : 'Một đáp án'}</Badge>
            <LevelBadge levelId={q.levelId} name={q.levelId ? lk.levels.get(q.levelId) : null} />
            {q.topicId && <Badge className="max-w-full truncate">{lk.topics.get(q.topicId) ?? q.topicId}</Badge>}
            <Badge className={q.ownerId ? 'bg-amber-50 text-amber-800' : 'bg-slate-50 text-slate-500'}>{q.ownerId ? 'Của tôi' : 'Ngân hàng chung'}</Badge>
          </div>
          <p className="text-sm font-medium whitespace-pre-wrap">{q.content}</p>
          <ul className="mt-2 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {q.options.map((o) => (
              <li key={o.id} className={cn('rounded-lg px-3 py-1.5', showAnswer && o.isCorrect ? 'bg-emerald-50 font-medium text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-50 text-slate-700')}>
                <span className="font-semibold">{o.code && o.code.length === 1 && 'ABCD'.includes(o.code) ? `${o.code}. ` : ''}</span>
                {o.content}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {actions && <div className="mt-2 flex flex-wrap justify-end gap-1">{actions}</div>}
    </div>
  );
}

export function Pager({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between gap-2 py-3 text-sm text-slate-600">
      <span>{total} câu</span>
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span>
          Trang {page}/{pages}
        </span>
        <Button size="icon" variant="outline" aria-label="Trang sau" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function QuestionList({ f, page, setPage, render }: { f: Filters; page: number; setPage: (p: number) => void; render: (q: Question) => ReactNode }) {
  const res = useQuestions(f, page);
  if (res.isLoading) return <Spinner />;
  if (!res.data?.items.length) return <Empty icon={SearchX} title="Không có câu hỏi phù hợp">Thử bỏ bớt bộ lọc hoặc tìm bằng từ khác.</Empty>;
  return (
    <div>
      <div className="flex flex-col gap-2">{res.data.items.map(render)}</div>
      <Pager page={res.data.page} total={res.data.total} pageSize={res.data.pageSize} onPage={setPage} />
    </div>
  );
}

export function useFilters() {
  const [f, setFRaw] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const setF = (next: Filters) => {
    setFRaw(next);
    setPage(1);
  };
  return { f, setF, page, setPage };
}
