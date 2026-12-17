const dateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** dd/MM/yyyy HH:mm in Vietnam time (UTC+7). */
export function formatVN(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const parts = Object.fromEntries(dateTime.formatToParts(new Date(value)).map((p) => [p.type, p.value]));
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

/** Value for <input type="datetime-local">, in Vietnam time. */
export function toLocalInput(value: string | Date | null | undefined): string {
  if (!value) return '';
  const d = new Date(new Date(value).getTime() + 7 * 3600_000);
  return d.toISOString().slice(0, 16);
}

/** Parses an <input type="datetime-local"> value typed in Vietnam time. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  return new Date(`${value}:00+07:00`).toISOString();
}

/** 9.5 → "9,5" */
export function formatScore(v: number | null | undefined): string {
  if (v === null || v === undefined) return '—';
  return String(Math.round(v * 100) / 100).replace('.', ',');
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export const EXAM_STATUS: Record<string, { label: string; className: string; dot?: string; accent?: string }> = {
  DRAFT: { label: 'Nháp', className: 'bg-slate-100 text-slate-700', dot: 'bg-slate-400', accent: 'bg-slate-300' },
  SCHEDULED: { label: 'Chờ mở', className: 'bg-amber-50 text-amber-800', dot: 'bg-amber-500', accent: 'bg-amber-400' },
  OPEN: { label: 'Đang mở', className: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500', accent: 'bg-emerald-500' },
  CLOSED: { label: 'Đã đóng', className: 'bg-blue-50 text-blue-800', dot: 'bg-blue-500', accent: 'bg-blue-500' },
  PUBLISHED: { label: 'Đã công bố', className: 'bg-purple-50 text-purple-800', dot: 'bg-purple-500', accent: 'bg-purple-500' },
};

export const LEVEL_STYLE: Record<string, { label: string; className: string }> = {
  NB: { label: 'Nhận biết', className: 'bg-sky-50 text-sky-800' },
  TH: { label: 'Thông hiểu', className: 'bg-teal-50 text-teal-800' },
  VD: { label: 'Vận dụng', className: 'bg-orange-50 text-orange-800' },
  VDC: { label: 'Vận dụng cao', className: 'bg-rose-50 text-rose-800' },
};

/** Tên hiển thị hai loại đề (FR-37): mã QUIZ = Bài tập, EXAM = Bài kiểm tra. */
export const EXAM_TYPE_LABEL: Record<string, string> = { QUIZ: 'Bài tập', EXAM: 'Bài kiểm tra' };

export const ROLE_LABEL: Record<string, string> = { ADMIN: 'Quản trị', TEACHER: 'Giáo viên', STUDENT: 'Học sinh' };

export const SUBMIT_REASON: Record<string, string> = {
  MANUAL: 'Tự nộp',
  TIMEOUT: 'Hết giờ',
  EXAM_CLOSED: 'Giáo viên đóng bài',
  ANTI_CHEAT: 'Rời màn hình quá số lần',
  ACCOUNT_LOCKED: 'Tài khoản bị khóa',
};

export const EVENT_LABEL: Record<string, string> = {
  START: 'Bắt đầu',
  RESUME: 'Mở bài',
  DEVICE_TAKEOVER: 'Chuyển thiết bị',
  BLUR: 'Rời màn hình',
  COPY: 'Sao chép',
  SAVE_REJECTED: 'Lưu trễ bị từ chối',
  SUBMIT: 'Nộp bài',
};
