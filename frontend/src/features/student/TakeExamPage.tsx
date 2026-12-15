import { ChevronLeft, ChevronRight, Flag, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, ApiError, errorMessage, tokenStore } from '@/api/client';
import type { Paper } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/misc';
import { AnswerQueue, type QueueFailure } from '@/lib/answer-queue';
import { formatDuration } from '@/lib/format';
import { ServerClock, useNow } from '@/lib/server-clock';
import { cn } from '@/lib/utils';

type Phase = 'loading' | 'taking' | 'locked' | 'submitting' | 'error';

export function TakeExamPage() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const clock = useMemo(() => new ServerClock(), []);
  const now = useNow(clock);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState<Record<string, string | null>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [index, setIndex] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [online, setOnline] = useState(true);
  const [unsaved, setUnsaved] = useState(0);
  const [notice, setNotice] = useState('');
  const [blur, setBlur] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const queue = useRef<AnswerQueue | null>(null);
  const finished = useRef(false);

  const goResult = useCallback(
    (msg?: string) => {
      if (finished.current) return;
      finished.current = true;
      queue.current?.stop();
      nav(`/me/attempts/${id}`, { replace: true, state: msg ? { notice: msg } : undefined });
    },
    [id, nav],
  );

  const onFailure = useCallback(
    (f: QueueFailure) => {
      if (f === 'DEVICE_LOCKED') setPhase('locked');
      else if (f === 'ATTEMPT_CLOSED') goResult('Bài đã được nộp.');
      else setNotice('Đã quá hạn nộp, câu trả lời vừa chọn không được ghi nhận.');
    },
    [goResult],
  );

  // open (or take over) the attempt on this device
  useEffect(() => {
    let cancelled = false;
    const sentAt = Date.now();
    api<Paper>(`/attempts/${id}/session`, { method: 'POST' })
      .then((p) => {
        if (cancelled) return;
        clock.sync(p.serverNow, sentAt);
        const q = new AnswerQueue(id, p.sessionToken, { online: setOnline, failure: onFailure, change: setUnsaved });
        queue.current = q;
        // answers waiting in this browser are newer than the server's copy
        const pending = q.snapshot();
        const a: Record<string, string | null> = {};
        const fl: Record<string, boolean> = {};
        for (const pq of p.questions) {
          const local = pending[pq.examQuestionId];
          a[pq.examQuestionId] = local && local.optionId !== undefined ? local.optionId : pq.selectedOptionId;
          fl[pq.examQuestionId] = local && local.flagged !== undefined ? local.flagged : pq.flagged;
        }
        setAnswers(a);
        setFlags(fl);
        setBlur(p.blurCount);
        setDeadline(new Date(p.deadlineAt).getTime());
        setPaper(p);
        setPhase('taking');
        if (q.size()) void q.flush();
      })
      .catch((e) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.code === 'ATTEMPT_CLOSED') goResult();
        else {
          setError(errorMessage(e));
          setPhase('error');
        }
      });
    return () => {
      cancelled = true;
      queue.current?.stop();
    };
  }, [id, clock, onFailure, goResult]);

  // live updates: clock sync, takeover, teacher closing the exam, deadline extension
  useEffect(() => {
    if (!paper) return;
    const socket = io('/attempts', { path: '/socket.io', auth: { token: tokenStore.get(), attemptId: id, session: paper.sessionToken } });
    socket.on('time', (m: { now: string }) => clock.sync(m.now));
    socket.on('locked', (m: { session?: string }) => {
      if (m.session !== paper.sessionToken) setPhase('locked');
    });
    socket.on('submitted', () => {
      queue.current?.clear();
      goResult('Bài đã được nộp.');
    });
    socket.on('deadline-changed', (m: { deadlineAt: string }) => {
      setDeadline(new Date(m.deadlineAt).getTime());
      setNotice('Giáo viên đã gia hạn thời gian làm bài.');
    });
    socket.on('connect', () => setOnline(true));
    socket.on('disconnect', () => setOnline(false));
    return () => {
      socket.disconnect();
    };
  }, [paper, id, clock, goResult]);

  const session = paper?.sessionToken;
  const sendEvent = useCallback(
    async (type: 'BLUR' | 'COPY') => {
      if (!session || finished.current) return;
      try {
        const r = await api<{ outcome: string; blurCount?: number }>(`/attempts/${id}/events`, {
          method: 'POST',
          body: { type },
          headers: { 'X-Attempt-Session': session },
        });
        if (r.blurCount !== undefined) setBlur(r.blurCount);
        if (r.outcome === 'AUTO_SUBMIT') {
          queue.current?.clear();
          goResult('Bài bị nộp tự động vì rời màn hình quá số lần cho phép.');
        }
      } catch {
        /* the log is best effort */
      }
    },
    [id, session, goResult],
  );

  // FR-22: watch for leaving the page and block copying when the exam asks for it
  useEffect(() => {
    if (!paper?.antiCheat || phase !== 'taking') return;
    let away = false;
    const leave = () => {
      if (away) return;
      away = true;
      void sendEvent('BLUR');
    };
    const back = () => (away = false);
    const onVis = () => (document.hidden ? leave() : back());
    const onCopy = (e: Event) => {
      e.preventDefault();
      void sendEvent('COPY');
    };
    const block = (e: Event) => e.preventDefault();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', leave);
    window.addEventListener('focus', back);
    document.addEventListener('copy', onCopy);
    document.addEventListener('cut', onCopy);
    document.addEventListener('contextmenu', block);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', leave);
      window.removeEventListener('focus', back);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('cut', onCopy);
      document.removeEventListener('contextmenu', block);
    };
  }, [paper?.antiCheat, phase, sendEvent]);

  // warn before closing the tab while answers are still unsent
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (unsaved > 0) e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [unsaved]);

  const submit = useCallback(
    async (auto = false) => {
      if (!session || finished.current) return;
      setPhase('submitting');
      await queue.current?.flush();
      try {
        await api(`/attempts/${id}/submit`, { method: 'POST', headers: { 'X-Attempt-Session': session } });
        queue.current?.clear();
        goResult(auto ? 'Hết giờ, bài đã được nộp.' : undefined);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'DEVICE_LOCKED') setPhase('locked');
        else if (auto) goResult('Hết giờ, bài đã được nộp.');
        else {
          setPhase('taking');
          setNotice(errorMessage(e));
        }
      }
    },
    [id, session, goResult],
  );

  const remaining = deadline - now;
  useEffect(() => {
    if (phase === 'taking' && deadline && remaining <= 0) void submit(true);
  }, [phase, deadline, remaining, submit]);

  if (phase === 'loading') return <Spinner label="Đang mở bài làm…" />;
  if (phase === 'error') return <Alert kind="error">{error}</Alert>;
  if (phase === 'locked')
    return (
      <div className="mx-auto max-w-md">
        <Alert kind="warning">Bài làm đã được mở trên thiết bị khác. Thiết bị này không thể tiếp tục làm bài.</Alert>
        <Button className="mt-3" variant="outline" onClick={() => window.location.reload()}>Làm tiếp trên thiết bị này</Button>
      </div>
    );
  if (!paper) return null;

  const qs = paper.questions;
  const q = qs[index];
  const answered = qs.filter((x) => answers[x.examQuestionId]).length;
  const low = remaining < 5 * 60_000;

  const choose = (optionId: string) => {
    setAnswers({ ...answers, [q.examQuestionId]: optionId });
    queue.current?.push(q.examQuestionId, { optionId });
  };
  const toggleFlag = () => {
    const v = !flags[q.examQuestionId];
    setFlags({ ...flags, [q.examQuestionId]: v });
    queue.current?.push(q.examQuestionId, { flagged: v });
  };

  return (
    <div className={cn('flex flex-col gap-3', paper.antiCheat && 'no-select')}>
      <div className="sticky top-0 z-30 -mx-4 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{paper.examTitle}</p>
          <p className="text-xs text-slate-500">
            Đã làm {answered}/{qs.length}
            {unsaved > 0 ? ` · ${unsaved} câu chưa lưu` : ' · đã lưu'}
          </p>
        </div>
        <div className={cn('rounded-md px-3 py-1 font-mono text-lg font-semibold tabular-nums', low ? 'bg-red-100 text-red-700' : 'bg-slate-100')} aria-live="polite" aria-label="Thời gian còn lại">
          {formatDuration(remaining)}
        </div>
        <Button size="sm" onClick={() => setConfirm(true)} loading={phase === 'submitting'}>Nộp bài</Button>
      </div>

      {!online && (
        <Alert kind="warning">
          <span className="flex items-center gap-2"><WifiOff className="h-4 w-4" /> Mất kết nối. Câu trả lời vẫn được giữ trên máy và sẽ gửi khi có mạng lại.</span>
        </Alert>
      )}
      {notice && <Alert kind="info">{notice}</Alert>}
      {paper.antiCheat && blur > 0 && (
        <Alert kind="warning">
          Bạn đã rời màn hình làm bài {blur} lần.
          {paper.antiCheatAction === 'AUTO_SUBMIT' ? ` Quá ${paper.blurLimit} lần bài sẽ bị nộp tự động.` : ''}
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <section className="rounded-lg border border-slate-200 bg-white p-4" aria-label={`Câu ${q.number}`}>
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold">Câu {q.number}/{qs.length}</h2>
            <Button size="sm" variant={flags[q.examQuestionId] ? 'secondary' : 'ghost'} onClick={toggleFlag} aria-pressed={!!flags[q.examQuestionId]}>
              <Flag className={cn('h-4 w-4', flags[q.examQuestionId] && 'fill-amber-400 text-amber-500')} /> Đánh dấu
            </Button>
          </div>
          <p className="mt-2 whitespace-pre-wrap">{q.content}</p>
          <div className="mt-4 flex flex-col gap-2" role="radiogroup">
            {q.options.map((o, i) => {
              const checked = answers[q.examQuestionId] === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => choose(o.id)}
                  className={cn(
                    'flex min-h-12 items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors',
                    checked ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600' : 'border-slate-300 hover:bg-slate-50',
                  )}
                >
                  <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold', checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-400')}>
                    {q.type === 'TRUE_FALSE' ? (i === 0 ? 'Đ' : 'S') : 'ABCDEF'[i]}
                  </span>
                  {o.content}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex justify-between">
            <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft className="h-4 w-4" /> Câu trước</Button>
            <Button variant="outline" disabled={index === qs.length - 1} onClick={() => setIndex(index + 1)}>Câu sau <ChevronRight className="h-4 w-4" /></Button>
          </div>
        </section>

        <nav aria-label="Danh sách câu" className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
            {qs.map((x, i) => (
              <button
                key={x.examQuestionId}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Câu ${x.number}${answers[x.examQuestionId] ? ', đã làm' : ''}${flags[x.examQuestionId] ? ', đánh dấu' : ''}`}
                className={cn(
                  'relative h-10 rounded-md border text-sm',
                  answers[x.examQuestionId] ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300',
                  i === index && 'ring-2 ring-offset-1 ring-slate-800',
                )}
              >
                {x.number}
                {flags[x.examQuestionId] && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-amber-400" />}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">Xanh: đã làm · chấm vàng: đánh dấu</p>
        </nav>
      </div>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Nộp bài?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(false)}>Làm tiếp</Button>
            <Button loading={phase === 'submitting'} onClick={() => { setConfirm(false); void submit(); }}>Nộp bài</Button>
          </>
        }
      >
        <p className="text-sm">
          {answered < qs.length ? <>Bạn còn <b>{qs.length - answered}</b> câu chưa làm. </> : 'Bạn đã làm hết các câu. '}
          Sau khi nộp sẽ không sửa được nữa.
        </p>
      </Dialog>
    </div>
  );
}
