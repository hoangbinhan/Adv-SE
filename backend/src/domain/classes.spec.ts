import { planAddMembers, splitUsernames, studentExamRows, summarizeStudents, validateClassName } from './classes';
import { DashboardAttempt, DashboardExam } from './dashboard';

const exam = (id: string, over: Partial<DashboardExam> = {}): DashboardExam => ({
  id, title: `Đề ${id}`, type: 'QUIZ', status: 'OPEN', code: null, openAt: null, closeAt: null, closedAt: null,
  scoringMethod: 'HIGHEST', roundingStep: 0.25, ...over,
});
let n = 0;
const att = (examId: string, studentId: string, over: Partial<DashboardAttempt> = {}): DashboardAttempt => ({
  id: `a${++n}`, examId, studentId, studentName: studentId, attemptNo: 1, status: 'GRADED', score: 6,
  submittedAt: new Date('2026-12-15T03:00:00Z'), submitReason: 'MANUAL', ...over,
});

describe('classes', () => {
  it('validates class names', () => {
    expect(validateClassName('  ')).toEqual(['Tên lớp không được để trống']);
    expect(validateClassName('x'.repeat(101))).toEqual(['Tên lớp tối đa 100 ký tự']);
    expect(validateClassName('12A1')).toEqual([]);
  });

  it('splits pasted usernames', () => {
    expect(splitUsernames('hs01\nHS02, hs03; hs01  hs04\n')).toEqual(['hs01', 'hs02', 'hs03', 'hs04']);
  });

  it('adds only existing students and reports the rest (BR-32)', () => {
    const users = [
      { id: '1', username: 'hs01', role: 'STUDENT' as const },
      { id: '2', username: 'gv01', role: 'TEACHER' as const },
      { id: '3', username: 'hs03', role: 'STUDENT' as const },
    ];
    const plan = planAddMembers(['HS01', 'gv01', 'nobody', 'hs03', 'hs01'], users, new Set(['3']));
    expect(plan).toEqual({ toAdd: ['1'], added: ['hs01'], notFound: ['nobody'], notStudent: ['gv01'], already: ['hs03'] });
  });

  it('sums up one student per exam with the exam scoring method', () => {
    const exams = [exam('a', { scoringMethod: 'LATEST' }), exam('b')];
    const attempts = [
      att('a', 's1', { attemptNo: 1, score: 9 }), att('a', 's1', { attemptNo: 2, score: 4, submittedAt: new Date('2026-12-16T00:00:00Z') }),
      att('b', 's1', { status: 'SUBMITTED', score: null, submitReason: 'ANTI_CHEAT' }),
      att('b', 's2'),
    ];
    const rows = studentExamRows('s1', exams, attempts);
    expect(rows.map((r) => [r.examId, r.attempts, r.official, r.antiCheat])).toEqual([['a', 2, 4, 0], ['b', 1, null, 1]]);
  });

  it('builds the student list from the teacher exams only (BR-33)', () => {
    const students = [
      { id: 's2', username: 'hs02', fullName: 'Bình', locked: false },
      { id: 's1', username: 'hs01', fullName: 'An', locked: false },
    ];
    const classes = new Map([['s1', [{ id: 'c1', name: '12A1' }]]]);
    const attempts = [att('a', 's1', { score: 8 }), att('b', 's1', { score: 6 }), att('other', 's2', { score: 10 })];
    const out = summarizeStudents(students, classes, [exam('a'), exam('b')], attempts);
    expect(out.map((s) => s.username)).toEqual(['hs01', 'hs02']);
    expect(out[0]).toMatchObject({ classes: [{ id: 'c1', name: '12A1' }], examsTaken: 2, submitted: 2, average: 7 });
    expect(out[1]).toMatchObject({ classes: [], examsTaken: 0, average: null, lastSubmittedAt: null });
  });
});
