import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  MakeTime,
  Observer,
  SearchMoonPhase,
  SearchRiseSet,
  SiderealTime,
  SunPosition,
  e_tilt,
  type Body as BodyName
} from 'astronomy-engine';

export type Place = {
  name: string;
  latitude: number;
  longitude: number;
  tz: number;
};

export const PLACES: Place[] = [
  { name: 'Delhi', latitude: 28.6139, longitude: 77.209, tz: 5.5 },
  { name: 'Mumbai', latitude: 19.076, longitude: 72.8777, tz: 5.5 },
  { name: 'Kolkata', latitude: 22.5726, longitude: 88.3639, tz: 5.5 },
  { name: 'Chennai', latitude: 13.0827, longitude: 80.2707, tz: 5.5 },
  { name: 'Bengaluru', latitude: 12.9716, longitude: 77.5946, tz: 5.5 },
  { name: 'Hyderabad', latitude: 17.385, longitude: 78.4867, tz: 5.5 },
  { name: 'Ahmedabad', latitude: 23.0225, longitude: 72.5714, tz: 5.5 },
  { name: 'Pune', latitude: 18.5204, longitude: 73.8567, tz: 5.5 },
  { name: 'Jaipur', latitude: 26.9124, longitude: 75.7873, tz: 5.5 },
  { name: 'Lucknow', latitude: 26.8467, longitude: 80.9462, tz: 5.5 },
  { name: 'Varanasi', latitude: 25.3176, longitude: 82.9739, tz: 5.5 },
  { name: 'Patna', latitude: 25.5941, longitude: 85.1376, tz: 5.5 },
  { name: 'Bhopal', latitude: 23.2599, longitude: 77.4126, tz: 5.5 },
  { name: 'Chandigarh', latitude: 30.7333, longitude: 76.7794, tz: 5.5 },
  { name: 'Amritsar', latitude: 31.634, longitude: 74.8723, tz: 5.5 },
  { name: 'Haridwar', latitude: 29.9457, longitude: 78.1642, tz: 5.5 },
  { name: 'Ujjain', latitude: 23.1765, longitude: 75.7885, tz: 5.5 },
  { name: 'Guwahati', latitude: 26.1445, longitude: 91.7362, tz: 5.5 },
  { name: 'Thiruvananthapuram', latitude: 8.5241, longitude: 76.9366, tz: 5.5 }
];

export const RASHIS = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

const YOGAS = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula',
  'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'
];

const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami',
  'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima'
];

const MOVABLE_KARANA = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];

export const VAAR = ['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'];

const MONTHS = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartik', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];

const MONTH_BY_ENTERED_SIGN = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Kartik', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'
];

const FESTIVALS: { month: string; tithi: number; name: string; hour: number; minute: number }[] = [
  { month: 'Chaitra', tithi: 0, name: 'Ugadi', hour: 8, minute: 0 },
  { month: 'Chaitra', tithi: 8, name: 'Ram Navami', hour: 12, minute: 0 },
  { month: 'Chaitra', tithi: 15, name: 'Holi', hour: 16, minute: 0 },
  { month: 'Vaishakha', tithi: 2, name: 'Akshaya Tritiya', hour: 8, minute: 0 },
  { month: 'Ashadha', tithi: 14, name: 'Guru Purnima', hour: 12, minute: 0 },
  { month: 'Shravana', tithi: 14, name: 'Raksha Bandhan', hour: 12, minute: 0 },
  { month: 'Bhadrapada', tithi: 3, name: 'Ganesh Chaturthi', hour: 12, minute: 0 },
  { month: 'Bhadrapada', tithi: 22, name: 'Janmashtami', hour: 12, minute: 0 },
  { month: 'Ashwin', tithi: 0, name: 'Navratri', hour: 8, minute: 0 },
  { month: 'Ashwin', tithi: 9, name: 'Dussehra', hour: 12, minute: 0 },
  { month: 'Phalguna', tithi: 14, name: 'Holika Dahan', hour: 18, minute: 30 },
  { month: 'Phalguna', tithi: 28, name: 'Maha Shivaratri', hour: 23, minute: 30 },
  { month: 'Kartik', tithi: 29, name: 'Diwali', hour: 20, minute: 30 }
];

const SPAN = 360 / 27;

export type Placement = {
  id: string;
  name: string;
  short: string;
  longitude: number;
  rashiIndex: number;
  rashi: string;
  degree: string;
  nakshatra: string;
  pada: number;
  house: number;
  retrograde: boolean;
};

export type KundliChart = {
  ayanamsha: number;
  lagna: Placement;
  grahas: Placement[];
};

export type PanchangDay = {
  year: number;
  month: number;
  day: number;
  weekday: number;
  inMonth: boolean;
  vaar: string;
  sunrise: string;
  sunset: string;
  tithiIndex: number;
  tithi: string;
  paksha: string;
  tithiShort: string;
  nakshatra: string;
  pada: number;
  yoga: string;
  karana: string;
  moonRashi: string;
  sunRashi: string;
  hinduMonth: string;
  amanta: string;
  vikram: number;
  shaka: number;
  festivals: string[];
};

const chaitraCache = new Map<number, number>();

export function norm(value: number): number {
  const turned = value % 360;
  return turned < 0 ? turned + 360 : turned;
}

export function lahiriAyanamsha(date: Date): number {
  const t = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  return 23.85305556 + (5028.796195 / 3600) * t + (1.1054348 / 3600) * t * t;
}

export function utcFromLocal(year: number, month: number, day: number, hour: number, minute: number, tz: number): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - tz * 3600000);
}

export function shiftLocal(year: number, month: number, day: number, days: number): { year: number; month: number; day: number } {
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() };
}

function clock(utc: Date | null, tz: number): string {
  if (!utc) return '—';
  const local = new Date(utc.getTime() + tz * 3600000);
  const hour = local.getUTCHours();
  const minute = local.getUTCMinutes();
  const shown = hour % 12 || 12;
  return `${shown}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}

function tropical(body: BodyName, date: Date): number {
  if (body === Body.Moon) return norm(EclipticGeoMoon(date).lon);
  if (body === Body.Sun) return norm(SunPosition(date).elon);
  return norm(Ecliptic(GeoVector(body, date, true)).elon);
}

function meanNode(date: Date): number {
  const t = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  return norm(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + (t * t * t) / 467441);
}

function siderealLongitude(tropicalLongitude: number, date: Date): number {
  return norm(tropicalLongitude - lahiriAyanamsha(date));
}

function rashiIndex(longitude: number): number {
  return Math.floor(norm(longitude) / 30) % 12;
}

function degreeText(longitude: number): string {
  const within = norm(longitude) % 30;
  const degrees = Math.floor(within);
  const minutes = Math.floor((within - degrees) * 60);
  return `${degrees}° ${String(minutes).padStart(2, '0')}′`;
}

function nakshatraOf(longitude: number): { name: string; pada: number } {
  const along = norm(longitude);
  const index = Math.floor(along / SPAN) % 27;
  const pada = Math.floor((along % SPAN) / (SPAN / 4)) + 1;
  return { name: NAKSHATRAS[index], pada };
}

function movedBack(now: number, earlier: number): boolean {
  let delta = now - earlier;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta < 0;
}

function placement(
  id: string,
  name: string,
  short: string,
  longitude: number,
  lagnaSign: number,
  retrograde: boolean
): Placement {
  const star = nakshatraOf(longitude);
  const sign = rashiIndex(longitude);
  return {
    id,
    name,
    short,
    longitude,
    rashiIndex: sign,
    rashi: RASHIS[sign],
    degree: degreeText(longitude),
    nakshatra: star.name,
    pada: star.pada,
    house: ((sign - lagnaSign + 12) % 12) + 1,
    retrograde
  };
}

function tropicalAscendant(date: Date, latitude: number, longitude: number): number {
  const ramc = norm(SiderealTime(date) * 15 + longitude);
  const tilt = (e_tilt(MakeTime(date)).tobl * Math.PI) / 180;
  const meridian = (ramc * Math.PI) / 180;
  const lat = (latitude * Math.PI) / 180;
  const y = Math.cos(meridian);
  const x = -(Math.sin(meridian) * Math.cos(tilt) + Math.tan(lat) * Math.sin(tilt));
  return norm((Math.atan2(y, x) * 180) / Math.PI);
}

const GRAHAS: { id: string; name: string; short: string; body?: BodyName }[] = [
  { id: 'sun', name: 'Surya', short: 'Su', body: Body.Sun },
  { id: 'moon', name: 'Chandra', short: 'Mo', body: Body.Moon },
  { id: 'mars', name: 'Mangal', short: 'Ma', body: Body.Mars },
  { id: 'mercury', name: 'Budha', short: 'Me', body: Body.Mercury },
  { id: 'jupiter', name: 'Guru', short: 'Ju', body: Body.Jupiter },
  { id: 'venus', name: 'Shukra', short: 'Ve', body: Body.Venus },
  { id: 'saturn', name: 'Shani', short: 'Sa', body: Body.Saturn },
  { id: 'rahu', name: 'Rahu', short: 'Ra' },
  { id: 'ketu', name: 'Ketu', short: 'Ke' }
];

function grahaLongitude(id: string, body: BodyName | undefined, date: Date): number {
  if (id === 'rahu') return siderealLongitude(meanNode(date), date);
  if (id === 'ketu') return norm(siderealLongitude(meanNode(date), date) + 180);
  return siderealLongitude(tropical(body as BodyName, date), date);
}

export function buildKundli(utc: Date, latitude: number, longitude: number): KundliChart {
  const lagnaLongitude = siderealLongitude(tropicalAscendant(utc, latitude, longitude), utc);
  const lagnaSign = rashiIndex(lagnaLongitude);
  const lagna = placement('lagna', 'Lagna', 'Lg', lagnaLongitude, lagnaSign, false);
  const grahas = GRAHAS.map((graha) => {
    const longitude = grahaLongitude(graha.id, graha.body, utc);
    const earlier = grahaLongitude(graha.id, graha.body, new Date(utc.getTime() - 86400000));
    const retrograde = graha.id !== 'sun' && graha.id !== 'moon' && movedBack(longitude, earlier);
    return placement(graha.id, graha.name, graha.short, longitude, lagnaSign, retrograde);
  });
  return { ayanamsha: lahiriAyanamsha(utc), lagna, grahas };
}

function elongation(date: Date): number {
  return norm(tropical(Body.Moon, date) - tropical(Body.Sun, date));
}

function tithiOf(angle: number): { index: number; name: string; paksha: string; short: string } {
  const index = Math.min(29, Math.floor(norm(angle) / 12));
  const name = index === 29 ? 'Amavasya' : TITHI_NAMES[index % 15];
  const short = index === 14 ? 'Purnima' : index === 29 ? 'Amavasya' : `${index < 15 ? 'Shu' : 'Kri'} ${(index % 15) + 1}`;
  return { index, name, paksha: index < 15 ? 'Shukla' : 'Krishna', short };
}

function karanaOf(angle: number): string {
  const index = Math.floor(norm(angle) / 6) % 60;
  if (index === 0) return 'Kimstughna';
  if (index === 57) return 'Shakuni';
  if (index === 58) return 'Chatushpada';
  if (index === 59) return 'Naga';
  return MOVABLE_KARANA[(index - 1) % 7];
}

function signsEntered(start: Date, end: Date): number[] {
  const from = siderealLongitude(tropical(Body.Sun, start), start);
  const travel = norm(siderealLongitude(tropical(Body.Sun, end), end) - from);
  const bucket = Math.floor(from / 30);
  const first = (bucket + 1) * 30 - from;
  const entered: number[] = [];
  for (let step = 0; step < 3; step += 1) {
    if (first + step * 30 <= travel + 1e-4) entered.push((bucket + 1 + step) % 12);
  }
  return entered;
}

function newMoonsCovering(start: Date, end: Date): Date[] {
  const moons: Date[] = [];
  let cursor = new Date(start.getTime() - 45 * 86400000);
  const last = end.getTime() + 50 * 86400000;
  for (let count = 0; count < 10; count += 1) {
    const hit = SearchMoonPhase(0, cursor, 45);
    if (!hit) break;
    moons.push(hit.date);
    if (hit.date.getTime() > last) break;
    cursor = new Date(hit.date.getTime() + 20 * 86400000);
  }
  return moons;
}

let moonWindow: Date[] = [];

function moonsAround(instant: Date): Date[] {
  const time = instant.getTime();
  const first = moonWindow[0]?.getTime() ?? 0;
  const last = moonWindow[moonWindow.length - 1]?.getTime() ?? 0;
  if (moonWindow.length < 3 || time < first + 86400000 || time > last - 40 * 86400000) {
    moonWindow = newMoonsCovering(new Date(time - 80 * 86400000), new Date(time + 80 * 86400000));
  }
  return moonWindow;
}

function amantaMonthAt(instant: Date): string {
  const moons = moonsAround(instant);
  let index = 0;
  while (index + 1 < moons.length && moons[index + 1].getTime() <= instant.getTime()) index += 1;
  if (index + 1 >= moons.length) return '';
  const entered = signsEntered(moons[index], moons[index + 1]);
  if (entered.length === 1) return MONTH_BY_ENTERED_SIGN[entered[0]];
  if (entered.length > 1) return entered.map((sign) => MONTH_BY_ENTERED_SIGN[sign]).join(' · ');
  const following = index + 2 < moons.length ? signsEntered(moons[index + 1], moons[index + 2]) : [];
  return `Adhik ${following.length ? MONTH_BY_ENTERED_SIGN[following[0]] : 'Maas'}`;
}

function purnimantaMonth(amanta: string, tithiIndex: number): string {
  if (!MONTHS.includes(amanta) || tithiIndex < 15) return amanta;
  return MONTHS[(MONTHS.indexOf(amanta) + 1) % MONTHS.length];
}

function chaitraStart(year: number): number {
  const cached = chaitraCache.get(year);
  if (cached != null) return cached;
  const moons = newMoonsCovering(new Date(Date.UTC(year, 0, 20)), new Date(Date.UTC(year, 4, 20)));
  let start = moons[0]?.getTime() ?? Date.UTC(year, 2, 20);
  for (let index = 0; index + 1 < moons.length; index += 1) {
    const probe = new Date(moons[index].getTime() + 3 * 86400000);
    if (amantaMonthAt(probe) === 'Chaitra') {
      start = moons[index].getTime();
      break;
    }
  }
  chaitraCache.set(year, start);
  return start;
}

function sunTimes(year: number, month: number, day: number, place: Place): { sunrise: Date | null; sunset: Date | null } {
  const observer = new Observer(place.latitude, place.longitude, 0);
  const midnight = utcFromLocal(year, month, day, 0, 0, place.tz);
  return {
    sunrise: SearchRiseSet(Body.Sun, observer, 1, midnight, 1)?.date ?? null,
    sunset: SearchRiseSet(Body.Sun, observer, -1, midnight, 1)?.date ?? null
  };
}

export function panchangOn(year: number, month: number, day: number, place: Place, inMonth = true): PanchangDay {
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const times = sunTimes(year, month, day, place);
  const moment = times.sunrise ?? utcFromLocal(year, month, day, 6, 0, place.tz);
  const angle = elongation(moment);
  const tithi = tithiOf(angle);
  const moon = siderealLongitude(tropical(Body.Moon, moment), moment);
  const sun = siderealLongitude(tropical(Body.Sun, moment), moment);
  const star = nakshatraOf(moon);
  const amanta = amantaMonthAt(moment);
  const started = chaitraStart(year);
  const vikram = moment.getTime() >= started ? year + 57 : year + 56;
  const festivals = FESTIVALS.filter((item) => {
    const atFestival = utcFromLocal(year, month, day, item.hour, item.minute, place.tz);
    const then = tithiOf(elongation(atFestival));
    return item.tithi === then.index && item.month === purnimantaMonth(amantaMonthAt(atFestival), then.index);
  }).map((item) => item.name);
  const morningSign = rashiIndex(siderealLongitude(tropical(Body.Sun, utcFromLocal(year, month, day, 0, 30, place.tz)), utcFromLocal(year, month, day, 0, 30, place.tz)));
  const nightSign = rashiIndex(siderealLongitude(tropical(Body.Sun, utcFromLocal(year, month, day, 23, 30, place.tz)), utcFromLocal(year, month, day, 23, 30, place.tz)));
  if (morningSign === 8 && nightSign === 9) festivals.push('Makar Sankranti');
  return {
    year,
    month,
    day,
    weekday,
    inMonth,
    vaar: VAAR[weekday],
    sunrise: clock(times.sunrise, place.tz),
    sunset: clock(times.sunset, place.tz),
    tithiIndex: tithi.index,
    tithi: tithi.name,
    paksha: tithi.paksha,
    tithiShort: tithi.short,
    nakshatra: star.name,
    pada: star.pada,
    yoga: YOGAS[Math.floor(norm(sun + moon) / SPAN) % 27],
    karana: karanaOf(angle),
    moonRashi: RASHIS[rashiIndex(moon)],
    sunRashi: RASHIS[rashiIndex(sun)],
    hinduMonth: purnimantaMonth(amanta, tithi.index),
    amanta,
    vikram,
    shaka: vikram - 135,
    festivals
  };
}

export function monthGrid(year: number, month: number, place: Place): PanchangDay[] {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days: PanchangDay[] = [];
  for (let cell = 0; cell < 42; cell += 1) {
    const date = shiftLocal(year, month, 1, cell - first);
    days.push(panchangOn(date.year, date.month, date.day, place, date.month === month && date.year === year));
  }
  const lastRow = days.slice(35);
  if (lastRow.every((day) => !day.inMonth)) return days.slice(0, 35);
  return days;
}
