import { useMutation } from '@tanstack/react-query';
import { CalendarClock, Clock, FileText, KeyRound, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '@/api/client';
import type { JoinInfo } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EXAM_TYPE_LABEL, formatVN } from '@/lib/format';

export function JoinPage() {
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [info, setInfo] = useState<JoinInfo | null>(null);
  const [error, setError] = useState('');
  const lookup = useMutation({
    mutationFn: (c: string) => api<JoinInfo>(`/join/${encodeURIComponent(c)}`),
    onSuccess: setInfo,
    onError: (e) => { setInfo(null); setError(errorMessage(e)); },
  });
  const start = useMutation({
    mutationFn: () => api<{ attemptId: string }>(`/join/${info!.code}/start`, { method: 'POST' }),
    onSuccess: (r) => nav(`/attempts/${r.attemptId}`),
    onError: (e) => setError(errorMessage(e)),
  });
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5">
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25">
          <KeyRound className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Vào làm bài</h1>
        <p className="mt-1 text-sm text-slate-500">Nhập mã 6 ký tự giáo viên gửi cho bạn.</p>
      </div>
      <Card>
        <CardContent>
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              lookup.mutate(code.trim().toUpperCase());
            }}
          >
            <Input
              aria-label="Mã đề"
              placeholder="VD: A1B2C3"
              maxLength={6}
              autoCapitalize="characters"
              autoComplete="off"
              className="h-12 text-center font-mono text-xl font-semibold tracking-[0.4em] uppercase sm:text-left"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
            />
            <Button type="submit" size="lg" className="shrink-0" disabled={code.length !== 6} loading={lookup.isPending}>Tìm đề</Button>
          </form>
          {error && <Alert kind="error" className="mt-3">{error}</Alert>}
        </CardContent>
      </Card>
      {info && (
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-4 text-white">
            <p className="text-xs font-medium tracking-wide text-indigo-100 uppercase">{EXAM_TYPE_LABEL[info.type]} · mã {info.code}</p>
            <h2 className="mt-1 text-lg font-semibold">{info.title}</h2>
          </div>
          <CardContent className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs text-slate-500"><FileText className="h-3.5 w-3.5" /> Số câu</p>
                <p className="mt-0.5 text-lg font-semibold">{info.questionCount}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs text-slate-500"><Clock className="h-3.5 w-3.5" /> Thời gian</p>
                <p className="mt-0.5 text-lg font-semibold">{info.effectiveMinutes} phút</p>
              </div>
            </div>
            {info.late && <Alert kind="warning">Bạn vào muộn, chỉ còn {info.effectiveMinutes} trên {info.durationMinutes} phút.</Alert>}
            <ul className="flex flex-col gap-1.5 text-slate-600">
              {info.closeAt && <li className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-slate-400" /> Đóng lúc {formatVN(info.closeAt)}</li>}
              <li className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-slate-400" /> {info.attemptsLeft === null || info.maxAttempts === null ? 'Không giới hạn số lần làm' : `Còn ${info.attemptsLeft}/${info.maxAttempts} lượt làm`}</li>
            </ul>
            {info.antiCheat && (
              <Alert kind="warning">
                <span>Bài có theo dõi: rời khỏi màn hình làm bài quá 3 lần có thể bị nộp bài tự động. Sao chép bị chặn.</span>
              </Alert>
            )}
            <Button size="lg" loading={start.isPending} onClick={() => start.mutate()}>
              {info.resume ? 'Làm tiếp' : 'Bắt đầu làm bài'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
