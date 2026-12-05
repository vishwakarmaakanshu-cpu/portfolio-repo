import { Component, computed, input, signal } from '@angular/core';
import { PLACES, buildKundli, utcFromLocal, type KundliChart, type Placement } from './calc';
import { language, points, say, setLanguage, term, type Lang } from './lang';
import { matchMoons, type MatchReport } from './milan';

type Side = {
  name: ReturnType<typeof signal<string>>;
  city: ReturnType<typeof signal<string>>;
  date: ReturnType<typeof signal<string>>;
  time: ReturnType<typeof signal<string>>;
  latitude: ReturnType<typeof signal<number>>;
  longitude: ReturnType<typeof signal<number>>;
  tz: ReturnType<typeof signal<number>>;
};

@Component({
  selector: 'app-match',
  templateUrl: './match.html',
  styleUrl: './match.css',
  host: {
    '[class.embedded]': 'embedded()',
    '[attr.id]': 'embedded() ? null : "main"'
  }
})
export class MatchPage {
  readonly embedded = input(false);
  readonly places = PLACES;
  readonly language = language;
  readonly say = say;
  readonly term = term;
  readonly points = points;
  readonly male = side('Delhi', '1992-08-16', '06:30');
  readonly female = side('Mumbai', '1994-03-21', '18:15');
  readonly maleChart = computed(() => chartOf(this.male));
  readonly femaleChart = computed(() => chartOf(this.female));
  readonly maleMoon = computed(() => moonOf(this.maleChart().chart));
  readonly femaleMoon = computed(() => moonOf(this.femaleChart().chart));
  readonly report = computed<MatchReport | null>(() => {
    const male = this.maleMoon();
    const female = this.femaleMoon();
    if (!male || !female) return null;
    return matchMoons(
      { rashiIndex: male.rashiIndex, longitude: male.longitude, nakshatra: male.nakshatra },
      { rashiIndex: female.rashiIndex, longitude: female.longitude, nakshatra: female.nakshatra }
    );
  });

  setLanguage(lang: Lang): void {
    setLanguage(lang);
  }

  onCity(person: Side, event: Event): void {
    const name = (event.target as HTMLSelectElement).value;
    person.city.set(name);
    const place = PLACES.find((item) => item.name === name);
    if (!place) return;
    person.latitude.set(place.latitude);
    person.longitude.set(place.longitude);
    person.tz.set(place.tz);
  }

  onName(person: Side, event: Event): void {
    person.name.set((event.target as HTMLInputElement).value);
  }

  onDate(person: Side, event: Event): void {
    person.date.set((event.target as HTMLInputElement).value);
  }

  onTime(person: Side, event: Event): void {
    person.time.set((event.target as HTMLInputElement).value);
  }

  onLatitude(person: Side, event: Event): void {
    person.city.set('Custom');
    person.latitude.set(Number((event.target as HTMLInputElement).value));
  }

  onLongitude(person: Side, event: Event): void {
    person.city.set('Custom');
    person.longitude.set(Number((event.target as HTMLInputElement).value));
  }

  onTz(person: Side, event: Event): void {
    person.city.set('Custom');
    person.tz.set(Number((event.target as HTMLInputElement).value));
  }
}

function side(city: string, date: string, time: string): Side {
  const place = PLACES.find((item) => item.name === city) ?? PLACES[0];
  return {
    name: signal(''),
    city: signal(place.name),
    date: signal(date),
    time: signal(time),
    latitude: signal(place.latitude),
    longitude: signal(place.longitude),
    tz: signal(place.tz),
  };
}

function chartOf(person: Side): { chart: KundliChart | null; error: string } {
  const [year, month, day] = person.date().split('-').map(Number);
  const [hour, minute] = (person.time() || '00:00').split(':').map(Number);
  const latitude = person.latitude();
  const longitude = person.longitude();
  if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) {
    return { chart: null, error: 'datetime' };
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || Number.isNaN(person.tz())) {
    return { chart: null, error: 'range' };
  }
  return { chart: buildKundli(utcFromLocal(year, month, day, hour, minute, person.tz()), latitude, longitude), error: '' };
}

function moonOf(chart: KundliChart | null): Placement | null {
  return chart?.grahas.find((graha) => graha.id === 'moon') ?? null;
}
