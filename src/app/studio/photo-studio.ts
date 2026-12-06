import { Component, ElementRef, HostListener, effect, inject, signal, viewChild } from '@angular/core';
import { DomSanitizer, type SafeUrl } from '@angular/platform-browser';
import {
  type Adjustments,
  type CropRect,
  type FilterId,
  type PaintStyle,
  type PaintTool,
  type Point,
  blankCanvas,
  blobFromCanvas,
  canvasFromBitmap,
  cloneCanvas,
  cropCanvas,
  defaultAdjustments,
  flipCanvas,
  floodFill,
  isShapeTool,
  paintPhoto,
  paintStroke,
  rotateCanvas,
  scaleCanvas
} from './photo-engine';
import { enhancePhoto } from './photo-enhance';

type ToolId = 'retouch' | 'look' | 'text' | 'paint' | 'background' | 'frame';
type Drag = 'text' | 'crop' | 'paint' | null;
type Snapshot = { source: HTMLCanvasElement; ink: HTMLCanvasElement };

const DRAW_SIZE: Partial<Record<PaintTool, number>> = {
  brush: 22,
  pencil: 3,
  pen: 6,
  eraser: 26
};

const LOOKS: { id: FilterId; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'bw', label: 'Black & white' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'invert', label: 'Invert' },
  { id: 'cool', label: 'Cool' },
  { id: 'warm', label: 'Warm' },
  { id: 'fade', label: 'Fade' },
  { id: 'dramatic', label: 'Dramatic' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'noir', label: 'Noir' },
  { id: 'soft', label: 'Soft' },
  { id: 'punch', label: 'Punch' },
  { id: 'gold', label: 'Gold' }
];

const RETOUCH: { key: keyof Adjustments; label: string; min: number; max: number }[] = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
  { key: 'exposure', label: 'Exposure', min: -100, max: 100 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'warmth', label: 'Warmth', min: -100, max: 100 },
  { key: 'highlights', label: 'Highlights', min: -100, max: 100 },
  { key: 'shadows', label: 'Shadows', min: -100, max: 100 },
  { key: 'blur', label: 'Blur', min: 0, max: 12 },
  { key: 'sharpen', label: 'Sharpen', min: 0, max: 100 },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100 }
];

const FONTS = ['"DM Sans"', '"Space Grotesk"', 'Georgia', 'Impact', '"Courier New"'];
const BACKGROUNDS = [
  { label: 'Transparent', value: 'transparent' },
  { label: 'White', value: '#ffffff' },
  { label: 'Black', value: '#111111' },
  { label: 'Cream', value: '#f6f1ea' },
  { label: 'Gold', value: '#e8a33a' }
];

const PAINT_COLORS = ['#111111', '#ffffff', '#e8a33a', '#d64545', '#2f6fed', '#2f9e6b', '#7a4cc2', '#f08a24'];

@Component({
  selector: 'app-photo-studio',
  templateUrl: './photo-studio.html',
  styleUrl: './photo-studio.css',
  host: { id: 'main' }
})
export class PhotoStudioPage {
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('view');
  private readonly sanitizer = inject(DomSanitizer);
  private source: HTMLCanvasElement | null = null;
  private original: HTMLCanvasElement | null = null;
  private ink: HTMLCanvasElement | null = null;
  private history: Snapshot[] = [];
  private ratio = 1;
  private drag: Drag = null;
  private cropAnchor = { x: 0, y: 0 };
  private points: Point[] = [];
  private strokeChanged = false;
  private preview: HTMLCanvasElement | null = null;
  private viewFrame = 0;
  private aiResult: HTMLCanvasElement | null = null;
  private aiUrl = '';
  private aiTarget = 0;
  private aiCreep = 0;
  private aiFrame = 0;
  private aiRun = 0;

  readonly looks = LOOKS;
  readonly retouch = RETOUCH;
  readonly fonts = FONTS;
  readonly backgrounds = BACKGROUNDS;
  readonly paintColors = PAINT_COLORS;
  readonly drawTools: { id: PaintTool; label: string }[] = [
    { id: 'brush', label: 'Brush' },
    { id: 'pencil', label: 'Pencil' },
    { id: 'pen', label: 'Pen' },
    { id: 'eraser', label: 'Eraser' },
    { id: 'fill', label: 'Fill' }
  ];
  readonly shapeTools: { id: PaintTool; label: string }[] = [
    { id: 'line', label: 'Line' },
    { id: 'arrow', label: 'Arrow' },
    { id: 'rect', label: 'Rectangle' },
    { id: 'square', label: 'Square' },
    { id: 'roundrect', label: 'Rounded' },
    { id: 'ellipse', label: 'Ellipse' },
    { id: 'circle', label: 'Circle' },
    { id: 'triangle', label: 'Triangle' },
    { id: 'diamond', label: 'Diamond' },
    { id: 'pentagon', label: 'Pentagon' },
    { id: 'hexagon', label: 'Hexagon' },
    { id: 'heptagon', label: 'Heptagon' },
    { id: 'octagon', label: 'Octagon' },
    { id: 'star', label: 'Star' },
    { id: 'heart', label: 'Heart' }
  ];
  readonly tools: { id: ToolId; label: string }[] = [
    { id: 'retouch', label: 'Retouch' },
    { id: 'look', label: 'Look' },
    { id: 'paint', label: 'Paint' },
    { id: 'text', label: 'Text' },
    { id: 'background', label: 'Background' },
    { id: 'frame', label: 'Frame' }
  ];

  readonly ready = signal(false);
  readonly frame = signal(0);
  readonly tool = signal<ToolId>('retouch');
  readonly filterId = signal<FilterId>('original');
  readonly adjust = signal<Adjustments>(defaultAdjustments());
  readonly status = signal('Drop a picture to start. Nothing is uploaded.');
  readonly busy = signal(false);
  readonly canUndo = signal(false);
  readonly background = signal('transparent');
  readonly text = signal('');
  readonly textX = signal(0.5);
  readonly textY = signal(0.72);
  readonly textSize = signal(64);
  readonly textColor = signal('#ffffff');
  readonly textFont = signal(FONTS[0]);
  readonly textBold = signal(true);
  readonly textAlign = signal<CanvasTextAlign>('center');
  readonly textShadow = signal(true);
  readonly cropping = signal(false);
  readonly crop = signal<CropRect | null>(null);
  readonly aspect = signal<number | null>(null);
  readonly outWidth = signal(0);
  readonly outHeight = signal(0);
  readonly lockRatio = signal(true);
  readonly jpegQuality = signal(90);
  readonly aiOpen = signal(false);
  readonly aiDone = signal(false);
  readonly aiFailed = signal(false);
  readonly aiPercent = signal(0);
  readonly aiPreview = signal<SafeUrl | null>(null);
  readonly paintTool = signal<PaintTool>('brush');
  readonly brushSize = signal(22);
  readonly brushOpacity = signal(100);
  readonly strokeColor = signal('#e8a33a');
  readonly fillColor = signal('#ffffff');
  readonly shapeFilled = signal(true);

  constructor() {
    effect(() => {
      const canvas = this.canvasRef()?.nativeElement;
      const source = this.ready() ? this.source : null;
      this.frame();
      this.tool();
      this.filterId();
      this.adjust();
      this.background();
      this.text();
      this.textX();
      this.textY();
      this.textSize();
      this.textColor();
      this.textFont();
      this.textBold();
      this.textAlign();
      this.textShadow();
      this.cropping();
      this.crop();
      if (!canvas || !source) return;
      this.draw(canvas, true);
    });
  }

  async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.load(file);
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) await this.load(file);
  }

  setAdjust(key: keyof Adjustments, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.adjust.update((current) => ({ ...current, [key]: value }));
  }

  rangeValue(event: Event): number {
    return Number((event.target as HTMLInputElement).value);
  }

  colorValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  resetLook(): void {
    this.adjust.set(defaultAdjustments());
    this.filterId.set('original');
    this.status.set('Look reset. The picture itself is unchanged.');
  }

  resetPicture(): void {
    if (!this.original) return;
    this.remember();
    this.source = cloneCanvas(this.original);
    this.ink = blankCanvas(this.original.width, this.original.height);
    this.adjust.set(defaultAdjustments());
    this.filterId.set('original');
    this.background.set('transparent');
    this.text.set('');
    this.cropping.set(false);
    this.crop.set(null);
    this.syncSize();
    this.touch();
    this.status.set('Back to the picture you opened.');
  }

  undo(): void {
    const previous = this.history.pop();
    if (!previous) return;
    this.source = previous.source;
    this.ink = previous.ink;
    this.canUndo.set(this.history.length > 0);
    this.syncSize();
    this.touch();
  }

  rotate(direction: 1 | -1): void {
    this.mapBoth((canvas) => rotateCanvas(canvas, direction));
  }

  flip(horizontal: boolean): void {
    this.mapBoth((canvas) => flipCanvas(canvas, horizontal));
  }

  startCrop(aspect: number | null): void {
    const source = this.source;
    if (!source) return;
    this.aspect.set(aspect);
    this.tool.set('frame');
    this.cropping.set(true);
    const margin = 0.08;
    let w = source.width * (1 - margin * 2);
    let h = source.height * (1 - margin * 2);
    if (aspect) {
      if (w / h > aspect) w = h * aspect;
      else h = w / aspect;
    }
    this.crop.set({
      x: (source.width - w) / 2,
      y: (source.height - h) / 2,
      w,
      h
    });
    this.status.set('Drag on the picture to set the crop, then apply it.');
  }

  applyCrop(): void {
    const source = this.source;
    const crop = this.crop();
    if (!source || !crop) return;
    const x = Math.max(0, Math.round(crop.x));
    const y = Math.max(0, Math.round(crop.y));
    const w = Math.min(source.width - x, Math.round(crop.w));
    const h = Math.min(source.height - y, Math.round(crop.h));
    if (w < 8 || h < 8) {
      this.status.set('Draw a larger crop.');
      return;
    }
    this.remember();
    this.source = cropCanvas(source, x, y, w, h);
    if (this.ink) this.ink = cropCanvas(this.ink, x, y, w, h);
    this.cropping.set(false);
    this.crop.set(null);
    this.syncSize();
    this.touch();
    this.status.set('Crop applied.');
  }

  cancelCrop(): void {
    this.cropping.set(false);
    this.crop.set(null);
  }

  onWidth(event: Event): void {
    const width = Math.max(16, this.rangeValue(event));
    this.outWidth.set(width);
    if (this.lockRatio()) this.outHeight.set(Math.max(16, Math.round(width / this.ratio)));
  }

  onHeight(event: Event): void {
    const height = Math.max(16, this.rangeValue(event));
    this.outHeight.set(height);
    if (this.lockRatio()) this.outWidth.set(Math.max(16, Math.round(height * this.ratio)));
  }

  applySize(): void {
    const source = this.source;
    if (!source) return;
    const width = Math.min(4000, Math.round(this.outWidth()));
    const height = Math.min(4000, Math.round(this.outHeight()));
    if (width === source.width && height === source.height) return;
    this.remember();
    this.source = scaleCanvas(source, width, height);
    if (this.ink) this.ink = scaleCanvas(this.ink, width, height);
    this.syncSize();
    this.touch();
    this.status.set(`Resized to ${width} × ${height}.`);
  }

  placeText(y: number): void {
    this.textY.set(y);
    this.textX.set(0.5);
    this.textAlign.set('center');
  }

  async enhance(): Promise<void> {
    const source = this.source;
    if (!source || !this.ink || this.busy()) return;
    const run = ++this.aiRun;
    this.busy.set(true);
    this.aiFailed.set(false);
    this.aiDone.set(false);
    this.aiResult = null;
    this.aiPercent.set(0);
    this.aiTarget = 4;
    this.aiOpen.set(true);
    this.status.set('Starting AI enhance…');
    await this.showAiPreview(source);
    if (run !== this.aiRun) return;
    this.startAiMotion();
    try {
      const next = await enhancePhoto(source, (message, progress) => {
        if (run !== this.aiRun) return;
        this.status.set(message);
        if (progress > this.aiTarget) this.aiTarget = progress;
      });
      if (run !== this.aiRun || !this.aiOpen()) return;
      this.aiResult = next;
      this.aiTarget = 100;
      this.aiPercent.set(100);
      await this.showAiPreview(next);
      if (run !== this.aiRun || !this.aiOpen()) return;
      this.aiDone.set(true);
      this.status.set('Enhanced. Download the picture, or cancel to keep the original.');
    } catch {
      if (run !== this.aiRun || !this.aiOpen()) return;
      this.aiFailed.set(true);
      this.status.set('AI enhance did not finish. Check the connection and try again.');
    } finally {
      if (run === this.aiRun) {
        this.stopAiMotion();
        this.busy.set(false);
      }
    }
  }

  async downloadEnhanced(): Promise<void> {
    const next = this.aiResult;
    const ink = this.ink;
    if (!next || !ink || !this.aiDone()) return;
    this.remember();
    this.source = next;
    this.ink = scaleCanvas(ink, next.width, next.height);
    this.syncSize();
    this.touch();
    await this.saveBlob(await blobFromCanvas(next, 'image/png', 1), 'photo-enhanced.png');
    this.status.set(`AI enhanced the picture to ${next.width} × ${next.height}.`);
    this.closeAi();
  }

  cancelEnhanced(): void {
    if (!this.aiOpen()) return;
    const failed = this.aiFailed();
    this.aiRun += 1;
    this.busy.set(false);
    if (!failed) this.status.set('AI enhance cancelled. The original picture is unchanged.');
    this.closeAi();
  }

  @HostListener('document:keydown.escape')
  onAiEscape(): void {
    this.cancelEnhanced();
  }

  private startAiMotion(): void {
    this.stopAiMotion();
    this.aiCreep = window.setInterval(() => {
      if (!this.aiDone() && !this.aiFailed() && this.aiTarget < 97) this.aiTarget += 1;
    }, 600);
    const step = (): void => {
      if (!this.aiOpen()) return;
      const cap = this.aiDone() ? 100 : Math.min(99, Math.floor(this.aiTarget));
      const shown = this.aiPercent();
      if (shown < cap) this.aiPercent.set(Math.min(cap, shown + Math.max(1, Math.ceil((cap - shown) / 6))));
      this.aiFrame = requestAnimationFrame(step);
    };
    this.aiFrame = requestAnimationFrame(step);
  }

  private stopAiMotion(): void {
    window.clearInterval(this.aiCreep);
    cancelAnimationFrame(this.aiFrame);
    this.aiCreep = 0;
    this.aiFrame = 0;
  }

  private async showAiPreview(canvas: HTMLCanvasElement): Promise<void> {
    const blob = await blobFromCanvas(canvas, 'image/png', 1);
    if (this.aiUrl) URL.revokeObjectURL(this.aiUrl);
    this.aiUrl = URL.createObjectURL(blob);
    this.aiPreview.set(this.sanitizer.bypassSecurityTrustUrl(this.aiUrl));
  }

  private closeAi(): void {
    this.stopAiMotion();
    this.aiOpen.set(false);
    this.aiDone.set(false);
    this.aiFailed.set(false);
    this.aiResult = null;
    this.aiPreview.set(null);
    if (this.aiUrl) URL.revokeObjectURL(this.aiUrl);
    this.aiUrl = '';
  }

  async removeBackground(): Promise<void> {
    const source = this.source;
    if (!source || this.busy()) return;
    this.busy.set(true);
    this.status.set('Loading the background model. The first time can take a minute.');
    try {
      const blob = await blobFromCanvas(source, 'image/png', 1);
      const { removeBackground } = await import('@imgly/background-removal');
      const result = await removeBackground(blob, {
        model: 'isnet_quint8',
        device: 'cpu',
        proxyToWorker: false,
        progress: (_key, current, total) => {
          if (!total) {
            this.status.set('Removing the background…');
            return;
          }
          const pct = Math.min(100, Math.round((current / total) * 100));
          this.status.set(pct >= 99 ? 'Removing the background…' : `Loading the model ${pct}%`);
        }
      });
      await this.replaceFromBlob(result);
      this.background.set('transparent');
      this.status.set('Background removed. Pick a color, or download a transparent PNG.');
    } catch {
      this.status.set('Background removal did not finish. Check the connection and try again.');
    } finally {
      this.busy.set(false);
    }
  }

  async download(kind: 'png' | 'jpeg'): Promise<void> {
    const canvas = this.canvasRef()?.nativeElement;
    const source = this.source;
    if (!canvas || !source) return;
    this.draw(canvas, false);
    try {
      if (kind === 'png') {
        await this.saveBlob(await blobFromCanvas(canvas, 'image/png', 1), 'photo-studio.png');
      } else {
        const flat = document.createElement('canvas');
        flat.width = canvas.width;
        flat.height = canvas.height;
        const ctx = flat.getContext('2d')!;
        ctx.fillStyle = this.background() === 'transparent' ? '#ffffff' : this.background();
        ctx.fillRect(0, 0, flat.width, flat.height);
        ctx.drawImage(canvas, 0, 0);
        await this.saveBlob(await blobFromCanvas(flat, 'image/jpeg', this.jpegQuality() / 100), 'photo-studio.jpg');
      }
      this.status.set(kind === 'png' ? 'PNG downloaded.' : 'JPEG downloaded.');
    } catch {
      this.status.set('The picture could not be saved.');
    } finally {
      this.draw(canvas, true);
    }
  }

  pickPaint(id: PaintTool): void {
    if (this.paintTool() !== id) {
      this.paintTool.set(id);
      const preset = DRAW_SIZE[id];
      if (preset) this.brushSize.set(preset);
    }
    this.tool.set('paint');
    this.status.set(
      id === 'fill'
        ? 'Click a drawn area to fill it with the stroke color.'
        : id === 'eraser'
          ? 'Eraser removes only the drawing, not the picture.'
          : 'Drag on the picture. Shapes use the fill color when Fill is on.'
    );
  }

  clearDrawing(): void {
    if (!this.source || !this.ink) return;
    this.remember();
    this.ink = blankCanvas(this.source.width, this.source.height);
    this.touch();
    this.status.set('Drawing cleared. The picture is unchanged.');
  }

  pointerDown(event: PointerEvent): void {
    const point = this.point(event);
    if (!point || !this.source) return;
    if (this.tool() === 'paint') {
      this.beginPaint(point, event);
      return;
    }
    if (this.tool() === 'text') {
      this.drag = 'text';
      this.moveText(point);
    } else if (this.tool() === 'frame' && this.cropping()) {
      this.drag = 'crop';
      this.cropAnchor = point;
      this.crop.set({ x: point.x, y: point.y, w: 1, h: 1 });
    } else {
      return;
    }
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  pointerMove(event: PointerEvent): void {
    if (!this.drag) return;
    const point = this.point(event);
    if (!point) return;
    if (this.drag === 'text') this.moveText(point);
    if (this.drag === 'crop') this.moveCrop(point);
    if (this.drag === 'paint') this.movePaint(point);
  }

  pointerUp(): void {
    if (this.drag === 'paint') this.finishPaint();
    this.drag = null;
  }

  private async load(file: File): Promise<void> {
    this.status.set('Opening the picture…');
    try {
      const bitmap = await this.bitmapFrom(file);
      const built = canvasFromBitmap(bitmap);
      this.source = built.canvas;
      this.original = cloneCanvas(built.canvas);
      this.ink = blankCanvas(built.canvas.width, built.canvas.height);
      this.history = [];
      this.canUndo.set(false);
      this.adjust.set(defaultAdjustments());
      this.filterId.set('original');
      this.background.set('transparent');
      this.text.set('');
      this.textX.set(0.5);
      this.textY.set(0.72);
      this.cropping.set(false);
      this.crop.set(null);
      this.syncSize();
      this.ready.set(true);
      this.touch();
      this.status.set(
        built.scaled
          ? 'Opened. A very large picture was fitted to 2400px so editing stays quick.'
          : 'Opened. Retouch, paint, add text, or remove the background. Nothing is uploaded.'
      );
    } catch {
      this.status.set('That file could not be opened. Use a JPG, PNG, WebP, or HEIC picture.');
    }
  }

  private async bitmapFrom(file: File): Promise<ImageBitmap> {
    const name = file.name.toLowerCase();
    const heic = file.type === 'image/heic' || file.type === 'image/heif' || name.endsWith('.heic') || name.endsWith('.heif');
    if (!heic) return createImageBitmap(file);
    const loaded = await import('heic2any');
    const result = await loaded.default({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    const blob = Array.isArray(result) ? result[0] : result;
    return createImageBitmap(blob);
  }

  private async replaceFromBlob(blob: Blob): Promise<void> {
    const bitmap = await createImageBitmap(blob);
    this.remember();
    const next = document.createElement('canvas');
    next.width = bitmap.width;
    next.height = bitmap.height;
    next.getContext('2d')!.drawImage(bitmap, 0, 0);
    bitmap.close();
    this.source = next;
    if (this.ink && (this.ink.width !== next.width || this.ink.height !== next.height)) {
      this.ink = scaleCanvas(this.ink, next.width, next.height);
    }
    this.syncSize();
    this.touch();
  }

  private draw(canvas: HTMLCanvasElement, chrome: boolean, live = false): void {
    if (!this.source) return;
    paintPhoto(
      canvas,
      this.source,
      this.filterId(),
      this.adjust(),
      this.background(),
      {
        value: this.text(),
        x: this.textX(),
        y: this.textY(),
        size: this.textSize(),
        color: this.textColor(),
        font: this.textFont(),
        bold: this.textBold(),
        align: this.textAlign(),
        shadow: this.textShadow()
      },
      chrome && this.cropping() ? this.crop() : null,
      this.ink,
      this.drag === 'paint' ? this.preview : null,
      live
    );
  }

  private moveText(point: { x: number; y: number }): void {
    const source = this.source;
    if (!source) return;
    this.textX.set(Math.min(1, Math.max(0, point.x / source.width)));
    this.textY.set(Math.min(1, Math.max(0, point.y / source.height)));
  }

  private moveCrop(point: { x: number; y: number }): void {
    const source = this.source;
    if (!source) return;
    let w = point.x - this.cropAnchor.x;
    let h = point.y - this.cropAnchor.y;
    const aspect = this.aspect();
    if (aspect && Math.abs(w) > 1 && Math.abs(h) > 1) {
      if (Math.abs(w) / Math.abs(h) > aspect) w = Math.sign(w) * Math.abs(h) * aspect;
      else h = Math.sign(h) * (Math.abs(w) / aspect);
    }
    const x = Math.min(this.cropAnchor.x, this.cropAnchor.x + w);
    const y = Math.min(this.cropAnchor.y, this.cropAnchor.y + h);
    this.crop.set({
      x: Math.max(0, x),
      y: Math.max(0, y),
      w: Math.min(source.width - Math.max(0, x), Math.abs(w)),
      h: Math.min(source.height - Math.max(0, y), Math.abs(h))
    });
  }

  private point(event: PointerEvent): { x: number; y: number } | null {
    const canvas = this.canvasRef()?.nativeElement;
    const source = this.source;
    if (!canvas || !source) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * source.width,
      y: ((event.clientY - rect.top) / rect.height) * source.height
    };
  }

  private remember(): void {
    if (!this.source || !this.ink) return;
    this.history.push({ source: cloneCanvas(this.source), ink: cloneCanvas(this.ink) });
    if (this.history.length > 12) this.history.shift();
    this.canUndo.set(true);
  }

  private mapBoth(map: (canvas: HTMLCanvasElement) => HTMLCanvasElement): void {
    if (!this.source || !this.ink) return;
    this.remember();
    this.source = map(this.source);
    this.ink = map(this.ink);
    this.syncSize();
    this.touch();
  }

  private paintStyle(): PaintStyle {
    return {
      color: this.strokeColor(),
      fill: this.fillColor(),
      filled: this.shapeFilled(),
      size: this.brushSize(),
      opacity: this.brushOpacity() / 100
    };
  }

  private beginPaint(point: Point, event: PointerEvent): void {
    if (!this.ink) return;
    this.remember();
    this.strokeChanged = false;
    this.points = [point];
    const tool = this.paintTool();
    if (tool === 'fill') {
      floodFill(this.ink, point.x, point.y, this.strokeColor(), this.brushOpacity() / 100);
      this.strokeChanged = true;
      this.touch();
      return;
    }
    this.drag = 'paint';
    if (!isShapeTool(tool) && tool !== 'pen') {
      this.clearPreview();
      paintStroke(this.ink.getContext('2d')!, tool, [point], this.paintStyle());
      this.strokeChanged = true;
      this.queueView(true);
    } else {
      this.redrawPreview();
      this.queueView(true);
    }
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  private movePaint(point: Point): void {
    if (!this.ink) return;
    const tool = this.paintTool();
    this.points.push(point);
    if (!isShapeTool(tool) && tool !== 'pen') {
      const previous = this.points[this.points.length - 2];
      paintStroke(this.ink.getContext('2d')!, tool, [previous, point], this.paintStyle());
      this.strokeChanged = true;
    } else {
      this.redrawPreview();
    }
    this.queueView(true);
  }

  private finishPaint(): void {
    const tool = this.paintTool();
    if (this.ink && (tool === 'pen' || isShapeTool(tool)) && this.points.length > 1) {
      paintStroke(this.ink.getContext('2d')!, tool, this.points, this.paintStyle());
      this.strokeChanged = true;
    }
    if (this.ink && tool === 'pen' && this.points.length === 1) {
      paintStroke(this.ink.getContext('2d')!, tool, this.points, this.paintStyle());
      this.strokeChanged = true;
    }
    if (!this.strokeChanged) {
      this.history.pop();
      this.canUndo.set(this.history.length > 0);
    }
    this.points = [];
    this.clearPreview();
    this.touch();
  }

  private redrawPreview(): void {
    if (!this.source) return;
    if (!this.preview || this.preview.width !== this.source.width || this.preview.height !== this.source.height) {
      this.preview = blankCanvas(this.source.width, this.source.height);
    }
    const ctx = this.preview.getContext('2d')!;
    ctx.clearRect(0, 0, this.preview.width, this.preview.height);
    paintStroke(ctx, this.paintTool(), this.points, this.paintStyle());
  }

  private clearPreview(): void {
    if (!this.preview) return;
    this.preview.getContext('2d')!.clearRect(0, 0, this.preview.width, this.preview.height);
  }

  private queueView(live: boolean): void {
    cancelAnimationFrame(this.viewFrame);
    this.viewFrame = requestAnimationFrame(() => {
      const canvas = this.canvasRef()?.nativeElement;
      if (canvas) this.draw(canvas, true, live);
    });
  }

  private syncSize(): void {
    if (!this.source) return;
    this.ratio = this.source.width / this.source.height;
    this.outWidth.set(this.source.width);
    this.outHeight.set(this.source.height);
  }

  private touch(): void {
    this.frame.update((value) => value + 1);
  }

  private async saveBlob(blob: Blob, name: string): Promise<void> {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }
}
