import { validateQuestion, QuestionInput } from './question';

const base = { subjectId: 'TH', topicId: 'T01', levelId: 'NB', content: 'Câu hỏi?' };
const four = (correct: number[]) =>
  ['A', 'B', 'C', 'D'].map((c, i) => ({ content: c, isCorrect: correct.includes(i) }));

describe('validateQuestion (BR-01, FR-06)', () => {
  it('BR-01: accepts 4 options with exactly 1 correct', () => {
    expect(validateQuestion({ ...base, type: 'SINGLE_CHOICE', options: four([1]) })).toEqual([]);
  });
  it('BR-01: rejects 3 options', () => {
    const errs = validateQuestion({ ...base, type: 'SINGLE_CHOICE', options: four([0]).slice(0, 3) });
    expect(errs).toContain('Câu một đáp án phải có đúng 4 phương án');
  });
  it('BR-01: rejects 0 or 2 correct options', () => {
    expect(validateQuestion({ ...base, type: 'SINGLE_CHOICE', options: four([]) })).toContain(
      'Câu một đáp án phải có đúng 1 đáp án đúng',
    );
    expect(validateQuestion({ ...base, type: 'SINGLE_CHOICE', options: four([0, 2]) })).toContain(
      'Câu một đáp án phải có đúng 1 đáp án đúng',
    );
  });
  it('true/false requires an answer', () => {
    expect(validateQuestion({ ...base, type: 'TRUE_FALSE', correct: null })).toContain(
      'Câu đúng/sai phải chọn đáp án Đúng hoặc Sai',
    );
    expect(validateQuestion({ ...base, type: 'TRUE_FALSE', correct: false })).toEqual([]);
  });
  it('FR-06: subject, chapter and level are required', () => {
    const q: QuestionInput = { type: 'TRUE_FALSE', correct: true, content: 'x' };
    expect(validateQuestion(q)).toEqual(['Chưa chọn môn', 'Chưa chọn chương', 'Chưa chọn mức độ']);
  });
});
