// Builds docs/report/bao-cao-tieu-luan.docx (run: node build-report.js).
// Indexes (TOC, list of figures, list of tables) are filled by update-indexes.py afterwards.
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel, Footer, PageNumber,
  TableOfContents, StyleLevel, NumberFormat, LevelFormat, BorderStyle, SectionType,
} = require('docx');
const { FONT, LINE, p, chapter, table } = require('./lib');
const { chapter1, chapter2, chapter3 } = require('./content-1');
const { chapter4, chapter5 } = require('./content-2');
const { chapter6, chapter7, chapter8, references, appendices } = require('./content-3');

const OUT = process.argv[2] || `${__dirname}/bao-cao-tieu-luan.docx`;

const c = (text, size, opts = {}) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: opts.before || 0, after: opts.after || 0, line: opts.line || 276, lineRule: "auto" },
  children: [new TextRun({ text, size, bold: opts.bold, italics: opts.italics, color: opts.color })],
});
const gap = (n) => Array.from({ length: n }, () => new Paragraph({ spacing: { after: 0 }, children: [] }));
const info = (label, value) => new Paragraph({
  spacing: { after: 80, line: 300, lineRule: "auto" },
  indent: { left: 851 },
  tabStops: [{ type: 'left', position: 4253 }],
  children: [new TextRun({ text: label, size: 28 }), new TextRun({ text: `\t${value}`, size: 28, bold: true })],
});

function cover() {
  return [
    c('BỘ GIÁO DỤC VÀ ĐÀO TẠO', 28),
    c('TRƯỜNG ĐẠI HỌC QUY NHƠN', 28, { bold: true }),
    c('[KHOA …]', 28, { bold: true }),
    c('—————  ✦  —————', 24, { before: 60 }),
    ...gap(3),
    c('TIỂU LUẬN CUỐI KỲ', 32, { bold: true }),
    c('HỌC PHẦN: CÔNG NGHỆ PHẦN MỀM NÂNG CAO', 28, { bold: true, before: 120 }),
    ...gap(2),
    c('ĐỀ TÀI', 28, { bold: true }),
    c('SDD WITH KIRO:', 36, { bold: true, before: 120, color: '1F3864' }),
    c('XÂY DỰNG HỆ THỐNG THI VÀ KIỂM TRA TRỰC TUYẾN', 30, { bold: true, color: '1F3864', line: 300 }),
    c('THEO PHƯƠNG PHÁP PHÁT TRIỂN HƯỚNG ĐẶC TẢ', 30, { bold: true, color: '1F3864', line: 300 }),
    ...gap(3),
    info('Học viên thực hiện:', '[Họ và tên học viên]'),
    info('Mã số học viên:', '[MSHV]'),
    info('Lớp:', 'Cao học Khoa học máy tính, khóa 29A'),
    info('Giảng viên hướng dẫn:', '[Giảng viên hướng dẫn]'),
    ...gap(3),
    c('Quy Nhơn, tháng 12 năm 2026', 28, { italics: true, bold: true }),
  ];
}

const title = (text) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { after: 240 },
  children: [new TextRun({ text, bold: true, size: 28 })],
});

function frontMatter() {
  return [
    title('MỤC LỤC'),
    new TableOfContents('Mục lục', { hyperlink: true, headingStyleRange: '1-3' }),
    chapter(null, 'DANH MỤC HÌNH'),
    new TableOfContents('Danh mục hình', { hyperlink: true, stylesWithLevels: [new StyleLevel('FigureCaption', 1)] }),
    chapter(null, 'DANH MỤC BẢNG', { noBreak: true }),
    new TableOfContents('Danh mục bảng', { hyperlink: true, stylesWithLevels: [new StyleLevel('TableCaption', 1)] }),
    chapter(null, 'DANH MỤC CHỮ VIẾT TẮT'),
    ...table('', ['Viết tắt', 'Tiếng Anh', 'Nghĩa tiếng Việt'], [
      ['SDD', 'Spec-Driven Development', 'Phát triển phần mềm hướng đặc tả'],
      ['EARS', 'Easy Approach to Requirements Syntax', 'Cú pháp viết yêu cầu dạng mẫu câu'],
      ['FR', 'Functional Requirement', 'Yêu cầu chức năng'],
      ['NFR', 'Non-Functional Requirement', 'Yêu cầu phi chức năng'],
      ['BR', 'Business Rule', 'Luật nghiệp vụ'],
      ['API', 'Application Programming Interface', 'Giao diện lập trình ứng dụng'],
      ['REST', 'Representational State Transfer', 'Kiểu kiến trúc API dựa trên HTTP'],
      ['JWT', 'JSON Web Token', 'Mã thông báo xác thực có chữ ký'],
      ['SPA', 'Single-Page Application', 'Ứng dụng web một trang'],
      ['ERD', 'Entity–Relationship Diagram', 'Sơ đồ thực thể – liên kết'],
      ['CI', 'Continuous Integration', 'Tích hợp liên tục'],
      ['ORM', 'Object–Relational Mapping', 'Ánh xạ đối tượng – quan hệ'],
      ['ACID', 'Atomicity, Consistency, Isolation, Durability', 'Bốn tính chất của giao dịch'],
      ['EC2', 'Elastic Compute Cloud', 'Dịch vụ máy ảo của Amazon Web Services'],
      ['ADMIN, TEACHER, STUDENT', '—', 'Vai trò quản trị viên, giáo viên, học sinh'],
      ['EXAM, QUIZ', '—', 'Loại đề: bài kiểm tra (EXAM), bài tập (QUIZ)'],
    ], [0.24, 0.38, 0.38]).slice(1),
  ];
}

const footer = new Footer({
  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 24 })] })],
});

const page = {
  size: { width: 11906, height: 16838 },
  margin: { top: 1134, bottom: 1134, left: 1701, right: 1134, header: 567, footer: 567 },
};
const coverBorder = { style: BorderStyle.DOUBLE, size: 12, color: '1F3864', space: 20 };

const doc = new Document({
  creator: '[Họ và tên học viên]',
  title: 'SDD with Kiro – Hệ thống thi và kiểm tra trực tuyến',
  description: 'Tiểu luận cuối kỳ học phần Công nghệ phần mềm nâng cao',
  features: { updateFields: true },
  styles: {
    default: {
      document: { run: { font: FONT, size: 26 }, paragraph: { spacing: { line: LINE, lineRule: "auto" } } },
      heading1: { run: { font: FONT, size: 28, bold: true, color: '000000' }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360, line: LINE, lineRule: "auto" }, keepNext: true, keepLines: true, outlineLevel: 0 } },
      heading2: { run: { font: FONT, size: 26, bold: true, color: '000000' }, paragraph: { spacing: { before: 240, after: 120, line: LINE, lineRule: "auto" }, keepNext: true, keepLines: true, outlineLevel: 1 } },
      heading3: { run: { font: FONT, size: 26, bold: true, italics: true, color: '000000' }, paragraph: { spacing: { before: 180, after: 100, line: LINE, lineRule: "auto" }, keepNext: true, keepLines: true, outlineLevel: 2 } },
    },
    paragraphStyles: [
      { id: 'FigureCaption', name: 'FigureCaption', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, italics: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 240, line: 276, lineRule: "auto" } } },
      { id: 'TableCaption', name: 'TableCaption', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 24, bold: true }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 180, after: 80, line: 276, lineRule: "auto" }, keepNext: true } },
    ],
  },
  numbering: {
    config: [
      { reference: 'bullets', levels: [
        { level: 0, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 851, hanging: 284 } } } },
        { level: 1, format: LevelFormat.BULLET, text: '+', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1418, hanging: 284 } } } },
      ] },
      { reference: 'steps', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 851, hanging: 360 } } } }] },
    ],
  },
  sections: [
    {
      properties: {
        page: { ...page, borders: { pageBorderTop: coverBorder, pageBorderBottom: coverBorder, pageBorderLeft: coverBorder, pageBorderRight: coverBorder } },
        verticalAlign: 'top',
      },
      children: cover(),
    },
    {
      properties: { type: SectionType.NEXT_PAGE, page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN } } },
      footers: { default: footer },
      children: frontMatter(),
    },
    {
      properties: { type: SectionType.NEXT_PAGE, page: { ...page, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
      footers: { default: footer },
      children: [
        ...chapter1(), ...chapter2(), ...chapter3(), ...chapter4(), ...chapter5(),
        ...chapter6(), ...chapter7(), ...chapter8(), ...references(), ...appendices(),
      ],
    },
  ],
});

// The first chapter of each section must not add an empty page after the section break.
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log('wrote', OUT, buf.length); });
