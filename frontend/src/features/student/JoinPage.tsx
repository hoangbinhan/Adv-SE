import { useMutation } from '@tanstack/react-query';
import { Clock, FileText } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '@/api/client';
import type { JoinInfo } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatVN } from '@/lib/format';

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
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <Card>
        <CardHeader><CardTitle>Vào thi</CardTitle></CardHeader>
        <CardContent>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setError('');
              lookup.mutate(code.trim().toUpperCase());
            }}
          >
            <Input
              aria-label="Mã đề"
              placeholder="Nhập mã 6 ký tự"
              maxLength={6}
              autoCapitalize="characters"
              autoComplete="off"
              className="font-mono text-lg uppercase tracking-widest"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
            />
            <Button type="submit" disabled={code.length !== 6} loading={lookup.isPending}>Tìm đề</Button>
          </form>
          {error && <Alert kind="error" className="mt-3">{error}</Alert>}
        </CardContent>
      </Card>
      {info && (
        <Card>
          <CardHeader>
            <CardTitle>{info.title}</CardTitle>
            <p className="text-sm text-slate-500">{info.type === 'EXAM' ? 'Bài thi' : 'Bài kiểm tra'} · mã {info.code}</p>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <p className="flex items-center gap-2"><FileText className="h-4 w-4" /> {info.questionCount} câu</p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4" /> {info.effectiveMinutes} phút
              {info.late && <span className="text-amber-700">(vào muộn, chỉ còn {info.effectiveMinutes} trên {info.durationMinutes} phút)</span>}
            </p>
            {info.closeAt && <p>Đóng lúc {formatVN(info.closeAt)}</p>}
            <p>Còn {info.attemptsLeft}/{info.maxAttempts} lượt làm</p>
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
