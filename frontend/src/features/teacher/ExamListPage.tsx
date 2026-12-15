import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '@/api/client';
import type { Exam } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { Empty, PageHeader, Spinner } from '@/components/ui/misc';
import { formatVN } from '@/lib/format';

export function ExamListPage() {
  const [archived, setArchived] = useState(false);
  const [creating, setCreating] = useState(false);
  const exams = useQuery({ queryKey: ['exams', archived], queryFn: () => api<Exam[]>(`/exams?archived=${archived}`), refetchInterval: 15_000 });
  return (
    <div>
      <PageHeader title="Đề thi của tôi">
        <Select aria-label="Hiển thị" className="w-40" value={String(archived)} onChange={(e) => setArchived(e.target.value === 'true')}>
          <option value="false">Đang dùng</option>
          <option value="true">Đã lưu trữ</option>
        </Select>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Tạo đề
        </Button>
      </PageHeader>
      {exams.isLoading ? (
        <Spinner />
      ) : !exams.data?.length ? (
        <Empty>{archived ? 'Chưa có đề nào được lưu trữ' : 'Chưa có đề nào. Bấm "Tạo đề" để bắt đầu.'}</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {exams.data.map((e) => (
            <Link key={e.id} to={`/teacher/exams/${e.id}`}>
              <Card className="h-full p-4 transition hover:border-blue-300 hover:shadow">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{e.title}</h2>
                  <StatusBadge status={e.status} />
                </div>
                <p className="text-sm text-slate-600">
                  {e.type === 'EXAM' ? 'Bài thi' : 'Bài kiểm tra'} · {e.durationMinutes} phút · {e._count?.questions ?? 0} câu · {e._count?.attempts ?? 0} lượt làm
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {e.code ? `Mã: ${e.code} · ` : ''}
                  {e.openAt ? `Mở ${formatVN(e.openAt)}` : ''} {e.closeAt ? `· Đóng ${formatVN(e.closeAt)}` : ''}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
      <CreateExamDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function CreateExamDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'QUIZ' | 'EXAM'>('QUIZ');
  const [duration, setDuration] = useState(45);
  const [error, setError] = useState('');
  const create = useMutation({
    mutationFn: () => {
      // an EXAM needs open/close times: start with tomorrow 7:30 → 9:30 (Vietnam time), editable afterwards
      const base = new Date(Date.now() + 24 * 3600_000).toISOString().slice(0, 10);
      const extra = type === 'EXAM' ? { openAt: `${base}T00:30:00.000Z`, closeAt: `${base}T02:30:00.000Z` } : {};
      return api<Exam>('/exams', { method: 'POST', body: { title, type, durationMinutes: duration, ...extra } });
    },
    onSuccess: (e) => nav(`/teacher/exams/${e.id}`),
    onError: (e) => setError(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    create.mutate();
  };
  return (
    <Dialog open={open} onClose={onClose} title="Tạo đề mới">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Tiêu đề"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} /></Field>
        <Field label="Loại" hint={type === 'EXAM' ? 'Bài thi: 1 lượt làm, có giờ mở/đóng, mặc định bật chống gian lận' : 'Bài kiểm tra: có thể cho làm nhiều lần'}>
          <Select value={type} onChange={(e) => setType(e.target.value as 'QUIZ' | 'EXAM')}>
            <option value="QUIZ">Bài kiểm tra</option>
            <option value="EXAM">Bài thi</option>
          </Select>
        </Field>
        <Field label="Thời lượng (phút)"><Input type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(Number(e.target.value))} required /></Field>
        <Button type="submit" loading={create.isPending}>Tạo đề</Button>
      </form>
    </Dialog>
  );
}
