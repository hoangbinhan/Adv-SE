import { CheckCircle2, XCircle } from 'lucide-react';
import type { ResultQuestion } from '@/api/types';
import { formatScore } from '@/lib/format';
import { cn } from '@/lib/utils';

/** One graded paper: the student's choice and, when allowed, the right answer. */
export function ResultPaper({ questions, showAnswers }: { questions: ResultQuestion[]; showAnswers: boolean }) {
  return (
    <ol className="flex flex-col gap-4">
      {questions.map((q) => (
        <li key={q.examQuestionId} className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.03]">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium">
              Câu {q.number}. {q.content}
            </p>
            {showAnswers && (
              <span className={cn('flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-sm font-medium', q.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600')}>
                {q.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {formatScore(q.pointsAwarded)}/{formatScore(q.points)}
              </span>
            )}
          </div>
          {!q.selectedOptionId && <p className="mt-1 text-xs text-amber-700">Không trả lời</p>}
          <ul className="mt-2 flex flex-col gap-1">
            {q.options.map((o, i) => {
              const chosen = o.id === q.selectedOptionId;
              const right = showAnswers && o.isCorrect;
              return (
                <li
                  key={o.id}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-sm',
                    right ? 'border-emerald-300 bg-emerald-50' : chosen && showAnswers ? 'border-rose-300 bg-rose-50' : chosen ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200',
                  )}
                >
                  {q.type === 'TRUE_FALSE' ? '' : `${'ABCDEF'[i]}. `}
                  {o.content}
                  {chosen && <span className="ml-2 text-xs font-medium text-slate-600">(đã chọn)</span>}
                  {right && <span className="ml-2 text-xs font-medium text-emerald-700">(đáp án đúng)</span>}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}
