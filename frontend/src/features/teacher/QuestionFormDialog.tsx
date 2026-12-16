import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '@/api/client';
import { useCurriculum } from '@/api/hooks';
import type { Question, QuestionType } from '@/api/types';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Select, Textarea } from '@/components/ui/input';
import { useToast } from '@/lib/toast';

interface FormState {
  type: QuestionType;
  content: string;
  options: string[];
  correctIndex: number;
  tfCorrect: '' | 'true' | 'false';
  topicId: string;
  lessonId: string;
  levelId: string;
}

const empty = (topicId = ''): FormState => ({
  type: 'SINGLE_CHOICE', content: '', options: ['', '', '', ''], correctIndex: -1, tfCorrect: '', topicId, lessonId: '', levelId: '',
});

function fromQuestion(q: Question): FormState {
  const correct = q.options.findIndex((o) => o.isCorrect);
  return {
    type: q.type,
    content: q.content,
    options: q.type === 'SINGLE_CHOICE' ? q.options.map((o) => o.content) : ['', '', '', ''],
    correctIndex: correct,
    tfCorrect: q.type === 'TRUE_FALSE' ? (q.options[correct]?.code === 'T' ? 'true' : 'false') : '',
    topicId: q.topicId ?? '',
    lessonId: q.lessonId ?? '',
    levelId: q.levelId ?? '',
  };
}

export function QuestionFormDialog({ open, onClose, question, defaultTopicId }: { open: boolean; onClose: () => void; question?: Question | null; defaultTopicId?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { data: cur } = useCurriculum();
  const [f, setF] = useState<FormState>(empty(defaultTopicId));
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => {
    if (open) {
      setF(question ? fromQuestion(question) : empty(defaultTopicId));
      setErrors([]);
    }
  }, [open, question, defaultTopicId]);

  const topics = cur?.subjects.flatMap((s) => s.topics.map((t) => ({ ...t, subject: s.name }))) ?? [];
  const lessons = topics.find((t) => t.id === f.topicId)?.lessons ?? [];

  const save = useMutation({
    mutationFn: () => {
      const body = {
        type: f.type,
        content: f.content,
        topicId: f.topicId,
        lessonId: f.lessonId || null,
        levelId: f.levelId,
        ...(f.type === 'SINGLE_CHOICE'
          ? { options: f.options.map((content, i) => ({ content, isCorrect: i === f.correctIndex })) }
          : { correct: f.tfCorrect === '' ? undefined : f.tfCorrect === 'true' }),
      };
      return question ? api(`/questions/${question.id}`, { method: 'PUT', body }) : api('/questions', { method: 'POST', body });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['questions'] });
      qc.invalidateQueries({ queryKey: ['curriculum'] });
      toast(question ? 'Đã lưu câu hỏi' : 'Đã thêm câu hỏi');
      onClose();
    },
    onError: (e: unknown) => {
      const details = (e as { details?: { errors?: string[] } }).details;
      setErrors(details?.errors ?? [errorMessage(e)]);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErrors([]);
    save.mutate();
  };

  return (
    <Dialog open={open} onClose={onClose} title={question ? 'Sửa câu hỏi' : 'Thêm câu hỏi'} className="sm:max-w-2xl">
      <form className="flex flex-col gap-3" onSubmit={submit}>
        {errors.length > 0 && (
          <Alert kind="error">
            <ul className="list-disc pl-4">{errors.map((x) => <li key={x}>{x}</li>)}</ul>
          </Alert>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Loại câu">
            <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as QuestionType })}>
              <option value="SINGLE_CHOICE">Trắc nghiệm một đáp án</option>
              <option value="TRUE_FALSE">Đúng / Sai</option>
            </Select>
          </Field>
          <Field label="Mức độ">
            <Select value={f.levelId} onChange={(e) => setF({ ...f, levelId: e.target.value })}>
              <option value="">— Chọn mức độ —</option>
              {cur?.levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select>
          </Field>
          <Field label="Chương">
            <Select value={f.topicId} onChange={(e) => setF({ ...f, topicId: e.target.value, lessonId: '' })}>
              <option value="">— Chọn chương —</option>
              {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Bài (không bắt buộc)">
            <Select value={f.lessonId} onChange={(e) => setF({ ...f, lessonId: e.target.value })} disabled={!lessons.length}>
              <option value="">— Không chọn —</option>
              {lessons.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Nội dung câu hỏi">
          <Textarea value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} rows={3} />
        </Field>
        {f.type === 'SINGLE_CHOICE' ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium text-slate-700">Phương án (chọn đáp án đúng)</legend>
            {f.options.map((o, i) => (
              <label key={i} className="flex items-start gap-2">
                <input
                  type="radio"
                  name="correct"
                  aria-label={`Đáp án ${'ABCD'[i]} đúng`}
                  className="mt-3 h-4 w-4 accent-green-600"
                  checked={f.correctIndex === i}
                  onChange={() => setF({ ...f, correctIndex: i })}
                />
                <span className="mt-2 w-5 font-semibold">{'ABCD'[i]}.</span>
                <Textarea
                  rows={1}
                  className="min-h-10"
                  value={o}
                  onChange={(e) => setF({ ...f, options: f.options.map((x, j) => (j === i ? e.target.value : x)) })}
                />
              </label>
            ))}
          </fieldset>
        ) : (
          <fieldset>
            <legend className="mb-1 text-sm font-medium text-slate-700">Đáp án</legend>
            <div className="flex gap-4">
              {(['true', 'false'] as const).map((v) => (
                <label key={v} className="flex min-h-10 items-center gap-2 text-sm">
                  <input type="radio" name="tf" className="h-4 w-4 accent-green-600" checked={f.tfCorrect === v} onChange={() => setF({ ...f, tfCorrect: v })} />
                  {v === 'true' ? 'Đúng' : 'Sai'}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button type="submit" loading={save.isPending}>Lưu câu hỏi</Button>
        </div>
      </form>
    </Dialog>
  );
}
