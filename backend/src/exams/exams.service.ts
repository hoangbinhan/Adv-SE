import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { Exam, Prisma } from '@prisma/client';
import {
  allowedEditsFor, buildAttemptOrder, canArchiveExam, canDeleteExam, canPublish, computeDeadline, ExamSettings,
  availableByLevel, generateExamCode, isValidPoints, nextExamStatus, normalizeExamSettings, pickRandomByLevel, splitPoints, statusAfterPublish,
  sumPoints,
} from '../domain';
import { AppError, Errors } from '../common/errors';
import { num } from '../common/util';
import { GradingService, SnapshotOption } from '../grading/grading.service';
import { PrismaService } from '../prisma/prisma.service';
import { QuestionRepository, QuestionView } from '../question-bank/question.repository';
import { AttemptsGateway } from '../realtime/attempts.gateway';
import { ExamSettingsDto, RandomPickDto, SetQuestionsDto } from './dto';

const settingsOf = (e: Exam): ExamSettings => ({
  title: e.title,
  type: e.type,
  durationMinutes: e.durationMinutes,
  openAt: e.openAt,
  closeAt: e.closeAt,
  maxAttempts: e.maxAttempts,
  scoringMethod: e.scoringMethod,
  roundingStep: num(e.roundingStep) ?? 0.25,
  shuffleQuestions: e.shuffleQuestions,
  shuffleOptions: e.shuffleOptions,
  showAnswers: e.showAnswers,
  showScoreImmediately: e.showScoreImmediately,
  antiCheat: e.antiCheat,
  antiCheatAction: e.antiCheatAction,
});

export const examView = (e: Exam) => ({ ...e, roundingStep: num(e.roundingStep) });

@Injectable()
export class ExamsService {
  private readonly log = new Logger('ExamsService');
  constructor(
    private prisma: PrismaService,
    private questions: QuestionRepository,
    private grading: GradingService,
    private gateway: AttemptsGateway,
  ) {}

  /** BR-09: status is kept in step with the clock on every read and by the scheduler. */
  async sync<T extends Exam>(exam: T): Promise<T> {
    const next = nextExamStatus(exam, new Date());
    if (next === exam.status) return exam;
    const data: Prisma.ExamUpdateInput = { status: next };
    if (next === 'CLOSED') data.closedAt = new Date();
    const res = await this.prisma.exam.updateMany({ where: { id: exam.id, status: exam.status }, data });
    if (res.count) this.log.log(`exam ${exam.id}: ${exam.status} -> ${next}`);
    return { ...exam, ...(data as object), status: next };
  }

  @Interval(5000)
  async syncAll() {
    try {
      const exams = await this.prisma.exam.findMany({ where: { status: { in: ['SCHEDULED', 'OPEN'] } } });
      for (const e of exams) await this.sync(e);
    } catch (e) {
      this.log.error(`status sync failed: ${(e as Error).message}`);
    }
  }

  async owned(id: string, userId: string) {
    const exam = await this.prisma.exam.findFirst({ where: { id, ownerId: userId } });
    if (!exam) throw Errors.notFound('Đề');
    return this.sync(exam);
  }

  private settingsError(errors: string[]) {
    return new AppError('EXAM_SETTINGS_INVALID', errors[0], 400, { errors });
  }

  async list(userId: string, archived = false) {
    const exams = await this.prisma.exam.findMany({
      where: { ownerId: userId, archived },
      orderBy: { updatedAt: 'desc' },
      include: { _count: { select: { questions: true, attempts: true } } },
    });
    const out = [];
    for (const e of exams) out.push(examView(await this.sync(e)));
    return out;
  }

  async create(userId: string, dto: ExamSettingsDto) {
    const { settings, errors } = normalizeExamSettings(dto);
    if (errors.length) throw this.settingsError(errors);
    return examView(await this.prisma.exam.create({ data: { ...settings, ownerId: userId } }));
  }

  /** Question content: from Neo4j while DRAFT, from the snapshot once published (BR-04). */
  async detail(id: string, userId: string) {
    const exam = await this.owned(id, userId);
    const eqs = await this.prisma.examQuestion.findMany({ where: { examId: id }, orderBy: { position: 'asc' } });
    const live = exam.status === 'DRAFT' ? await this.questions.findByIds(eqs.map((q) => q.questionId)) : [];
    const byId = new Map(live.map((q) => [q.id, q]));
    const items = eqs.map((eq) => {
      const q = byId.get(eq.questionId);
      return {
        id: eq.id,
        questionId: eq.questionId,
        position: eq.position,
        points: num(eq.points),
        missing: exam.status === 'DRAFT' && !q,
        content: q?.content ?? eq.content,
        type: q?.type ?? eq.type,
        levelId: q?.levelId ?? eq.levelId,
        topicId: q?.topicId ?? eq.topicId,
        options: q?.options ?? (eq.options as unknown as SnapshotOption[]) ?? [],
      };
    });
    const attemptCount = await this.prisma.attempt.count({ where: { examId: id } });
    return {
      ...examView(exam),
      attemptCount,
      totalPoints: sumPoints(items.map((i) => i.points ?? 0)),
      questions: items,
    };
  }

  /** FR-09 for drafts, BR-06 after publishing (title + later close time only). */
  async update(id: string, userId: string, dto: ExamSettingsDto) {
    const exam = await this.owned(id, userId);
    const mode = allowedEditsFor(exam.status);
    if (mode === 'ALL') {
      const { settings, errors } = normalizeExamSettings(dto, settingsOf(exam));
      if (errors.length) throw this.settingsError(errors);
      return examView(await this.prisma.exam.update({ where: { id }, data: settings }));
    }
    if (mode === 'NONE') throw new AppError('EXAM_ALREADY_CLOSED', 'Đề đã đóng, không thể sửa', 409);
    const current = settingsOf(exam);
    const changed = (Object.keys(dto) as (keyof ExamSettingsDto)[]).filter((k) => {
      if (k === 'title' || k === 'closeAt') return false;
      const a = dto[k];
      const b = current[k as keyof ExamSettings];
      return (a instanceof Date ? a.getTime() : a) !== (b instanceof Date ? b.getTime() : b);
    });
    if (changed.length) throw new AppError('EDIT_NOT_ALLOWED', 'Đề đã xuất bản chỉ cho sửa tiêu đề và lùi giờ đóng', 409);
    const data: Prisma.ExamUpdateInput = {};
    if (dto.title !== undefined) {
      if (!dto.title.trim()) throw this.settingsError(['Tiêu đề không được để trống']);
      data.title = dto.title.trim();
    }
    let extended = false;
    if (dto.closeAt !== undefined && dto.closeAt?.getTime() !== exam.closeAt?.getTime()) {
      if (!dto.closeAt || (exam.closeAt && dto.closeAt.getTime() < exam.closeAt.getTime()) || dto.closeAt.getTime() <= Date.now())
        throw new AppError('EDIT_NOT_ALLOWED', 'Chỉ được lùi giờ đóng sang một thời điểm muộn hơn', 409);
      data.closeAt = dto.closeAt;
      extended = true;
    }
    const updated = await this.prisma.exam.update({ where: { id }, data });
    if (extended) await this.recomputeDeadlines(updated);
    return examView(updated);
  }

  /** FR-15: extending the close time moves the deadline of attempts in progress. */
  async recomputeDeadlines(exam: Exam) {
    const open = await this.prisma.attempt.findMany({ where: { examId: exam.id, status: 'IN_PROGRESS' } });
    for (const a of open) {
      const deadlineAt = computeDeadline(a.startedAt, exam.durationMinutes, exam.closeAt);
      if (deadlineAt.getTime() === a.deadlineAt.getTime()) continue;
      await this.prisma.attempt.update({ where: { id: a.id }, data: { deadlineAt } });
      this.gateway.emitToAttempt(a.id, 'deadline-changed', { deadlineAt: deadlineAt.toISOString() });
    }
  }

  private async assertDraft(id: string, userId: string) {
    const exam = await this.owned(id, userId);
    if (exam.status !== 'DRAFT') throw new AppError('EXAM_NOT_DRAFT', 'Chỉ sửa được câu hỏi khi đề còn Nháp', 409);
    return exam;
  }

  private async visibleQuestions(ids: string[], userId: string): Promise<Map<string, QuestionView>> {
    const found = await this.questions.findByIds(ids);
    return new Map(found.filter((q) => !q.ownerId || q.ownerId === userId).map((q) => [q.id, q]));
  }

  /** FR-10: replace the question list in the given order. */
  async setQuestions(id: string, userId: string, dto: SetQuestionsDto) {
    await this.assertDraft(id, userId);
    const ids = dto.items.map((i) => i.questionId);
    if (new Set(ids).size !== ids.length) throw new AppError('QUESTION_DUPLICATE', 'Một câu hỏi chỉ được dùng một lần trong đề');
    const bad = dto.items.find((i) => !isValidPoints(i.points));
    if (bad) throw new AppError('POINTS_INVALID', 'Điểm mỗi câu phải lớn hơn 0 và có tối đa 2 chữ số thập phân');
    const visible = await this.visibleQuestions(ids, userId);
    const missing = ids.filter((q) => !visible.has(q));
    if (missing.length) throw new AppError('QUESTION_MISSING', `Không tìm thấy ${missing.length} câu hỏi`, 400, { missing });
    await this.prisma.$transaction([
      this.prisma.examQuestion.deleteMany({ where: { examId: id } }),
      this.prisma.examQuestion.createMany({
        data: dto.items.map((i, position) => ({ examId: id, questionId: i.questionId, position, points: i.points })),
      }),
    ]);
    return this.detail(id, userId);
  }

  /** FR-11 / BR-08: random pick per level; points are then split evenly over the whole exam. */
  async random(id: string, userId: string, dto: RandomPickDto) {
    await this.assertDraft(id, userId);
    const counts = Object.fromEntries(
      Object.entries(dto.counts).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))]),
    );
    if (!Object.values(counts).some((v) => v > 0)) throw new AppError('RANDOM_EMPTY', 'Hãy nhập số câu cần bốc cho ít nhất một mức độ');
    const current = dto.replace ? [] : await this.prisma.examQuestion.findMany({ where: { examId: id }, orderBy: { position: 'asc' } });
    const pool = await this.questions.poolByLevel({ ownerId: userId, scope: 'all', topicIds: dto.topicIds, lessonIds: dto.lessonIds });
    const res = pickRandomByLevel(pool, counts, Math.random, current.map((c) => c.questionId));
    if (!res.ok) {
      const levels = await this.levelNames();
      const text = res.shortages
        .map((s) => `${levels.get(s.levelId) ?? s.levelId} cần ${s.requested}, chỉ còn ${s.available}`)
        .join('; ');
      throw new AppError('NOT_ENOUGH_QUESTIONS', `Không đủ câu: ${text}`, 400, { shortages: res.shortages });
    }
    const ids = [...current.map((c) => c.questionId), ...res.picked];
    const pts = splitPoints(ids.length);
    return this.setQuestions(id, userId, { items: ids.map((questionId, i) => ({ questionId, points: pts[i] })) });
  }

  /** FR-11: levels with how many questions can still be picked (empty levels have 0). */
  async randomPool(id: string, userId: string, q: { topicIds?: string[]; lessonIds?: string[]; replace?: boolean }) {
    await this.assertDraft(id, userId);
    const current = q.replace ? [] : await this.prisma.examQuestion.findMany({ where: { examId: id }, select: { questionId: true } });
    const pool = await this.questions.poolByLevel({ ownerId: userId, scope: 'all', topicIds: q.topicIds, lessonIds: q.lessonIds });
    const available = availableByLevel(pool, current.map((c) => c.questionId));
    const c = await this.questions.curriculum();
    return { levels: c.levels.map((l) => ({ id: l.id, name: l.name, available: available[l.id] ?? 0 })) };
  }

  private async levelNames() {
    const c = await this.questions.curriculum();
    return new Map(c.levels.map((l) => [l.id, l.name]));
  }

  /** FR-12 */
  async splitEvenly(id: string, userId: string) {
    await this.assertDraft(id, userId);
    const eqs = await this.prisma.examQuestion.findMany({ where: { examId: id }, orderBy: { position: 'asc' } });
    if (!eqs.length) throw new AppError('EXAM_EMPTY', 'Đề chưa có câu hỏi');
    const pts = splitPoints(eqs.length);
    await this.prisma.$transaction(eqs.map((eq, i) => this.prisma.examQuestion.update({ where: { id: eq.id }, data: { points: pts[i] } })));
    return this.detail(id, userId);
  }

  /** FR-13: what a student sees, without the correct answers. */
  async preview(id: string, userId: string) {
    const d = await this.detail(id, userId);
    const order = buildAttemptOrder(
      d.questions.map((q) => ({ id: q.id, type: (q.type ?? 'SINGLE_CHOICE') as 'SINGLE_CHOICE', optionIds: q.options.map((o) => o.id) })),
      { shuffleQuestions: d.shuffleQuestions, shuffleOptions: d.shuffleOptions },
    );
    const byId = new Map(d.questions.map((q) => [q.id, q]));
    return {
      title: d.title,
      durationMinutes: d.durationMinutes,
      totalPoints: d.totalPoints,
      questions: order.questionOrder.map((qid, i) => {
        const q = byId.get(qid)!;
        const opts = new Map(q.options.map((o) => [o.id, o]));
        return {
          number: i + 1,
          id: q.id,
          type: q.type,
          content: q.content,
          points: q.points,
          options: order.optionOrder[qid].map((oid) => ({ id: oid, content: opts.get(oid)!.content })),
        };
      }),
    };
  }

  /** FR-14, BR-05, BR-07: snapshot questions into Postgres and give the exam its code. */
  async publish(id: string, userId: string) {
    const exam = await this.owned(id, userId);
    const eqs = await this.prisma.examQuestion.findMany({ where: { examId: id }, orderBy: { position: 'asc' } });
    const now = new Date();
    const check = canPublish(
      { status: exam.status, questionCount: eqs.length, totalPoints: sumPoints(eqs.map((e) => num(e.points) ?? 0)), closeAt: exam.closeAt },
      now,
    );
    if (!check.ok) throw new AppError(check.code!, check.message!, 409);
    const { errors } = normalizeExamSettings({}, settingsOf(exam));
    if (errors.length) throw this.settingsError(errors);
    const found = await this.visibleQuestions(eqs.map((e) => e.questionId), userId);
    const missing = eqs.filter((e) => !found.has(e.questionId));
    if (missing.length)
      throw new AppError('QUESTION_MISSING', `Có ${missing.length} câu hỏi không còn trong ngân hàng, hãy gỡ khỏi đề`, 409, {
        missing: missing.map((m) => m.questionId),
      });
    const status = statusAfterPublish(exam, now);
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = generateExamCode();
      try {
        await this.prisma.$transaction([
          ...eqs.map((eq) => {
            const q = found.get(eq.questionId)!;
            return this.prisma.examQuestion.update({
              where: { id: eq.id },
              data: {
                content: q.content,
                type: q.type,
                levelId: q.levelId,
                topicId: q.topicId,
                options: q.options.map((o) => ({ id: o.id, code: o.code, content: o.content, isCorrect: o.isCorrect })),
              },
            });
          }),
          this.prisma.exam.update({
            where: { id, status: 'DRAFT' },
            data: {
              code,
              status,
              publishedAt: now,
              closedAt: status === 'CLOSED' ? now : null,
              ...(exam.type === 'QUIZ' ? { openAt: null } : {}), // BR-34: bài tập mở ngay
            },
          }),
        ]);
        return this.detail(id, userId);
      } catch (e) {
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue; // code taken, retry
        if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025')
          throw new AppError('EXAM_NOT_DRAFT', 'Đề đã được xuất bản', 409);
        throw e;
      }
    }
    throw new AppError('CODE_GENERATION_FAILED', 'Không tạo được mã đề, hãy thử lại', 500);
  }

  async closePreview(id: string, userId: string) {
    await this.owned(id, userId);
    return { inProgressCount: await this.prisma.attempt.count({ where: { examId: id, status: 'IN_PROGRESS' } }) };
  }

  /** FR-16: close early and submit every attempt in progress. */
  async close(id: string, userId: string) {
    const exam = await this.owned(id, userId);
    if (exam.status === 'CLOSED' || exam.status === 'PUBLISHED')
      throw new AppError('EXAM_ALREADY_CLOSED', 'Đề đã đóng, không thể mở lại', 409);
    if (exam.status === 'DRAFT') throw new AppError('EXAM_NOT_PUBLISHED', 'Đề chưa xuất bản', 409);
    const now = new Date();
    await this.prisma.exam.update({
      where: { id },
      data: { status: 'CLOSED', closedAt: now, closeAt: exam.closeAt && exam.closeAt < now ? exam.closeAt : now },
    });
    const open = await this.prisma.attempt.findMany({ where: { examId: id, status: 'IN_PROGRESS' }, select: { id: true } });
    for (const a of open) await this.grading.submit(a.id, 'EXAM_CLOSED');
    return { ...(await this.detail(id, userId)), submittedCount: open.length };
  }

  /** FR-33 */
  async duplicate(id: string, userId: string) {
    const exam = await this.owned(id, userId);
    const eqs = await this.prisma.examQuestion.findMany({ where: { examId: id }, orderBy: { position: 'asc' } });
    const copy = await this.prisma.exam.create({
      data: {
        ...settingsOf(exam),
        title: `${exam.title} (bản sao)`,
        ownerId: userId,
        questions: { create: eqs.map((e) => ({ questionId: e.questionId, position: e.position, points: e.points })) },
      },
    });
    return examView(copy);
  }

  /** BR-24 */
  async archive(id: string, userId: string, archived = true) {
    const exam = await this.owned(id, userId);
    const attemptCount = await this.prisma.attempt.count({ where: { examId: id } });
    if (archived && !canArchiveExam({ status: exam.status, attemptCount }))
      throw new AppError('EXAM_STILL_OPEN', 'Đóng bài trước khi lưu trữ', 409);
    return examView(await this.prisma.exam.update({ where: { id }, data: { archived } }));
  }

  async remove(id: string, userId: string) {
    const exam = await this.owned(id, userId);
    const attemptCount = await this.prisma.attempt.count({ where: { examId: id } });
    if (!canDeleteExam({ status: exam.status, attemptCount })) {
      if (attemptCount) throw new AppError('EXAM_HAS_ATTEMPTS', 'Đề đã có người làm, chỉ có thể lưu trữ', 409);
      throw new AppError('EXAM_NOT_DRAFT', 'Chỉ xóa được đề Nháp, đề đã xuất bản hãy lưu trữ', 409);
    }
    await this.prisma.exam.delete({ where: { id } });
    return { deleted: true };
  }
}
