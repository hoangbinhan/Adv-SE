import { Injectable } from '@nestjs/common';
import { validateQuestion } from '../domain';
import { AppError, Errors } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';
import { QuestionDto } from './dto';
import { QuestionFilter, QuestionRepository, QuestionView, QuestionWrite } from './question.repository';

export const PAGE_SIZE = 20;

const NOT_OWNED = () =>
  new AppError(
    'QUESTION_NOT_OWNED',
    'Đây là câu của ngân hàng chung hoặc của giáo viên khác. Hãy nhân bản để chỉnh sửa.',
    403,
  );
const LOCKED = () =>
  new AppError('QUESTION_LOCKED', 'Câu hỏi đã nằm trong đề đã xuất bản, không thể sửa hoặc xóa. Hãy nhân bản.', 409);

@Injectable()
export class QuestionBankService {
  constructor(private repo: QuestionRepository, private prisma: PrismaService) {}

  async curriculum() {
    const c = await this.repo.curriculum();
    const byTopic = new Map<string, number>();
    const byLesson = new Map<string, number>();
    for (const row of c.counts) {
      if (row.topicId) byTopic.set(row.topicId, (byTopic.get(row.topicId) ?? 0) + row.n);
      if (row.lessonId) byLesson.set(row.lessonId, (byLesson.get(row.lessonId) ?? 0) + row.n);
    }
    return {
      levels: c.levels,
      subjects: c.subjects.map((s) => ({
        ...s,
        topics: c.topics
          .filter((t) => t.subjectId === s.id)
          .map((t) => ({
            ...t,
            questionCount: byTopic.get(t.id) ?? 0,
            lessons: c.lessons
              .filter((l) => l.topicId === t.id)
              .map((l) => ({ id: l.id, name: l.name, order: l.order, questionCount: byLesson.get(l.id) ?? 0 })),
          })),
      })),
    };
  }

  async search(f: QuestionFilter, page = 1) {
    const p = Math.max(1, Math.floor(page) || 1);
    const { total, items } = await this.repo.search(f, p, PAGE_SIZE);
    return { total, page: p, pageSize: PAGE_SIZE, items };
  }

  async usage(questionId: string) {
    const rows = await this.prisma.examQuestion.findMany({
      where: { questionId },
      select: { exam: { select: { id: true, title: true, status: true } } },
    });
    return rows.map((r) => r.exam);
  }

  async get(id: string, userId: string) {
    const q = await this.repo.findById(id);
    if (!q || (q.ownerId && q.ownerId !== userId)) throw Errors.notFound('Câu hỏi');
    return { ...q, usage: await this.usage(id) };
  }

  /** BR-01 + curriculum checks; returns what the repository writes. */
  private async toWrite(dto: QuestionDto, ownerId: string, source: QuestionWrite['source'], id?: string): Promise<QuestionWrite> {
    const topic = dto.topicId ? await this.repo.topicInfo(dto.topicId) : null;
    const errors = validateQuestion({ ...dto, subjectId: topic?.subjectId ?? dto.subjectId ?? undefined });
    if (errors.length) throw new AppError('QUESTION_INVALID', errors[0], 400, { errors });
    if (!topic || !topic.subjectId) throw new AppError('CURRICULUM_NOT_FOUND', 'Không tìm thấy chương đã chọn', 400);
    if (dto.lessonId && !(await this.repo.lessonBelongs(dto.lessonId, dto.topicId)))
      throw new AppError('CURRICULUM_NOT_FOUND', 'Bài học không thuộc chương đã chọn', 400);
    if (!(await this.repo.levelExists(dto.levelId)))
      throw new AppError('CURRICULUM_NOT_FOUND', 'Không tìm thấy mức độ đã chọn', 400);
    const options =
      dto.type === 'TRUE_FALSE'
        ? [
            { code: 'T', content: 'Đúng', isCorrect: dto.correct === true },
            { code: 'F', content: 'Sai', isCorrect: dto.correct === false },
          ]
        : (dto.options ?? []).map((o, i) => ({ code: 'ABCD'[i], content: o.content.trim(), isCorrect: o.isCorrect }));
    return {
      id,
      type: dto.type,
      content: dto.content.trim(),
      subjectId: topic.subjectId,
      topicId: dto.topicId,
      lessonId: dto.lessonId || null,
      levelId: dto.levelId,
      ownerId,
      source,
      options,
    };
  }

  async create(dto: QuestionDto, userId: string, source: QuestionWrite['source'] = 'app') {
    const id = await this.repo.save(await this.toWrite(dto, userId, source));
    return this.repo.findById(id);
  }

  /** BR-04 + ownership (FR-06). */
  private async assertEditable(id: string, userId: string): Promise<QuestionView> {
    const q = await this.repo.findById(id);
    if (!q) throw Errors.notFound('Câu hỏi');
    if (q.ownerId !== userId) {
      if (q.ownerId) throw Errors.notFound('Câu hỏi');
      throw NOT_OWNED();
    }
    if ((await this.usage(id)).some((e) => e.status !== 'DRAFT')) throw LOCKED();
    return q;
  }

  async update(id: string, dto: QuestionDto, userId: string) {
    await this.assertEditable(id, userId);
    await this.repo.save(await this.toWrite(dto, userId, 'app', id));
    return this.repo.findById(id);
  }

  async remove(id: string, userId: string) {
    await this.assertEditable(id, userId);
    const drafts = (await this.usage(id)).filter((e) => e.status === 'DRAFT');
    await this.prisma.examQuestion.deleteMany({ where: { questionId: id, exam: { status: 'DRAFT' } } });
    await this.repo.delete(id);
    return { removedFromExams: drafts.map((e) => ({ id: e.id, title: e.title })) };
  }

  /** FR-06: shared or locked questions are cloned into the teacher's own bank. */
  async clone(id: string, userId: string) {
    const q = await this.repo.findById(id);
    if (!q || (q.ownerId && q.ownerId !== userId)) throw Errors.notFound('Câu hỏi');
    const correct = q.options.find((o) => o.isCorrect);
    const dto: QuestionDto = {
      type: q.type,
      content: q.content,
      topicId: q.topicId ?? '',
      lessonId: q.lessonId,
      levelId: q.levelId ?? '',
      options: q.type === 'SINGLE_CHOICE' ? q.options.map((o) => ({ content: o.content, isCorrect: o.isCorrect })) : undefined,
      correct: q.type === 'TRUE_FALSE' ? correct?.code === 'T' : undefined,
    };
    return this.create(dto, userId, 'clone');
  }
}
