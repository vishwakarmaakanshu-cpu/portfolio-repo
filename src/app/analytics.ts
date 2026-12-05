import { inject, provideAppInitializer } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

type Gtag = (command: string, eventName: string, params?: Record<string, string>) => void;

/** Sends one GA4 page view per URL. The first NavigationEnd covers the initial load. */
export function provideAnalytics() {
  return provideAppInitializer(() => {
    const router = inject(Router);
    let tracked = '';
    router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      setTimeout(() => {
        const gtag = (window as Window & { gtag?: Gtag }).gtag;
        if (!gtag) {
          return;
        }
        const page = `${window.location.pathname}${window.location.search}`;
        if (page === tracked) {
          return;
        }
        tracked = page;
        gtag('event', 'page_view', {
          page_title: document.title,
          page_path: page,
          page_location: window.location.href
        });
      });
    });
  });
}
