import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DashboardAttempt, DashboardExam, planAddMembers, studentExamRows, summarizeStudents, validateClassName } from '../domain';
import { AppError, Errors } from '../common/errors';
import { num } from '../common/util';
import { ExamsService } from '../exams/exams.service';
import { PrismaService } from '../prisma/prisma.service';
import { AddMembersDto, ClassDto } from './dto';

const nameTaken = () => new AppError('CLASS_NAME_TAKEN', 'Bạn đã có lớp với tên này', HttpStatus.CONFLICT);

/** Spec teacher-classes: a teacher's classes and the students he teaches (BR-32, BR-33). */
@Injectable()
export class ClassesService {
  constructor(private prisma: PrismaService, private exams: ExamsService) {}

  private async owned(id: string, teacherId: string) {
    const c = await this.prisma.classroom.findFirst({ where: { id, teacherId } });
    if (!c) throw Errors.notFound('Lớp');
    return c;
  }

  async list(teacherId: string) {
    const rows = await this.prisma.classroom.findMany({
      where: { teacherId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { members: true } } },
    });
    return rows.map(({ _count, ...c }) => ({ ...c, memberCount: _count.members }));
  }

  private clean(dto: ClassDto) {
    const data: { name?: string; description?: string | null } = {};
    if (dto.name !== undefined) {
      const errors = validateClassName(dto.name);
      if (errors.length) throw Errors.validation(errors);
      data.name = dto.name.trim();
    }
    if (dto.description !== undefined) data.description = dto.description?.trim() || null;
    return data;
  }

  private unique<T>(p: Promise<T>) {
    return p.catch((e) => {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw nameTaken();
      throw e;
    });
  }

  async create(teacherId: string, dto: ClassDto) {
    if (dto.name === undefined) throw Errors.validation(validateClassName(undefined));
    const c = await this.unique(this.prisma.classroom.create({ data: { ...this.clean(dto), name: dto.name.trim(), teacherId } }));
    return { ...c, memberCount: 0 };
  }

  async update(id: string, teacherId: string, dto: ClassDto) {
    await this.owned(id, teacherId);
    return this.unique(this.prisma.classroom.update({ where: { id }, data: this.clean(dto) }));
  }

  /** Removes the class and its list only; accounts and attempts stay (BR-24, BR-32). */
  async remove(id: string, teacherId: string) {
    await this.owned(id, teacherId);
    await this.prisma.classroom.delete({ where: { id } });
    return { ok: true };
  }

  async addMembers(id: string, teacherId: string, dto: AddMembersDto) {
    await this.owned(id, teacherId);
    const names = [...new Set(dto.usernames.map((u) => u.trim().toLowerCase()).filter(Boolean))];
    const users = await this.prisma.user.findMany({ where: { username: { in: names } }, select: { id: true, username: true, role: true } });
    const members = await this.prisma.classMember.findMany({ where: { classId: id }, select: { studentId: true } });
    const plan = planAddMembers(names, users, new Set(members.map((m) => m.studentId)));
    if (plan.toAdd.length)
      await this.prisma.classMember.createMany({ data: plan.toAdd.map((studentId) => ({ classId: id, studentId })), skipDuplicates: true });
    const { toAdd: _ids, ...report } = plan;
    return report;
  }

  async removeMember(id: string, teacherId: string, studentId: string) {
    await this.owned(id, teacherId);
    await this.prisma.classMember.deleteMany({ where: { classId: id, studentId } });
    return { ok: true };
  }

  /** The teacher's exams (archived too) and every attempt on them: the only results he may see (NFR-04, BR-33). */
  private async myResults(teacherId: string) {
    const exams = [...(await this.exams.list(teacherId, false)), ...(await this.exams.list(teacherId, true))];
    const attempts = await this.prisma.attempt.findMany({
      where: { examId: { in: exams.map((e) => e.id) } },
      select: { id: true, examId: true, studentId: true, attemptNo: true, status: true, score: true, submittedAt: true, submitReason: true },
    });
    return {
      exams: exams.map((e): DashboardExam => ({ ...e, roundingStep: e.roundingStep ?? 0.25 })),
      attempts: attempts.map((a): DashboardAttempt => ({ ...a, score: num(a.score), studentName: '' })),
    };
  }

  private async classesOf(teacherId: string) {
    const members = await this.prisma.classMember.findMany({
      where: { classroom: { teacherId } },
      select: { studentId: true, classroom: { select: { id: true, name: true } } },
      orderBy: { classroom: { name: 'asc' } },
    });
    const map = new Map<string, { id: string; name: string }[]>();
    for (const m of members) map.set(m.studentId, [...(map.get(m.studentId) ?? []), m.classroom]);
    return map;
  }

  /** "My students": members of my classes plus everyone who took one of my exams (BR-33). */
  async students(teacherId: string, classId?: string) {
    if (classId) await this.owned(classId, teacherId);
    const { exams, attempts } = await this.myResults(teacherId);
    const classesOf = await this.classesOf(teacherId);
    const ids = classId
      ? [...classesOf.entries()].filter(([, cs]) => cs.some((c) => c.id === classId)).map(([id]) => id)
      : [...new Set([...classesOf.keys(), ...attempts.map((a) => a.studentId)])];
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids }, role: 'STUDENT' },
      select: { id: true, username: true, fullName: true, locked: true },
    });
    return summarizeStudents(users, classesOf, exams, attempts);
  }

  async student(teacherId: string, studentId: string) {
    const { exams, attempts } = await this.myResults(teacherId);
    const classesOf = await this.classesOf(teacherId);
    if (!classesOf.has(studentId) && !attempts.some((a) => a.studentId === studentId)) throw Errors.notFound('Học sinh');
    const user = await this.prisma.user.findFirst({
      where: { id: studentId, role: 'STUDENT' },
      select: { id: true, username: true, fullName: true, locked: true },
    });
    if (!user) throw Errors.notFound('Học sinh');
    return { student: user, classes: classesOf.get(studentId) ?? [], exams: studentExamRows(studentId, exams, attempts) };
  }
}
