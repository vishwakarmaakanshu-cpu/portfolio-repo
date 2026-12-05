import { Component, ElementRef, OnDestroy, computed, inject, signal, viewChild } from '@angular/core';
import { DomSanitizer, type SafeUrl } from '@angular/platform-browser';
import { escapeXml, fileLink, pngBlob } from './files';

type ShapeKind = 'rect' | 'ellipse' | 'line' | 'text';

type Shape = {
  id: number;
  kind: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  fontSize: number;
  text: string;
};

const WIDTH = 800;
const HEIGHT = 520;
const NUDGE = 8;
const SCALE = 1.15;

type Drag = {
  id: number;
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
};

@Component({
  selector: 'app-svg-maker',
  templateUrl: './svg-maker.html',
  styleUrl: './svg-maker.css',
  host: { id: 'main' }
})
export class SvgMakerPage implements OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly canvas = viewChild<ElementRef<SVGSVGElement>>('canvas');
  private nextId = 2;
  private svgUrl = '';
  private pngUrl = '';
  private drag: Drag | null = null;

  readonly width = WIDTH;
  readonly height = HEIGHT;
  readonly shapes = signal<Shape[]>([
    { id: 1, kind: 'rect', x: 80, y: 70, width: 220, height: 140, fill: '#e8a33a', stroke: '#ffd48a', strokeWidth: 3, fontSize: 32, text: 'Text' }
  ]);
  readonly selectedId = signal(1);
  readonly svgHref = signal<SafeUrl | null>(null);
  readonly pngHref = signal<SafeUrl | null>(null);

  readonly selected = computed(() => this.shapes().find((shape) => shape.id === this.selectedId()) ?? null);

  constructor() {
    this.publish();
  }

  ngOnDestroy(): void {
    if (this.svgUrl) URL.revokeObjectURL(this.svgUrl);
    if (this.pngUrl) URL.revokeObjectURL(this.pngUrl);
  }

  add(kind: ShapeKind): void {
    const shape: Shape = {
      id: this.nextId,
      kind,
      x: 120 + this.shapes().length * 16,
      y: 120 + this.shapes().length * 16,
      width: kind === 'line' ? 180 : 160,
      height: kind === 'line' ? 80 : 100,
      fill: kind === 'text' ? '#f6f1ea' : '#1c1814',
      stroke: '#e8a33a',
      strokeWidth: 3,
      fontSize: 36,
      text: 'Megatool'
    };
    this.nextId += 1;
    this.shapes.update((items) => [...items, shape]);
    this.selectedId.set(shape.id);
    this.publish();
  }

  select(id: number): void {
    this.selectedId.set(id);
  }

  clearSelection(event: PointerEvent): void {
    const target = event.target as Element;
    if (target.classList.contains('paper') || target === this.canvas()?.nativeElement) this.selectedId.set(0);
  }

  nudge(dx: number, dy: number): void {
    if (!this.selected()) return;
    this.shift(this.selectedId(), dx * NUDGE, dy * NUDGE);
    this.publish();
  }

  resize(bigger: boolean): void {
    const current = this.selected();
    if (!current) return;
    const factor = bigger ? SCALE : 1 / SCALE;
    const width = scaleAxis(current.width, factor);
    const height = scaleAxis(current.height, factor);
    const fontSize = Math.max(8, Math.round(current.fontSize * factor));
    this.shapes.update((items) => items.map((shape) => (shape.id === current.id ? { ...shape, width, height, fontSize } : shape)));
    this.publish();
  }

  beginDrag(id: number, event: PointerEvent): void {
    event.stopPropagation();
    event.preventDefault();
    const shape = this.shapes().find((item) => item.id === id);
    if (!shape) return;
    this.selectedId.set(id);
    const point = this.canvasPoint(event);
    this.drag = { id, pointerId: event.pointerId, startX: point.x, startY: point.y, originX: shape.x, originY: shape.y, moved: false };
    this.canvas()?.nativeElement.setPointerCapture(event.pointerId);
  }

  dragMove(event: PointerEvent): void {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    const point = this.canvasPoint(event);
    const dx = point.x - this.drag.startX;
    const dy = point.y - this.drag.startY;
    if (Math.hypot(dx, dy) < 2) return;
    this.drag.moved = true;
    this.place(this.drag.id, this.drag.originX + dx, this.drag.originY + dy);
  }

  dragEnd(event: PointerEvent): void {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    const moved = this.drag.moved;
    this.drag = null;
    if (moved) this.publish();
  }

  frame(shape: Shape): { x: number; y: number; width: number; height: number } {
    if (shape.kind === 'text') {
      const width = Math.max(28, shape.text.length * shape.fontSize * 0.62);
      return { x: shape.x - 6, y: shape.y - shape.fontSize - 4, width: width + 12, height: shape.fontSize + 12 };
    }
    if (shape.kind === 'line') {
      const x = Math.min(shape.x, shape.x + shape.width);
      const y = Math.min(shape.y, shape.y + shape.height);
      return { x: x - 8, y: y - 8, width: Math.max(16, Math.abs(shape.width)) + 16, height: Math.max(16, Math.abs(shape.height)) + 16 };
    }
    return { x: shape.x - 6, y: shape.y - 6, width: Math.abs(shape.width) + 12, height: Math.abs(shape.height) + 12 };
  }

  remove(): void {
    const id = this.selectedId();
    const next = this.shapes().filter((shape) => shape.id !== id);
    this.shapes.set(next);
    this.selectedId.set(next.at(-1)?.id ?? 0);
    this.publish();
  }

  patch(field: keyof Shape, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const numeric = field === 'text' || field === 'fill' || field === 'stroke' || field === 'kind' ? raw : Number(raw);
    this.shapes.update((items) => items.map((shape) => (shape.id === this.selectedId() ? { ...shape, [field]: numeric } : shape)));
    this.publish();
  }

  abs(value: number): number {
    return Math.abs(value);
  }

  selectionLabel(): string {
    const shape = this.selected();
    return shape ? `Selected: ${this.label(shape)}` : 'Select a shape';
  }

  label(shape: Shape): string {
    if (shape.kind === 'text') return `Text: ${shape.text}`;
    return shape.kind[0].toUpperCase() + shape.kind.slice(1);
  }

  markup(): string {
    const body = this.shapes().map((shape) => drawShape(shape)).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">\n<rect width="100%" height="100%" fill="#120f0c"/>\n${body}</svg>`;
  }

  private shift(id: number, dx: number, dy: number): void {
    this.shapes.update((items) => items.map((shape) => (
      shape.id === id ? { ...shape, x: Math.round(shape.x + dx), y: Math.round(shape.y + dy) } : shape
    )));
  }

  private place(id: number, x: number, y: number): void {
    this.shapes.update((items) => items.map((shape) => (
      shape.id === id ? { ...shape, x: Math.round(x), y: Math.round(y) } : shape
    )));
  }

  private canvasPoint(event: PointerEvent): { x: number; y: number } {
    const svg = this.canvas()?.nativeElement;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: 0, y: 0 };
    const spot = svg.createSVGPoint();
    spot.x = event.clientX;
    spot.y = event.clientY;
    const local = spot.matrixTransform(matrix.inverse());
    return { x: local.x, y: local.y };
  }

  private publish(): void {
    const svg = this.markup();
    const link = fileLink(this.sanitizer, new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), this.svgUrl);
    this.svgUrl = link.url;
    this.svgHref.set(link.href);
    void pngBlob(svg, WIDTH, HEIGHT).then((png) => {
      const image = fileLink(this.sanitizer, png, this.pngUrl);
      this.pngUrl = image.url;
      this.pngHref.set(image.href);
    });
  }
}

function scaleAxis(value: number, factor: number): number {
  const sign = value < 0 ? -1 : 1;
  return sign * Math.max(8, Math.round(Math.abs(value) * factor));
}

function drawShape(shape: Shape): string {
  const common = `fill="${escapeXml(shape.fill)}" stroke="${escapeXml(shape.stroke)}" stroke-width="${shape.strokeWidth}"`;
  if (shape.kind === 'rect') return `<rect x="${shape.x}" y="${shape.y}" width="${Math.abs(shape.width)}" height="${Math.abs(shape.height)}" ${common}/>`;
  if (shape.kind === 'ellipse') {
    return `<ellipse cx="${shape.x + shape.width / 2}" cy="${shape.y + shape.height / 2}" rx="${Math.abs(shape.width) / 2}" ry="${Math.abs(shape.height) / 2}" ${common}/>`;
  }
  if (shape.kind === 'line') return `<line x1="${shape.x}" y1="${shape.y}" x2="${shape.x + shape.width}" y2="${shape.y + shape.height}" ${common}/>`;
  return `<text x="${shape.x}" y="${shape.y}" font-size="${shape.fontSize}" font-family="sans-serif" ${common}>${escapeXml(shape.text)}</text>`;
}
