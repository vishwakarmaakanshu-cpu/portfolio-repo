import { DomSanitizer, type SafeUrl } from '@angular/platform-browser';

export type FileLink = { href: SafeUrl; url: string };

export function fileLink(sanitizer: DomSanitizer, blob: Blob, previous?: string): FileLink {
  if (previous) URL.revokeObjectURL(previous);
  const url = URL.createObjectURL(blob);
  return { href: sanitizer.bypassSecurityTrustUrl(url), url };
}

export function pngBlob(svg: string, width: number, height: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const source = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(source);
        reject(new Error('Canvas is not available.'));
        return;
      }
      context.drawImage(image, 0, 0, width, height);
      canvas.toBlob((png) => {
        URL.revokeObjectURL(source);
        if (png) resolve(png);
        else reject(new Error('PNG export failed.'));
      }, 'image/png');
    };
    image.onerror = () => {
      URL.revokeObjectURL(source);
      reject(new Error('SVG preview failed.'));
    };
    image.src = source;
  });
}

export function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
