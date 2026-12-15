import { CheckCircle2, XCircle } from 'lucide-react';
import type { ResultQuestion } from '@/api/types';
import { formatScore } from '@/lib/format';
import { cn } from '@/lib/utils';

/** One graded paper: the student's choice and, when allowed, the right answer. */
export function ResultPaper({ questions, showAnswers }: { questions: ResultQuestion[]; showAnswers: boolean }) {
  return (
    <ol className="flex flex-col gap-4">
      {questions.map((q) => (
        <li key={q.examQuestionId} className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium">
              Câu {q.number}. {q.content}
            </p>
            {showAnswers && (
              <span className={cn('flex shrink-0 items-center gap-1 text-sm', q.isCorrect ? 'text-green-700' : 'text-red-600')}>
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
                    'rounded border px-3 py-2 text-sm',
                    right ? 'border-green-400 bg-green-50' : chosen && showAnswers ? 'border-red-300 bg-red-50' : chosen ? 'border-blue-400 bg-blue-50' : 'border-slate-200',
                  )}
                >
                  {q.type === 'TRUE_FALSE' ? '' : `${'ABCDEF'[i]}. `}
                  {o.content}
                  {chosen && <span className="ml-2 text-xs font-medium text-slate-600">(đã chọn)</span>}
                  {right && <span className="ml-2 text-xs font-medium text-green-700">(đáp án đúng)</span>}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}
