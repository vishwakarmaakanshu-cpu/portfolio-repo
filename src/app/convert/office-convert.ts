import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { pdfPageGrids, pdfToImages } from './convert-engine';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 40;

export async function docxToPdf(file: File): Promise<Uint8Array> {
  const loaded = await import('mammoth');
  const mammoth = loaded as unknown as {
    extractRawText: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
    default?: { extractRawText: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }> };
  };
  const read = mammoth.extractRawText ?? mammoth.default?.extractRawText;
  if (!read) throw new Error('Could not read that Word file.');
  let text = '';
  try {
    text = (await read({ arrayBuffer: await file.arrayBuffer() })).value;
  } catch {
    throw new Error('Could not read that Word file. Save it as .docx and try again.');
  }
  const blocks = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  return blocksToPdf(blocks, 'That Word file has no readable text.');
}

export async function htmlToPdf(file: File): Promise<Uint8Array> {
  const dom = new DOMParser().parseFromString(await file.text(), 'text/html');
  const nodes = [...dom.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,td,th,pre,blockquote')];
  const leaves = nodes.filter((node) => !nodes.some((other) => other !== node && node.contains(other)));
  const blocks = leaves
    .map((node) => node.textContent?.replace(/\s+/g, ' ').trim() ?? '')
    .filter(Boolean);
  if (!blocks.length) {
    const fallback = dom.body.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (fallback) blocks.push(fallback);
  }
  return blocksToPdf(blocks, 'That HTML file has no readable text.');
}

export async function xlsxToPdf(file: File): Promise<Uint8Array> {
  const xlsx = await loadXlsx();
  let book: { SheetNames: string[]; Sheets: Record<string, unknown> };
  try {
    book = xlsx.read(await file.arrayBuffer(), { type: 'array' });
  } catch {
    throw new Error('Could not read that spreadsheet.');
  }
  const sheets = book.SheetNames.map((name) => {
    const rows = xlsx.utils.sheet_to_json(book.Sheets[name], { header: 1, raw: false, defval: '' }) as unknown[][];
    return {
      name,
      rows: rows
        .map((row) => row.map((cell) => String(cell ?? '').trim()))
        .filter((row) => row.some(Boolean))
        .slice(0, 400)
    };
  }).filter((sheet) => sheet.rows.length);
  if (!sheets.length) throw new Error('That spreadsheet has no values.');
  return tablesToPdf(sheets);
}

export async function pdfToDocx(file: File): Promise<Uint8Array> {
  const grids = await pdfPageGrids(file);
  const { Document, Packer, Paragraph, HeadingLevel } = await import('docx');
  const children = grids.flatMap((page, index) => [
    new Paragraph({ text: `Page ${index + 1}`, heading: HeadingLevel.HEADING_2 }),
    ...page.map((row) => new Paragraph(row.filter(Boolean).join('    ') || ' '))
  ]);
  const blob = await Packer.toBlob(new Document({ sections: [{ children }] }));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function pdfToXlsx(file: File): Promise<Uint8Array> {
  const grids = await pdfPageGrids(file);
  const xlsx = await loadXlsx();
  const book = xlsx.utils.book_new();
  grids.forEach((page, index) => {
    const sheet = xlsx.utils.aoa_to_sheet(page.length ? page : [['']]);
    xlsx.utils.book_append_sheet(book, sheet, `Page ${index + 1}`.slice(0, 31));
  });
  return new Uint8Array(xlsx.write(book, { bookType: 'xlsx', type: 'array' }));
}

export async function pdfToPptx(file: File): Promise<Uint8Array> {
  const images = await pdfToImages(file, 'jpeg', 1.5, 0.86);
  const loaded = await import('pptxgenjs');
  const Maker = loaded.default;
  const pptx = new Maker();
  pptx.layout = 'LAYOUT_WIDE';
  images.forEach((image) => {
    const slide = pptx.addSlide();
    slide.addImage({
      data: `data:image/jpeg;base64,${toBase64(image.data)}`,
      x: 0,
      y: 0,
      w: 13.33,
      h: 7.5
    });
  });
  const written = await pptx.write({ outputType: 'uint8array' });
  return written instanceof Uint8Array ? written : new Uint8Array(written as ArrayBuffer);
}

async function blocksToPdf(blocks: string[], emptyMessage: string): Promise<Uint8Array> {
  const lines = blocks.flatMap((block) => wrap(plain(block), 92)).filter((line) => line !== undefined);
  if (!lines.length) throw new Error(emptyMessage);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;
  lines.slice(0, 2500).forEach((line) => {
    if (y < MARGIN) {
      page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
    page.drawText(line || ' ', { x: MARGIN, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
    y -= line ? 16 : 8;
  });
  return pdf.save();
}

async function tablesToPdf(sheets: { name: string; rows: string[][] }[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const fresh = () => {
    page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
  };

  sheets.forEach((sheet) => {
    if (y < MARGIN + 40) fresh();
    page.drawText(plain(sheet.name).slice(0, 40) || 'Sheet', {
      x: MARGIN,
      y,
      size: 13,
      font: bold,
      color: rgb(0.12, 0.12, 0.12)
    });
    y -= 22;
    const width = Math.max(...sheet.rows.map((row) => row.length), 1);
    for (let start = 0; start < width; start += 6) {
      const slice = sheet.rows.map((row) => row.slice(start, start + 6));
      const columns = Math.max(...slice.map((row) => row.length), 1);
      const colWidth = (PAGE_WIDTH - MARGIN * 2) / columns;
      slice.forEach((row, rowIndex) => {
        if (y < MARGIN + 18) fresh();
        row.forEach((cell, index) => {
          const x = MARGIN + index * colWidth;
          page.drawRectangle({
            x,
            y: y - 4,
            width: colWidth,
            height: 16,
            borderWidth: 0.4,
            borderColor: rgb(0.75, 0.72, 0.66)
          });
          const text = fit(plain(cell), font, 8, colWidth - 6);
          if (text) {
            page.drawText(text, {
              x: x + 3,
              y: y,
              size: 8,
              font: rowIndex === 0 ? bold : font,
              color: rgb(0.1, 0.1, 0.1)
            });
          }
        });
        y -= 16;
      });
      y -= 14;
    }
  });

  return pdf.save();
}

function wrap(text: string, max: number): string[] {
  if (!text) return [''];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (next.length > max && line) {
      lines.push(line);
      line = word.slice(0, max);
    } else {
      line = next.slice(0, max);
    }
  });
  if (line) lines.push(line);
  return lines;
}

function fit(text: string, font: { widthOfTextAtSize: (value: string, size: number) => number }, size: number, width: number): string {
  if (!text || font.widthOfTextAtSize(text, size) <= width) return text;
  let cut = text;
  while (cut.length > 1 && font.widthOfTextAtSize(`${cut}...`, size) > width) cut = cut.slice(0, -1);
  return cut ? `${cut}...` : '';
}

function plain(text: string): string {
  return text.replace(/[^\t\n\r\x20-\x7E]/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

type XlsxApi = {
  read: (data: ArrayBuffer, options: { type: 'array' }) => { SheetNames: string[]; Sheets: Record<string, unknown> };
  write: (book: unknown, options: { bookType: 'xlsx'; type: 'array' }) => ArrayBuffer;
  utils: {
    book_new: () => unknown;
    book_append_sheet: (book: unknown, sheet: unknown, name: string) => void;
    aoa_to_sheet: (rows: string[][]) => unknown;
    sheet_to_json: (sheet: unknown, options: { header: 1; raw: false; defval: string }) => unknown[][];
  };
};

async function loadXlsx(): Promise<XlsxApi> {
  const loaded = await import('xlsx');
  return loaded as unknown as XlsxApi;
}
