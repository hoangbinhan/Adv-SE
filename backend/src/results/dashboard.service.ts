import { Injectable } from '@nestjs/common';
import { buildDashboard } from '../domain';
import { num } from '../common/util';
import { ExamsService } from '../exams/exams.service';
import { PrismaService } from '../prisma/prisma.service';

/** Spec teacher-dashboard: one read that sums up the teacher's own, non-archived exams. */
@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService, private exams: ExamsService) {}

  async forTeacher(teacherId: string) {
    const exams = await this.exams.list(teacherId); // also moves statuses forward by the clock (BR-09)
    const attempts = await this.prisma.attempt.findMany({
      where: { examId: { in: exams.map((e) => e.id) } },
      select: {
        id: true, examId: true, studentId: true, attemptNo: true, status: true, score: true, submittedAt: true, submitReason: true,
        student: { select: { fullName: true } },
      },
    });
    const classes = await this.prisma.classroom.count({ where: { teacherId } });
    const dashboard = buildDashboard({
      exams: exams.map((e) => ({ ...e, roundingStep: e.roundingStep ?? 0.25 })),
      attempts: attempts.map((a) => ({ ...a, score: num(a.score), studentName: a.student.fullName })),
      now: new Date(),
    });
    return { ...dashboard, classes };
  }
}
