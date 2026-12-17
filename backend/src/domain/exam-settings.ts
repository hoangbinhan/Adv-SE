export type ExamType = 'EXAM' | 'QUIZ';
export type ScoringMethod = 'HIGHEST' | 'LATEST' | 'AVERAGE';
export type AntiCheatAction = 'AUTO_SUBMIT' | 'LOG_ONLY';
export const ROUNDING_STEPS = [0.1, 0.25, 0.5] as const;

export interface ExamSettings {
  title: string;
  type: ExamType;
  durationMinutes: number;
  openAt: Date | null;
  closeAt: Date | null;
  /** null = không giới hạn (chỉ bài tập, BR-34) */
  maxAttempts: number | null;
  scoringMethod: ScoringMethod;
  roundingStep: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showAnswers: boolean;
  showScoreImmediately: boolean;
  antiCheat: boolean;
  antiCheatAction: AntiCheatAction;
}

export type ExamSettingsInput = Partial<ExamSettings>;

export const MAX_ATTEMPTS_LIMIT = 20;
export const EXAM_TYPE_LABEL: Record<ExamType, string> = { QUIZ: 'Bài tập', EXAM: 'Bài kiểm tra' };

/** FR-09, BR-11 (bài kiểm tra), BR-34 (bài tập). Defaults depend on the type when no base exists. */
export function normalizeExamSettings(
  input: ExamSettingsInput,
  base?: ExamSettings,
): { settings: ExamSettings; errors: string[] } {
  const type = input.type ?? base?.type ?? 'QUIZ';
  const s: ExamSettings = {
    title: (input.title ?? base?.title ?? '').trim(),
    type,
    durationMinutes: input.durationMinutes ?? base?.durationMinutes ?? 45,
    openAt: input.openAt !== undefined ? input.openAt : (base?.openAt ?? null),
    closeAt: input.closeAt !== undefined ? input.closeAt : (base?.closeAt ?? null),
    maxAttempts: input.maxAttempts !== undefined ? input.maxAttempts : base ? base.maxAttempts : type === 'QUIZ' ? null : 1,
    scoringMethod: input.scoringMethod ?? base?.scoringMethod ?? 'HIGHEST',
    roundingStep: input.roundingStep ?? base?.roundingStep ?? 0.25,
    shuffleQuestions: input.shuffleQuestions ?? base?.shuffleQuestions ?? true,
    shuffleOptions: input.shuffleOptions ?? base?.shuffleOptions ?? true,
    showAnswers: input.showAnswers ?? base?.showAnswers ?? false,
    showScoreImmediately: input.showScoreImmediately ?? base?.showScoreImmediately ?? type === 'QUIZ',
    antiCheat: input.antiCheat ?? base?.antiCheat ?? type === 'EXAM',
    antiCheatAction: input.antiCheatAction ?? base?.antiCheatAction ?? 'AUTO_SUBMIT',
  };
  const errors: string[] = [];
  if (!s.title) errors.push('Tiêu đề không được để trống');
  if (!Number.isInteger(s.durationMinutes) || s.durationMinutes <= 0 || s.durationMinutes > 600)
    errors.push('Thời lượng phải là số phút từ 1 đến 600');
  if (!(ROUNDING_STEPS as readonly number[]).includes(Number(s.roundingStep)))
    errors.push('Bước làm tròn phải là 0,1; 0,25 hoặc 0,5');
  if (s.type === 'EXAM') {
    // BR-11: bài kiểm tra
    s.maxAttempts = 1;
    if (!s.openAt) errors.push('Bài kiểm tra bắt buộc có giờ mở');
    if (!s.closeAt) errors.push('Bài kiểm tra bắt buộc có giờ đóng');
  } else {
    // BR-34: bài tập mở ngay khi xuất bản, giờ đóng là hạn chót không bắt buộc
    s.openAt = null;
    if (s.maxAttempts !== null && (!Number.isInteger(s.maxAttempts) || s.maxAttempts < 1 || s.maxAttempts > MAX_ATTEMPTS_LIMIT))
      errors.push('Số lần làm phải từ 1 đến 20 hoặc không giới hạn');
  }
  if (s.openAt && s.closeAt && s.closeAt.getTime() <= s.openAt.getTime())
    errors.push('Giờ đóng phải sau giờ mở');
  return { settings: s, errors };
}
