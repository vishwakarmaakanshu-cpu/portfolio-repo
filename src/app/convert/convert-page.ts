import { Component, ElementRef, inject, OnDestroy, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CvMaker } from './cv-maker';
import { FileMark, type FileGlyph, type FileTone } from './file-mark';
import { canBecomeJpg, filesToJpg } from './jpg-sources';
import { docxToPdf, htmlToPdf, pdfToDocx, pdfToPptx, pdfToXlsx, xlsxToPdf } from './office-convert';
import {
  convertImages,
  explainFailure,
  extractPages,
  imagesToPdf,
  mergePdfs,
  pack,
  pdfToImages,
  pdfToText,
  rotatePdf,
  saveDownload,
  splitPdf,
  type Download,
  type ImageFormat,
  type Paper,
  type Turn
} from './convert-engine';

const ADMIN_EMAIL = 'akanshuvish@gmail.com';
const ADMIN_PASS_HASH = 'b5a7bd1f776d5bcb756ad9c7d628894f9e8f200a1889506627f2f45ee2424a0d';
const ADMIN_KEY = 'ak-convert-admin';

type ToolId =
  | 'images-pdf'
  | 'image-format'
  | 'to-jpg'
  | 'merge-pdf'
  | 'split-pdf'
  | 'pdf-images'
  | 'rotate-pdf'
  | 'extract-pdf'
  | 'pdf-text'
  | 'docx-pdf'
  | 'xlsx-pdf'
  | 'html-pdf'
  | 'pdf-docx'
  | 'pdf-pptx'
  | 'pdf-xlsx';

type ToolMark = { label: string; tone: FileTone; glyph?: FileGlyph; stack?: boolean };

type Tool = {
  id: ToolId;
  name: string;
  detail: string;
  join: 'arrow' | 'plus' | 'none';
  marks: ToolMark[];
};

@Component({
  selector: 'app-convert',
  imports: [FileMark, RouterLink, CvMaker],
  templateUrl: './convert-page.html',
  styleUrl: './convert-page.css',
  host: {
    id: 'main',
    '(document:keydown.escape)': 'onEscape()',
    '(document:keydown)': 'onCalcKey($event)'
  }
})
export class ConvertPage implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly tools: Tool[] = [
    {
      id: 'images-pdf',
      name: 'Images to PDF',
      detail: 'One or many pictures, one PDF.',
      join: 'arrow',
      marks: [
        { label: 'JPG', tone: 'jpg' },
        { label: 'PDF', tone: 'pdf' }
      ]
    },
    {
      id: 'image-format',
      name: 'Image format',
      detail: 'JPEG, PNG, and WebP.',
      join: 'none',
      marks: [
        { label: 'JPG', tone: 'jpg' },
        { label: 'PNG', tone: 'png' },
        { label: 'WEBP', tone: 'webp' }
      ]
    },
    {
      id: 'to-jpg',
      name: 'To JPG',
      detail: 'Pictures, TIFF, SVG, HEIC, PSD, and PDF.',
      join: 'arrow',
      marks: [
        { label: 'PNG', tone: 'png' },
        { label: 'JPG', tone: 'jpg' }
      ]
    },
    {
      id: 'merge-pdf',
      name: 'Merge PDF',
      detail: 'Join PDFs in the order you set.',
      join: 'plus',
      marks: [
        { label: 'PDF', tone: 'pdf' },
        { label: 'PDF', tone: 'pdf', glyph: 'plus' }
      ]
    },
    {
      id: 'split-pdf',
      name: 'Split PDF',
      detail: 'One file for every page.',
      join: 'arrow',
      marks: [
        { label: 'PDF', tone: 'pdf', glyph: 'cut' },
        { label: 'PDF', tone: 'pdf' }
      ]
    },
    {
      id: 'pdf-images',
      name: 'PDF to images',
      detail: 'Each page as JPEG or PNG.',
      join: 'arrow',
      marks: [
        { label: 'PDF', tone: 'pdf' },
        { label: 'PNG', tone: 'png' }
      ]
    },
    {
      id: 'rotate-pdf',
      name: 'Rotate PDF',
      detail: 'Turn every page.',
      join: 'none',
      marks: [{ label: 'PDF', tone: 'pdf', glyph: 'turn' }]
    },
    {
      id: 'extract-pdf',
      name: 'Extract pages',
      detail: 'Keep the pages you list.',
      join: 'none',
      marks: [{ label: 'PDF', tone: 'pdf', glyph: 'lines', stack: true }]
    },
    {
      id: 'pdf-text',
      name: 'PDF to text',
      detail: 'Copy the text into a .txt file.',
      join: 'arrow',
      marks: [
        { label: 'PDF', tone: 'pdf' },
        { label: 'TXT', tone: 'txt' }
      ]
    },
    {
      id: 'docx-pdf',
      name: 'Word to PDF',
      detail: 'A .docx file, as readable pages.',
      join: 'arrow',
      marks: [
        { label: 'DOCX', tone: 'txt' },
        { label: 'PDF', tone: 'pdf' }
      ]
    },
    {
      id: 'xlsx-pdf',
      name: 'Excel to PDF',
      detail: 'Sheet values, one table per sheet.',
      join: 'arrow',
      marks: [
        { label: 'XLSX', tone: 'gif' },
        { label: 'PDF', tone: 'pdf' }
      ]
    },
    {
      id: 'html-pdf',
      name: 'HTML to PDF',
      detail: 'The text of an HTML file.',
      join: 'arrow',
      marks: [
        { label: 'HTML', tone: 'png' },
        { label: 'PDF', tone: 'pdf' }
      ]
    },
    {
      id: 'pdf-docx',
      name: 'PDF to Word',
      detail: 'The words from the PDF, in a .docx file.',
      join: 'arrow',
      marks: [
        { label: 'PDF', tone: 'pdf' },
        { label: 'DOCX', tone: 'txt' }
      ]
    },
    {
      id: 'pdf-pptx',
      name: 'PDF to PowerPoint',
      detail: 'Each page becomes a slide picture.',
      join: 'arrow',
      marks: [
        { label: 'PDF', tone: 'pdf' },
        { label: 'PPTX', tone: 'jpg' }
      ]
    },
    {
      id: 'pdf-xlsx',
      name: 'PDF to Excel',
      detail: 'Text from each page, laid into cells.',
      join: 'arrow',
      marks: [
        { label: 'PDF', tone: 'pdf' },
        { label: 'XLSX', tone: 'gif' }
      ]
    }
  ];

  readonly section = signal<'files' | 'currency' | 'calculator' | 'cv'>('files');

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.applySection(params.get('section'));
    });
  }
  readonly admin = signal(storedAdmin());
  readonly adminOpen = signal(false);
  readonly adminEmailInput = signal('');
  readonly adminPassInput = signal('');
  readonly adminError = signal('');
  readonly currencies = [
    ['USD', 'US dollar'],
    ['INR', 'Indian rupee'],
    ['EUR', 'Euro'],
    ['GBP', 'British pound'],
    ['AUD', 'Australian dollar'],
    ['CAD', 'Canadian dollar'],
    ['SGD', 'Singapore dollar'],
    ['JPY', 'Japanese yen'],
    ['CNY', 'Chinese yuan'],
    ['CHF', 'Swiss franc'],
    ['HKD', 'Hong Kong dollar'],
    ['NZD', 'New Zealand dollar'],
    ['THB', 'Thai baht'],
    ['MYR', 'Malaysian ringgit'],
    ['ZAR', 'South African rand'],
    ['AED', 'UAE dirham']
  ] as const;
  private rateTable: { date: string; usd: Record<string, number> } | null = null;
  readonly amount = signal('1');
  readonly fromCode = signal('USD');
  readonly toCode = signal('INR');
  readonly rateText = signal('');
  readonly rateNote = signal('');
  readonly rateError = signal('');
  readonly rateBusy = signal(false);
  readonly display = signal('0');
  readonly calcKeys = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '='];
  private calcStored = 0;
  private calcOp: '+' | '−' | '×' | '÷' | null = null;
  private calcFresh = true;
  readonly tool = signal<ToolId>('images-pdf');
  private previousTool: ToolId = 'images-pdf';
  private readonly jpgClose = viewChild<ElementRef<HTMLButtonElement>>('jpgClose');
  readonly files = signal<File[]>([]);
  readonly dragging = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly status = signal('');
  readonly paper = signal<Paper>('a4');
  readonly margin = signal(24);
  readonly imageFormat = signal<ImageFormat>('jpeg');
  readonly quality = signal(92);
  readonly pageFormat = signal<'jpeg' | 'png'>('jpeg');
  readonly scale = signal(2);
  readonly turn = signal<Turn>(90);
  readonly pageSpec = signal('1');

  title(): string {
    return this.current().name;
  }

  currencyVisible(): boolean {
    return this.admin() === ADMIN_EMAIL;
  }

  lead(): string {
    if (this.section() === 'currency' && this.currencyVisible()) {
      return 'Live rates, with no account and no fee. The amount stays in this browser.';
    }
    if (this.section() === 'calculator') {
      return 'A calculator on this device. No account and no fee.';
    }
    if (this.section() === 'cv') {
      return 'Choose a design first. Then fill your own details and save a PDF on this device.';
    }
    return 'No uploads. No accounts. No fees. Your files stay on your device.';
  }

  choose(next: 'files' | 'currency' | 'calculator' | 'cv'): void {
    if (this.busy()) return;
    if (next === 'currency' && !this.currencyVisible()) return;
    if (this.tool() === 'to-jpg') this.closeJpg();
    this.section.set(next);
    if (this.route.snapshot.queryParamMap.get('section') === next) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { section: next },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  private applySection(value: string | null): void {
    const allowed = value === 'files' || value === 'cv' || value === 'calculator' || value === 'currency';
    const next = allowed ? value : 'files';
    if (next === 'currency' && !this.currencyVisible()) {
      if (this.section() !== 'files') this.section.set('files');
      return;
    }
    if (this.section() !== next) this.section.set(next);
  }

  openAdmin(): void {
    this.adminEmailInput.set('');
    this.adminPassInput.set('');
    this.adminError.set('');
    this.adminOpen.set(true);
  }

  closeAdmin(): void {
    this.adminOpen.set(false);
  }

  onEscape(): void {
    if (this.adminOpen()) {
      this.closeAdmin();
      return;
    }
    this.closeJpg();
  }

  onAdminEmail(event: Event): void {
    this.adminEmailInput.set((event.target as HTMLInputElement).value);
  }

  onAdminPass(event: Event): void {
    this.adminPassInput.set((event.target as HTMLInputElement).value);
  }

  async signIn(): Promise<void> {
    const email = this.adminEmailInput().trim().toLowerCase();
    if (email !== ADMIN_EMAIL) {
      this.adminError.set('That email cannot open this.');
      return;
    }
    const hash = await sha256(this.adminPassInput());
    if (hash !== ADMIN_PASS_HASH) {
      this.adminError.set('That sign-in did not match.');
      return;
    }
    localStorage.setItem(ADMIN_KEY, ADMIN_EMAIL);
    this.admin.set(ADMIN_EMAIL);
    this.adminOpen.set(false);
    this.adminPassInput.set('');
  }

  signOut(): void {
    localStorage.removeItem(ADMIN_KEY);
    this.admin.set('');
    if (this.section() === 'currency') this.section.set('files');
  }

  current(): Tool {
    return this.tools.find((item) => item.id === this.tool()) ?? this.tools[0];
  }

  fileMark(file: File): ToolMark {
    const name = file.name.toLowerCase();
    if (name.endsWith('.pdf')) return { label: 'PDF', tone: 'pdf' };
    if (name.endsWith('.png')) return { label: 'PNG', tone: 'png' };
    if (name.endsWith('.webp')) return { label: 'WEBP', tone: 'webp' };
    if (name.endsWith('.gif')) return { label: 'GIF', tone: 'gif' };
    if (name.endsWith('.txt')) return { label: 'TXT', tone: 'txt' };
    if (name.endsWith('.zip')) return { label: 'ZIP', tone: 'zip' };
    if (name.endsWith('.bmp')) return { label: 'BMP', tone: 'bmp' };
    if (name.endsWith('.svg') || name.endsWith('.svgz')) return { label: 'SVG', tone: 'png' };
    if (name.endsWith('.tif') || name.endsWith('.tiff')) return { label: 'TIF', tone: 'bmp' };
    if (name.endsWith('.heic') || name.endsWith('.heif')) return { label: 'HEIC', tone: 'jpg' };
    if (name.endsWith('.psd')) return { label: 'PSD', tone: 'webp' };
    if (name.endsWith('.avif')) return { label: 'AVIF', tone: 'png' };
    if (name.endsWith('.ico')) return { label: 'ICO', tone: 'png' };
    if (name.endsWith('.tga')) return { label: 'TGA', tone: 'jpg' };
    if (name.endsWith('.pcx')) return { label: 'PCX', tone: 'bmp' };
    if (name.endsWith('.ppm')) return { label: 'PPM', tone: 'bmp' };
    if (name.endsWith('.cbz')) return { label: 'CBZ', tone: 'zip' };
    if (name.endsWith('.docx')) return { label: 'DOCX', tone: 'txt' };
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) return { label: 'XLSX', tone: 'gif' };
    if (name.endsWith('.html') || name.endsWith('.htm')) return { label: 'HTML', tone: 'png' };
    if (name.endsWith('.pptx')) return { label: 'PPTX', tone: 'jpg' };
    return { label: 'JPG', tone: 'jpg' };
  }

  pick(id: ToolId): void {
    if (this.busy()) return;
    if (id === 'to-jpg' && this.tool() !== 'to-jpg') this.previousTool = this.tool();
    this.tool.set(id);
    this.files.set([]);
    this.error.set('');
    this.status.set('');
    this.dragging.set(false);
    document.body.style.overflow = id === 'to-jpg' ? 'hidden' : '';
    if (id === 'to-jpg') {
      window.setTimeout(() => this.jpgClose()?.nativeElement.focus(), 0);
    }
  }

  closeJpg(): void {
    if (this.busy() || this.tool() !== 'to-jpg') return;
    this.tool.set(this.previousTool);
    this.files.set([]);
    this.error.set('');
    this.status.set('');
    this.dragging.set(false);
    document.body.style.overflow = '';
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
  }

  onAmount(event: Event): void {
    this.amount.set((event.target as HTMLInputElement).value);
  }

  onFrom(event: Event): void {
    this.fromCode.set((event.target as HTMLSelectElement).value);
  }

  onTo(event: Event): void {
    this.toCode.set((event.target as HTMLSelectElement).value);
  }

  swapCurrencies(): void {
    const from = this.fromCode();
    this.fromCode.set(this.toCode());
    this.toCode.set(from);
    if (this.rateText()) void this.convertCurrency();
  }

  async convertCurrency(): Promise<void> {
    const amount = Number(this.amount().replace(/,/g, '').trim());
    if (!Number.isFinite(amount)) {
      this.rateText.set('');
      this.rateNote.set('');
      this.rateError.set('Enter an amount.');
      return;
    }
    if (this.fromCode() === this.toCode()) {
      this.rateText.set(this.money(amount, this.toCode()));
      this.rateNote.set('Same currency, so the amount stays the same.');
      this.rateError.set('');
      return;
    }
    this.rateBusy.set(true);
    this.rateError.set('');
    try {
      const table = await this.loadRates();
      const from = this.fromCode().toLowerCase();
      const to = this.toCode().toLowerCase();
      const fromRate = from === 'usd' ? 1 : table.usd[from];
      const toRate = to === 'usd' ? 1 : table.usd[to];
      if (!fromRate || !toRate) throw new Error('missing rate');
      const value = amount * (toRate / fromRate);
      this.rateText.set(`${this.money(amount, this.fromCode())} = ${this.money(value, this.toCode())}`);
      this.rateNote.set(`Rate for ${table.date}. No account and no fee.`);
    } catch {
      this.rateText.set('');
      this.rateNote.set('');
      this.rateError.set('The rate could not be loaded. Check the connection and try again.');
    } finally {
      this.rateBusy.set(false);
    }
  }

  private async loadRates(): Promise<{ date: string; usd: Record<string, number> }> {
    if (this.rateTable) return this.rateTable;
    const urls = [
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
      'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json'
    ];
    for (const url of urls) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        const data = await response.json() as { date?: string; usd?: Record<string, number> };
        if (!data.usd?.['inr']) continue;
        this.rateTable = { date: data.date || 'today', usd: data.usd };
        return this.rateTable;
      } catch {
        continue;
      }
    }
    throw new Error('rate');
  }

  press(key: string): void {
    if (key === 'C') {
      this.display.set('0');
      this.calcStored = 0;
      this.calcOp = null;
      this.calcFresh = true;
      return;
    }
    if (key === '⌫') {
      const next = this.display().slice(0, -1);
      this.display.set(next && next !== '-' ? next : '0');
      this.calcFresh = this.display() === '0';
      return;
    }
    if (key === '±') {
      const value = Number(this.display());
      this.display.set(this.showCalc(value ? -value : 0));
      return;
    }
    if (key === '%') {
      this.display.set(this.showCalc(Number(this.display()) / 100));
      this.calcFresh = true;
      return;
    }
    if (key === '.') {
      if (this.calcFresh) {
        this.display.set('0.');
        this.calcFresh = false;
        return;
      }
      if (!this.display().includes('.')) this.display.update((value) => `${value}.`);
      return;
    }
    if ('0123456789'.includes(key)) {
      if (this.calcFresh || this.display() === '0') {
        this.display.set(key);
      } else if (this.display().replace('-', '').replace('.', '').length < 12) {
        this.display.update((value) => `${value}${key}`);
      }
      this.calcFresh = false;
      return;
    }
    if (key === '=') {
      this.equals();
      return;
    }
    if (key === '+' || key === '−' || key === '×' || key === '÷') {
      if (!Number.isFinite(Number(this.display()))) this.display.set('0');
      if (this.calcOp && !this.calcFresh) this.equals();
      this.calcStored = Number(this.display());
      this.calcOp = key;
      this.calcFresh = true;
    }
  }

  onCalcKey(event: KeyboardEvent): void {
    if (this.section() !== 'calculator') return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
    if (target?.tagName === 'BUTTON' && (event.key === 'Enter' || event.key === ' ')) return;
    const mapped: Record<string, string> = {
      Enter: '=',
      Escape: 'C',
      Backspace: '⌫',
      '%': '%',
      '+': '+',
      '-': '−',
      '*': '×',
      '/': '÷',
      x: '×',
      X: '×'
    };
    const key = mapped[event.key] ?? ((event.key === '.' || /^[0-9]$/.test(event.key)) ? event.key : '');
    if (!key) return;
    event.preventDefault();
    this.press(key);
  }

  private equals(): void {
    if (!this.calcOp) return;
    const current = Number(this.display());
    let next = current;
    if (this.calcOp === '+') next = this.calcStored + current;
    if (this.calcOp === '−') next = this.calcStored - current;
    if (this.calcOp === '×') next = this.calcStored * current;
    if (this.calcOp === '÷') next = current === 0 ? Number.NaN : this.calcStored / current;
    this.display.set(Number.isFinite(next) ? this.showCalc(next) : 'Cannot divide by zero');
    this.calcOp = null;
    this.calcFresh = true;
  }

  private showCalc(value: number): string {
    const rounded = Math.round(value * 1e10) / 1e10;
    const text = String(rounded);
    return text.length > 14 ? rounded.toExponential(6) : text;
  }

  private money(value: number, code: string): string {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: code }).format(value);
  }

  imageTool(): boolean {
    const id = this.tool();
    return id === 'images-pdf' || id === 'image-format';
  }

  multiple(): boolean {
    const id = this.tool();
    return id === 'images-pdf' || id === 'image-format' || id === 'to-jpg' || id === 'merge-pdf';
  }

  accept(): string {
    if (this.tool() === 'to-jpg') {
      return '.jpg,.jpeg,.jfif,.png,.gif,.bmp,.dib,.webp,.avif,.ico,.svg,.svgz,.tif,.tiff,.heic,.heif,.psd,.tga,.ppm,.pcx,.cbz,.pdf';
    }
    if (this.tool() === 'docx-pdf') return '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (this.tool() === 'xlsx-pdf') return '.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (this.tool() === 'html-pdf') return '.html,.htm,text/html';
    return this.imageTool()
      ? 'image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp'
      : 'application/pdf,.pdf';
  }

  dropHint(): string {
    if (this.tool() === 'to-jpg') return 'PNG, TIFF, SVG, HEIC, PSD, PDF, and more';
    if (this.tool() === 'docx-pdf') return 'DOCX';
    if (this.tool() === 'xlsx-pdf') return 'XLSX, XLS';
    if (this.tool() === 'html-pdf') return 'HTML, HTM';
    return this.imageTool() ? 'JPEG, PNG, WebP, GIF, BMP' : 'PDF';
  }

  note(): string {
    switch (this.tool()) {
      case 'images-pdf':
        return 'Each picture becomes one page. Phone photos keep their upright rotation. A GIF uses its first frame.';
      case 'image-format':
        return 'Several pictures download as one zip. A GIF uses its first frame.';
      case 'to-jpg':
        return 'PNG, WebP, GIF, BMP, TIFF, SVG, AVIF, ICO, HEIC, PSD, TGA, PPM, PCX, CBZ, and PDF become JPG on this device. Several files download as one zip.';
      case 'merge-pdf':
        return 'Pages are joined from top to bottom in this list. Use Up and Down to change the order.';
      case 'split-pdf':
        return 'Every page becomes its own PDF. More than one page downloads as a zip.';
      case 'pdf-images':
        return 'Each page becomes a picture. More than one page downloads as a zip.';
      case 'rotate-pdf':
        return 'The same turn is applied to every page, on top of any rotation already in the file.';
      case 'extract-pdf':
        return 'Use page numbers and ranges, such as 1-3, 5. The first page is 1.';
      case 'pdf-text':
        return 'This reads text that is already in the PDF. A scanned page is only a picture, so it has no text to copy.';
      case 'docx-pdf':
        return 'Paragraphs from a .docx file become PDF pages on this device. Save an older .doc file as .docx first.';
      case 'xlsx-pdf':
        return 'Cell values become a table, one sheet after another. Charts stay in the spreadsheet.';
      case 'html-pdf':
        return 'Headings, paragraphs, and table text from the HTML file become PDF pages. Scripts are not run.';
      case 'pdf-docx':
        return 'The words are placed in a Word file. A scanned page has no text to copy.';
      case 'pdf-pptx':
        return 'Each PDF page becomes one slide, kept as a picture.';
      case 'pdf-xlsx':
        return 'Words from each page are placed in cells, one sheet per page. A scanned page has no text to copy.';
    }
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.addFiles(input.files);
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.busy()) this.dragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    if (this.busy()) return;
    if (event.dataTransfer?.files) this.addFiles(event.dataTransfer.files);
  }

  addFiles(list: FileList): void {
    const incoming = [...list].filter((file) => this.allowed(file));
    if (!incoming.length) {
      this.error.set(this.rejectMessage());
      this.status.set('');
      return;
    }
    this.error.set('');
    this.status.set('');
    if (this.multiple()) {
      this.files.update((current) => [...current, ...incoming]);
      return;
    }
    this.files.set(incoming.slice(0, 1));
  }

  move(index: number, delta: number): void {
    this.files.update((current) => {
      const next = index + delta;
      if (next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  }

  remove(index: number): void {
    this.files.update((current) => current.filter((_, item) => item !== index));
  }

  clear(): void {
    this.files.set([]);
    this.error.set('');
    this.status.set('');
  }

  size(file: File): string {
    if (file.size < 1024) return `${file.size} B`;
    if (file.size < 1024 * 1024) return `${(file.size / 1024).toFixed(1)} KB`;
    return `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
  }

  onPaper(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'a4' || value === 'letter' || value === 'fit') this.paper.set(value);
  }

  onMargin(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (value === 0 || value === 24 || value === 48) this.margin.set(value);
  }

  onImageFormat(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'jpeg' || value === 'png' || value === 'webp') this.imageFormat.set(value);
  }

  onQuality(event: Event): void {
    this.quality.set(Number((event.target as HTMLInputElement).value));
  }

  onPageFormat(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'jpeg' || value === 'png') this.pageFormat.set(value);
  }

  onScale(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (value === 1.5 || value === 2) this.scale.set(value);
  }

  onTurn(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (value === 90 || value === 180 || value === 270) this.turn.set(value);
  }

  onPageSpec(event: Event): void {
    this.pageSpec.set((event.target as HTMLInputElement).value);
  }

  async convert(): Promise<void> {
    if (this.busy()) return;
    const selected = this.files();
    if (!selected.length) {
      this.error.set('Add a file first.');
      this.status.set('');
      return;
    }

    this.busy.set(true);
    this.error.set('');
    this.status.set('');
    try {
      const result = await this.run(selected);
      saveDownload(result);
      this.status.set(`Downloaded ${result.name}. Nothing was uploaded.`);
    } catch (error) {
      this.error.set(explainFailure(error));
    } finally {
      this.busy.set(false);
    }
  }

  private rejectMessage(): string {
    if (this.tool() === 'to-jpg') return 'That file cannot be turned into a JPG here.';
    if (this.tool() === 'docx-pdf') return 'Add a .docx file.';
    if (this.tool() === 'xlsx-pdf') return 'Add an .xlsx or .xls file.';
    if (this.tool() === 'html-pdf') return 'Add an .html or .htm file.';
    if (this.imageTool()) return 'Add a JPEG, PNG, WebP, GIF, or BMP file.';
    return 'Add a PDF file.';
  }

  private allowed(file: File): boolean {
    const name = file.name.toLowerCase();
    if (this.tool() === 'to-jpg') return canBecomeJpg(file.name);
    if (this.tool() === 'docx-pdf') return name.endsWith('.docx');
    if (this.tool() === 'xlsx-pdf') return name.endsWith('.xlsx') || name.endsWith('.xls');
    if (this.tool() === 'html-pdf') return name.endsWith('.html') || name.endsWith('.htm');
    if (this.imageTool()) {
      return /^image\/(jpeg|jpg|png|webp|gif|bmp)$/i.test(file.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(name);
    }
    return file.type === 'application/pdf' || name.endsWith('.pdf');
  }

  private async run(selected: File[]): Promise<Download> {
    switch (this.tool()) {
      case 'images-pdf':
        return {
          name: 'images.pdf',
          data: await imagesToPdf(selected, this.paper(), this.margin()),
          type: 'application/pdf'
        };
      case 'image-format':
        return pack(await convertImages(selected, this.imageFormat(), this.quality() / 100), 'images');
      case 'to-jpg':
        return pack(await filesToJpg(selected, this.quality() / 100), 'jpg');
      case 'merge-pdf':
        return { name: 'merged.pdf', data: await mergePdfs(selected), type: 'application/pdf' };
      case 'split-pdf':
        return pack(await splitPdf(selected[0]), stemZip(selected[0].name));
      case 'pdf-images':
        return pack(await pdfToImages(selected[0], this.pageFormat(), this.scale()), stemZip(selected[0].name));
      case 'rotate-pdf':
        return {
          name: `${stemZip(selected[0].name)}-rotated.pdf`,
          data: await rotatePdf(selected[0], this.turn()),
          type: 'application/pdf'
        };
      case 'extract-pdf':
        return {
          name: `${stemZip(selected[0].name)}-pages.pdf`,
          data: await extractPages(selected[0], this.pageSpec()),
          type: 'application/pdf'
        };
      case 'pdf-text':
        return {
          name: `${stemZip(selected[0].name)}.txt`,
          data: await pdfToText(selected[0]),
          type: 'text/plain'
        };
      case 'docx-pdf':
        return { name: `${stemZip(selected[0].name)}.pdf`, data: await docxToPdf(selected[0]), type: 'application/pdf' };
      case 'xlsx-pdf':
        return { name: `${stemZip(selected[0].name)}.pdf`, data: await xlsxToPdf(selected[0]), type: 'application/pdf' };
      case 'html-pdf':
        return { name: `${stemZip(selected[0].name)}.pdf`, data: await htmlToPdf(selected[0]), type: 'application/pdf' };
      case 'pdf-docx':
        return {
          name: `${stemZip(selected[0].name)}.docx`,
          data: await pdfToDocx(selected[0]),
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        };
      case 'pdf-pptx':
        return {
          name: `${stemZip(selected[0].name)}.pptx`,
          data: await pdfToPptx(selected[0]),
          type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        };
      case 'pdf-xlsx':
        return {
          name: `${stemZip(selected[0].name)}.xlsx`,
          data: await pdfToXlsx(selected[0]),
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        };
    }
  }
}

function storedAdmin(): string {
  try {
    return localStorage.getItem(ADMIN_KEY) === ADMIN_EMAIL ? ADMIN_EMAIL : '';
  } catch {
    return '';
  }
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function stemZip(name: string): string {
  const base = name.replace(/^.*[\\/]/, '');
  const dot = base.lastIndexOf('.');
  const raw = dot > 0 ? base.slice(0, dot) : base;
  const clean = raw.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || 'pages';
}
