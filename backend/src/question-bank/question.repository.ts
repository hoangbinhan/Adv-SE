import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import neo4j from 'neo4j-driver';
import { Neo4jService } from '../neo4j/neo4j.service';

export interface OptionView {
  id: string;
  code: string;
  content: string;
  isCorrect: boolean;
}

export interface QuestionView {
  id: string;
  type: 'SINGLE_CHOICE' | 'TRUE_FALSE';
  content: string;
  subjectId: string | null;
  topicId: string | null;
  lessonId: string | null;
  levelId: string | null;
  ownerId: string | null;
  source: string | null;
  options: OptionView[];
  createdAt: string | null;
  updatedAt: string | null;
}

export interface QuestionFilter {
  q?: string;
  subjectId?: string;
  topicId?: string;
  lessonId?: string;
  levelId?: string;
  topicIds?: string[];
  lessonIds?: string[];
  scope?: 'mine' | 'shared' | 'all';
  ownerId: string;
}

export interface QuestionWrite {
  id?: string;
  type: 'SINGLE_CHOICE' | 'TRUE_FALSE';
  content: string;
  subjectId: string;
  topicId: string;
  lessonId: string | null;
  levelId: string;
  ownerId: string;
  source: 'app' | 'excel' | 'clone';
  options: { code: string; content: string; isCorrect: boolean }[];
}

/** Reads properties written either by the dump (Vietnamese names, string booleans) or by the app. */
const RETURN_QUESTION = `
  OPTIONAL MATCH (q)-[:HAS_OPTION]->(o:AnswerOption)
  WITH q, o ORDER BY coalesce(o.thu_tu, 0), o.code
  WITH q, collect(CASE WHEN o IS NULL THEN NULL ELSE {
    id: o.id, code: coalesce(o.code, ''), content: coalesce(o.content, o.noi_dung, ''),
    isCorrect: toString(o.is_correct) = 'true' } END) AS options
  RETURN q { .id,
    type: coalesce(q.type, 'SINGLE_CHOICE'), content: coalesce(q.noi_dung, q.content, ''),
    subjectId: q.subject_id, topicId: q.topic_id, lessonId: q.lesson_id, levelId: q.level_id,
    ownerId: q.owner_id, source: q.source, createdAt: toString(q.created_at), updatedAt: toString(q.updated_at),
    options: options } AS question`;

@Injectable()
export class QuestionRepository {
  constructor(private neo: Neo4jService) {}

  private where(f: QuestionFilter): { clause: string; params: Record<string, unknown> } {
    const parts: string[] = [];
    const params: Record<string, unknown> = { ownerId: f.ownerId };
    const scope = f.scope ?? 'all';
    if (scope === 'mine') parts.push('q.owner_id = $ownerId');
    else if (scope === 'shared') parts.push('q.owner_id IS NULL');
    else parts.push('(q.owner_id IS NULL OR q.owner_id = $ownerId)');
    if (f.q?.trim()) {
      parts.push('toLower(coalesce(q.noi_dung, q.content, "")) CONTAINS toLower($q)');
      params.q = f.q.trim();
    }
    for (const [key, prop] of [
      ['subjectId', 'subject_id'],
      ['topicId', 'topic_id'],
      ['lessonId', 'lesson_id'],
      ['levelId', 'level_id'],
    ] as const) {
      if (f[key]) {
        parts.push(`q.${prop} = $${key}`);
        params[key] = f[key];
      }
    }
    if (f.topicIds?.length) {
      parts.push('q.topic_id IN $topicIds');
      params.topicIds = f.topicIds;
    }
    if (f.lessonIds?.length) {
      parts.push('q.lesson_id IN $lessonIds');
      params.lessonIds = f.lessonIds;
    }
    return { clause: parts.length ? `WHERE ${parts.join(' AND ')}` : '', params };
  }

  async search(f: QuestionFilter, page: number, pageSize: number) {
    const { clause, params } = this.where(f);
    const [{ total }] = await this.neo.read<{ total: number }>(`MATCH (q:Question) ${clause} RETURN count(q) AS total`, params);
    const rows = await this.neo.read<{ question: QuestionView }>(
      `MATCH (q:Question) ${clause}
       WITH q ORDER BY coalesce(q.created_at, datetime('2000-01-01T00:00:00Z')) DESC, q.id
       SKIP $skip LIMIT $limit ${RETURN_QUESTION}`,
      { ...params, skip: neo4j.int((page - 1) * pageSize), limit: neo4j.int(pageSize) },
    );
    return { total, items: rows.map((r) => r.question) };
  }

  /** Question ids grouped by level, for random picking (FR-11). */
  async poolByLevel(f: QuestionFilter): Promise<Record<string, string[]>> {
    const { clause, params } = this.where(f);
    const rows = await this.neo.read<{ levelId: string; ids: string[] }>(
      `MATCH (q:Question) ${clause} RETURN q.level_id AS levelId, collect(q.id) AS ids`,
      params,
    );
    return Object.fromEntries(rows.map((r) => [r.levelId, r.ids]));
  }

  async findById(id: string): Promise<QuestionView | null> {
    const rows = await this.neo.read<{ question: QuestionView }>(`MATCH (q:Question {id: $id}) ${RETURN_QUESTION}`, { id });
    return rows[0]?.question ?? null;
  }

  async findByIds(ids: string[]): Promise<QuestionView[]> {
    if (!ids.length) return [];
    const rows = await this.neo.read<{ question: QuestionView }>(
      `MATCH (q:Question) WHERE q.id IN $ids ${RETURN_QUESTION}`,
      { ids },
    );
    return rows.map((r) => r.question);
  }

  async curriculum() {
    const subjects = await this.neo.read<{ id: string; name: string }>(
      `MATCH (s:Subject) RETURN s.id AS id, coalesce(s.ten, s.name, s.id) AS name ORDER BY name`,
    );
    const topics = await this.neo.read<{
      id: string; name: string; order: number; subjectId: string | null; gradeName: string | null; orientation: string | null;
    }>(
      `MATCH (t:Topic)
       OPTIONAL MATCH (g:Grade)-[:HAS_TOPIC]->(t)
       OPTIONAL MATCH (s:Subject)-[:HAS_GRADE]->(g)
       OPTIONAL MATCH (t)-[:HAS_ORIENTATION]->(o:Orientation)
       RETURN t.id AS id, coalesce(t.ten, t.name, t.id) AS name, coalesce(toInteger(t.stt), 0) AS order,
              coalesce(t.subject_id, s.id) AS subjectId, coalesce(g.ten, g.name) AS gradeName,
              head(collect(coalesce(o.ten, o.id))) AS orientation
       ORDER BY order, name`,
    );
    const lessons = await this.neo.read<{ id: string; name: string; order: number; topicId: string }>(
      `MATCH (t:Topic)-[:HAS_LESSON]->(l:Lesson)
       RETURN l.id AS id, coalesce(l.ten, l.name, l.id) AS name, coalesce(toInteger(l.stt), 0) AS order, t.id AS topicId
       ORDER BY order, name`,
    );
    const levels = await this.neo.read<{ id: string; name: string; order: number }>(
      `MATCH (c:CognitiveLevel) RETURN c.id AS id, coalesce(c.ten, c.name, c.id) AS name,
       coalesce(toInteger(c.thu_tu), 0) AS order ORDER BY order`,
    );
    const counts = await this.neo.read<{ topicId: string; lessonId: string | null; n: number }>(
      `MATCH (q:Question) RETURN q.topic_id AS topicId, q.lesson_id AS lessonId, count(q) AS n`,
    );
    return { subjects, topics, lessons, levels, counts };
  }

  async topicInfo(topicId: string) {
    const rows = await this.neo.read<{ subjectId: string | null }>(
      `MATCH (t:Topic {id: $topicId})
       OPTIONAL MATCH (s:Subject)-[:HAS_GRADE]->(:Grade)-[:HAS_TOPIC]->(t)
       RETURN coalesce(t.subject_id, s.id) AS subjectId`,
      { topicId },
    );
    return rows[0] ?? null;
  }

  async lessonBelongs(lessonId: string, topicId: string) {
    const rows = await this.neo.read(`MATCH (:Topic {id: $topicId})-[:HAS_LESSON]->(l:Lesson {id: $lessonId}) RETURN l.id`, {
      lessonId, topicId,
    });
    return rows.length > 0;
  }

  async levelExists(levelId: string) {
    return (await this.neo.read(`MATCH (c:CognitiveLevel {id: $levelId}) RETURN c.id`, { levelId })).length > 0;
  }

  /** Creates or replaces a question and its options in one Neo4j transaction. */
  async save(input: QuestionWrite): Promise<string> {
    const id = input.id ?? randomUUID();
    const options = input.options.map((o, i) => ({ ...o, id: `${id}-${o.code}`, thu_tu: i + 1 }));
    await this.neo.writeTx(async (tx) => {
      await tx.run(
        `MERGE (q:Question {id: $id})
         ON CREATE SET q.created_at = datetime(), q.owner_id = $ownerId, q.source = $source
         SET q.noi_dung = $content, q.type = $type, q.subject_id = $subjectId, q.topic_id = $topicId,
             q.lesson_id = $lessonId, q.level_id = $levelId, q.updated_at = datetime()
         WITH q
         OPTIONAL MATCH (q)-[:HAS_OPTION]->(old:AnswerOption) DETACH DELETE old
         WITH DISTINCT q
         OPTIONAL MATCH (q)-[r:HAS_LEVEL|IN_LESSON]->() DELETE r
         WITH DISTINCT q
         MATCH (c:CognitiveLevel {id: $levelId}) MERGE (q)-[:HAS_LEVEL]->(c)
         WITH q
         UNWIND $options AS o
         CREATE (q)-[:HAS_OPTION]->(:AnswerOption {id: o.id, question_id: q.id, code: o.code, content: o.content,
                 is_correct: o.isCorrect, thu_tu: o.thu_tu})`,
        { ...input, id, options },
      );
      if (input.lessonId)
        await tx.run(`MATCH (q:Question {id: $id}), (l:Lesson {id: $lessonId}) MERGE (q)-[:IN_LESSON]->(l)`, {
          id, lessonId: input.lessonId,
        });
    });
    return id;
  }

  async delete(id: string) {
    await this.neo.write(
      `MATCH (q:Question {id: $id}) OPTIONAL MATCH (q)-[:HAS_OPTION]->(o:AnswerOption) DETACH DELETE o, q`,
      { id },
    );
  }

  async count() {
    const [{ n }] = await this.neo.read<{ n: number }>(`MATCH (q:Question) RETURN count(q) AS n`);
    return n;
  }
}
