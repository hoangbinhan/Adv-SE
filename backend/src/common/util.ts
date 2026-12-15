import { Prisma } from '@prisma/client';

export const num = (d: Prisma.Decimal | number | string | null | undefined): number | null =>
  d === null || d === undefined ? null : Number(d);

export const now = () => new Date();

export function formatVN(d: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(d);
}
