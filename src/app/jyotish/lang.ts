import { signal } from '@angular/core';

export type Lang = 'en' | 'hi';

const KEY = 'megatool-lang';

function stored(): Lang {
  try {
    return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export const language = signal<Lang>(stored());

export function setLanguage(lang: Lang): void {
  language.set(lang);
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* private mode */
  }
}

const UI: Record<string, [string, string]> = {
  kundliKicker: ['Janam kundali', 'जन्म कुंडली'],
  birthChart: ['Birth chart', 'जन्म कुंडली'],
  dailyHoroscope: ['Daily horoscope', 'दैनिक राशिफल'],
  matching: ['Matching', 'मिलान'],
  dailyLead: ['Today’s reading uses the Lahiri Sun and Moon in this browser. It is a calculation, not a prediction.', 'आज का पाठ इसी ब्राउज़र में लाहिरी सूर्य और चंद्र से बनता है। यह गणना है, भविष्यवाणी नहीं।'],
  career: ['Career', 'कार्य'],
  money: ['Money', 'धन'],
  mind: ['Mind', 'मन'],
  kundliLead: ['Lahiri ayanamsha and whole-sign houses. The chart is calculated in this browser.', 'लाहिरी अयनांश और होल-साइन भाव। कुंडली इसी ब्राउज़र में बनती है।'],
  name: ['Name', 'नाम'],
  birthDate: ['Birth date', 'जन्म तिथि'],
  birthTime: ['Birth time', 'जन्म समय'],
  place: ['Place', 'स्थान'],
  custom: ['Custom', 'अपना'],
  latitude: ['Latitude', 'अक्षांश'],
  longitude: ['Longitude', 'देशांतर'],
  timezone: ['Timezone offset, hours', 'समय क्षेत्र, घंटे'],
  datetime: ['Enter a birth date and time.', 'जन्म तिथि और समय लिखें।'],
  range: ['Latitude, longitude, or timezone is outside the valid range.', 'अक्षांश, देशांतर या समय क्षेत्र सीमा से बाहर है।'],
  lagna: ['Lagna', 'लग्न'],
  chandra: ['Chandra', 'चंद्र'],
  ayanamsha: ['Ayanamsha', 'अयनांश'],
  chartHint: ['North Indian chart. A star marks retrograde. Numbers are the rashi in each house.', 'उत्तर भारतीय कुंडली। तारा वक्री ग्रह है। अंक हर भाव की राशि है।'],
  positions: ['Graha positions', 'ग्रह स्थिति'],
  graha: ['Graha', 'ग्रह'],
  rashi: ['Rashi', 'राशि'],
  degree: ['Degree', 'अंश'],
  nakshatra: ['Nakshatra', 'नक्षत्र'],
  pada: ['Pada', 'पाद'],
  house: ['House', 'भाव'],
  retro: ['Retrograde', 'वक्री'],
  direct: ['Direct', 'मार्गी'],
  language: ['Language', 'भाषा'],
  calendarKicker: ['Hindu calendar', 'हिंदू पंचांग'],
  calendarLead: ['Purnimant month. The day\'s tithi is taken at sunrise. Festivals follow the tithi used for that observance.', 'पूर्णिमांत मास। दिन की तिथि सूर्योदय पर है। त्योहार उस समय की तिथि पर हैं।'],
  previous: ['Previous', 'पिछला'],
  today: ['Today', 'आज'],
  next: ['Next', 'अगला'],
  month: ['Month', 'मास'],
  paksha: ['Paksha', 'पक्ष'],
  yoga: ['Yoga', 'योग'],
  karana: ['Karana', 'करण'],
  sunrise: ['Sunrise', 'सूर्योदय'],
  sunset: ['Sunset', 'सूर्यास्त'],
  moon: ['Moon', 'चंद्र'],
  sun: ['Sun', 'सूर्य'],
  vikram: ['Vikram', 'विक्रम'],
  shaka: ['Shaka', 'शक'],
  matchKicker: ['Gun milan', 'गुण मिलान'],
  matchTitle: ['Kundali matching', 'कुंडली मिलान'],
  matchLead: ['Ashtakoot from the two Moon signs. This is a calculation, not a prediction.', 'दोनों चंद्र राशियों से अष्टकूट। यह गणना है, भविष्यवाणी नहीं।'],
  male: ['Male', 'पुरुष'],
  female: ['Female', 'स्त्री'],
  moonRashi: ['Moon rashi', 'चंद्र राशि'],
  total: ['Total', 'कुल'],
  result: ['Result', 'परिणाम'],
  low: ['Low', 'कम'],
  average: ['Average', 'औसत'],
  good: ['Good', 'अच्छा'],
  nadiDosha: ['Nadi dosha', 'नाड़ी दोष'],
  bhakootDosha: ['Bhakoot dosha', 'भकूट दोष'],
  disclaimer: ['This is a calculation, not a prediction.', 'यह गणना है, भविष्यवाणी नहीं।'],
  varna: ['Varna', 'वर्ण'],
  vashya: ['Vashya', 'वश्य'],
  tara: ['Tara', 'तारा'],
  yoni: ['Yoni', 'योनि'],
  maitri: ['Graha Maitri', 'ग्रह मैत्री'],
  gana: ['Gana', 'गण'],
  bhakoot: ['Bhakoot', 'भकूट'],
  nadi: ['Nadi', 'नाड़ी'],
  points: ['Points', 'अंक']
};

const NAMES: Record<string, string> = {
  Surya: 'सूर्य',
  Chandra: 'चंद्र',
  Mangal: 'मंगल',
  Budha: 'बुध',
  Guru: 'गुरु',
  Shukra: 'शुक्र',
  Shani: 'शनि',
  Rahu: 'राहु',
  Ketu: 'केतु',
  Lagna: 'लग्न',
  Mesha: 'मेष',
  Vrishabha: 'वृषभ',
  Mithuna: 'मिथुन',
  Karka: 'कर्क',
  Simha: 'सिंह',
  Kanya: 'कन्या',
  Tula: 'तुला',
  Vrishchika: 'वृश्चिक',
  Dhanu: 'धनु',
  Makara: 'मकर',
  Kumbha: 'कुंभ',
  Meena: 'मीन',
  Ashwini: 'अश्विनी',
  Bharani: 'भरणी',
  Krittika: 'कृत्तिका',
  Rohini: 'रोहिणी',
  Mrigashira: 'मृगशिरा',
  Ardra: 'आर्द्रा',
  Punarvasu: 'पुनर्वसु',
  Pushya: 'पुष्य',
  Ashlesha: 'आश्लेषा',
  Magha: 'मघा',
  'Purva Phalguni': 'पूर्व फाल्गुनी',
  'Uttara Phalguni': 'उत्तर फाल्गुनी',
  Hasta: 'हस्त',
  Chitra: 'चित्रा',
  Swati: 'स्वाती',
  Vishakha: 'विशाखा',
  Anuradha: 'अनुराधा',
  Jyeshtha: 'ज्येष्ठा',
  Mula: 'मूल',
  'Purva Ashadha': 'पूर्वाषाढ़ा',
  'Uttara Ashadha': 'उत्तराषाढ़ा',
  Shravana: 'श्रवण',
  Dhanishta: 'धनिष्ठा',
  Shatabhisha: 'शतभिषा',
  'Purva Bhadrapada': 'पूर्व भाद्रपद',
  'Uttara Bhadrapada': 'उत्तर भाद्रपद',
  Revati: 'रेवती',
  Ravivar: 'रविवार',
  Somvar: 'सोमवार',
  Mangalvar: 'मंगलवार',
  Budhvar: 'बुधवार',
  Guruvar: 'गुरुवार',
  Shukravar: 'शुक्रवार',
  Shanivar: 'शनिवार',
  Sun: 'रवि',
  Mon: 'सोम',
  Tue: 'मंगल',
  Wed: 'बुध',
  Thu: 'गुरु',
  Fri: 'शुक्र',
  Sat: 'शनि',
  Shukla: 'शुक्ल',
  Krishna: 'कृष्ण',
  Pratipada: 'प्रतिपदा',
  Dwitiya: 'द्वितीया',
  Tritiya: 'तृतीया',
  Chaturthi: 'चतुर्थी',
  Panchami: 'पंचमी',
  Shashthi: 'षष्ठी',
  Saptami: 'सप्तमी',
  Ashtami: 'अष्टमी',
  Navami: 'नवमी',
  Dashami: 'दशमी',
  Ekadashi: 'एकादशी',
  Dwadashi: 'द्वादशी',
  Trayodashi: 'त्रयोदशी',
  Chaturdashi: 'चतुर्दशी',
  Purnima: 'पूर्णिमा',
  Amavasya: 'अमावस्या',
  Vishkambha: 'विष्कंभ',
  Priti: 'प्रीति',
  Ayushman: 'आयुष्मान',
  Saubhagya: 'सौभाग्य',
  Shobhana: 'शोभन',
  Atiganda: 'अतिगंड',
  Sukarma: 'सुकर्मा',
  Dhriti: 'धृति',
  Shula: 'शूल',
  Ganda: 'गंड',
  Vriddhi: 'वृद्धि',
  Dhruva: 'ध्रुव',
  Vyaghata: 'व्याघात',
  Harshana: 'हर्षण',
  Vajra: 'वज्र',
  Siddhi: 'सिद्धि',
  Vyatipata: 'व्यतीपात',
  Variyan: 'वरीयान',
  Parigha: 'परिघ',
  Shiva: 'शिव',
  Siddha: 'सिद्ध',
  Sadhya: 'साध्य',
  Shubha: 'शुभ',
  Brahma: 'ब्रह्म',
  Indra: 'इंद्र',
  Vaidhriti: 'वैधृति',
  Kimstughna: 'किंस्तुघ्न',
  Shakuni: 'शकुनि',
  Chatushpada: 'चतुष्पाद',
  Naga: 'नाग',
  Bava: 'बव',
  Balava: 'बालव',
  Kaulava: 'कौलव',
  Taitila: 'तैतिल',
  Gara: 'गर',
  Vanija: 'वणिज',
  Vishti: 'विष्टि',
  Ugadi: 'युगादि',
  'Ram Navami': 'राम नवमी',
  Holi: 'होली',
  'Akshaya Tritiya': 'अक्षय तृतीया',
  'Guru Purnima': 'गुरु पूर्णिमा',
  'Raksha Bandhan': 'रक्षा बंधन',
  'Ganesh Chaturthi': 'गणेश चतुर्थी',
  Janmashtami: 'जन्माष्टमी',
  Navratri: 'नवरात्रि',
  Dussehra: 'दशहरा',
  'Holika Dahan': 'होलिका दहन',
  'Maha Shivaratri': 'महाशिवरात्रि',
  Diwali: 'दिवाली',
  'Makar Sankranti': 'मकर संक्रांति',
  January: 'जनवरी',
  February: 'फ़रवरी',
  March: 'मार्च',
  April: 'अप्रैल',
  May: 'मई',
  June: 'जून',
  July: 'जुलाई',
  August: 'अगस्त',
  September: 'सितंबर',
  October: 'अक्टूबर',
  November: 'नवंबर',
  December: 'दिसंबर',
  Custom: 'अपना'
};

export function say(key: string): string {
  const pair = UI[key];
  if (!pair) return key;
  return language() === 'hi' ? pair[1] : pair[0];
}

const MONTHS: Record<string, string> = {
  Chaitra: 'चैत्र',
  Vaishakha: 'वैशाख',
  Jyeshtha: 'ज्येष्ठ',
  Ashadha: 'आषाढ़',
  Shravana: 'श्रावण',
  Bhadrapada: 'भाद्रपद',
  Ashwin: 'अश्विन',
  Kartik: 'कार्तिक',
  Margashirsha: 'मार्गशीर्ष',
  Pausha: 'पौष',
  Magha: 'माघ',
  Phalguna: 'फाल्गुन'
};

export function termMonth(name: string): string {
  if (language() !== 'hi' || !name) return name;
  if (name.startsWith('Adhik ')) return `अधिक ${termMonth(name.slice(6))}`;
  if (name.includes(' · ')) return name.split(' · ').map((part) => MONTHS[part] ?? part).join(' · ');
  return MONTHS[name] ?? name;
}

export function term(name: string): string {
  if (language() !== 'hi' || !name) return name;
  if (NAMES[name]) return NAMES[name];
  if (name.startsWith('Adhik ')) return `अधिक ${term(name.slice(6))}`;
  if (name.startsWith('Shu ')) return `शु ${name.slice(4)}`;
  if (name.startsWith('Kri ')) return `कृ ${name.slice(4)}`;
  if (name.includes(' · ')) return name.split(' · ').map((part) => NAMES[part] ?? part).join(' · ');
  return name;
}

export function points(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
