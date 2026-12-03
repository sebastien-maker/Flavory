// Nicknames on the advent ranking. Shared by the page (a ready-made funny name, a quick check before sending) and
// the function (the real check). A name that slips through can be hidden on the admin page /advent/beheer/.

const ADJECTIVES = [
  'Snelle',
  'Dorstige',
  'Blinde',
  'Bruisende',
  'Rappe',
  'Gulzige',
  'Stille',
  'Wilde',
  'Koele',
  'Slimme',
  'Fruitige',
  'Volle',
  'Droge',
  'Fijne',
  'Vrolijke',
  'Pittige',
];
const NOUNS = [
  'Sommelier',
  'Proever',
  'Kurk',
  'Kurkentrekker',
  'Neus',
  'Smaakpapil',
  'Wijnrank',
  'Bubbel',
  'Kelder',
  'Karaf',
  'Druif',
  'Wijnmaker',
  'Kenner',
  'Fles',
  'Wijnglas',
  'Kaasplank',
];

/** A funny name such as "Snelle Sommelier 17", so nobody has to type to get on the ranking. */
export function suggestName(random: () => number = Math.random): string {
  const pick = (list: string[]) => list[Math.floor(random() * list.length)] ?? list[0] ?? '';
  return `${pick(ADJECTIVES)} ${pick(NOUNS)} ${10 + Math.floor(random() * 90)}`;
}

// Words that never go on the ranking, compared without spaces, accents or look-alike digits ("k4nk3r").
const BLOCKED = [
  'kanker',
  'tering',
  'tyfus',
  'klootzak',
  'kloot',
  'kut',
  'lul',
  'hoer',
  'slet',
  'neuk',
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'dick',
  'pussy',
  'porn',
  'porno',
  'nazi',
  'hitler',
  'neger',
  'nigger',
  'nigga',
  'flikker',
  'mongool',
  'debiel',
  'kech',
  'pedo',
  'sex',
  'seks',
  'penis',
  'vagina',
  'tieten',
  'poep',
  'zak',
  'eikel',
  'idioot',
  'sukkel',
];
// Names that would look official.
const RESERVED = ['flavory', 'admin', 'beheer', 'moderator', 'teamflavory', 'winnaar'];

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/[^a-z]/g, '');

// These only count as a whole word: "Zak" is out, but "Kerstzakje", "Essex" and "Dickens" are fine.
const WHOLE_WORD = new Set(['zak', 'sex', 'dick', 'lul', 'kech']);

export type NameCheck = { ok: true; name: string } | { ok: false; reason: string };

/** The cleaned name, or why it cannot go on the ranking (a sentence for the player). */
export function checkName(input: unknown): NameCheck {
  if (typeof input !== 'string') return { ok: false, reason: 'Kies een naam.' };
  const name = input.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return { ok: false, reason: 'Je naam is te kort.' };
  if (name.length > 24) return { ok: false, reason: 'Hoogstens 24 tekens.' };
  if (!/^[\p{L}\p{N} .'’!&_]+$/u.test(name)) return { ok: false, reason: 'Gebruik letters, cijfers en spaties.' };
  if (/(https?|www\.|\.com|\.be|\.nl)/i.test(name)) return { ok: false, reason: 'Geen links in je naam.' };
  const flat = normalize(name);
  const words = name
    .split(/[\s.'’!&_]+/)
    .map(normalize)
    .filter(Boolean);
  const bad =
    BLOCKED.some((word) => (WHOLE_WORD.has(word) ? words.includes(word) : flat.includes(word))) ||
    RESERVED.some((word) => flat.includes(word));
  if (bad) return { ok: false, reason: 'Kies een andere naam.' };
  return { ok: true, name };
}
