import { Injectable } from '@nestjs/common';
import { Attempt, Exam, Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { acceptsAnswerAt, BLUR_LIMIT, blurOutcome, buildAttemptOrder, computeDeadline, joinCheck } from '../domain';
import { AppError, Errors } from '../common/errors';
import { formatVN } from '../common/util';
import { ExamsService } from '../exams/exams.service';
import { GradingService, SnapshotOption } from '../grading/grading.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsGateway } from '../realtime/attempts.gateway';
import { SaveAnswerDto } from './dto';

const JOIN_ERRORS = {
  INVALID_CODE: () => new AppError('INVALID_CODE', 'Mã vào thi không đúng', 404),
  NOT_OPEN_YET: (e: Exam) =>
    new AppError('NOT_OPEN_YET', e.openAt ? `Bài thi mở lúc ${formatVN(e.openAt)}` : 'Bài thi chưa mở', 409, {
      openAt: e.openAt,
    }),
  EXAM_ENDED: () => new AppError('EXAM_ENDED', 'Bài thi đã kết thúc', 409),
  NO_ATTEMPTS_LEFT: () => new AppError('NO_ATTEMPTS_LEFT', 'Bạn đã hết lượt làm bài', 409),
};

const closed = () => new AppError('ATTEMPT_CLOSED', 'Lượt làm đã kết thúc', 409);
const deviceLocked = () => new AppError('DEVICE_LOCKED', 'Bài làm đã được mở trên thiết bị khác', 409);

@Injectable()
export class AttemptsService {
  constructor(
    private prisma: PrismaService,
    private exams: ExamsService,
    private grading: GradingService,
    private gateway: AttemptsGateway,
  ) {}

  private async examByCode(code: string) {
    const exam = await this.prisma.exam.findUnique({
      where: { code: code.trim().toUpperCase() },
      include: { _count: { select: { questions: true } } },
    });
    return exam ? this.exams.sync(exam) : null;
  }

  private async check(code: string, studentId: string) {
    const exam = await this.examByCode(code);
    const [attemptsUsed, inProgress] = exam
      ? await Promise.all([
          this.prisma.attempt.count({ where: { examId: exam.id, studentId } }),
          this.prisma.attempt.findFirst({ where: { examId: exam.id, studentId, status: 'IN_PROGRESS' } }),
        ])
      : [0, null];
    const res = joinCheck(exam, new Date(), { attemptsUsed, hasInProgress: !!inProgress });
    if (!res.ok) throw res.error === 'NOT_OPEN_YET' ? JOIN_ERRORS.NOT_OPEN_YET(exam!) : JOIN_ERRORS[res.error]();
    return { exam: exam!, res, inProgress, attemptsUsed };
  }

  /** FR-17: what the student sees before starting. */
  async joinInfo(code: string, studentId: string) {
    const { exam, res, inProgress } = await this.check(code, studentId);
    return {
      examId: exam.id,
      code: exam.code,
      title: exam.title,
      type: exam.type,
      durationMinutes: exam.durationMinutes,
      effectiveMinutes: res.effectiveMinutes,
      late: res.late,
      closeAt: exam.closeAt,
      questionCount: exam._count.questions,
      maxAttempts: exam.maxAttempts,
      attemptsLeft: res.attemptsLeft,
      antiCheat: exam.antiCheat,
      resume: res.resume,
      attemptId: inProgress?.id ?? null,
    };
  }

  /** FR-18, BR-10, BR-12: create the attempt or resume the one in progress. */
  async start(code: string, studentId: string) {
    const { exam, res, inProgress, attemptsUsed } = await this.check(code, studentId);
    if (res.resume && inProgress) return { attemptId: inProgress.id, resumed: true };
    const eqs = await this.prisma.examQuestion.findMany({ where: { examId: exam.id }, orderBy: { position: 'asc' } });
    const order = buildAttemptOrder(
      eqs.map((q) => ({
        id: q.id,
        type: q.type ?? 'SINGLE_CHOICE',
        optionIds: ((q.options as unknown as SnapshotOption[]) ?? []).map((o) => o.id),
      })),
      { shuffleQuestions: exam.shuffleQuestions, shuffleOptions: exam.shuffleOptions },
    );
    const now = new Date();
    try {
      const attempt = await this.prisma.attempt.create({
        data: {
          examId: exam.id,
          studentId,
          attemptNo: attemptsUsed + 1,
          startedAt: now,
          deadlineAt: computeDeadline(now, exam.durationMinutes, exam.closeAt),
          questionOrder: order.questionOrder,
          optionOrder: order.optionOrder,
          events: { create: { type: 'START' } },
        },
      });
      return { attemptId: attempt.id, resumed: false };
    } catch (e) {
      // two tabs pressing Start at once: the unique (exam, student, attemptNo) keeps one attempt
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const again = await this.prisma.attempt.findFirst({ where: { examId: exam.id, studentId, status: 'IN_PROGRESS' } });
        if (again) return { attemptId: again.id, resumed: true };
      }
      throw e;
    }
  }

  async own(attemptId: string, studentId: string) {
    const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId }, include: { exam: true } });
    if (!attempt || attempt.studentId !== studentId) throw Errors.notFound('Lượt làm');
    return attempt;
  }

  async status(attemptId: string, studentId: string) {
    const a = await this.own(attemptId, studentId);
    return { id: a.id, status: a.status, examId: a.examId, examTitle: a.exam.title, deadlineAt: a.deadlineAt, submittedAt: a.submittedAt };
  }

  /** BR-14 / FR-21: one device at a time; the newest device takes over. */
  async openSession(attemptId: string, studentId: string) {
    const attempt = await this.own(attemptId, studentId);
    if (attempt.status !== 'IN_PROGRESS') throw closed();
    const session = randomUUID();
    const takeover = !!attempt.activeSession;
    await this.prisma.attempt.update({
      where: { id: attemptId },
      data: { activeSession: session, events: { create: { type: takeover ? 'DEVICE_TAKEOVER' : 'RESUME' } } },
    });
    if (takeover) this.gateway.emitToAttempt(attemptId, 'locked', { reason: 'DEVICE_LOCKED', session });
    return { ...(await this.paper(attempt)), sessionToken: session };
  }

  /** The paper in this attempt's own order, never with the correct answers. */
  private async paper(attempt: Attempt & { exam: Exam }) {
    const [eqs, answers] = await Promise.all([
      this.prisma.examQuestion.findMany({ where: { examId: attempt.examId } }),
      this.prisma.answer.findMany({ where: { attemptId: attempt.id } }),
    ]);
    const byId = new Map(eqs.map((q) => [q.id, q]));
    const saved = new Map(answers.map((a) => [a.examQuestionId, a]));
    const optionOrder = attempt.optionOrder as Record<string, string[]>;
    return {
      attemptId: attempt.id,
      examTitle: attempt.exam.title,
      examType: attempt.exam.type,
      antiCheat: attempt.exam.antiCheat,
      antiCheatAction: attempt.exam.antiCheatAction,
      blurLimit: BLUR_LIMIT,
      blurCount: attempt.blurCount,
      startedAt: attempt.startedAt,
      deadlineAt: attempt.deadlineAt,
      serverNow: new Date(),
      questions: attempt.questionOrder
        .filter((id) => byId.has(id))
        .map((id, i) => {
          const q = byId.get(id)!;
          const opts = new Map(((q.options as unknown as SnapshotOption[]) ?? []).map((o) => [o.id, o]));
          const a = saved.get(id);
          return {
            number: i + 1,
            examQuestionId: id,
            type: q.type,
            content: q.content,
            points: Number(q.points),
            options: (optionOrder[id] ?? [...opts.keys()]).filter((oid) => opts.has(oid)).map((oid) => ({ id: oid, content: opts.get(oid)!.content })),
            selectedOptionId: a?.optionId ?? null,
            flagged: a?.flagged ?? false,
          };
        }),
    };
  }

  private assertActive(attempt: Attempt, session?: string) {
    if (attempt.status !== 'IN_PROGRESS') throw closed();
    if (!session || attempt.activeSession !== session) throw deviceLocked();
  }

  /** FR-19, BR-16 */
  async saveAnswer(attemptId: string, examQuestionId: string, studentId: string, dto: SaveAnswerDto, session?: string) {
    const attempt = await this.own(attemptId, studentId);
    this.assertActive(attempt, session);
    const now = new Date();
    if (!acceptsAnswerAt(attempt.deadlineAt, now)) {
      await this.prisma.attemptEvent.create({ data: { attemptId, type: 'SAVE_REJECTED', meta: { examQuestionId } } });
      throw new AppError('ANSWER_TOO_LATE', 'Đã quá hạn nộp, câu trả lời không được ghi nhận', 409);
    }
    const eq = await this.prisma.examQuestion.findFirst({ where: { id: examQuestionId, examId: attempt.examId } });
    if (!eq) throw Errors.notFound('Câu hỏi');
    const optionId = dto.optionId ?? null;
    if (optionId && !((eq.options as unknown as SnapshotOption[]) ?? []).some((o) => o.id === optionId))
      throw new AppError('OPTION_INVALID', 'Phương án không hợp lệ');
    const data: Prisma.AnswerUncheckedUpdateInput = { savedAt: now };
    if (dto.optionId !== undefined) data.optionId = optionId;
    if (dto.flagged !== undefined) data.flagged = dto.flagged;
    const a = await this.prisma.answer.upsert({
      where: { attemptId_examQuestionId: { attemptId, examQuestionId } },
      create: { attemptId, examQuestionId, optionId, flagged: dto.flagged ?? false, savedAt: now },
      update: data,
    });
    return { examQuestionId, optionId: a.optionId, flagged: a.flagged, savedAt: a.savedAt };
  }

  /** FR-22, BR-17 */
  async event(attemptId: string, studentId: string, type: 'BLUR' | 'COPY', session?: string) {
    const attempt = await this.own(attemptId, studentId);
    this.assertActive(attempt, session);
    if (type === 'COPY') {
      await this.prisma.attemptEvent.create({ data: { attemptId, type } });
      return { outcome: 'LOG' as const };
    }
    const updated = await this.prisma.attempt.update({
      where: { id: attemptId },
      data: { blurCount: { increment: 1 }, events: { create: { type: 'BLUR' } } },
    });
    const outcome = attempt.exam.antiCheat ? blurOutcome(updated.blurCount, attempt.exam.antiCheatAction) : 'LOG';
    if (outcome === 'AUTO_SUBMIT') await this.grading.submit(attemptId, 'ANTI_CHEAT');
    return { outcome, blurCount: updated.blurCount, limit: BLUR_LIMIT };
  }

  /** FR-26: manual submit. A device that lost the session cannot submit. */
  async submit(attemptId: string, studentId: string, session?: string) {
    const attempt = await this.own(attemptId, studentId);
    if (attempt.status === 'IN_PROGRESS') {
      if (!session || attempt.activeSession !== session) throw deviceLocked();
      await this.grading.submit(attemptId, 'MANUAL');
    }
    const a = await this.prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } });
    return { attemptId, status: a.status, submittedAt: a.submittedAt, submitReason: a.submitReason };
  }
}
