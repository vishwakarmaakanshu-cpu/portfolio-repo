import { Component, input } from '@angular/core';

export type FileTone = 'pdf' | 'jpg' | 'png' | 'webp' | 'txt' | 'gif' | 'zip' | 'bmp';
export type FileGlyph = 'none' | 'plus' | 'cut' | 'turn' | 'lines';

const PAINT: Record<FileTone, { body: string; band: string }> = {
  pdf: { body: '#F44336', band: '#B71C1C' },
  jpg: { body: '#FB8C00', band: '#E65100' },
  png: { body: '#1E88E5', band: '#0D47A1' },
  webp: { body: '#8E24AA', band: '#4A148C' },
  txt: { body: '#546E7A', band: '#263238' },
  gif: { body: '#43A047', band: '#1B5E20' },
  zip: { body: '#F9A825', band: '#F57F17' },
  bmp: { body: '#00897B', band: '#004D40' }
};

@Component({
  selector: 'app-file-mark',
  template: `
    <svg viewBox="0 0 48 56" aria-hidden="true">
      @if (stack()) {
        <path d="M12 1h22l10 10v33a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V6a5 5 0 0 1 5-5z" [attr.fill]="paint().band" />
      }
      <path d="M6 6h22l12 12v28a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z" [attr.fill]="paint().body" />
      <path d="M28 6v8a4 4 0 0 0 4 4h8L28 6z" fill="#fff" opacity=".72" />
      <path d="M6 14h14" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35" />
      @switch (glyph()) {
        @case ('plus') {
          <path d="M20 22h4v5h5v4h-5v5h-4v-5h-5v-4h5z" fill="#fff" />
        }
        @case ('cut') {
          <path d="M8 30h28" stroke="#fff" stroke-width="2.2" stroke-dasharray="3.2 2.2" stroke-linecap="round" />
        }
        @case ('turn') {
          <path d="M16 34a8 8 0 1 1 3.2-6.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" />
          <path d="M19.2 22.2l-.2 6.2 5.6-2.2z" fill="#fff" />
        }
        @case ('lines') {
          <path d="M12 22h20M12 27h16M12 32h18" stroke="#fff" stroke-width="2" stroke-linecap="round" />
        }
      }
      <path d="M0 36h40v10a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V36z" [attr.fill]="paint().band" />
      <text
        x="20"
        y="48"
        text-anchor="middle"
        fill="#fff"
        font-family="DM Sans, sans-serif"
        font-weight="700"
        [attr.font-size]="label().length > 3 ? 7.2 : 10"
      >{{ label() }}</text>
    </svg>
  `,
  styles: `
    :host { display: inline-flex; width: 36px; height: 42px; flex: 0 0 auto; }
    svg { display: block; width: 100%; height: 100%; filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .22)); }
  `
})
export class FileMark {
  readonly label = input.required<string>();
  readonly tone = input<FileTone>('pdf');
  readonly glyph = input<FileGlyph>('none');
  readonly stack = input(false);

  paint(): { body: string; band: string } {
    return PAINT[this.tone()];
  }
}
