import { ChevronLeft, ChevronRight, CloudCheck, CloudOff, Flag, Timer, WifiOff } from 'lucide-react';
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
  const critical = remaining < 60_000;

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
      <div className="sticky top-16 z-30 -mx-4 -mt-8 border-b border-slate-200/70 bg-white/90 px-4 pt-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{paper.examTitle}</p>
            <p className="flex items-center gap-1 text-xs text-slate-500">
              {unsaved > 0 ? <CloudOff className="h-3.5 w-3.5 text-amber-500" /> : <CloudCheck className="h-3.5 w-3.5 text-emerald-500" />}
              Đã làm {answered}/{qs.length}
              {unsaved > 0 ? ` · ${unsaved} câu chưa lưu` : ' · đã lưu'}
            </p>
          </div>
          <div
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ring-1 ring-inset',
              critical ? 'animate-pulse bg-rose-50 text-rose-700 ring-rose-200' : low ? 'bg-amber-50 text-amber-800 ring-amber-200' : 'bg-slate-50 text-slate-800 ring-slate-200',
            )}
            aria-live="polite"
            aria-label="Thời gian còn lại"
          >
            <Timer className="h-4 w-4" />
            {formatDuration(remaining)}
          </div>
          <Button size="sm" onClick={() => setConfirm(true)} loading={phase === 'submitting'}>Nộp bài</Button>
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Tiến độ" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={answered}>
          <div className="h-1 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all" style={{ width: `${(answered / Math.max(1, qs.length)) * 100}%` }} />
        </div>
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6" aria-label={`Câu ${q.number}`}>
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-indigo-700">Câu {q.number}/{qs.length}</h2>
            <Button size="sm" variant={flags[q.examQuestionId] ? 'secondary' : 'ghost'} onClick={toggleFlag} aria-pressed={!!flags[q.examQuestionId]}>
              <Flag className={cn('h-4 w-4', flags[q.examQuestionId] && 'fill-amber-400 text-amber-500')} /> Đánh dấu
            </Button>
          </div>
          <p className="mt-2 text-[17px] leading-relaxed font-medium whitespace-pre-wrap text-slate-900">{q.content}</p>
          <div className="mt-5 flex flex-col gap-2.5" role="radiogroup">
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
                    'flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] transition-all',
                    checked ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50',
                  )}
                >
                  <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold transition-colors', checked ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-600')}>
                    {q.type === 'TRUE_FALSE' ? (i === 0 ? 'Đ' : 'S') : 'ABCDEF'[i]}
                  </span>
                  {o.content}
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex justify-between border-t border-slate-100 pt-4">
            <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft className="h-4 w-4" /> Câu trước</Button>
            <Button variant="outline" disabled={index === qs.length - 1} onClick={() => setIndex(index + 1)}>Câu sau <ChevronRight className="h-4 w-4" /></Button>
          </div>
        </section>

        <nav aria-label="Danh sách câu" className="h-fit rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.03] lg:sticky lg:top-40">
          <p className="mb-3 text-sm font-semibold text-slate-800">Danh sách câu</p>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
            {qs.map((x, i) => (
              <button
                key={x.examQuestionId}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Câu ${x.number}${answers[x.examQuestionId] ? ', đã làm' : ''}${flags[x.examQuestionId] ? ', đánh dấu' : ''}`}
                className={cn(
                  'relative h-10 cursor-pointer rounded-lg border text-sm font-medium transition-colors',
                  answers[x.examQuestionId] ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-700 hover:border-indigo-300',
                  i === index && 'ring-2 ring-indigo-300 ring-offset-1',
                )}
              >
                {x.number}
                {flags[x.examQuestionId] && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-amber-400" />}
              </button>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Đã làm</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Đánh dấu</span>
          </p>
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
