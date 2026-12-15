import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import { AppError } from '../common/errors';
import { QuestionDto } from './dto';
import { QuestionBankService } from './question-bank.service';

const HEADERS = ['Loại (SC/TF)', 'Nội dung', 'A', 'B', 'C', 'D', 'Đáp án', 'Mã chương', 'Mã bài', 'Mã mức độ'];
const MAX_ROWS = 1000;

const cellText = (v: ExcelJS.CellValue): string => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    if ('richText' in v) return v.richText.map((r) => r.text).join('');
    if ('text' in v) return String(v.text);
    if ('result' in v) return String(v.result ?? '');
  }
  return String(v);
};

@Injectable()
export class QuestionImportService {
  constructor(private bank: QuestionBankService) {}

  /** FR-07: template with an example and a sheet listing curriculum codes. */
  async template(): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Cau hoi');
    ws.addRow(HEADERS).font = { bold: true };
    ws.addRow(['SC', 'Thiết bị nào dùng để kết nối các mạng với nhau?', 'Switch', 'Router', 'Hub', 'Modem', 'B', 'TOP_NET', '', 'NB']);
    ws.addRow(['TF', 'HTML là một ngôn ngữ lập trình.', '', '', '', '', 'Sai', 'TOP_WEB', '', 'TH']);
    ws.columns.forEach((c, i) => (c.width = i === 1 ? 60 : 16));
    const codes = wb.addWorksheet('Ma chuong trinh');
    codes.addRow(['Loại', 'Mã', 'Tên', 'Thuộc chương']).font = { bold: true };
    const c = await this.bank.curriculum();
    for (const l of c.levels) codes.addRow(['Mức độ', l.id, l.name, '']);
    for (const s of c.subjects)
      for (const t of s.topics) {
        codes.addRow(['Chương', t.id, t.name, '']);
        for (const l of t.lessons) codes.addRow(['Bài', l.id, l.name, t.id]);
      }
    codes.columns.forEach((col, i) => (col.width = i === 2 ? 70 : 16));
    return Buffer.from(await wb.xlsx.writeBuffer());
  }

  async import(file: Buffer | undefined, userId: string) {
    if (!file?.length) throw new AppError('IMPORT_FILE_INVALID', 'Chưa chọn file .xlsx');
    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.load(file as unknown as ArrayBuffer);
    } catch {
      throw new AppError('IMPORT_FILE_INVALID', 'File không đúng định dạng .xlsx');
    }
    const ws = wb.worksheets[0];
    if (!ws) throw new AppError('IMPORT_FILE_INVALID', 'File không có trang tính nào');
    const errors: { row: number; message: string }[] = [];
    let imported = 0;
    const last = Math.min(ws.rowCount, MAX_ROWS + 1);
    for (let r = 2; r <= last; r++) {
      const cells = Array.from({ length: 10 }, (_, i) => cellText(ws.getRow(r).getCell(i + 1).value).trim());
      if (cells.every((c) => !c)) continue;
      const [kind, content, a, b, c, d, answer, topicId, lessonId, levelId] = cells;
      const type = kind.toUpperCase() === 'TF' ? 'TRUE_FALSE' : kind.toUpperCase() === 'SC' ? 'SINGLE_CHOICE' : null;
      if (!type) {
        errors.push({ row: r, message: 'Loại câu phải là SC hoặc TF' });
        continue;
      }
      const ans = answer.toUpperCase();
      const dto: QuestionDto = { type, content, topicId, lessonId: lessonId || null, levelId: levelId.toUpperCase() };
      if (type === 'SINGLE_CHOICE') dto.options = [a, b, c, d].map((t, i) => ({ content: t, isCorrect: ans === 'ABCD'[i] }));
      else dto.correct = ['ĐÚNG', 'DUNG', 'T', 'TRUE'].includes(ans) ? true : ['SAI', 'F', 'FALSE'].includes(ans) ? false : undefined;
      try {
        await this.bank.create(dto, userId, 'excel');
        imported++;
      } catch (e) {
        errors.push({ row: r, message: e instanceof AppError ? (e.getResponse() as { message: string }).message : 'Lỗi không xác định' });
      }
    }
    if (ws.rowCount > MAX_ROWS + 1) errors.push({ row: MAX_ROWS + 2, message: `Chỉ nhập tối đa ${MAX_ROWS} dòng mỗi lần` });
    return { imported, errors };
  }
}
