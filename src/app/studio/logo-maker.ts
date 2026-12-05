import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { DomSanitizer, type SafeUrl } from '@angular/platform-browser';
import { escapeXml, fileLink, pngBlob } from './files';

type Mark = 'circle' | 'diamond' | 'monogram';

type Pair = { name: string; bg: string; mark: string; ink: string };

const PAIRS: Pair[] = [
  { name: 'Gold', bg: '#1c1814', mark: '#e8a33a', ink: '#f6f1ea' },
  { name: 'Ink', bg: '#f6f1ea', mark: '#1c1814', ink: '#1c1814' },
  { name: 'Forest', bg: '#10221c', mark: '#d6f25c', ink: '#f3f7ef' },
  { name: 'Navy', bg: '#102033', mark: '#f2c14e', ink: '#f7f4ee' },
  { name: 'Coral', bg: '#2a1218', mark: '#ff8b7b', ink: '#fff6f3' }
];

const WIDTH = 640;
const HEIGHT = 360;

@Component({
  selector: 'app-logo-maker',
  templateUrl: './logo-maker.html',
  styleUrl: './logo-maker.css',
  host: { id: 'main' }
})
export class LogoMakerPage implements OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);
  private svgUrl = '';
  private pngUrl = '';

  readonly pairs = PAIRS;
  readonly width = WIDTH;
  readonly height = HEIGHT;
  readonly brand = signal('Megatool');
  readonly tagline = signal('Make it clear');
  readonly mark = signal<Mark>('monogram');
  readonly pairName = signal(PAIRS[0].name);
  readonly svgHref = signal<SafeUrl | null>(null);
  readonly pngHref = signal<SafeUrl | null>(null);

  readonly pair = computed(() => PAIRS.find((item) => item.name === this.pairName()) ?? PAIRS[0]);
  readonly initial = computed(() => (this.brand().trim()[0] ?? 'M').toUpperCase());

  constructor() {
    this.publish();
  }

  ngOnDestroy(): void {
    if (this.svgUrl) URL.revokeObjectURL(this.svgUrl);
    if (this.pngUrl) URL.revokeObjectURL(this.pngUrl);
  }

  onBrand(event: Event): void {
    this.brand.set((event.target as HTMLInputElement).value);
    this.publish();
  }

  onTagline(event: Event): void {
    this.tagline.set((event.target as HTMLInputElement).value);
    this.publish();
  }

  chooseMark(mark: Mark): void {
    this.mark.set(mark);
    this.publish();
  }

  choosePair(name: string): void {
    this.pairName.set(name);
    this.publish();
  }

  markup(): string {
    const colors = this.pair();
    const name = escapeXml(this.brand() || 'Brand');
    const tagline = escapeXml(this.tagline());
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">\n<rect width="100%" height="100%" fill="${colors.bg}"/>\n${this.markSvg(colors.mark, colors.ink)}\n<text x="250" y="${tagline ? 168 : 190}" fill="${colors.ink}" font-family="sans-serif" font-size="54" font-weight="700">${name}</text>\n${tagline ? `<text x="250" y="214" fill="${colors.mark}" font-family="sans-serif" font-size="22">${tagline}</text>` : ''}\n</svg>`;
  }

  private markSvg(mark: string, ink: string): string {
    if (this.mark() === 'circle') return `<circle cx="120" cy="180" r="72" fill="${mark}"/>`;
    if (this.mark() === 'diamond') return `<polygon points="120,96 196,180 120,264 44,180" fill="${mark}"/>`;
    return `<circle cx="120" cy="180" r="72" fill="${mark}"/><text x="120" y="198" text-anchor="middle" fill="${ink}" font-family="sans-serif" font-size="64" font-weight="700">${escapeXml(this.initial())}</text>`;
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
