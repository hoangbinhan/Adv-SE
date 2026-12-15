export type QuestionType = 'SINGLE_CHOICE' | 'TRUE_FALSE';

export interface QuestionInput {
  type: QuestionType;
  content: string;
  /** SINGLE_CHOICE: 4 options */
  options?: { content: string; isCorrect: boolean }[];
  /** TRUE_FALSE: the statement is true / false */
  correct?: boolean | null;
  subjectId?: string;
  topicId?: string;
  levelId?: string;
}

/** BR-01 + FR-06: returns a list of Vietnamese error messages, empty when valid. */
export function validateQuestion(q: QuestionInput): string[] {
  const errors: string[] = [];
  if (!q.content || !q.content.trim()) errors.push('Nội dung câu hỏi không được để trống');
  if (q.type === 'SINGLE_CHOICE') {
    const opts = q.options ?? [];
    if (opts.length !== 4) errors.push('Câu một đáp án phải có đúng 4 phương án');
    if (opts.some((o) => !o.content || !o.content.trim())) errors.push('Phương án không được để trống');
    const correct = opts.filter((o) => o.isCorrect).length;
    if (correct !== 1) errors.push('Câu một đáp án phải có đúng 1 đáp án đúng');
  } else if (q.type === 'TRUE_FALSE') {
    if (q.correct !== true && q.correct !== false) errors.push('Câu đúng/sai phải chọn đáp án Đúng hoặc Sai');
  } else {
    errors.push('Loại câu hỏi không hợp lệ');
  }
  if (!q.subjectId) errors.push('Chưa chọn môn');
  if (!q.topicId) errors.push('Chưa chọn chương');
  if (!q.levelId) errors.push('Chưa chọn mức độ');
  return errors;
}
