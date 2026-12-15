/**
 * NFR-01 / NFR-02 check: 100 students save answers at the same time; prints p50/p95/max latency.
 * Usage: API_URL=http://localhost:3000/api TEACHER=gv01:gv123456 node dist/scripts/load-test.js [students=100]
 * Creates throw-away student accounts lt_<run>_<n> and one quiz.
 */
const API = process.env.API_URL || 'http://localhost:3000/api';
const STUDENTS = Number(process.argv[2]) || 100;
const ROUNDS = 5;

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data as any;
}
const bearer = (t: string) => ({ authorization: `Bearer ${t}` });

async function main() {
  const [tu, tp] = (process.env.TEACHER || 'gv01:gv123456').split(':');
  const teacher = (await call('POST', '/auth/login', { username: tu, password: tp })).accessToken;
  const exam = await call('POST', '/exams', { title: 'Load test', type: 'QUIZ', durationMinutes: 30 }, bearer(teacher));
  await call('POST', `/exams/${exam.id}/random`, { counts: { NB: 10 } }, bearer(teacher));
  const pub = await call('POST', `/exams/${exam.id}/publish`, undefined, bearer(teacher));
  const run = Date.now().toString(36);
  console.log(`exam ${pub.code}, preparing ${STUDENTS} students…`);
  const sessions = await Promise.all(
    Array.from({ length: STUDENTS }, async (_, i) => {
      const { accessToken } = await call('POST', '/auth/register', { username: `lt_${run}_${i}`, fullName: `Load ${i}`, password: 'secret1' });
      const { attemptId } = await call('POST', `/join/${pub.code}/start`, undefined, bearer(accessToken));
      const paper = await call('POST', `/attempts/${attemptId}/session`, undefined, bearer(accessToken));
      return { token: accessToken, attemptId, session: paper.sessionToken, questions: paper.questions };
    }),
  );
  const times: number[] = [];
  let failed = 0;
  for (let r = 0; r < ROUNDS; r++) {
    await Promise.all(
      sessions.map(async (s) => {
        const q = s.questions[r % s.questions.length];
        const t0 = performance.now();
        try {
          await call('PUT', `/attempts/${s.attemptId}/answers/${q.examQuestionId}`, { optionId: q.options[0].id }, {
            ...bearer(s.token), 'x-attempt-session': s.session,
          });
          times.push(performance.now() - t0);
        } catch {
          failed++;
        }
      }),
    );
  }
  times.sort((a, b) => a - b);
  const pct = (p: number) => times[Math.min(times.length - 1, Math.floor((p / 100) * times.length))].toFixed(0);
  console.log(`${times.length} saves, ${failed} failed; p50 ${pct(50)} ms, p95 ${pct(95)} ms, max ${times[times.length - 1].toFixed(0)} ms`);
  await call('POST', `/exams/${exam.id}/close`, undefined, bearer(teacher));
  if (failed || Number(pct(95)) > 1000) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
