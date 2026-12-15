import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { SubmitReason } from '@prisma/client';
import { gradeAttempt, LATE_ANSWER_GRACE_SECONDS, roundToStep } from '../domain';
import { num } from '../common/util';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsGateway } from '../realtime/attempts.gateway';

/** Snapshot option stored in ExamQuestion.options (BR-04). */
export interface SnapshotOption {
  id: string;
  content: string;
  isCorrect: boolean;
}

@Injectable()
export class GradingService {
  private readonly log = new Logger('GradingService');
  constructor(private prisma: PrismaService, private gateway: AttemptsGateway) {}

  /**
   * FR-26/FR-27: submit then grade at once. Idempotent: only the call that moves the attempt
   * out of IN_PROGRESS does the work (BR-15), later calls just return the attempt.
   */
  async submit(attemptId: string, reason: SubmitReason) {
    const now = new Date();
    const moved = await this.prisma.attempt.updateMany({
      where: { id: attemptId, status: 'IN_PROGRESS' },
      data: { status: 'SUBMITTED', submittedAt: now, submitReason: reason },
    });
    if (moved.count === 1) {
      await this.prisma.attemptEvent.create({ data: { attemptId, type: 'SUBMIT', meta: { reason } } });
      await this.grade(attemptId);
      this.gateway.emitToAttempt(attemptId, 'submitted', { reason });
    }
    return this.prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  }

  async grade(attemptId: string) {
    const attempt = await this.prisma.attempt.findUniqueOrThrow({
      where: { id: attemptId },
      include: { exam: { include: { questions: true } }, answers: true },
    });
    const questions = attempt.exam.questions.map((q) => ({
      id: q.id,
      points: num(q.points) ?? 0,
      correctOptionId: ((q.options as unknown as SnapshotOption[]) ?? []).find((o) => o.isCorrect)?.id ?? '',
    }));
    const chosen = new Map(attempt.answers.map((a) => [a.examQuestionId, a.optionId]));
    const { perQuestion, rawScore } = gradeAttempt(questions, chosen);
    const score = roundToStep(rawScore, num(attempt.exam.roundingStep) ?? 0.25);
    await this.prisma.$transaction([
      ...perQuestion
        .filter((p) => chosen.has(p.id))
        .map((p) =>
          this.prisma.answer.update({
            where: { attemptId_examQuestionId: { attemptId, examQuestionId: p.id } },
            data: { isCorrect: p.isCorrect, pointsAwarded: p.points },
          }),
        ),
      this.prisma.attempt.update({
        where: { id: attemptId },
        data: { status: 'GRADED', gradedAt: new Date(), rawScore, score },
      }),
    ]);
  }

  /** BR-27: locking an account submits its attempts in progress. */
  async autoSubmitForUser(studentId: string) {
    const open = await this.prisma.attempt.findMany({ where: { studentId, status: 'IN_PROGRESS' }, select: { id: true } });
    for (const a of open) await this.submit(a.id, 'ACCOUNT_LOCKED');
    return open.length;
  }

  /** Re-grade attempts stuck in SUBMITTED (e.g. a crash between submit and grade). */
  async gradePending() {
    const stuck = await this.prisma.attempt.findMany({ where: { status: 'SUBMITTED' }, select: { id: true } });
    for (const a of stuck) await this.grade(a.id);
  }
}

/** BR-13 / BR-16: submits attempts whose time is over, also right after a restart. */
@Injectable()
export class AutoSubmitScheduler implements OnApplicationBootstrap {
  private readonly log = new Logger('AutoSubmitScheduler');
  private running = false;
  constructor(private prisma: PrismaService, private grading: GradingService) {}

  onApplicationBootstrap() {
    void this.run();
  }

  @Interval(5000)
  async run() {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const expired = await this.prisma.attempt.findMany({
        where: { status: 'IN_PROGRESS', deadlineAt: { lt: new Date(now.getTime() - LATE_ANSWER_GRACE_SECONDS * 1000) } },
        select: { id: true },
        take: 500,
      });
      for (const a of expired) await this.grading.submit(a.id, 'TIMEOUT');
      const closed = await this.prisma.attempt.findMany({
        where: { status: 'IN_PROGRESS', exam: { status: { in: ['CLOSED', 'PUBLISHED'] } } },
        select: { id: true },
        take: 500,
      });
      for (const a of closed) await this.grading.submit(a.id, 'EXAM_CLOSED');
      await this.grading.gradePending();
    } catch (e) {
      this.log.error(`auto submit failed: ${(e as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
