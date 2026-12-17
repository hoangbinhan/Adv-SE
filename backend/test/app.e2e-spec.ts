/**
 * End-to-end flow against real Postgres + Neo4j (the question bank must be seeded).
 * Covers: auth & roles, question ownership/BR-04, authoring, publish, taking, device lock,
 * late answers, auto-submit, account lock, grading, results and statistics.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../src/main';
import { AutoSubmitScheduler } from '../src/grading/grading.service';
import { PrismaService } from '../src/prisma/prisma.service';

const run = Date.now().toString(36);
let app: INestApplication;
let http: ReturnType<typeof request>;
let prisma: PrismaService;

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
async function login(username: string, password: string) {
  const res = await http.post('/api/auth/login').send({ username, password }).expect(200);
  return res.body.accessToken as string;
}

let admin: string;
let teacher: string;
let teacher2: string;
let student: string;
let student2: string;

beforeAll(async () => {
  app = await createApp();
  await app.init();
  http = request(app.getHttpServer());
  prisma = app.get(PrismaService);
  admin = await login('admin', 'admin123');
  for (const u of [`gv_${run}`, `gv2_${run}`])
    await http.post('/api/admin/users').set(auth(admin)).send({ username: u, fullName: 'GV Test', password: 'secret1' }).expect(201);
  teacher = await login(`gv_${run}`, 'secret1');
  teacher2 = await login(`gv2_${run}`, 'secret1');
  for (const u of [`hs_${run}`, `hs2_${run}`])
    await http.post('/api/auth/register').send({ username: u, fullName: 'HS Test', password: 'secret1' }).expect(201);
  student = await login(`hs_${run}`, 'secret1');
  student2 = await login(`hs2_${run}`, 'secret1');
});

afterAll(async () => {
  await app.close();
});

describe('auth-accounts', () => {
  it('rejects wrong password and duplicate usernames', async () => {
    const bad = await http.post('/api/auth/login').send({ username: 'admin', password: 'nope' }).expect(401);
    expect(bad.body.code).toBe('INVALID_CREDENTIALS');
    const dup = await http.post('/api/auth/register').send({ username: `HS_${run}`, fullName: 'x', password: 'secret1' }).expect(409);
    expect(dup.body.code).toBe('USERNAME_TAKEN');
  });

  it('checks the role on every request', async () => {
    await http.get('/api/exams').expect(401);
    const res = await http.get('/api/exams').set(auth(student)).expect(403);
    expect(res.body.code).toBe('FORBIDDEN');
    await http.get('/api/admin/users').set(auth(teacher)).expect(403);
    await http.get('/api/auth/me').set(auth(student)).expect(200);
  });
});

describe('question-bank', () => {
  let mine: string;
  it('creates, edits and protects questions', async () => {
    const created = await http
      .post('/api/questions')
      .set(auth(teacher))
      .send({ type: 'TRUE_FALSE', content: `Câu thử ${run}`, correct: true, topicId: 'TOP_NET', levelId: 'TH' })
      .expect(201);
    mine = created.body.id;
    expect(created.body.options.map((o: { code: string }) => o.code)).toEqual(['T', 'F']);
    const invalid = await http
      .post('/api/questions')
      .set(auth(teacher))
      .send({ type: 'SINGLE_CHOICE', content: 'x', options: [{ content: 'a', isCorrect: true }], topicId: 'TOP_NET', levelId: 'NB' })
      .expect(400);
    expect(invalid.body.code).toBe('QUESTION_INVALID');
    const shared = await http.put('/api/questions/Q_NET01').set(auth(teacher)).send({ type: 'TRUE_FALSE', content: 'x', correct: true, topicId: 'TOP_NET', levelId: 'NB' }).expect(403);
    expect(shared.body.code).toBe('QUESTION_NOT_OWNED');
    await http.get(`/api/questions/${mine}`).set(auth(teacher2)).expect(404);
    const clone = await http.post('/api/questions/Q_NET01/clone').set(auth(teacher)).expect(201);
    expect(clone.body.ownerId).toBeDefined();
    await http.delete(`/api/questions/${clone.body.id}`).set(auth(teacher)).expect(200);
  });

  it('locks a question once it is in a published exam (BR-04)', async () => {
    const exam = await http.post('/api/exams').set(auth(teacher)).send({ title: 'BR-04', type: 'QUIZ', durationMinutes: 10 }).expect(201);
    await http.put(`/api/exams/${exam.body.id}/questions`).set(auth(teacher)).send({ items: [{ questionId: mine, points: 10 }] }).expect(200);
    await http.post(`/api/exams/${exam.body.id}/publish`).set(auth(teacher)).expect(200);
    const res = await http.delete(`/api/questions/${mine}`).set(auth(teacher)).expect(409);
    expect(res.body.code).toBe('QUESTION_LOCKED');
  });
});

describe('exam flow', () => {
  let examId: string;
  let code: string;
  let correct: Record<string, string>;

  it('builds and publishes a quiz', async () => {
    const exam = await http
      .post('/api/exams')
      .set(auth(teacher))
      .send({ title: `Quiz ${run}`, type: 'QUIZ', durationMinutes: 15, maxAttempts: 2, scoringMethod: 'HIGHEST', showScoreImmediately: false })
      .expect(201);
    examId = exam.body.id;
    const short = await http.post(`/api/exams/${examId}/random`).set(auth(teacher)).send({ counts: { VD: 999 } }).expect(400);
    expect(short.body.code).toBe('NOT_ENOUGH_QUESTIONS');
    const pool = await http.get(`/api/exams/${examId}/random-pool?topicIds=TOP_NET`).set(auth(teacher)).expect(200);
    const byLevel = Object.fromEntries(pool.body.levels.map((l: { id: string; available: number }) => [l.id, l.available]));
    expect(byLevel.NB).toBeGreaterThanOrEqual(3);
    expect(byLevel.VDC).toBe(0);
    const picked = await http.post(`/api/exams/${examId}/random`).set(auth(teacher)).send({ counts: { NB: 3 }, topicIds: ['TOP_NET'] }).expect(200);
    expect(picked.body.questions).toHaveLength(3);
    expect(picked.body.totalPoints).toBe(10);
    // break the total, publish must refuse
    const items = picked.body.questions.map((q: { questionId: string }) => ({ questionId: q.questionId, points: 3 }));
    await http.put(`/api/exams/${examId}/questions`).set(auth(teacher)).send({ items }).expect(200);
    const notTen = await http.post(`/api/exams/${examId}/publish`).set(auth(teacher)).expect(409);
    expect(notTen.body.code).toBe('TOTAL_POINTS_NOT_10');
    expect(notTen.body.message).toContain('9');
    await http.post(`/api/exams/${examId}/split-points`).set(auth(teacher)).expect(200);
    const preview = await http.get(`/api/exams/${examId}/preview`).set(auth(teacher)).expect(200);
    expect(JSON.stringify(preview.body)).not.toContain('isCorrect');
    const pub = await http.post(`/api/exams/${examId}/publish`).set(auth(teacher)).expect(200);
    expect(pub.body.status).toBe('OPEN');
    expect(pub.body.code).toMatch(/^[A-Z0-9]{6}$/);
    code = pub.body.code;
    correct = Object.fromEntries(
      pub.body.questions.map((q: { id: string; options: { id: string; isCorrect: boolean }[] }) => [q.id, q.options.find((o) => o.isCorrect)!.id]),
    );
    await http.get(`/api/exams/${examId}`).set(auth(teacher2)).expect(404);
  });

  it('lets a student take it, with device lock and grading', async () => {
    const bad = await http.get('/api/join/ZZZZZZ').set(auth(student)).expect(404);
    expect(bad.body.code).toBe('INVALID_CODE');
    const info = await http.get(`/api/join/${code.toLowerCase()}`).set(auth(student)).expect(200);
    expect(info.body.attemptsLeft).toBe(2);
    const { body: started } = await http.post(`/api/join/${code}/start`).set(auth(student)).expect(200);
    const again = await http.post(`/api/join/${code}/start`).set(auth(student)).expect(200);
    expect(again.body).toEqual({ attemptId: started.attemptId, resumed: true });

    const s1 = await http.post(`/api/attempts/${started.attemptId}/session`).set(auth(student)).expect(200);
    expect(JSON.stringify(s1.body.questions)).not.toContain('isCorrect');
    const first = s1.body.questions[0].examQuestionId;
    await http
      .put(`/api/attempts/${started.attemptId}/answers/${first}`)
      .set({ ...auth(student), 'X-Attempt-Session': s1.body.sessionToken })
      .send({ optionId: correct[first] })
      .expect(200);
    const s2 = await http.post(`/api/attempts/${started.attemptId}/session`).set(auth(student)).expect(200);
    const locked = await http
      .put(`/api/attempts/${started.attemptId}/answers/${first}`)
      .set({ ...auth(student), 'X-Attempt-Session': s1.body.sessionToken })
      .send({ optionId: null })
      .expect(409);
    expect(locked.body.code).toBe('DEVICE_LOCKED');
    for (const q of s2.body.questions.slice(1))
      await http
        .put(`/api/attempts/${started.attemptId}/answers/${q.examQuestionId}`)
        .set({ ...auth(student), 'X-Attempt-Session': s2.body.sessionToken })
        .send({ optionId: correct[q.examQuestionId], flagged: true })
        .expect(200);
    await http.get(`/api/attempts/${started.attemptId}/result`).set(auth(student2)).expect(404);
    const sub = await http
      .post(`/api/attempts/${started.attemptId}/submit`)
      .set({ ...auth(student), 'X-Attempt-Session': s2.body.sessionToken })
      .expect(200);
    expect(sub.body.status).toBe('GRADED');
    const result = await http.get(`/api/attempts/${started.attemptId}/result`).set(auth(student)).expect(200);
    expect(result.body.showScore).toBe(false); // quiz without "show score immediately"
    expect(result.body.score).toBeNull();
    const db = await prisma.attempt.findUniqueOrThrow({ where: { id: started.attemptId } });
    expect(Number(db.score)).toBe(10);
  });

  it('rejects late answers and auto-submits expired attempts', async () => {
    const { body } = await http.post(`/api/join/${code}/start`).set(auth(student2)).expect(200);
    const s = await http.post(`/api/attempts/${body.attemptId}/session`).set(auth(student2)).expect(200);
    await prisma.attempt.update({ where: { id: body.attemptId }, data: { deadlineAt: new Date(Date.now() - 60_000) } });
    const late = await http
      .put(`/api/attempts/${body.attemptId}/answers/${s.body.questions[0].examQuestionId}`)
      .set({ ...auth(student2), 'X-Attempt-Session': s.body.sessionToken })
      .send({ optionId: s.body.questions[0].options[0].id })
      .expect(409);
    expect(late.body.code).toBe('ANSWER_TOO_LATE');
    await app.get(AutoSubmitScheduler).run();
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: body.attemptId } });
    expect(a.status).toBe('GRADED');
    expect(a.submitReason).toBe('TIMEOUT');
    expect(Number(a.score)).toBe(0);
  });

  it('submits attempts of a locked account', async () => {
    const { body } = await http.post(`/api/join/${code}/start`).set(auth(student)).expect(200);
    const users = await http.get(`/api/admin/users?q=hs_${run}`).set(auth(admin)).expect(200);
    const id = users.body.find((u: { username: string }) => u.username === `hs_${run}`).id;
    await http.patch(`/api/admin/users/${id}`).set(auth(admin)).send({ locked: true }).expect(200);
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: body.attemptId } });
    expect(a.submitReason).toBe('ACCOUNT_LOCKED');
    const res = await http.get('/api/auth/me').set(auth(student)).expect(401);
    expect(res.body.code).toBe('ACCOUNT_LOCKED');
    await http.patch(`/api/admin/users/${id}`).set(auth(admin)).send({ locked: false }).expect(200);
  });

  it('closes, publishes results and shows statistics', async () => {
    const pre = await http.get(`/api/exams/${examId}/close-preview`).set(auth(teacher)).expect(200);
    expect(pre.body.inProgressCount).toBe(0);
    const early = await http.post(`/api/exams/${examId}/publish-results`).set(auth(teacher)).expect(409);
    expect(early.body.code).toBe('EXAM_NOT_CLOSED');
    await http.post(`/api/exams/${examId}/close`).set(auth(teacher)).expect(200);
    const again = await http.post(`/api/exams/${examId}/close`).set(auth(teacher)).expect(409);
    expect(again.body.code).toBe('EXAM_ALREADY_CLOSED');
    await http.post(`/api/exams/${examId}/publish-results`).set(auth(teacher)).expect(200);
    const mine = await http.get('/api/me/attempts').set(auth(student)).expect(200);
    const row = mine.body.find((e: { examId: string }) => e.examId === examId);
    expect(row.officialScore).toBe(10); // HIGHEST of 10 and 0
    const stats = await http.get(`/api/exams/${examId}/stats`).set(auth(teacher)).expect(200);
    expect(stats.body.submitted).toBe(2);
    expect(stats.body.highest).toBe(10);
    expect(stats.body.lowest).toBe(0);
    const list = await http.get(`/api/exams/${examId}/attempts`).set(auth(teacher)).expect(200);
    expect(list.body).toHaveLength(3);
    const detail = await http.get(`/api/exams/${examId}/attempts/${list.body[0].attemptId}`).set(auth(teacher)).expect(200);
    expect(detail.body.events.length).toBeGreaterThan(0);
    const xlsx = await http.get(`/api/exams/${examId}/export`).set(auth(teacher)).expect(200);
    expect(xlsx.headers['content-disposition']).toContain('bao-cao-diem-');
    const stx = await http.get(`/api/exams/${examId}/reports/stats`).set(auth(teacher)).expect(200);
    expect(stx.headers['content-disposition']).toContain('thong-ke-diem-');
    expect(stx.headers['content-type']).toContain('spreadsheetml');
    const del = await http.delete(`/api/exams/${examId}`).set(auth(teacher)).expect(409);
    expect(del.body.code).toBe('EXAM_HAS_ATTEMPTS');
    const dash = await http.get('/api/teacher/dashboard').set(auth(teacher)).expect(200);
    expect(dash.body.totals.byStatus.PUBLISHED).toBeGreaterThanOrEqual(1);
    expect(dash.body.scores.graded).toBeGreaterThanOrEqual(2); // two students' official scores
    expect(dash.body.recent.some((r: { examId: string }) => r.examId === examId)).toBe(true);
    expect(dash.body.activity).toHaveLength(14);
    const other = await http.get('/api/teacher/dashboard').set(auth(teacher2)).expect(200);
    expect(other.body.recent.some((r: { examId: string }) => r.examId === examId)).toBe(false);
    await http.get('/api/teacher/dashboard').set(auth(student)).expect(403);
    await http.post(`/api/exams/${examId}/archive`).set(auth(teacher)).send({}).expect(200);
    const after = await http.get('/api/teacher/dashboard').set(auth(teacher)).expect(200);
    expect(after.body.recent.some((r: { examId: string }) => r.examId === examId)).toBe(false); // archived exams are left out
  });
});

describe('teacher classes and students', () => {
  it('keeps a class list and shows only the teacher\'s own results (BR-32, BR-33)', async () => {
    const me = await http.get('/api/auth/me').set(auth(student)).expect(200);
    const created = await http.post('/api/teacher/classes').set(auth(teacher)).send({ name: ' 12A1 ', description: 'Tin học' }).expect(201);
    expect(created.body).toMatchObject({ name: '12A1', memberCount: 0 });
    const dup = await http.post('/api/teacher/classes').set(auth(teacher)).send({ name: '12A1' }).expect(409);
    expect(dup.body.code).toBe('CLASS_NAME_TAKEN');
    await http.post('/api/teacher/classes').set(auth(teacher)).send({ name: '  ' }).expect(400);
    await http.post('/api/teacher/classes').set(auth(teacher2)).send({ name: '12A1' }).expect(201); // names are per teacher
    const cid = created.body.id;
    const added = await http.post(`/api/teacher/classes/${cid}/members`).set(auth(teacher))
      .send({ usernames: [`HS_${run}`, `gv2_${run}`, 'khong_co_ai', `hs_${run}`] }).expect(200);
    expect(added.body).toEqual({ added: [`hs_${run}`], notFound: ['khong_co_ai'], notStudent: [`gv2_${run}`], already: [] });
    const again = await http.post(`/api/teacher/classes/${cid}/members`).set(auth(teacher)).send({ usernames: [`hs_${run}`] }).expect(200);
    expect(again.body.already).toEqual([`hs_${run}`]);
    await http.post(`/api/teacher/classes/${cid}/members`).set(auth(teacher2)).send({ usernames: [`hs2_${run}`] }).expect(404);

    const roster = await http.get(`/api/teacher/students?classId=${cid}`).set(auth(teacher)).expect(200);
    expect(roster.body.map((s: { username: string }) => s.username)).toEqual([`hs_${run}`]);
    expect(roster.body[0].examsTaken).toBeGreaterThanOrEqual(1); // took the quiz in "exam flow"
    const all = await http.get('/api/teacher/students').set(auth(teacher)).expect(200);
    expect(all.body.some((s: { username: string }) => s.username === `hs2_${run}`)).toBe(true); // took my exam, in no class
    const detail = await http.get(`/api/teacher/students/${me.body.id}`).set(auth(teacher)).expect(200);
    expect(detail.body.classes.map((c: { name: string }) => c.name)).toEqual(['12A1']);
    expect(detail.body.exams.length).toBeGreaterThanOrEqual(1);

    await http.get(`/api/teacher/students/${me.body.id}`).set(auth(teacher2)).expect(404); // NFR-04
    const other = await http.get('/api/teacher/students').set(auth(teacher2)).expect(200);
    expect(other.body).toEqual([]);
    await http.get('/api/teacher/classes').set(auth(student)).expect(403);

    const dash = await http.get('/api/teacher/dashboard').set(auth(teacher)).expect(200);
    expect(dash.body.classes).toBe(1);
    await http.delete(`/api/teacher/classes/${cid}/members/${me.body.id}`).set(auth(teacher)).expect(200);
    await http.delete(`/api/teacher/classes/${cid}`).set(auth(teacher)).expect(200);
    const left = await http.get('/api/teacher/classes').set(auth(teacher)).expect(200);
    expect(left.body).toEqual([]);
    const still = await http.get(`/api/teacher/students/${me.body.id}`).set(auth(teacher)).expect(200); // attempts stay
    expect(still.body.exams.length).toBeGreaterThanOrEqual(1);
  });

  it('lets the admin create student accounts (FR-03)', async () => {
    const res = await http.post('/api/admin/users').set(auth(admin))
      .send({ username: `hs3_${run}`, fullName: 'HS Cấp sẵn', password: 'secret1', role: 'STUDENT' }).expect(201);
    expect(res.body.role).toBe('STUDENT');
    await login(`hs3_${run}`, 'secret1');
  });
});

describe('excel import and anti-cheat', () => {
  it('imports rows and reports bad rows', async () => {
    const tpl = await http.get('/api/questions/import/template').set(auth(teacher)).buffer(true).parse((res, cb) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    }).expect(200);
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(tpl.body);
    wb.worksheets[0].addRow(['SC', 'Thiếu đáp án', 'a', 'b', 'c', 'd', '', 'TOP_NET', '', 'NB']);
    const file = Buffer.from(await wb.xlsx.writeBuffer());
    const res = await http.post('/api/questions/import').set(auth(teacher)).attach('file', file, 'q.xlsx').expect(200);
    expect(res.body.imported).toBe(2);
    expect(res.body.errors).toEqual([{ row: 4, message: expect.any(String) }]);
  });

  it('auto-submits after more than 3 blurs on an exam', async () => {
    const now = Date.now();
    const exam = await http
      .post('/api/exams')
      .set(auth(teacher))
      .send({ title: `Exam ${run}`, type: 'EXAM', durationMinutes: 30, openAt: new Date(now - 60_000), closeAt: new Date(now + 3_600_000) })
      .expect(201);
    expect(exam.body.antiCheat).toBe(true);
    expect(exam.body.maxAttempts).toBe(1);
    await http.post(`/api/exams/${exam.body.id}/random`).set(auth(teacher)).send({ counts: { NB: 2 } }).expect(200);
    const pub = await http.post(`/api/exams/${exam.body.id}/publish`).set(auth(teacher)).expect(200);
    const { body } = await http.post(`/api/join/${pub.body.code}/start`).set(auth(student2)).expect(200);
    const s = await http.post(`/api/attempts/${body.attemptId}/session`).set(auth(student2)).expect(200);
    const h = { ...auth(student2), 'X-Attempt-Session': s.body.sessionToken };
    for (let i = 1; i <= 3; i++) {
      const r = await http.post(`/api/attempts/${body.attemptId}/events`).set(h).send({ type: 'BLUR' }).expect(200);
      expect(r.body.outcome).toBe('WARN');
    }
    const last = await http.post(`/api/attempts/${body.attemptId}/events`).set(h).send({ type: 'BLUR' }).expect(200);
    expect(last.body.outcome).toBe('AUTO_SUBMIT');
    const a = await prisma.attempt.findUniqueOrThrow({ where: { id: body.attemptId } });
    expect(a.submitReason).toBe('ANTI_CHEAT');
    const no = await http.get(`/api/join/${pub.body.code}`).set(auth(student2)).expect(409);
    expect(no.body.code).toBe('NO_ATTEMPTS_LEFT');
    // BR-36: the two report files exist only after the test ends
    for (const kind of ['scores', 'stats']) {
      const early = await http.get(`/api/exams/${exam.body.id}/reports/${kind}`).set(auth(teacher)).expect(409);
      expect(early.body.code).toBe('TEST_NOT_ENDED');
    }
    await http.post(`/api/exams/${exam.body.id}/close`).set(auth(teacher)).expect(200);
    const scores = await http.get(`/api/exams/${exam.body.id}/reports/scores`).set(auth(teacher)).expect(200);
    expect(scores.headers['content-disposition']).toContain('bao-cao-diem-');
    await http.get(`/api/exams/${exam.body.id}/reports/stats`).set(auth(teacher)).expect(200);
    await http.get(`/api/exams/${exam.body.id}/reports/stats`).set(auth(teacher2)).expect(404);
  });
});

describe('exercise-and-test', () => {
  it('Bài tập opens at publish, allows unlimited attempts and shows answers each time (BR-34, BR-35)', async () => {
    const exam = await http
      .post('/api/exams')
      .set(auth(teacher))
      .send({ title: `Bai tap ${run}`, type: 'QUIZ', durationMinutes: 10, showAnswers: true, openAt: new Date(Date.now() + 86_400_000) })
      .expect(201);
    expect(exam.body.maxAttempts).toBeNull();
    expect(exam.body.openAt).toBeNull();
    expect(exam.body.showScoreImmediately).toBe(true);
    await http.post(`/api/exams/${exam.body.id}/random`).set(auth(teacher)).send({ counts: { NB: 2 } }).expect(200);
    const pub = await http.post(`/api/exams/${exam.body.id}/publish`).set(auth(teacher)).expect(200);
    expect(pub.body.status).toBe('OPEN');
    for (let i = 0; i < 3; i++) {
      const info = await http.get(`/api/join/${pub.body.code}`).set(auth(student)).expect(200);
      expect(info.body.attemptsLeft).toBeNull();
      const { body } = await http.post(`/api/join/${pub.body.code}/start`).set(auth(student)).expect(200);
      const s = await http.post(`/api/attempts/${body.attemptId}/session`).set(auth(student)).expect(200);
      await http
        .post(`/api/attempts/${body.attemptId}/submit`)
        .set({ ...auth(student), 'X-Attempt-Session': s.body.sessionToken })
        .expect(200);
      const r = await http.get(`/api/attempts/${body.attemptId}/result`).set(auth(student)).expect(200);
      expect(r.body.showScore).toBe(true);
      expect(r.body.showAnswers).toBe(true);
    }
    await http.get(`/api/exams/${exam.body.id}/reports/scores`).set(auth(teacher)).expect(200);
  });
});
