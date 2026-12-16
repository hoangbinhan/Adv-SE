// Helpers that turn simple content descriptions into docx-js elements.
const fs = require('fs');
const path = require('path');
const {
  Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  HeadingLevel, ShadingType, BorderStyle, PageBreak, VerticalAlign,
} = require('docx');

const FONT = 'Times New Roman';
const MONO = 'Consolas';
const TEXT_WIDTH = 9071; // A4 width 11906 dxa minus 3 cm left and 2 cm right margins
const LINE = 360; // 1.5 line spacing

/** Splits "**bold**" and "`code`" markup into runs. */
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(new TextRun({ text: tok.slice(2, -2), ...base, bold: true }));
    else if (tok.startsWith('`')) out.push(new TextRun({ text: tok.slice(1, -1), ...base, font: MONO, size: (base.size || 26) - 4 }));
    else out.push(new TextRun({ text: tok.slice(1, -1), ...base, italics: true }));
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...base }));
  return out;
}

const p = (text, opts = {}) => new Paragraph({
  children: runs(text, opts.run),
  alignment: opts.align || AlignmentType.JUSTIFIED,
  indent: opts.noIndent ? undefined : { firstLine: 567 },
  spacing: { line: LINE, lineRule: "auto", before: 0, after: 120 },
  keepNext: opts.keepNext,
});

const bullet = (text, level = 0) => new Paragraph({
  children: runs(text),
  numbering: { reference: 'bullets', level },
  alignment: AlignmentType.JUSTIFIED,
  spacing: { line: LINE, lineRule: "auto", after: 60 },
});

const numbered = (text, ref = 'steps') => new Paragraph({
  children: runs(text),
  numbering: { reference: ref, level: 0 },
  alignment: AlignmentType.JUSTIFIED,
  spacing: { line: LINE, lineRule: "auto", after: 60 },
});

const chapter = (num, title, { noBreak = false } = {}) => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  pageBreakBefore: !noBreak,
  spacing: noBreak ? { before: 480 } : undefined,
  alignment: AlignmentType.CENTER,
  children: [new TextRun({ text: num ? `CHƯƠNG ${num}. ${title}` : title })],
});
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(text)] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(text)] });

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** Image scaled to fit the text width (or maxW) and maxH, with a "Hình x.y" caption below. */
function figure(file, caption, { maxW = 600, maxH = 420, border = false } = {}) {
  const { w, h } = pngSize(file);
  let width = Math.min(maxW, w);
  let height = Math.round((h * width) / w);
  if (height > maxH) { height = maxH; width = Math.round((w * height) / h); }
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 120, after: 60, line: 240, lineRule: "auto" },
      border: border ? {
        top: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 1 },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 1 },
        left: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 1 },
        right: { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 1 },
      } : undefined,
      children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width, height }, altText: { title: caption, description: caption, name: path.basename(file) } })],
    }),
    new Paragraph({ style: 'FigureCaption', children: runs(caption) }),
  ];
}


const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder };
const thin = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF', space: 1 };

/**
 * Several images side by side in a borderless table, each with "(a) label" under it,
 * and one "Hình x.y" caption for the whole group. items: [{ file, label, maxH? }].
 */
function figureGrid(items, caption, { cols = 2, maxH = 300, border = false } = {}) {
  const colW = Math.floor(TEXT_WIDTH / cols);
  const pxW = Math.floor((600 - 12 * (cols - 1)) / cols);
  const letters = 'abcdefghij';
  const rows = [];
  for (let i = 0; i < items.length; i += cols) {
    const slice = items.slice(i, i + cols);
    while (slice.length < cols) slice.push(null);
    rows.push(new TableRow({
      cantSplit: true,
      children: slice.map((it, j) => {
        if (!it) return new TableCell({ width: { size: colW, type: WidthType.DXA }, borders: noBorders, children: [new Paragraph({ children: [] })] });
        const { w, h } = pngSize(it.file);
        const mh = it.maxH || maxH;
        let width = Math.min(pxW, w);
        let height = Math.round((h * width) / w);
        if (height > mh) { height = mh; width = Math.round((w * height) / h); }
        const k = i + j;
        return new TableCell({
          width: { size: colW, type: WidthType.DXA },
          borders: noBorders,
          verticalAlign: VerticalAlign.BOTTOM,
          margins: { top: 40, bottom: 40, left: 60, right: 60 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: 240, lineRule: 'auto', before: 0, after: 40 },
              keepNext: true,
              border: border ? { top: thin, bottom: thin, left: thin, right: thin } : undefined,
              children: [new ImageRun({ type: 'png', data: fs.readFileSync(it.file), transformation: { width, height }, altText: { title: it.label, description: it.label, name: path.basename(it.file) } })],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: 240, lineRule: 'auto', before: 0, after: 60 },
              keepNext: true,
              children: [new TextRun({ text: `(${letters[k]}) ${it.label}`, size: 22, italics: true })],
            }),
          ],
        });
      }),
    }));
  }
  const t = new Table({ width: { size: TEXT_WIDTH, type: WidthType.DXA }, columnWidths: Array(cols).fill(colW), borders: noBorders, rows });
  return [new Paragraph({ spacing: { before: 60, after: 0 }, keepNext: true, children: [] }), t, new Paragraph({ style: 'FigureCaption', children: runs(caption) })];
}

const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: '808080' };
const borders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };

function cell(text, width, { header = false, align } = {}) {
  const lines = String(text).split('\n');
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    verticalAlign: VerticalAlign.CENTER,
    shading: header ? { fill: 'D9E2F3', type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 20, bottom: 20, left: 80, right: 80 },
    children: lines.map((l) => new Paragraph({
      alignment: header ? AlignmentType.CENTER : (align || AlignmentType.LEFT),
      spacing: { line: 252, lineRule: "auto", before: 0, after: 0 },
      children: runs(l, { size: 22, bold: header || undefined }),
    })),
  });
}

/** Table with a "Bảng x.y" caption above. widths are fractions that sum to 1. */
function table(caption, headers, rows, fractions, { center = [] } = {}) {
  const widths = fractions.map((f) => Math.floor(f * TEXT_WIDTH));
  widths[widths.length - 1] += TEXT_WIDTH - widths.reduce((a, b) => a + b, 0);
  const t = new Table({
    width: { size: TEXT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, widths[i], { header: true })) }),
      ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { align: center.includes(i) ? AlignmentType.CENTER : undefined })) })),
    ],
  });
  return [new Paragraph({ style: 'TableCaption', keepNext: true, children: runs(caption) }), t, new Paragraph({ spacing: { after: 60 }, children: [] })];
}

/** Monospaced block, one paragraph per line, on a light grey band. */
function code(text) {
  const lines = text.replace(/\n$/, '').split('\n');
  return lines.map((l, i) => new Paragraph({
    shading: { fill: 'F2F2F2', type: ShadingType.CLEAR, color: 'auto' },
    spacing: { line: 240, lineRule: "auto", before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 160 : 0 },
    indent: { left: 284, right: 284 },
    keepLines: true,
    keepNext: i < lines.length - 1,
    children: [new TextRun({ text: l.length ? l : ' ', font: MONO, size: 18 })],
  }));
}

const pageBreak = () => new Paragraph({ children: [new PageBreak()] });

module.exports = {
  figureGrid, FONT, MONO, LINE, TEXT_WIDTH, runs, p, bullet, numbered, chapter, h2, h3, figure, table, code, pageBreak };
