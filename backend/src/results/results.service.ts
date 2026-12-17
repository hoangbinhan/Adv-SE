import { Injectable } from '@nestjs/common';
import { Attempt, Exam } from '@prisma/client';
import ExcelJS from 'exceljs';
import {
  buildStats, canExportReports, canPublishResults, EXAM_TYPE_LABEL, GRADE_BANDS, gradeBand, officialScore, PASS_MARK, resultVisibility,
  scoreSummary,
} from '../domain';
import { AppError, Errors } from '../common/errors';
import { formatVN, num } from '../common/util';
import { ExamsService } from '../exams/exams.service';
import { SnapshotOption } from '../grading/grading.service';
import { PrismaService } from '../prisma/prisma.service';

const LEVEL_VN: Record<string, string> = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng', VDC: 'Vận dụng cao' };

const REASON_VN: Record<string, string> = {
  MANUAL: 'Tự nộp',
  TIMEOUT: 'Hết giờ',
  EXAM_CLOSED: 'Đóng bài',
  ANTI_CHEAT: 'Vi phạm rời màn hình',
  ACCOUNT_LOCKED: 'Tài khoản bị khóa',
};

@Injectable()
export class ResultsService {
  constructor(private prisma: PrismaService, private exams: ExamsService) {}

  /** FR-30, BR-23 */
  async publishResults(examId: string, teacherId: string) {
    const exam = await this.exams.owned(examId, teacherId);
    const ungradedCount = await this.prisma.attempt.count({ where: { examId, status: { not: 'GRADED' } } });
    const check = canPublishResults({ status: exam.status, ungradedCount });
    if (!check.ok) throw new AppError(check.code!, check.message!, 409);
    await this.prisma.exam.update({ where: { id: examId }, data: { status: 'PUBLISHED', resultsPublishedAt: new Date() } });
    return this.exams.detail(examId, teacherId);
  }

  private visibility(exam: Exam, attempt: Attempt, attemptsUsed: number) {
    return resultVisibility({ exam, attempt, attemptsUsed });
  }

  /** FR-29: the student's own history, scores only where BR-22 allows. */
  async myAttempts(studentId: string) {
    const attempts = await this.prisma.attempt.findMany({
      where: { studentId },
      include: { exam: true },
      orderBy: [{ startedAt: 'desc' }],
    });
    const byExam = new Map<string, typeof attempts>();
    for (const a of attempts) byExam.set(a.examId, [...(byExam.get(a.examId) ?? []), a]);
    const out = [];
    for (const list of byExam.values()) {
      const exam = await this.exams.sync(list[0].exam);
      const ordered = [...list].sort((a, b) => a.attemptNo - b.attemptNo);
      const rows = ordered.map((a) => {
        const v = this.visibility(exam, a, list.length);
        return {
          attemptId: a.id,
          attemptNo: a.attemptNo,
          status: a.status,
          startedAt: a.startedAt,
          submittedAt: a.submittedAt,
          submitReason: a.submitReason,
          score: v.showScore ? num(a.score) : null,
          scoreVisible: v.showScore,
        };
      });
      const visible = rows.filter((r) => r.scoreVisible && r.status === 'GRADED').map((r) => r.score as number);
      const allVisible = visible.length === ordered.filter((a) => a.status === 'GRADED').length;
      out.push({
        examId: exam.id,
        title: exam.title,
        type: exam.type,
        status: exam.status,
        scoringMethod: exam.scoringMethod,
        officialScore: allVisible ? officialScore(visible, exam.scoringMethod, num(exam.roundingStep) ?? 0.25) : null,
        attempts: rows,
      });
    }
    return out;
  }

  /** FR-28: one attempt, with the correct answers only when BR-28 allows. */
  async attemptResult(attemptId: string, studentId: string) {
    const attempt = await this.prisma.attempt.findUnique({ where: { id: attemptId }, include: { exam: true } });
    if (!attempt || attempt.studentId !== studentId) throw Errors.notFound('Lượt làm');
    if (attempt.status === 'IN_PROGRESS') throw new AppError('ATTEMPT_IN_PROGRESS', 'Bài làm chưa được nộp', 409);
    const exam = await this.exams.sync(attempt.exam);
    const used = await this.prisma.attempt.count({ where: { examId: exam.id, studentId } });
    const v = this.visibility(exam, attempt, used);
    return { ...v, ...(await this.paperWithAnswers(attempt, exam, v.showAnswers, v.showScore)) };
  }

  private async paperWithAnswers(attempt: Attempt, exam: Exam, showAnswers: boolean, showScore: boolean) {
    const [eqs, answers] = await Promise.all([
      this.prisma.examQuestion.findMany({ where: { examId: exam.id } }),
      this.prisma.answer.findMany({ where: { attemptId: attempt.id } }),
    ]);
    const byId = new Map(eqs.map((q) => [q.id, q]));
    const saved = new Map(answers.map((a) => [a.examQuestionId, a]));
    const optionOrder = attempt.optionOrder as Record<string, string[]>;
    return {
      attemptId: attempt.id,
      examId: exam.id,
      examTitle: exam.title,
      attemptNo: attempt.attemptNo,
      status: attempt.status,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      submitReason: attempt.submitReason,
      score: showScore ? num(attempt.score) : null,
      rawScore: showScore ? num(attempt.rawScore) : null,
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
            points: num(q.points),
            selectedOptionId: a?.optionId ?? null,
            isCorrect: showAnswers ? (a?.isCorrect ?? false) : null,
            pointsAwarded: showAnswers ? (num(a?.pointsAwarded) ?? 0) : null,
            options: (optionOrder[id] ?? [...opts.keys()])
              .filter((oid) => opts.has(oid))
              .map((oid) => ({ id: oid, content: opts.get(oid)!.content, isCorrect: showAnswers ? opts.get(oid)!.isCorrect : undefined })),
          };
        }),
    };
  }

  /** Official score per student (BR-21) from graded attempts. */
  private async officialByStudent(exam: Exam) {
    const attempts = await this.prisma.attempt.findMany({
      where: { examId: exam.id, status: 'GRADED' },
      include: { student: { select: { id: true, username: true, fullName: true } } },
      orderBy: { attemptNo: 'asc' },
    });
    const byStudent = new Map<string, typeof attempts>();
    for (const a of attempts) byStudent.set(a.studentId, [...(byStudent.get(a.studentId) ?? []), a]);
    const step = num(exam.roundingStep) ?? 0.25;
    return {
      attempts,
      students: [...byStudent.values()].map((list) => ({
        student: list[0].student,
        attemptCount: list.length,
        lastSubmittedAt: list[list.length - 1].submittedAt,
        official: officialScore(list.map((a) => num(a.score) ?? 0), exam.scoringMethod, step) ?? 0,
      })),
    };
  }

  /** FR-31 */
  async stats(examId: string, teacherId: string) {
    const exam = await this.exams.owned(examId, teacherId);
    const { attempts, students } = await this.officialByStudent(exam);
    const eqs = await this.prisma.examQuestion.findMany({ where: { examId }, orderBy: { position: 'asc' } });
    const answers = await this.prisma.answer.groupBy({
      by: ['examQuestionId'],
      where: { attemptId: { in: attempts.map((a) => a.id) }, isCorrect: true },
      _count: true,
    });
    const correct = new Map(answers.map((a) => [a.examQuestionId, a._count]));
    const stats = buildStats(
      students.map((s) => s.official),
      eqs.map((q) => ({ examQuestionId: q.id, correct: correct.get(q.id) ?? 0, total: attempts.length })),
    );
    return {
      ...stats,
      questions: stats.questions.map((s, i) => ({ ...s, position: i + 1, content: eqs[i].content, levelId: eqs[i].levelId })),
    };
  }

  /** FR-32 */
  async attemptsList(examId: string, teacherId: string) {
    await this.exams.owned(examId, teacherId);
    const attempts = await this.prisma.attempt.findMany({
      where: { examId },
      include: { student: { select: { id: true, username: true, fullName: true } } },
      orderBy: [{ student: { username: 'asc' } }, { attemptNo: 'asc' }],
    });
    return attempts.map((a) => ({
      attemptId: a.id,
      student: a.student,
      attemptNo: a.attemptNo,
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      submitReason: a.submitReason,
      score: num(a.score),
      blurCount: a.blurCount,
    }));
  }

  async attemptDetail(examId: string, attemptId: string, teacherId: string) {
    const exam = await this.exams.owned(examId, teacherId);
    const attempt = await this.prisma.attempt.findFirst({
      where: { id: attemptId, examId },
      include: { student: { select: { id: true, username: true, fullName: true } }, events: { orderBy: { at: 'asc' } } },
    });
    if (!attempt) throw Errors.notFound('Lượt làm');
    return {
      student: attempt.student,
      blurCount: attempt.blurCount,
      events: attempt.events,
      ...(await this.paperWithAnswers(attempt, exam, true, true)),
    };
  }

  /** BR-36: the export guard shared by both report files. */
  private async exportable(examId: string, teacherId: string) {
    const exam = await this.exams.owned(examId, teacherId);
    const check = canExportReports(exam);
    if (!check.ok) throw new AppError(check.code!, check.message!, 409);
    return exam;
  }

  private sheetHeader(ws: ExcelJS.Worksheet, exam: Exam, title: string) {
    ws.addRow([title]).font = { bold: true, size: 14 };
    ws.addRow([exam.title]).font = { bold: true };
    const rows: [string, string][] = [
      ['Loại', EXAM_TYPE_LABEL[exam.type]],
      ['Mã đề', exam.code ?? ''],
      ['Giờ mở', exam.openAt ? formatVN(exam.openAt) : exam.publishedAt ? `${formatVN(exam.publishedAt)} (khi xuất bản)` : ''],
      ['Giờ đóng', exam.closeAt ? formatVN(exam.closeAt) : 'Không đặt'],
      ['Thời lượng', `${exam.durationMinutes} phút`],
      ['Ngày xuất', formatVN(new Date())],
    ];
    for (const r of rows) ws.addRow(r).getCell(1).font = { bold: true };
    ws.addRow([]);
  }

  private static headerRow(row: ExcelJS.Row) {
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    row.eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4338CA' } }));
  }

  private static file(kind: string, exam: Exam) {
    return `${kind}-${exam.code ?? exam.id.slice(0, 6)}.xlsx`;
  }

  /** FR-39: file báo cáo điểm, one row per student who has a graded attempt. */
  async scoreReport(examId: string, teacherId: string) {
    const exam = await this.exportable(examId, teacherId);
    const { attempts, students } = await this.officialByStudent(exam);
    const blurs = await this.prisma.attempt.groupBy({ by: ['studentId'], where: { examId }, _sum: { blurCount: true } });
    const blurBy = new Map(blurs.map((b) => [b.studentId, b._sum.blurCount ?? 0]));
    const memberships = await this.prisma.classMember.findMany({
      where: { studentId: { in: students.map((s) => s.student.id) }, classroom: { teacherId } },
      select: { studentId: true, classroom: { select: { name: true } } },
    });
    const classesBy = new Map<string, string[]>();
    for (const m of memberships) classesBy.set(m.studentId, [...(classesBy.get(m.studentId) ?? []), m.classroom.name]);
    const lastBy = new Map<string, (typeof attempts)[number]>();
    for (const a of attempts) lastBy.set(a.studentId, a); // attempts are ordered by attemptNo

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Bao cao diem');
    this.sheetHeader(ws, exam, 'BÁO CÁO ĐIỂM');
    if (!students.length) {
      ws.addRow(['Chưa có bài nộp']).font = { italic: true };
    } else {
      ResultsService.headerRow(
        ws.addRow(['STT', 'Tên đăng nhập', 'Họ tên', 'Lớp', 'Số lượt', 'Nộp lần cuối', 'Lý do nộp', 'Rời màn hình', 'Điểm', 'Xếp loại']),
      );
      students
        .sort((a, b) => a.student.username.localeCompare(b.student.username))
        .forEach((s, i) => {
          const last = lastBy.get(s.student.id);
          ws.addRow([
            i + 1,
            s.student.username,
            s.student.fullName,
            (classesBy.get(s.student.id) ?? []).sort((a, b) => a.localeCompare(b, 'vi')).join(', '),
            s.attemptCount,
            s.lastSubmittedAt ? formatVN(s.lastSubmittedAt) : '',
            ResultsService.reasonVN(last?.submitReason ?? null),
            blurBy.get(s.student.id) ?? 0,
            s.official,
            gradeBand(s.official),
          ]);
        });
    }
    ws.columns.forEach((c, i) => (c.width = [14, 18, 26, 18, 9, 18, 20, 13, 8, 12][i]));
    return { filename: ResultsService.file('bao-cao-diem', exam), buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
  }

  /** FR-39: file thống kê điểm. */
  async statsReport(examId: string, teacherId: string) {
    const exam = await this.exportable(examId, teacherId);
    const stats = await this.stats(examId, teacherId);
    const { students } = await this.officialByStudent(exam);
    const sum = scoreSummary(students.map((s) => s.official));
    const fmt = (x: number | null) => (x === null ? '' : x);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Thong ke diem');
    this.sheetHeader(ws, exam, 'THỐNG KÊ ĐIỂM');
    if (!sum.count) {
      ws.addRow(['Chưa có bài nộp']).font = { italic: true };
    } else {
      ResultsService.headerRow(ws.addRow(['Chỉ số', 'Giá trị']));
      ws.addRow(['Số bài nộp', sum.count]);
      ws.addRow(['Điểm trung bình', fmt(sum.average)]);
      ws.addRow(['Trung vị', fmt(sum.median)]);
      ws.addRow(['Độ lệch chuẩn', fmt(sum.stdDev)]);
      ws.addRow(['Cao nhất', fmt(sum.highest)]);
      ws.addRow(['Thấp nhất', fmt(sum.lowest)]);
      ws.addRow([`Đạt (≥ ${PASS_MARK})`, `${sum.passCount} (${String(sum.passRate).replace('.', ',')}%)`]);
      ws.addRow([]);

      ResultsService.headerRow(ws.addRow(['Khoảng điểm', 'Số bài', 'Tỉ lệ (%)']));
      const first = ws.rowCount + 1;
      stats.histogram.forEach((count, i) =>
        ws.addRow([i === 9 ? '9 – 10' : `${i} – dưới ${i + 1}`, count, Math.round((count / sum.count) * 1000) / 10]),
      );
      ws.addConditionalFormatting({
        ref: `B${first}:B${ws.rowCount}`,
        rules: [{ type: 'dataBar', priority: 1, cfvo: [{ type: 'min' }, { type: 'max' }], color: { argb: 'FF6366F1' } } as ExcelJS.ConditionalFormattingRule],
      });
      ws.addRow([]);

      ResultsService.headerRow(ws.addRow(['Xếp loại', 'Số học sinh', 'Tỉ lệ (%)']));
      for (const b of GRADE_BANDS) ws.addRow([b, sum.bands[b], Math.round((sum.bands[b] / sum.count) * 1000) / 10]);
    }
    ws.columns.forEach((c, i) => (c.width = [24, 18, 12][i]));

    const wq = wb.addWorksheet('Theo cau hoi');
    ResultsService.headerRow(wq.addRow(['Câu', 'Mức độ', 'Nội dung', 'Số lượt đúng', 'Tổng lượt', 'Tỉ lệ đúng (%)']));
    for (const q of stats.questions) {
      const text = (q.content ?? '').replace(/\s+/g, ' ').trim();
      wq.addRow([q.position, LEVEL_VN[q.levelId ?? ''] ?? q.levelId ?? '', text.length > 120 ? `${text.slice(0, 117)}…` : text, q.correct, q.total, q.rate]);
    }
    wq.columns.forEach((c, i) => (c.width = [6, 14, 70, 13, 10, 14][i]));
    return { filename: ResultsService.file('thong-ke-diem', exam), buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
  }

  static reasonVN(reason: string | null) {
    return reason ? (REASON_VN[reason] ?? reason) : '';
  }
}
