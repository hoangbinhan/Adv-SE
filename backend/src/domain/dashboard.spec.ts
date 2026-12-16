import { buildDashboard, DashboardAttempt, DashboardExam, vnDay } from './dashboard';

const exam = (id: string, over: Partial<DashboardExam> = {}): DashboardExam => ({
  id, title: `Đề ${id}`, type: 'QUIZ', status: 'OPEN', code: id.toUpperCase().padEnd(6, 'X'),
  openAt: null, closeAt: null, closedAt: null, scoringMethod: 'HIGHEST', roundingStep: 0.25, ...over,
});
let n = 0;
const att = (examId: string, studentId: string, over: Partial<DashboardAttempt> = {}): DashboardAttempt => ({
  id: `a${++n}`, examId, studentId, studentName: `HS ${studentId}`, attemptNo: 1, status: 'GRADED', score: 5,
  submittedAt: new Date('2026-12-15T03:00:00Z'), submitReason: 'MANUAL', ...over,
});
const now = new Date('2026-12-16T05:00:00Z');

describe('buildDashboard', () => {
  it('handles a teacher with nothing yet', () => {
    const d = buildDashboard({ exams: [], attempts: [], now });
    expect(d.totals).toEqual({ exams: 0, byStatus: { DRAFT: 0, SCHEDULED: 0, OPEN: 0, CLOSED: 0, PUBLISHED: 0 }, submitted: 0, inProgress: 0, students: 0, antiCheat: 0 });
    expect(d.scores).toEqual({ graded: 0, average: null, passRate: null, histogram: Array(10).fill(0) });
    expect(d.activity).toHaveLength(14);
    expect(d.activity.at(-1)).toEqual({ date: '2026-12-16', count: 0 });
    expect(d.activity[0].date).toBe('2026-12-03');
    expect([d.upcoming, d.awaitingResults, d.topExams, d.recent]).toEqual([[], [], [], []]);
  });

  it('counts exams per status and attempts', () => {
    const exams = [exam('a'), exam('b', { status: 'DRAFT' }), exam('c', { status: 'CLOSED', closedAt: now })];
    const attempts = [
      att('a', 's1'), att('a', 's2', { status: 'IN_PROGRESS', submittedAt: null, score: null }),
      att('c', 's1', { status: 'SUBMITTED', score: null, submitReason: 'ANTI_CHEAT' }),
      att('zz', 's9'), // exam not in the list (archived or someone else's): ignored
    ];
    const d = buildDashboard({ exams, attempts, now });
    expect(d.totals.byStatus).toMatchObject({ OPEN: 1, DRAFT: 1, CLOSED: 1 });
    expect(d.totals).toMatchObject({ exams: 3, submitted: 2, inProgress: 1, students: 2, antiCheat: 1 });
    expect(d.awaitingResults.map((e) => e.id)).toEqual(['c']);
  });

  it('scores each student once per exam with the exam scoring method (BR-21)', () => {
    const exams = [exam('h', { scoringMethod: 'HIGHEST' }), exam('l', { scoringMethod: 'LATEST' })];
    const attempts = [
      att('h', 's1', { attemptNo: 1, score: 3 }), att('h', 's1', { attemptNo: 2, score: 8 }),
      att('l', 's1', { attemptNo: 2, score: 4 }), att('l', 's1', { attemptNo: 1, score: 9 }),
      att('l', 's2', { score: 10 }),
    ];
    const d = buildDashboard({ exams, attempts, now });
    expect(d.scores.graded).toBe(3); // h/s1 = 8, l/s1 = 4 (latest), l/s2 = 10
    expect(d.scores.average).toBe(7.33);
    expect(d.scores.passRate).toBe(66.7);
    expect(d.scores.histogram[8]).toBe(1);
    expect(d.scores.histogram[4]).toBe(1);
    expect(d.scores.histogram[9]).toBe(1); // 10 falls in the last bin
    expect(d.topExams.find((e) => e.id === 'l')).toMatchObject({ submitted: 2, average: 7 });
  });

  it('buckets submissions by Vietnam day', () => {
    expect(vnDay(new Date('2026-12-15T16:59:00Z'))).toBe('2026-12-15');
    expect(vnDay(new Date('2026-12-15T17:00:00Z'))).toBe('2026-12-16');
    const d = buildDashboard({
      exams: [exam('a')],
      attempts: [att('a', 's1', { submittedAt: new Date('2026-12-15T17:30:00Z') }), att('a', 's2', { submittedAt: new Date('2026-11-01T00:00:00Z') })],
      now,
    });
    expect(d.activity.at(-1)!.count).toBe(1);
    expect(d.activity.reduce((t, x) => t + x.count, 0)).toBe(1); // older than 14 days: not drawn
  });

  it('lists what is coming next, nearest first', () => {
    const d = buildDashboard({
      exams: [
        exam('o', { status: 'OPEN', closeAt: new Date('2026-12-16T09:00:00Z') }),
        exam('s', { status: 'SCHEDULED', openAt: new Date('2026-12-16T07:00:00Z') }),
        exam('p', { status: 'OPEN', closeAt: null }),
      ],
      attempts: [],
      now,
    });
    expect(d.upcoming.map((u) => [u.id, u.kind])).toEqual([['s', 'OPENS'], ['o', 'CLOSES']]);
  });

  it('shows the newest submissions and hides scores not graded yet', () => {
    const d = buildDashboard({
      exams: [exam('a')],
      attempts: [
        att('a', 's1', { submittedAt: new Date('2026-12-16T01:00:00Z') }),
        att('a', 's2', { status: 'SUBMITTED', score: 7, submittedAt: new Date('2026-12-16T02:00:00Z') }),
      ],
      now,
    });
    expect(d.recent.map((r) => [r.studentName, r.score])).toEqual([['HS s2', null], ['HS s1', 5]]);
  });
});
