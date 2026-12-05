import { Component, computed, signal } from '@angular/core';
import { PLACES, monthGrid, type PanchangDay, type Place } from './calc';
import { language, say, setLanguage, term, termMonth, type Lang } from './lang';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

@Component({
  selector: 'app-calendar',
  templateUrl: './calendar.html',
  styleUrl: './calendar.css',
  host: { id: 'main' }
})
export class CalendarPage {
  readonly places = PLACES;
  readonly language = language;
  readonly say = say;
  readonly term = term;
  readonly termMonth = termMonth;
  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  readonly city = signal('Delhi');
  readonly latitude = signal(PLACES[0].latitude);
  readonly longitude = signal(PLACES[0].longitude);
  readonly tz = signal(PLACES[0].tz);
  readonly year = signal(new Date().getFullYear());
  readonly month = signal(new Date().getMonth() + 1);
  readonly selectedKey = signal(dateKey(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()));

  readonly place = computed<Place>(() => ({
    name: this.city(),
    latitude: this.latitude(),
    longitude: this.longitude(),
    tz: this.tz()
  }));

  readonly days = computed(() => monthGrid(this.year(), this.month(), this.place()));
  readonly selected = computed(() => this.days().find((day) => this.key(day) === this.selectedKey()) ?? this.days().find((day) => day.inMonth) ?? null);
  readonly title = computed(() => `${term(MONTHS[this.month() - 1])} ${this.year()}`);

  setLanguage(lang: Lang): void {
    setLanguage(lang);
  }

  festivals(day: PanchangDay): string {
    return day.festivals.map((name) => term(name)).join(' · ');
  }

  onCity(event: Event): void {
    const name = (event.target as HTMLSelectElement).value;
    this.city.set(name);
    const place = PLACES.find((item) => item.name === name);
    if (!place) return;
    this.latitude.set(place.latitude);
    this.longitude.set(place.longitude);
    this.tz.set(place.tz);
  }

  shift(delta: number): void {
    const next = new Date(Date.UTC(this.year(), this.month() - 1 + delta, 1));
    this.year.set(next.getUTCFullYear());
    this.month.set(next.getUTCMonth() + 1);
    const first = this.days().find((day) => day.inMonth);
    if (first) this.selectedKey.set(this.key(first));
  }

  today(): void {
    const now = new Date();
    this.year.set(now.getFullYear());
    this.month.set(now.getMonth() + 1);
    this.selectedKey.set(dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate()));
  }

  pick(day: PanchangDay): void {
    if (!day.inMonth) {
      this.year.set(day.year);
      this.month.set(day.month);
    }
    this.selectedKey.set(this.key(day));
  }

  key(day: PanchangDay): string {
    return dateKey(day.year, day.month, day.day);
  }

  isToday(day: PanchangDay): boolean {
    const now = new Date();
    return day.year === now.getFullYear() && day.month === now.getMonth() + 1 && day.day === now.getDate();
  }
}

function dateKey(year: number, month: number, day: number): string {
  return `${year}-${month}-${day}`;
}
