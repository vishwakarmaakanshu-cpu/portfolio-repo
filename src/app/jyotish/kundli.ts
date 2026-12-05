import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { HOUSE_GEOM, planetAnchor } from './chart-layout';
import { PLACES, buildKundli, panchangOn, utcFromLocal, type KundliChart, type Placement } from './calc';
import { dailyCards } from './horoscope';
import { language, say, setLanguage, term, type Lang } from './lang';
import { MatchPage } from './match';

type DrawnPlanet = Placement & { x: number; y: number };

type HouseSlot = {
  house: number;
  signX: number;
  signY: number;
  rashi: number;
  planets: DrawnPlanet[];
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

@Component({
  selector: 'app-kundli',
  imports: [MatchPage],
  templateUrl: './kundli.html',
  styleUrl: './kundli.css',
  host: { id: 'main' }
})
export class KundliPage {
  private readonly router = inject(Router);
  readonly places = PLACES;
  readonly city = signal('Delhi');
  readonly name = signal('');
  readonly date = signal(today());
  readonly time = signal('10:30');
  readonly latitude = signal(PLACES[0].latitude);
  readonly longitude = signal(PLACES[0].longitude);
  readonly tz = signal(PLACES[0].tz);
  readonly error = signal('');
  readonly chart = signal<KundliChart | null>(null);
  readonly tab = signal<'chart' | 'daily' | 'match'>('chart');
  readonly picked = signal<number | null>(null);
  readonly language = language;
  readonly say = say;
  readonly term = term;

  readonly houses = computed<HouseSlot[]>(() => {
    const chart = this.chart();
    if (!chart) return [];
    return HOUSE_GEOM.map((slot) => {
      const planets = chart.grahas.filter((graha) => graha.house === slot.house);
      return {
        house: slot.house,
        signX: slot.signX,
        signY: slot.signY,
        rashi: ((chart.lagna.rashiIndex + slot.house - 1) % 12) + 1,
        planets: planets.map((planet, index) => ({ ...planet, ...planetAnchor(slot, index, planets.length) }))
      };
    });
  });

  readonly moon = computed(() => this.chart()?.grahas.find((graha) => graha.id === 'moon') ?? null);
  readonly selectedRashi = computed(() => this.picked() ?? this.moon()?.rashiIndex ?? 0);
  readonly today = computed(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  });
  readonly todayLabel = computed(() => `${this.today().day} ${term(MONTHS[this.today().month - 1])} ${this.today().year}`);
  readonly sky = computed(() => panchangOn(this.today().year, this.today().month, this.today().day, {
    name: this.city(),
    latitude: this.latitude(),
    longitude: this.longitude(),
    tz: this.tz()
  }));
  readonly cards = computed(() => dailyCards(this.sky()));

  constructor() {
    this.draw();
    this.syncTab(this.router.url);
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.syncTab(event.urlAfterRedirects);
    });
  }

  private syncTab(url: string): void {
    const path = url.split('?')[0];
    const query = url.split('?')[1] ?? '';
    if (path === '/match') this.tab.set('match');
    else if (path === '/kundli' && query.includes('tab=daily')) this.tab.set('daily');
    else if (path === '/kundli') this.tab.set('chart');
  }

  onCity(event: Event): void {
    const name = (event.target as HTMLSelectElement).value;
    this.city.set(name);
    const place = PLACES.find((item) => item.name === name);
    if (!place) return;
    this.latitude.set(place.latitude);
    this.longitude.set(place.longitude);
    this.tz.set(place.tz);
    this.draw();
  }

  onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
  }

  onDate(event: Event): void {
    this.date.set((event.target as HTMLInputElement).value);
    this.draw();
  }

  onTime(event: Event): void {
    this.time.set((event.target as HTMLInputElement).value);
    this.draw();
  }

  onLatitude(event: Event): void {
    this.city.set('Custom');
    this.latitude.set(Number((event.target as HTMLInputElement).value));
    this.draw();
  }

  onLongitude(event: Event): void {
    this.city.set('Custom');
    this.longitude.set(Number((event.target as HTMLInputElement).value));
    this.draw();
  }

  setLanguage(lang: Lang): void {
    setLanguage(lang);
  }

  show(tab: 'chart' | 'daily' | 'match'): void {
    if (tab === 'match') this.router.navigateByUrl('/match');
    else if (tab === 'daily') this.router.navigateByUrl('/kundli?tab=daily');
    else this.router.navigateByUrl('/kundli');
  }

  pickRashi(index: number): void {
    this.picked.set(index);
  }

  phrase(pair: [string, string]): string {
    return language() === 'hi' ? pair[1] : pair[0];
  }

  motion(retrograde: boolean): string {
    return say(retrograde ? 'retro' : 'direct');
  }

  onTz(event: Event): void {
    this.city.set('Custom');
    this.tz.set(Number((event.target as HTMLInputElement).value));
    this.draw();
  }

  draw(): void {
    const [year, month, day] = this.date().split('-').map(Number);
    const [hour, minute] = (this.time() || '00:00').split(':').map(Number);
    const latitude = this.latitude();
    const longitude = this.longitude();
    if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) {
      this.error.set('datetime');
      this.chart.set(null);
      return;
    }
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || Number.isNaN(this.tz())) {
      this.error.set('range');
      this.chart.set(null);
      return;
    }
    this.error.set('');
    this.chart.set(buildKundli(utcFromLocal(year, month, day, hour, minute, this.tz()), latitude, longitude));
  }
}

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
