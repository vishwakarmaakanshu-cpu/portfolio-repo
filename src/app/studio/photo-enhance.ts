import { blankCanvas, scaleCanvas } from './photo-engine';

const MODEL = 'Xenova/swin2SR-lightweight-x2-64';
const MAX_EDGE = 512;

type Upscaler = (image: HTMLCanvasElement) => Promise<{ width: number; height: number; toCanvas: () => HTMLCanvasElement }>;
type Progress = { status: string; progress?: number };
type Report = (message: string, progress: number) => void;

let loading: Promise<Upscaler> | null = null;

export async function enhancePhoto(source: HTMLCanvasElement, report: Report): Promise<HTMLCanvasElement> {
  report('Loading the AI model…', 6);
  const upscale = await model(report);
  report('Enhancing sharpness, color, and detail…', 62);
  const opaque = fillTransparent(source);
  let result = await runPass(upscale, opaque);
  report('Enhancing sharpness, color, and detail…', 84);
  const small = Math.max(source.width, source.height) <= 320;
  if (small && Math.max(result.width, result.height) <= 900) {
    report('Adding more pixels…', 88);
    result = await runPass(upscale, result);
    report('Adding more pixels…', 96);
  }
  if (Math.max(result.width, result.height) < Math.max(source.width, source.height)) {
    result = scaleCanvas(result, source.width, source.height);
  }
  report('Cleaning pixels…', 98);
  liftColor(result);
  justifyPixels(source, result);
  report('Enhanced.', 100);
  return result;
}

async function model(report: Report): Promise<Upscaler> {
  if (!loading) {
    loading = import('@huggingface/transformers')
      .then(async ({ pipeline, env }) => {
        env.allowLocalModels = false;
        return pipeline('image-to-image', MODEL, {
          dtype: 'q8',
          device: 'wasm',
          progress_callback: (info: Progress) => {
            if ((info.status === 'progress' || info.status === 'progress_total') && typeof info.progress === 'number') {
              report(`Loading the AI model ${Math.round(info.progress)}%`, 8 + Math.round(info.progress * 0.5));
              return;
            }
            report('Loading the AI model…', 12);
          }
        });
      })
      .catch((error: unknown) => {
        loading = null;
        throw error;
      });
  }
  return loading;
}

async function runPass(upscale: Upscaler, source: HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const prepared = prepare(source);
  const output = await upscale(prepared.canvas);
  const factorX = output.width / prepared.canvas.width;
  const factorY = output.height / prepared.canvas.height;
  const width = Math.max(1, Math.round(prepared.contentW * factorX));
  const height = Math.max(1, Math.round(prepared.contentH * factorY));
  const cropped = blankCanvas(width, height);
  cropped.getContext('2d')!.drawImage(output.toCanvas(), 0, 0, width, height, 0, 0, width, height);
  return cropped;
}

function prepare(source: HTMLCanvasElement): { canvas: HTMLCanvasElement; contentW: number; contentH: number } {
  const scale = Math.min(1, MAX_EDGE / Math.max(source.width, source.height));
  const contentW = Math.max(1, Math.round(source.width * scale));
  const contentH = Math.max(1, Math.round(source.height * scale));
  const width = Math.ceil(contentW / 64) * 64;
  const height = Math.ceil(contentH / 64) * 64;
  const canvas = blankCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, contentW, contentH);
  if (width > contentW) ctx.drawImage(canvas, contentW - 1, 0, 1, contentH, contentW, 0, width - contentW, contentH);
  if (height > contentH) ctx.drawImage(canvas, 0, contentH - 1, width, 1, 0, contentH, width, height - contentH);
  return { canvas, contentW, contentH };
}

function fillTransparent(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = blankCanvas(source.width, source.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  const count = canvas.width * canvas.height;
  const filled = new Uint8Array(count);
  let holes = 0;
  for (let p = 0; p < count; p += 1) {
    if (data[p * 4 + 3] > 16) filled[p] = 1;
    else holes += 1;
  }
  if (!holes) return canvas;
  const width = canvas.width;
  const height = canvas.height;
  for (let pass = 0; pass < 48 && holes > 0; pass += 1) {
    const next = new Uint8Array(filled);
    let changed = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = y * width + x;
        if (filled[p]) continue;
        const neighbors = [p - 1, p + 1, p - width, p + width];
        for (const n of neighbors) {
          if (n < 0 || n >= count || !filled[n]) continue;
          if (x === 0 && n === p - 1) continue;
          if (x === width - 1 && n === p + 1) continue;
          data[p * 4] = data[n * 4];
          data[p * 4 + 1] = data[n * 4 + 1];
          data[p * 4 + 2] = data[n * 4 + 2];
          next[p] = 1;
          changed += 1;
          break;
        }
      }
    }
    filled.set(next);
    holes -= changed;
    if (!changed) break;
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function justifyPixels(original: HTMLCanvasElement, enhanced: HTMLCanvasElement): void {
  const crisp = blankCanvas(enhanced.width, enhanced.height);
  const crispCtx = crisp.getContext('2d', { willReadFrequently: true })!;
  crispCtx.imageSmoothingEnabled = false;
  crispCtx.drawImage(original, 0, 0, enhanced.width, enhanced.height);
  const crispData = crispCtx.getImageData(0, 0, crisp.width, crisp.height).data;
  const ctx = enhanced.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const image = ctx.getImageData(0, 0, enhanced.width, enhanced.height);
  const data = image.data;
  const width = enhanced.width;
  const height = enhanced.height;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const alpha = crispData[i + 3];
      if (alpha < 8) {
        data[i + 3] = 0;
        continue;
      }
      const gap = (j: number): number =>
        Math.abs(crispData[i] - crispData[j]) +
        Math.abs(crispData[i + 1] - crispData[j + 1]) +
        Math.abs(crispData[i + 2] - crispData[j + 2]) +
        Math.abs(crispData[i + 3] - crispData[j + 3]);
      let edge = false;
      if (x > 0 && gap(i - 4) > 36) edge = true;
      else if (x + 1 < width && gap(i + 4) > 36) edge = true;
      else if (y > 0 && gap(i - width * 4) > 36) edge = true;
      else if (y + 1 < height && gap(i + width * 4) > 36) edge = true;
      const eLum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      const cLum = 0.2126 * crispData[i] + 0.7152 * crispData[i + 1] + 0.0722 * crispData[i + 2];
      const eMax = Math.max(data[i], data[i + 1], data[i + 2]);
      const eMin = Math.min(data[i], data[i + 1], data[i + 2]);
      const cMax = Math.max(crispData[i], crispData[i + 1], crispData[i + 2]);
      const cMin = Math.min(crispData[i], crispData[i + 1], crispData[i + 2]);
      const eSat = eMax === 0 ? 0 : (eMax - eMin) / eMax;
      const cSat = cMax === 0 ? 0 : (cMax - cMin) / cMax;
      const colorDistance = Math.abs(data[i] - crispData[i]) + Math.abs(data[i + 1] - crispData[i + 1]) + Math.abs(data[i + 2] - crispData[i + 2]);
      const whiteFringe = eLum > 188 && eSat < 0.22 && (cLum < eLum - 22 || cSat > eSat + 0.12);
      const darkFringe = eLum < 42 && cLum > eLum + 36;
      if (whiteFringe || darkFringe || (edge && colorDistance > 48)) {
        data[i] = crispData[i];
        data[i + 1] = crispData[i + 1];
        data[i + 2] = crispData[i + 2];
      }
      data[i + 3] = alpha > 247 ? 255 : alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function liftColor(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    let r = (data[i] - 128) * 1.08 + 128;
    let g = (data[i + 1] - 128) * 1.08 + 128;
    let b = (data[i + 2] - 128) * 1.08 + 128;
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = y + (r - y) * 1.14;
    g = y + (g - y) * 1.14;
    b = y + (b - y) * 1.14;
    data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(image, 0, 0);
}
