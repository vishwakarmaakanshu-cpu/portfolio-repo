export type FilterId =
  | 'original'
  | 'bw'
  | 'sepia'
  | 'invert'
  | 'cool'
  | 'warm'
  | 'fade'
  | 'dramatic'
  | 'vintage'
  | 'noir'
  | 'soft'
  | 'punch'
  | 'gold';

export type Adjustments = {
  brightness: number;
  contrast: number;
  saturation: number;
  exposure: number;
  warmth: number;
  highlights: number;
  shadows: number;
  blur: number;
  sharpen: number;
  vignette: number;
};

export type CropRect = { x: number; y: number; w: number; h: number };

export const MAX_EDGE = 2400;

export function defaultAdjustments(): Adjustments {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    warmth: 0,
    highlights: 0,
    shadows: 0,
    blur: 0,
    sharpen: 0,
    vignette: 0
  };
}

export function cloneCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const copy = document.createElement('canvas');
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext('2d')!.drawImage(source, 0, 0);
  return copy;
}

export function canvasFromBitmap(bitmap: ImageBitmap, maxEdge = MAX_EDGE): { canvas: HTMLCanvasElement; scaled: boolean } {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { canvas, scaled: scale < 0.999 };
}

export function cssFilter(filter: FilterId, adjust: Adjustments): string {
  const brightness = Math.max(0, 1 + adjust.brightness / 100 + adjust.exposure / 180);
  const contrast = Math.max(0, 1 + adjust.contrast / 100);
  const saturate = Math.max(0, 1 + adjust.saturation / 100);
  const look: Record<FilterId, string> = {
    original: '',
    bw: 'grayscale(1)',
    sepia: 'sepia(0.9)',
    invert: 'invert(1)',
    cool: 'hue-rotate(16deg) saturate(0.92)',
    warm: 'sepia(0.28) saturate(1.12)',
    fade: 'contrast(0.86) brightness(1.08) saturate(0.78)',
    dramatic: 'contrast(1.28) saturate(1.18)',
    vintage: 'sepia(0.42) contrast(0.92) brightness(1.04)',
    noir: 'grayscale(1) contrast(1.38) brightness(0.9)',
    soft: 'contrast(0.9) brightness(1.07) saturate(0.86)',
    punch: 'contrast(1.16) saturate(1.42)',
    gold: 'sepia(0.72) saturate(1.35) hue-rotate(-10deg)'
  };
  const blur = adjust.blur > 0 ? `blur(${adjust.blur}px)` : '';
  return `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) ${look[filter]} ${blur}`.trim();
}

function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : value;
}

function tone(data: Uint8ClampedArray, adjust: Adjustments): void {
  const warm = adjust.warmth / 100;
  const hi = adjust.highlights / 100;
  const sh = adjust.shadows / 100;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    const y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (sh) {
      const lift = sh * Math.max(0, 1 - y * 1.35) * 90;
      r += lift;
      g += lift;
      b += lift;
    }
    if (hi) {
      const lift = hi * Math.max(0, (y - 0.4) / 0.6) * 70;
      r += lift;
      g += lift;
      b += lift;
    }
    if (warm) {
      r += warm * 30;
      b -= warm * 30;
    }
    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }
}

function sharpen(image: ImageData, amount: number): ImageData {
  const { width, height, data } = image;
  const out = new Uint8ClampedArray(data);
  const k = (amount / 100) * 0.9;
  const center = 1 + 4 * k;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] === 0) continue;
      for (let c = 0; c < 3; c += 1) {
        const v =
          data[i + c] * center -
          k * (data[i - 4 + c] + data[i + 4 + c] + data[i - width * 4 + c] + data[i + width * 4 + c]);
        out[i + c] = clampByte(v);
      }
    }
  }
  return new ImageData(out, width, height);
}

export type Point = { x: number; y: number };

export type PaintTool =
  | 'brush'
  | 'pencil'
  | 'pen'
  | 'eraser'
  | 'fill'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'square'
  | 'roundrect'
  | 'ellipse'
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'heptagon'
  | 'octagon'
  | 'star'
  | 'heart';

export type PaintStyle = {
  color: string;
  fill: string;
  filled: boolean;
  size: number;
  opacity: number;
};

export function blankCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  return canvas;
}

export function rotateCanvas(source: HTMLCanvasElement, direction: 1 | -1): HTMLCanvasElement {
  const next = blankCanvas(source.height, source.width);
  const ctx = next.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(next.width / 2, next.height / 2);
  ctx.rotate((direction * Math.PI) / 2);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  return next;
}

export function flipCanvas(source: HTMLCanvasElement, horizontal: boolean): HTMLCanvasElement {
  const next = blankCanvas(source.width, source.height);
  const ctx = next.getContext('2d')!;
  ctx.translate(horizontal ? source.width : 0, horizontal ? 0 : source.height);
  ctx.scale(horizontal ? -1 : 1, horizontal ? 1 : -1);
  ctx.drawImage(source, 0, 0);
  return next;
}

export function cropCanvas(source: HTMLCanvasElement, x: number, y: number, w: number, h: number): HTMLCanvasElement {
  const next = blankCanvas(w, h);
  next.getContext('2d')!.drawImage(source, x, y, w, h, 0, 0, w, h);
  return next;
}

export function scaleCanvas(source: HTMLCanvasElement, width: number, height: number): HTMLCanvasElement {
  const next = blankCanvas(width, height);
  const ctx = next.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return next;
}

function rgba(hex: string, alpha: number): string {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((part) => part + part).join('') : raw;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function bytes(hex: string, alpha: number): [number, number, number, number] {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((part) => part + part).join('') : raw;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
    Math.round(Math.min(1, Math.max(0, alpha)) * 255)
  ];
}

export function isShapeTool(tool: PaintTool): boolean {
  return tool !== 'brush' && tool !== 'pencil' && tool !== 'pen' && tool !== 'eraser' && tool !== 'fill';
}

function stamp(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  const shade = ctx.createRadialGradient(x, y, radius * 0.15, x, y, radius);
  shade.addColorStop(0, color);
  shade.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function traceFreehand(ctx: CanvasRenderingContext2D, points: Point[], size: number, soft: boolean, color: string): void {
  if (soft) {
    const radius = Math.max(1, size / 2);
    let prev = points[0];
    stamp(ctx, prev.x, prev.y, radius, color);
    for (let i = 1; i < points.length; i += 1) {
      const next = points[i];
      const distance = Math.hypot(next.x - prev.x, next.y - prev.y);
      const step = Math.max(1, radius * 0.35);
      const count = Math.max(1, Math.ceil(distance / step));
      for (let s = 1; s <= count; s += 1) {
        const t = s / count;
        stamp(ctx, prev.x + (next.x - prev.x) * t, prev.y + (next.y - prev.y) * t, radius, color);
      }
      prev = next;
    }
    return;
  }
  ctx.lineWidth = Math.max(1, size);
  if (points.length < 2) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, Math.max(0.5, size / 2), 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y);
  } else {
    for (let i = 1; i < points.length - 1; i += 1) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

function bounds(a: Point, b: Point, square: boolean): { x: number; y: number; w: number; h: number } {
  let x = Math.min(a.x, b.x);
  let y = Math.min(a.y, b.y);
  let w = Math.abs(b.x - a.x);
  let h = Math.abs(b.y - a.y);
  if (square) {
    const side = Math.max(w, h);
    w = side;
    h = side;
    if (b.x < a.x) x = a.x - side;
    if (b.y < a.y) y = a.y - side;
  }
  return { x, y, w: Math.max(1, w), h: Math.max(1, h) };
}

function polygon(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, sides: number): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / sides;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.42;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const cx = x + w / 2;
  ctx.beginPath();
  ctx.moveTo(cx, y + h * 0.9);
  ctx.bezierCurveTo(x - w * 0.2, y + h * 0.55, x + w * 0.08, y, cx, y + h * 0.32);
  ctx.bezierCurveTo(x + w * 0.92, y, x + w * 1.2, y + h * 0.55, cx, y + h * 0.9);
  ctx.closePath();
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const radius = Math.min(w, h) * 0.18;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function paintShape(ctx: CanvasRenderingContext2D, tool: PaintTool, points: Point[], style: PaintStyle): void {
  const start = points[0];
  const end = points[points.length - 1];
  ctx.lineWidth = Math.max(1, style.size);
  if (tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    return;
  }
  if (tool === 'arrow') {
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const head = Math.max(14, style.size * 4);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(end.x - head * Math.cos(angle - 0.45), end.y - head * Math.sin(angle - 0.45));
    ctx.lineTo(end.x - head * Math.cos(angle + 0.45), end.y - head * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fillStyle = style.filled ? style.fill : style.color;
    ctx.fill();
    return;
  }
  const box = bounds(start, end, tool === 'square' || tool === 'circle');
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const radius = Math.min(box.w, box.h) / 2;
  if (tool === 'rect' || tool === 'square') {
    if (style.filled) ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    return;
  }
  if (tool === 'ellipse' || tool === 'circle') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, box.w / 2, box.h / 2, 0, 0, Math.PI * 2);
  } else if (tool === 'roundrect') {
    rounded(ctx, box.x, box.y, box.w, box.h);
  } else if (tool === 'triangle') polygon(ctx, cx, cy, radius, 3);
  else if (tool === 'diamond') polygon(ctx, cx, cy, radius, 4);
  else if (tool === 'pentagon') polygon(ctx, cx, cy, radius, 5);
  else if (tool === 'hexagon') polygon(ctx, cx, cy, radius, 6);
  else if (tool === 'heptagon') polygon(ctx, cx, cy, radius, 7);
  else if (tool === 'octagon') polygon(ctx, cx, cy, radius, 8);
  else if (tool === 'star') star(ctx, cx, cy, radius);
  else if (tool === 'heart') heart(ctx, box.x, box.y, box.w, box.h);
  if (style.filled) ctx.fill();
  ctx.stroke();
}

export function paintStroke(ctx: CanvasRenderingContext2D, tool: PaintTool, points: Point[], style: PaintStyle): void {
  if (!points.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = style.color;
  ctx.fillStyle = style.filled ? style.fill : style.color;
  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = style.opacity;
    ctx.strokeStyle = '#000';
    ctx.fillStyle = '#000';
    traceFreehand(ctx, points, style.size, false, '#000');
    ctx.restore();
    return;
  }
  ctx.globalAlpha = style.opacity;
  if (tool === 'brush') traceFreehand(ctx, points, style.size, true, style.color);
  else if (tool === 'pencil') traceFreehand(ctx, points, Math.max(1, style.size * 0.55), false, style.color);
  else if (tool === 'pen') traceFreehand(ctx, points, style.size, false, style.color);
  else if (isShapeTool(tool)) paintShape(ctx, tool, points, style);
  ctx.restore();
}

export function floodFill(canvas: HTMLCanvasElement, x: number, y: number, hex: string, opacity: number): void {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  const sx = Math.floor(x);
  const sy = Math.floor(y);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return;
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  const start = (sy * width + sx) * 4;
  const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
  const next = bytes(hex, opacity);
  if (target[0] === next[0] && target[1] === next[1] && target[2] === next[2] && target[3] === next[3]) return;
  const tolerance = 32;
  const matches = (index: number): boolean =>
    Math.abs(data[index] - target[0]) <= tolerance &&
    Math.abs(data[index + 1] - target[1]) <= tolerance &&
    Math.abs(data[index + 2] - target[2]) <= tolerance &&
    Math.abs(data[index + 3] - target[3]) <= tolerance;
  const seen = new Uint8Array(width * height);
  const stack = [sx, sy];
  while (stack.length) {
    const py = stack.pop()!;
    const px = stack.pop()!;
    if (px < 0 || py < 0 || px >= width || py >= height) continue;
    const pixel = py * width + px;
    if (seen[pixel] || !matches(pixel * 4)) continue;
    seen[pixel] = 1;
    const offset = pixel * 4;
    data[offset] = next[0];
    data[offset + 1] = next[1];
    data[offset + 2] = next[2];
    data[offset + 3] = next[3];
    stack.push(px - 1, py, px + 1, py, px, py - 1, px, py + 1);
  }
  ctx.putImageData(image, 0, 0);
}

export function paintPhoto(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  filter: FilterId,
  adjust: Adjustments,
  background: string,
  text: { value: string; x: number; y: number; size: number; color: string; font: string; bold: boolean; align: CanvasTextAlign; shadow: boolean },
  crop: CropRect | null,
  ink: HTMLCanvasElement | null = null,
  preview: HTMLCanvasElement | null = null,
  live = false
): void {
  if (canvas.width !== source.width || canvas.height !== source.height) {
    canvas.width = source.width;
    canvas.height = source.height;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (background !== 'transparent') {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.save();
  ctx.filter = cssFilter(filter, adjust);
  ctx.drawImage(source, 0, 0);
  ctx.restore();
  ctx.filter = 'none';

  if (!live && (adjust.warmth || adjust.highlights || adjust.shadows || adjust.sharpen)) {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    if (adjust.warmth || adjust.highlights || adjust.shadows) tone(image.data, adjust);
    ctx.putImageData(adjust.sharpen > 0 ? sharpen(image, adjust.sharpen) : image, 0, 0);
  }

  if (adjust.vignette > 0) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const outer = Math.hypot(cx, cy);
    const shade = ctx.createRadialGradient(cx, cy, outer * 0.25, cx, cy, outer * 0.78);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, `rgba(0, 0, 0, ${(adjust.vignette / 100) * 0.82})`);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (ink) ctx.drawImage(ink, 0, 0);
  if (preview) ctx.drawImage(preview, 0, 0);

  const line = text.value.trim();
  if (line) {
    ctx.save();
    ctx.font = `${text.bold ? 700 : 500} ${text.size}px ${text.font}`;
    ctx.textAlign = text.align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = text.color;
    ctx.lineJoin = 'round';
    const x = text.x * canvas.width;
    const y = text.y * canvas.height;
    if (text.shadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = Math.max(8, text.size * 0.18);
      ctx.shadowOffsetY = Math.max(2, text.size * 0.06);
      ctx.lineWidth = Math.max(2, text.size / 12);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.strokeText(line, x, y);
    }
    ctx.fillText(line, x, y);
    ctx.restore();
  }

  if (crop && crop.w > 2 && crop.h > 2) {
    const { x, y, w, h } = crop;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 6, 4, 0.55)';
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height);
    ctx.rect(x, y, w, h);
    ctx.fill('evenodd');
    ctx.strokeStyle = '#e8a33a';
    ctx.lineWidth = Math.max(2, canvas.width / 400);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}

export function blobFromCanvas(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not build the picture.'))), type, quality);
  });
}
