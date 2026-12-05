import { gunzipSync, unzipSync } from 'fflate';
import { pdfToImages, type NamedBytes } from './convert-engine';

type RgbaImage = {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
};

type UtifPage = {
  width: number;
  height: number;
  t256?: number[];
  t257?: number[];
};

type UtifApi = {
  decode(buffer: ArrayBuffer): UtifPage[];
  decodeImage(buffer: ArrayBuffer, page: UtifPage): void;
  toRGBA8(page: UtifPage): Uint8Array;
};

const MAX_EDGE = 4096;
const JPG_TYPES = new Set([
  'jpg', 'jpeg', 'jfif', 'png', 'gif', 'bmp', 'dib', 'webp', 'avif', 'ico',
  'svg', 'svgz', 'tif', 'tiff', 'heic', 'heif', 'psd', 'tga', 'ppm', 'pcx', 'cbz', 'pdf'
]);

export function canBecomeJpg(name: string): boolean {
  return JPG_TYPES.has(extensionOf(name));
}

export async function filesToJpg(files: File[], quality: number): Promise<NamedBytes[]> {
  const outputs: NamedBytes[] = [];
  for (const file of files) {
    outputs.push(...await oneFileToJpg(file, quality, false));
  }
  return outputs;
}

async function oneFileToJpg(file: File, quality: number, nested: boolean): Promise<NamedBytes[]> {
  const ext = extensionOf(file.name);
  if (ext === 'pdf') {
    return pdfToImages(file, 'jpeg', 2, quality);
  }
  if (ext === 'heic' || ext === 'heif') {
    return heicToJpg(file, quality);
  }
  if (ext === 'cbz' && !nested) {
    return cbzToJpg(file, quality);
  }

  const canvases = await canvasesFor(file);
  const outputs: NamedBytes[] = [];
  for (let index = 0; index < canvases.length; index += 1) {
    const blob = await canvasToJpeg(canvases[index], quality);
    const suffix = canvases.length > 1 ? `-page-${String(index + 1).padStart(2, '0')}` : '';
    outputs.push({
      name: `${stem(file.name)}${suffix}.jpg`,
      data: new Uint8Array(await blob.arrayBuffer())
    });
  }
  return outputs;
}

async function canvasesFor(file: File): Promise<HTMLCanvasElement[]> {
  const ext = extensionOf(file.name);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (ext === 'svg') return [await svgToCanvas(await file.text())];
  if (ext === 'svgz') return [await svgToCanvas(new TextDecoder().decode(gunzipSync(bytes)))];
  if (ext === 'tif' || ext === 'tiff') return (await tiffImages(bytes)).map(paint);
  if (ext === 'psd') return [await psdCanvas(bytes)];
  if (ext === 'tga') return [paint(decodeTga(bytes))];
  if (ext === 'ppm') return [paint(decodePpm(bytes))];
  if (ext === 'pcx') return [paint(decodePcx(bytes))];
  if (ext === 'dib') return [await bitmapCanvas(new Blob([toArrayBuffer(dibToBmp(bytes))], { type: 'image/bmp' }), file.name)];
  return [await bitmapCanvas(new Blob([toArrayBuffer(bytes)], { type: file.type || mimeFor(ext) }), file.name)];
}

async function heicToJpg(file: File, quality: number): Promise<NamedBytes[]> {
  try {
    const loaded = await import('heic2any');
    const convert = loaded.default;
    const result = await convert({ blob: file, toType: 'image/jpeg', quality });
    const blobs = Array.isArray(result) ? result : [result];
    const outputs: NamedBytes[] = [];
    for (let index = 0; index < blobs.length; index += 1) {
      const suffix = blobs.length > 1 ? `-page-${String(index + 1).padStart(2, '0')}` : '';
      outputs.push({
        name: `${stem(file.name)}${suffix}.jpg`,
        data: new Uint8Array(await blobs[index].arrayBuffer())
      });
    }
    return outputs;
  } catch {
    throw new Error(`Could not read ${file.name}.`);
  }
}

async function cbzToJpg(file: File, quality: number): Promise<NamedBytes[]> {
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()));
  const names = Object.keys(entries)
    .filter((name) => canBecomeJpg(name) && extensionOf(name) !== 'cbz' && extensionOf(name) !== 'pdf')
    .sort();
  if (!names.length) throw new Error('That CBZ has no pictures.');
  if (names.length > 40) throw new Error('That CBZ has too many pictures. Use one with 40 or fewer.');
  const outputs: NamedBytes[] = [];
  for (const name of names) {
    const inner = new File([toArrayBuffer(entries[name])], name.split('/').pop() || 'page.jpg');
    outputs.push(...await oneFileToJpg(inner, quality, true));
  }
  return outputs;
}

async function tiffImages(bytes: Uint8Array): Promise<RgbaImage[]> {
  // utif is plain JavaScript and ships without type declarations.
  // @ts-expect-error utif has no declaration file
  const loaded = await import('utif');
  const api = ((loaded as { default?: UtifApi }).default ?? loaded) as UtifApi;
  const buffer = toArrayBuffer(bytes);
  const pages = api.decode(buffer).slice(0, 40);
  if (!pages.length) throw new Error('That TIFF has no pages.');
  return pages.map((page) => {
    const width = page.width || page.t256?.[0] || 0;
    const height = page.height || page.t257?.[0] || 0;
    guardSize(width, height, 'TIFF');
    api.decodeImage(buffer, page);
    const rgba = api.toRGBA8(page);
    return { width: page.width, height: page.height, rgba: new Uint8ClampedArray(rgba) };
  });
}

async function psdCanvas(bytes: Uint8Array): Promise<HTMLCanvasElement> {
  const { readPsd } = await import('ag-psd');
  const psd = readPsd(toArrayBuffer(bytes), { skipLayerImageData: true, skipThumbnail: true });
  if (!psd.canvas) throw new Error('This PSD has no flattened picture.');
  return scaleCanvas(psd.canvas, true);
}

async function svgToCanvas(text: string): Promise<HTMLCanvasElement> {
  const blob = new Blob([prepareSvg(text)], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const width = image.naturalWidth || 512;
    const height = image.naturalHeight || 512;
    const canvas = blankCanvas(width, height, true);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot draw images.');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch {
    throw new Error('Could not draw that SVG. A file that points at outside pictures cannot be saved as JPG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function bitmapCanvas(blob: Blob, name: string): Promise<HTMLCanvasElement> {
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = blankCanvas(bitmap.width, bitmap.height, true);
    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close();
      throw new Error('This browser cannot draw images.');
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('This browser')) throw error;
    throw new Error(`Could not read ${name}.`);
  }
}

function paint(image: RgbaImage): HTMLCanvasElement {
  guardSize(image.width, image.height, 'picture');
  const raw = document.createElement('canvas');
  raw.width = image.width;
  raw.height = image.height;
  const context = raw.getContext('2d');
  if (!context) throw new Error('This browser cannot draw images.');
  const pixels = new Uint8ClampedArray(image.rgba.length);
  pixels.set(image.rgba);
  context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
  return scaleCanvas(raw, true);
}

function scaleCanvas(source: HTMLCanvasElement, flatten: boolean): HTMLCanvasElement {
  const canvas = blankCanvas(source.width, source.height, flatten);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot draw images.');
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function blankCanvas(width: number, height: number, flatten: boolean): HTMLCanvasElement {
  const fitted = fitSize(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = fitted.width;
  canvas.height = fitted.height;
  const context = canvas.getContext('2d');
  if (context) {
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    if (flatten) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
  }
  return canvas;
}

function decodeTga(bytes: Uint8Array): RgbaImage {
  const view = viewOf(bytes);
  const imageType = bytes[2];
  const width = view.getUint16(12, true);
  const height = view.getUint16(14, true);
  const depth = bytes[16];
  const topOrigin = (bytes[17] & 0x20) !== 0;
  guardSize(width, height, 'TGA');
  if (![2, 3, 10, 11].includes(imageType) || ![8, 24, 32].includes(depth)) {
    throw new Error('This TGA color mode is not supported.');
  }
  let offset = 18 + bytes[0];
  if (bytes[1] === 1) {
    offset += view.getUint16(5, true) * Math.ceil(bytes[7] / 8);
  }
  const pixelBytes = depth / 8;
  const pixels = new Uint8Array(width * height * pixelBytes);
  const packed = imageType >= 9;
  if (!packed) {
    pixels.set(bytes.subarray(offset, offset + pixels.length));
  } else {
    let written = 0;
    while (written < pixels.length) {
      const header = bytes[offset++];
      const count = (header & 0x7f) + 1;
      if (header & 0x80) {
        const pixel = bytes.subarray(offset, offset + pixelBytes);
        offset += pixelBytes;
        for (let copy = 0; copy < count; copy += 1) {
          pixels.set(pixel, written);
          written += pixelBytes;
        }
      } else {
        const run = count * pixelBytes;
        pixels.set(bytes.subarray(offset, offset + run), written);
        offset += run;
        written += run;
      }
    }
  }
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const sourceY = topOrigin ? y : height - 1 - y;
    for (let x = 0; x < width; x += 1) {
      const src = (sourceY * width + x) * pixelBytes;
      const dst = (y * width + x) * 4;
      if (depth === 8) {
        rgba[dst] = rgba[dst + 1] = rgba[dst + 2] = pixels[src];
      } else {
        rgba[dst] = pixels[src + 2];
        rgba[dst + 1] = pixels[src + 1];
        rgba[dst + 2] = pixels[src];
        rgba[dst + 3] = depth === 32 ? pixels[src + 3] : 255;
      }
      if (depth !== 32) rgba[dst + 3] = 255;
    }
  }
  return { width, height, rgba };
}

function decodePpm(bytes: Uint8Array): RgbaImage {
  let index = 0;
  const token = (): string => {
    while (index < bytes.length) {
      if (bytes[index] === 35) {
        while (index < bytes.length && bytes[index] !== 10) index += 1;
        continue;
      }
      if (bytes[index] <= 32) {
        index += 1;
        continue;
      }
      break;
    }
    const start = index;
    while (index < bytes.length && bytes[index] > 32) index += 1;
    return new TextDecoder().decode(bytes.subarray(start, index));
  };
  const magic = token();
  const width = Number(token());
  const height = Number(token());
  const max = Number(token());
  guardSize(width, height, 'PPM');
  if ((magic !== 'P6' && magic !== 'P3') || !max || max > 255) {
    throw new Error('That PPM file is not a readable 8-bit picture.');
  }
  if (bytes[index] <= 32) index += 1;
  const rgba = new Uint8ClampedArray(width * height * 4);
  const scale = 255 / max;
  if (magic === 'P6') {
    for (let pixel = 0; pixel < width * height; pixel += 1) {
      rgba[pixel * 4] = bytes[index++] * scale;
      rgba[pixel * 4 + 1] = bytes[index++] * scale;
      rgba[pixel * 4 + 2] = bytes[index++] * scale;
      rgba[pixel * 4 + 3] = 255;
    }
  } else {
    const values = new TextDecoder().decode(bytes.subarray(index)).trim().split(/\s+/).map(Number);
    for (let pixel = 0; pixel < width * height; pixel += 1) {
      rgba[pixel * 4] = values[pixel * 3] * scale;
      rgba[pixel * 4 + 1] = values[pixel * 3 + 1] * scale;
      rgba[pixel * 4 + 2] = values[pixel * 3 + 2] * scale;
      rgba[pixel * 4 + 3] = 255;
    }
  }
  return { width, height, rgba };
}

function decodePcx(bytes: Uint8Array): RgbaImage {
  if (bytes[0] !== 0x0a) throw new Error('That PCX file is not readable.');
  const view = viewOf(bytes);
  const bits = bytes[3];
  const width = view.getUint16(8, true) - view.getUint16(4, true) + 1;
  const height = view.getUint16(10, true) - view.getUint16(6, true) + 1;
  const planes = bytes[65];
  const bytesPerLine = view.getUint16(66, true);
  guardSize(width, height, 'PCX');
  const raw = new Uint8Array(bytesPerLine * planes * height);
  let offset = 128;
  let written = 0;
  while (written < raw.length && offset < bytes.length) {
    const value = bytes[offset++];
    if ((value & 0xc0) === 0xc0) {
      const count = value & 0x3f;
      raw.fill(bytes[offset++] ?? 0, written, Math.min(raw.length, written + count));
      written += count;
    } else {
      raw[written++] = value;
    }
  }
  const rgba = new Uint8ClampedArray(width * height * 4);
  if (bits === 8 && planes === 3) {
    for (let y = 0; y < height; y += 1) {
      const row = y * bytesPerLine * 3;
      for (let x = 0; x < width; x += 1) {
        const dst = (y * width + x) * 4;
        rgba[dst] = raw[row + x];
        rgba[dst + 1] = raw[row + bytesPerLine + x];
        rgba[dst + 2] = raw[row + bytesPerLine * 2 + x];
        rgba[dst + 3] = 255;
      }
    }
    return { width, height, rgba };
  }
  if (bits === 8 && planes === 1) {
    const palette = bytes.length - 768;
    if (bytes[palette - 1] !== 12) throw new Error('That PCX palette is missing.');
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const color = raw[y * bytesPerLine + x] * 3;
        const dst = (y * width + x) * 4;
        rgba[dst] = bytes[palette + color];
        rgba[dst + 1] = bytes[palette + color + 1];
        rgba[dst + 2] = bytes[palette + color + 2];
        rgba[dst + 3] = 255;
      }
    }
    return { width, height, rgba };
  }
  throw new Error('This PCX color mode is not supported.');
}

function dibToBmp(bytes: Uint8Array): Uint8Array {
  const view = viewOf(bytes);
  const headerSize = view.getUint32(0, true);
  const bitCount = view.getUint16(14, true);
  let pixelOffset = 14 + headerSize;
  if (bitCount <= 8) {
    const colors = view.getUint32(32, true) || (1 << bitCount);
    pixelOffset += colors * 4;
  }
  const file = new Uint8Array(14 + bytes.length);
  const out = new DataView(file.buffer);
  file[0] = 0x42;
  file[1] = 0x4d;
  out.setUint32(2, file.length, true);
  out.setUint32(10, pixelOffset, true);
  file.set(bytes, 14);
  return file;
}

function prepareSvg(text: string): string {
  const box = /viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([-\d.]+)\s+([-\d.]+)/i.exec(text);
  const width = box ? Math.max(1, Math.round(Number(box[1]))) : 1024;
  const height = box ? Math.max(1, Math.round(Number(box[2]))) : 1024;
  if (/<svg\b[^>]*\swidth=["']\d/i.test(text) && /<svg\b[^>]*\sheight=["']\d/i.test(text)) {
    return text;
  }
  return text.replace(/<svg\b/i, `<svg width="${width}" height="${height}"`);
}

function fitSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

function guardSize(width: number, height: number, kind: string): void {
  if (!width || !height || width > 8192 || height > 8192) {
    throw new Error(`That ${kind} picture is too large or empty.`);
  }
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode the JPG.'));
    }, 'image/jpeg', quality);
  });
}

function extensionOf(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
}

function stem(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? 'file';
  const dot = base.lastIndexOf('.');
  const raw = dot > 0 ? base.slice(0, dot) : base;
  const clean = raw.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || 'file';
}

function mimeFor(ext: string): string {
  if (ext === 'png') return 'image/png';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp' || ext === 'dib') return 'image/bmp';
  if (ext === 'avif') return 'image/avif';
  if (ext === 'ico') return 'image/x-icon';
  if (ext === 'svg') return 'image/svg+xml';
  return 'image/jpeg';
}

function viewOf(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
