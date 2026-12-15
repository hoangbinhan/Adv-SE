import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage } from '@/api/client';
import { useCurriculum } from '@/api/hooks';
import type { ExamDetail, Question } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { FilterBar, QuestionCard, QuestionList, useFilters } from './QuestionBrowser';

/** FR-10: pick questions by hand; questions already in the exam are shown as selected. */
export function QuestionPickerDialog({ open, onClose, existing, onAdd }: { open: boolean; onClose: () => void; existing: Set<string>; onAdd: (qs: Question[]) => void }) {
  const { f, setF, page, setPage } = useFilters();
  const [picked, setPicked] = useState<Map<string, Question>>(new Map());
  const toggle = (q: Question) => {
    const next = new Map(picked);
    if (next.has(q.id)) next.delete(q.id);
    else next.set(q.id, q);
    setPicked(next);
  };
  const close = () => {
    setPicked(new Map());
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      title="Chọn câu từ ngân hàng"
      className="sm:max-w-5xl"
      footer={
        <>
          <span className="mr-auto self-center text-sm text-slate-600">Đã chọn {picked.size} câu</span>
          <Button variant="outline" onClick={close}>Hủy</Button>
          <Button disabled={!picked.size} onClick={() => { onAdd([...picked.values()]); close(); }}>
            Thêm {picked.size} câu vào đề
          </Button>
        </>
      }
    >
      <div className="mb-3">
        <FilterBar f={f} setF={setF} />
      </div>
      <QuestionList
        f={f}
        page={page}
        setPage={setPage}
        render={(q) =>
          existing.has(q.id) ? (
            <div key={q.id} className="opacity-50">
              <QuestionCard q={q} actions={<span className="text-xs text-slate-500">Đã có trong đề</span>} />
            </div>
          ) : (
            <QuestionCard key={q.id} q={q} selected={picked.has(q.id)} onToggle={() => toggle(q)} />
          )
        }
      />
    </Dialog>
  );
}

/** FR-11: random pick per level, optionally limited to some topics. */
export function RandomPickDialog({ open, onClose, examId, onDone }: { open: boolean; onClose: () => void; examId: string; onDone: (d: ExamDetail) => void }) {
  const { data: cur } = useCurriculum();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [topicIds, setTopicIds] = useState<string[]>([]);
  const [replace, setReplace] = useState(false);
  const [error, setError] = useState('');
  const topics = cur?.subjects.flatMap((s) => s.topics).filter((t) => t.questionCount > 0) ?? [];
  const run = useMutation({
    mutationFn: () => api<ExamDetail>(`/exams/${examId}/random`, { method: 'POST', body: { counts, topicIds: topicIds.length ? topicIds : undefined, replace } }),
    onSuccess: (d) => {
      onDone(d);
      onClose();
    },
    onError: (e) => setError(errorMessage(e)),
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Bốc câu ngẫu nhiên"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button loading={run.isPending} onClick={() => { setError(''); run.mutate(); }}>Bốc câu</Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {error && <Alert kind="error">{error}</Alert>}
        <div className="grid grid-cols-2 gap-3">
          {cur?.levels.map((l) => (
            <Field key={l.id} label={l.name}>
              <Input type="number" min={0} value={counts[l.id] ?? 0} onChange={(e) => setCounts({ ...counts, [l.id]: Number(e.target.value) })} />
            </Field>
          ))}
        </div>
        <div>
          <p className="mb-1 text-sm font-medium text-slate-700">Giới hạn trong chương (bỏ trống = mọi chương)</p>
          <div className="max-h-48 overflow-y-auto rounded-md border border-slate-200 px-3 py-1">
            {topics.map((t) => (
              <Checkbox
                key={t.id}
                label={`${t.name} (${t.questionCount})`}
                checked={topicIds.includes(t.id)}
                onChange={(v) => setTopicIds(v ? [...topicIds, t.id] : topicIds.filter((x) => x !== t.id))}
              />
            ))}
          </div>
        </div>
        <Checkbox label="Thay toàn bộ câu đang có trong đề" checked={replace} onChange={setReplace} />
        <p className="text-xs text-slate-500">Sau khi bốc, 10 điểm được chia đều cho mọi câu trong đề. Câu đã có trong đề không bị bốc lại.</p>
      </div>
    </Dialog>
  );
}
