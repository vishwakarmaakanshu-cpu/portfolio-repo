import { zipSync } from 'fflate';
import { degrees, PDFDocument } from 'pdf-lib';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

export type Paper = 'a4' | 'letter' | 'fit';
export type ImageFormat = 'jpeg' | 'png' | 'webp';
export type Turn = 90 | 180 | 270;

export type NamedBytes = {
  name: string;
  data: Uint8Array;
};

export type Download = {
  name: string;
  data: Uint8Array;
  type: string;
};

const PAPER: Record<Exclude<Paper, 'fit'>, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792]
};

const MAX_EDGE = 4096;
let pdfJsReady = false;

export async function imagesToPdf(files: File[], paper: Paper, margin: number): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  for (const file of files) {
    const keepAlpha = hasAlpha(file);
    const canvas = await raster(file, !keepAlpha);
    const blob = await canvasToBlob(canvas, keepAlpha ? 'image/png' : 'image/jpeg', 0.92);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const image = keepAlpha ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    const [pageWidth, pageHeight] = pageBox(paper, image.width, image.height);
    const page = pdf.addPage([pageWidth, pageHeight]);
    const inset = Math.min(margin, Math.floor(Math.min(pageWidth, pageHeight) / 4));
    const boxWidth = pageWidth - inset * 2;
    const boxHeight = pageHeight - inset * 2;
    const scale = Math.min(boxWidth / image.width, boxHeight / image.height);
    const width = image.width * scale;
    const height = image.height * scale;

    page.drawImage(image, {
      x: (pageWidth - width) / 2,
      y: (pageHeight - height) / 2,
      width,
      height
    });
  }

  return pdf.save();
}

export async function convertImages(files: File[], format: ImageFormat, quality: number): Promise<NamedBytes[]> {
  const mime = format === 'jpeg' ? 'image/jpeg' : format === 'png' ? 'image/png' : 'image/webp';
  const extension = format === 'jpeg' ? 'jpg' : format;
  const outputs: NamedBytes[] = [];

  for (const file of files) {
    const canvas = await raster(file, format === 'jpeg');
    const blob = await canvasToBlob(canvas, mime, format === 'png' ? undefined : quality);
    outputs.push({
      name: `${stem(file.name)}.${extension}`,
      data: new Uint8Array(await blob.arrayBuffer())
    });
  }

  return outputs;
}

export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();

  for (const file of files) {
    const source = await loadPdf(file);
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }

  return merged.save();
}

export async function splitPdf(file: File): Promise<NamedBytes[]> {
  const source = await loadPdf(file);
  const total = source.getPageCount();
  const outputs: NamedBytes[] = [];

  for (let index = 0; index < total; index += 1) {
    const pdf = await PDFDocument.create();
    const [page] = await pdf.copyPages(source, [index]);
    pdf.addPage(page);
    outputs.push({
      name: `${stem(file.name)}-page-${String(index + 1).padStart(2, '0')}.pdf`,
      data: await pdf.save()
    });
  }

  return outputs;
}

export async function rotatePdf(file: File, turn: Turn): Promise<Uint8Array> {
  const pdf = await loadPdf(file);

  pdf.getPages().forEach((page) => {
    const next = (page.getRotation().angle + turn) % 360;
    page.setRotation(degrees(next));
  });

  return pdf.save();
}

export async function extractPages(file: File, spec: string): Promise<Uint8Array> {
  const source = await loadPdf(file);
  const indexes = parsePageSpec(spec, source.getPageCount());
  const pdf = await PDFDocument.create();
  const pages = await pdf.copyPages(source, indexes);
  pages.forEach((page) => pdf.addPage(page));
  return pdf.save();
}

export async function pdfToImages(file: File, format: 'jpeg' | 'png', scale: number, quality = 0.92): Promise<NamedBytes[]> {
  const document = await openPdfJs(file);
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const extension = format === 'jpeg' ? 'jpg' : 'png';
  const outputs: NamedBytes[] = [];

  try {
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      let viewport = page.getViewport({ scale });
      const longest = Math.max(viewport.width, viewport.height);
      if (longest > MAX_EDGE) {
        viewport = page.getViewport({ scale: scale * (MAX_EDGE / longest) });
      }

      const canvas = documentCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height), format === 'jpeg');
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('This browser cannot draw images.');
      }
      await page.render({ canvasContext: context, viewport }).promise;
      const blob = await canvasToBlob(canvas, mime, format === 'jpeg' ? quality : undefined);
      outputs.push({
        name: `${stem(file.name)}-page-${String(number).padStart(2, '0')}.${extension}`,
        data: new Uint8Array(await blob.arrayBuffer())
      });
      page.cleanup();
    }
  } finally {
    await document.destroy();
  }

  return outputs;
}

export async function pdfToText(file: File): Promise<Uint8Array> {
  const document = await openPdfJs(file);
  const pages: string[] = [];

  try {
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      const lines: string[] = [];
      content.items.forEach((item) => {
        if (!item || typeof item !== 'object' || !('str' in item) || typeof item.str !== 'string') {
          return;
        }
        lines.push(item.str);
        lines.push('hasEOL' in item && item.hasEOL ? '\n' : ' ');
      });
      pages.push(lines.join('').replace(/[ \t]+\n/g, '\n').trim());
      page.cleanup();
    }
  } finally {
    await document.destroy();
  }

  const text = pages.filter(Boolean).join('\n\n').trim();
  if (!text) {
    throw new Error('No text was found. A scanned page is a picture, so this tool cannot read it.');
  }

  return new TextEncoder().encode(text);
}

export async function pdfPageGrids(file: File): Promise<string[][][]> {
  const document = await openPdfJs(file);
  const pages: string[][][] = [];

  try {
    if (document.numPages > 40) {
      throw new Error('That PDF has too many pages. Use one with 40 or fewer.');
    }
    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      const pieces: { text: string; x: number; y: number }[] = [];
      content.items.forEach((item) => {
        if (!item || typeof item !== 'object' || !('str' in item) || typeof item.str !== 'string' || !item.str.trim()) return;
        if (!('transform' in item) || !Array.isArray(item.transform)) return;
        pieces.push({ text: item.str.trim(), x: Number(item.transform[4]) || 0, y: Number(item.transform[5]) || 0 });
      });
      pages.push(gridFromPieces(pieces));
      page.cleanup();
    }
  } finally {
    await document.destroy();
  }

  if (!pages.some((page) => page.length)) {
    throw new Error('No text was found. A scanned page is a picture, so this tool cannot read it.');
  }
  return pages;
}

function gridFromPieces(pieces: { text: string; x: number; y: number }[]): string[][] {
  if (!pieces.length) return [];
  const lines: { y: number; cells: { x: number; text: string }[] }[] = [];
  [...pieces].sort((a, b) => b.y - a.y || a.x - b.x).forEach((piece) => {
    const line = lines.find((row) => Math.abs(row.y - piece.y) < 3.5);
    if (line) line.cells.push({ x: piece.x, text: piece.text });
    else lines.push({ y: piece.y, cells: [{ x: piece.x, text: piece.text }] });
  });

  const columns: number[] = [];
  lines.flatMap((line) => line.cells.map((cell) => cell.x)).sort((a, b) => a - b).forEach((x) => {
    if (!columns.length || x - columns[columns.length - 1] > 18) columns.push(x);
  });

  return lines.map((line) => {
    const row = Array.from({ length: Math.max(columns.length, 1) }, () => '');
    line.cells.forEach((cell) => {
      let index = 0;
      let best = Number.POSITIVE_INFINITY;
      columns.forEach((column, columnIndex) => {
        const distance = Math.abs(column - cell.x);
        if (distance < best) {
          best = distance;
          index = columnIndex;
        }
      });
      row[index] = row[index] ? `${row[index]} ${cell.text}` : cell.text;
    });
    return row;
  });
}

export function pack(files: NamedBytes[], zipName: string): Download {
  if (files.length === 1) {
    return { name: files[0].name, data: files[0].data, type: typeFor(files[0].name) };
  }

  const entries: Record<string, Uint8Array> = {};
  const used = new Set<string>();

  files.forEach((file) => {
    let name = file.name;
    let copy = 2;
    while (used.has(name)) {
      const dot = file.name.lastIndexOf('.');
      name = dot === -1 ? `${file.name}-${copy}` : `${file.name.slice(0, dot)}-${copy}${file.name.slice(dot)}`;
      copy += 1;
    }
    used.add(name);
    entries[name] = file.data;
  });

  return { name: `${zipName}.zip`, data: zipSync(entries), type: 'application/zip' };
}

export function saveDownload(download: Download): void {
  const bytes = new Uint8Array(download.data.byteLength);
  bytes.set(download.data);
  const url = URL.createObjectURL(new Blob([bytes], { type: download.type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = download.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function explainFailure(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'PasswordException' || /password|encrypted/i.test(error.message)) {
      return 'This PDF is locked with a password. Unlock it, then convert it here.';
    }
    if (error.name === 'InvalidPDFException' || /invalid pdf|failed to parse/i.test(error.message)) {
      return 'That file is not a PDF this converter can read.';
    }
    if (error.message) {
      return error.message;
    }
  }
  return 'The conversion did not finish. Try a different file.';
}

export function parsePageSpec(spec: string, total: number): number[] {
  if (!spec.trim()) {
    throw new Error('Enter the pages to keep, such as 1-3, 5.');
  }

  const chosen = new Set<number>();
  spec.split(',').forEach((part) => {
    const piece = part.trim();
    if (!piece) {
      return;
    }
    const match = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(piece);
    if (!match) {
      throw new Error(`"${piece}" is not a page or a range.`);
    }
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    const from = Math.min(start, end);
    const to = Math.max(start, end);
    if (from < 1 || to > total) {
      throw new Error(`Pages must be between 1 and ${total}.`);
    }
    for (let page = from; page <= to; page += 1) {
      chosen.add(page - 1);
    }
  });

  if (!chosen.size) {
    throw new Error('Enter the pages to keep, such as 1-3, 5.');
  }

  return [...chosen].sort((left, right) => left - right);
}

async function loadPdf(file: File): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(await file.arrayBuffer());
  } catch (error) {
    throw new Error(explainFailure(error));
  }
}

async function openPdfJs(file: File) {
  if (!pdfJsReady) {
    GlobalWorkerOptions.workerSrc = asset('pdfjs/pdf.worker.min.mjs');
    pdfJsReady = true;
  }

  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: asset('pdfjs/cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: asset('pdfjs/standard_fonts/'),
    useSystemFonts: true
  });

  try {
    return await task.promise;
  } catch (error) {
    throw new Error(explainFailure(error));
  }
}

function asset(path: string): string {
  return new URL(path, document.baseURI).href;
}

function pageBox(paper: Paper, width: number, height: number): [number, number] {
  if (paper === 'fit') {
    const scale = 841.89 / Math.max(width, height);
    return [width * scale, height * scale];
  }
  const [short, long] = PAPER[paper];
  return width > height ? [long, short] : [short, long];
}

function hasAlpha(file: File): boolean {
  return /png|webp|gif/i.test(file.type) || /\.(png|webp|gif)$/i.test(file.name);
}

async function raster(file: File, flatten: boolean): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`Could not read ${file.name}. Use a JPEG, PNG, WebP, GIF, or BMP.`);
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = documentCanvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale)),
    flatten
  );
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('This browser cannot draw images.');
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

function documentCanvas(width: number, height: number, fillWhite: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  if (fillWhite) {
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
    }
  }
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }
      reject(new Error(type === 'image/webp'
        ? 'This browser cannot write a WebP file.'
        : 'Could not encode the image.'));
    }, type, quality);
  });
}

function stem(name: string): string {
  const base = name.replace(/^.*[\\/]/, '');
  const dot = base.lastIndexOf('.');
  const raw = dot > 0 ? base.slice(0, dot) : base;
  const clean = raw.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || 'file';
}

function typeFor(name: string): string {
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.txt')) return 'text/plain';
  if (name.endsWith('.zip')) return 'application/zip';
  return 'image/jpeg';
}
