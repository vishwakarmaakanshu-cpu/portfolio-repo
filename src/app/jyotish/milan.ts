export type MoonSide = {
  rashiIndex: number;
  longitude: number;
  nakshatra: string;
};

export type KootaRow = {
  id: string;
  points: number;
  max: number;
};

export type MatchReport = {
  rows: KootaRow[];
  total: number;
  band: 'low' | 'average' | 'good';
  nadiDosha: boolean;
  bhakootDosha: boolean;
};

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

const LORDS = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'];

const FRIENDS: Record<string, string[]> = {
  Su: ['Mo', 'Ma', 'Ju'],
  Mo: ['Su', 'Me'],
  Ma: ['Su', 'Mo', 'Ju'],
  Me: ['Su', 'Ve'],
  Ju: ['Su', 'Mo', 'Ma'],
  Ve: ['Me', 'Sa'],
  Sa: ['Me', 'Ve']
};

const ENEMIES: Record<string, string[]> = {
  Su: ['Ve', 'Sa'],
  Mo: [],
  Ma: ['Me'],
  Me: ['Mo'],
  Ju: ['Me', 'Ve'],
  Ve: ['Su', 'Mo'],
  Sa: ['Su', 'Mo', 'Ma']
};

const GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];

const YONI = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];

const YONI_SCORE = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4]
];

const VASHYA_SCORE = [
  [2, 0.5, 1, 0, 1],
  [0.5, 2, 0, 0, 1],
  [1, 0, 2, 0, 1],
  [0, 0, 0, 2, 0],
  [1, 1, 1, 0, 2]
];

const MAITRI: Record<string, number> = { FF: 5, FN: 4, NN: 3, EF: 1, EN: 0.5, EE: 0 };

const GANA_SCORE = [
  [6, 6, 0],
  [5, 6, 0],
  [1, 0, 6]
];

function nakshatraIndex(name: string): number {
  const index = NAKSHATRAS.indexOf(name);
  return index < 0 ? 0 : index;
}

function varnaRank(sign: number): number {
  if (sign === 3 || sign === 7 || sign === 11) return 4;
  if (sign === 0 || sign === 4 || sign === 8) return 3;
  if (sign === 1 || sign === 5 || sign === 9) return 2;
  return 1;
}

function vashya(sign: number, within: number): number {
  if (sign === 4) return 3;
  if (sign === 7) return 4;
  if (sign === 3 || sign === 11) return 2;
  if (sign === 9) return within < 15 ? 0 : 2;
  if (sign === 8) return within < 15 ? 1 : 0;
  if (sign === 0 || sign === 1) return 0;
  return 1;
}

function relation(from: string, to: string): 'F' | 'N' | 'E' {
  if (FRIENDS[from]?.includes(to)) return 'F';
  if (ENEMIES[from]?.includes(to)) return 'E';
  return 'N';
}

function nadiOf(index: number): number {
  const forward = [0, 1, 2, 2, 1, 0, 0, 1, 2];
  const reverse = [2, 1, 0, 0, 1, 2, 2, 1, 0];
  const row = Math.floor(index / 9) % 2 === 0 ? forward : reverse;
  return row[index % 9];
}

function bandOf(total: number): MatchReport['band'] {
  if (total < 18) return 'low';
  if (total <= 24) return 'average';
  return 'good';
}

export function matchMoons(male: MoonSide, female: MoonSide): MatchReport {
  const boyNak = nakshatraIndex(male.nakshatra);
  const girlNak = nakshatraIndex(female.nakshatra);
  const boySign = male.rashiIndex;
  const girlSign = female.rashiIndex;
  const boyWithin = ((male.longitude % 30) + 30) % 30;
  const girlWithin = ((female.longitude % 30) + 30) % 30;

  const varna = varnaRank(boySign) >= varnaRank(girlSign) ? 1 : 0;
  const vashyaPoints = VASHYA_SCORE[vashya(boySign, boyWithin)][vashya(girlSign, girlWithin)];
  const tara = [0, 2, 4, 6].includes(((boyNak - girlNak + 27) % 27) % 9) ? 0 : 3;
  const yoni = YONI_SCORE[YONI[boyNak]][YONI[girlNak]];
  const boyLord = LORDS[boySign];
  const girlLord = LORDS[girlSign];
  const link = [relation(boyLord, girlLord), relation(girlLord, boyLord)].sort().join('');
  const maitri = boyLord === girlLord ? 5 : (MAITRI[link] ?? 0);
  const gana = GANA_SCORE[GANA[boyNak]][GANA[girlNak]];

  const apart = (boySign - girlSign + 12) % 12;
  const bhakootRaw = [1, 4, 5, 7, 8, 11].includes(apart);
  const sameLord = boyLord === girlLord;
  const mutualFriends = relation(boyLord, girlLord) === 'F' && relation(girlLord, boyLord) === 'F';
  const bhakootDosha = bhakootRaw && !sameLord && !mutualFriends;
  const bhakoot = bhakootDosha ? 0 : 7;

  const sameNadi = nadiOf(boyNak) === nadiOf(girlNak);
  const nadiDosha = sameNadi && boySign !== girlSign;
  const nadi = nadiDosha ? 0 : 8;

  const rows: KootaRow[] = [
    { id: 'varna', points: varna, max: 1 },
    { id: 'vashya', points: vashyaPoints, max: 2 },
    { id: 'tara', points: tara, max: 3 },
    { id: 'yoni', points: yoni, max: 4 },
    { id: 'maitri', points: maitri, max: 5 },
    { id: 'gana', points: gana, max: 6 },
    { id: 'bhakoot', points: bhakoot, max: 7 },
    { id: 'nadi', points: nadi, max: 8 }
  ];
  const total = rows.reduce((sum, row) => sum + row.points, 0);
  return { rows, total, band: bandOf(total), nadiDosha, bhakootDosha };
}
