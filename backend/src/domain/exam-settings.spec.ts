import { normalizeExamSettings } from './exam-settings';

const open = new Date('2026-12-20T01:00:00Z');
const close = new Date('2026-12-20T02:00:00Z');

describe('normalizeExamSettings (FR-09, BR-11)', () => {
  it('BR-11: EXAM forces 1 attempt and turns anti-cheat on by default', () => {
    const { settings, errors } = normalizeExamSettings({
      title: 'Thi HK1', type: 'EXAM', durationMinutes: 45, openAt: open, closeAt: close, maxAttempts: 3,
    });
    expect(errors).toEqual([]);
    expect(settings.maxAttempts).toBe(1);
    expect(settings.antiCheat).toBe(true);
  });
  it('BR-11: EXAM requires open and close times', () => {
    const { errors } = normalizeExamSettings({ title: 'Thi', type: 'EXAM', durationMinutes: 45 });
    expect(errors).toEqual(['Bài kiểm tra bắt buộc có giờ mở', 'Bài kiểm tra bắt buộc có giờ đóng']);
  });
  it('QUIZ may have no times, several attempts and anti-cheat off', () => {
    const { settings, errors } = normalizeExamSettings({ title: 'KT 15p', type: 'QUIZ', durationMinutes: 15, maxAttempts: 3 });
    expect(errors).toEqual([]);
    expect(settings.maxAttempts).toBe(3);
    expect(settings.antiCheat).toBe(false);
  });
  it('BR-34: Bài tập (QUIZ) defaults to unlimited attempts, shows the score at once and ignores the open time', () => {
    const { settings, errors } = normalizeExamSettings({
      title: 'Luyện tập', type: 'QUIZ', durationMinutes: 15, openAt: open, closeAt: close,
    });
    expect(errors).toEqual([]);
    expect(settings.maxAttempts).toBeNull();
    expect(settings.showScoreImmediately).toBe(true);
    expect(settings.openAt).toBeNull();
    expect(settings.closeAt).toEqual(close);
  });
  it('FR-38: attempts must be 1 to 20 or unlimited', () => {
    const base = { title: 'x', type: 'QUIZ' as const, durationMinutes: 15 };
    expect(normalizeExamSettings({ ...base, maxAttempts: 0 }).errors).toEqual(['Số lần làm phải từ 1 đến 20 hoặc không giới hạn']);
    expect(normalizeExamSettings({ ...base, maxAttempts: 21 }).errors).toEqual(['Số lần làm phải từ 1 đến 20 hoặc không giới hạn']);
    expect(normalizeExamSettings({ ...base, maxAttempts: 20 }).errors).toEqual([]);
    expect(normalizeExamSettings({ ...base, maxAttempts: null }).settings.maxAttempts).toBeNull();
  });
  it('BR-11: switching to EXAM makes it 1 attempt', () => {
    const quiz = normalizeExamSettings({ title: 'A', type: 'QUIZ', durationMinutes: 20 }).settings;
    const { settings } = normalizeExamSettings({ type: 'EXAM', openAt: open, closeAt: close }, quiz);
    expect(settings.maxAttempts).toBe(1);
  });
  it('rejects close before open, bad duration and bad rounding step', () => {
    const { errors } = normalizeExamSettings({
      title: 'x', type: 'EXAM', durationMinutes: 0, openAt: close, closeAt: open, roundingStep: 0.3,
    });
    expect(errors).toEqual([
      'Thời lượng phải là số phút từ 1 đến 600',
      'Bước làm tròn phải là 0,1; 0,25 hoặc 0,5',
      'Giờ đóng phải sau giờ mở',
    ]);
  });
  it('keeps existing values when patching', () => {
    const first = normalizeExamSettings({ title: 'A', type: 'QUIZ', durationMinutes: 20, maxAttempts: 2 }).settings;
    const { settings } = normalizeExamSettings({ title: 'B' }, first);
    expect(settings).toMatchObject({ title: 'B', durationMinutes: 20, maxAttempts: 2 });
  });
});
