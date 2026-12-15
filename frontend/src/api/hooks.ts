import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { Curriculum } from './types';

export function useCurriculum() {
  return useQuery({ queryKey: ['curriculum'], queryFn: () => api<Curriculum>('/curriculum'), staleTime: 60_000 });
}

export function curriculumLookup(c?: Curriculum) {
  const topics = new Map<string, string>();
  const lessons = new Map<string, string>();
  const levels = new Map<string, string>();
  for (const l of c?.levels ?? []) levels.set(l.id, l.name);
  for (const s of c?.subjects ?? [])
    for (const t of s.topics) {
      topics.set(t.id, t.name);
      for (const l of t.lessons) lessons.set(l.id, l.name);
    }
  return { topics, lessons, levels };
}
