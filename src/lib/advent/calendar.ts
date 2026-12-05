// The Flavory advent calendar: one door a day, from 4 to 24 December 2026, Brussels time. Shared by the page
// /advent/ and the function netlify/functions/advent.mts. The questions and answers are NOT here: they live in
// questions.server.ts, which only the function reads, so nobody finds them in the page source.

export const ADVENT = {
  firstDoor: 4,
  lastDoor: 24,
  year: 2026,
  month: 12,
  /**
   * The first day the calendar is live on flavory.wine. Doors before it can be played from that day on, and a right
   * answer to them on the launch day counts for the weekly prize (src/lib/advent/reglement.md, article 5).
   */
  launch: '2026-12-05',
  /** After this moment nothing can be played any more; the final ranking stands. */
  end: '2026-12-25T00:00:00+01:00',
  /** The countdown before a question appears, in milliseconds. */
  countdownMs: 3000,
  /** How many names a ranking shows. */
  listSize: 50,
} as const;

export const DOORS: number[] = Array.from(
  { length: ADVENT.lastDoor - ADVENT.firstDoor + 1 },
  (_, i) => ADVENT.firstDoor + i,
);

export const isDoor = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= ADVENT.firstDoor && (value as number) <= ADVENT.lastDoor;

/** The calendar date of a moment in Brussels, as "2026-12-05". */
export function brusselsDate(at: Date | number = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(at);
}

/** The date of a door, as "2026-12-05". */
export const doorDate = (door: number) =>
  `${ADVENT.year}-${String(ADVENT.month).padStart(2, '0')}-${String(door).padStart(2, '0')}`;

/** The day whose right answers count for the weekly prize: the door's own day, or the launch day if that is later. */
export const prizeDate = (door: number) => (doorDate(door) < ADVENT.launch ? ADVENT.launch : doorDate(door));

/**
 * The weekly prizes: one box per week (src/lib/advent/reglement.md, article 5). Every door answered right on its
 * prize day is one lot for the box of its week. The draw is the day after the week's last door.
 */
export const WEEKS = [
  { week: 1, first: 4, last: 10 },
  { week: 2, first: 11, last: 17 },
  { week: 3, first: 18, last: 24 },
] as const;
export type Week = (typeof WEEKS)[number];

/** The week a door belongs to. */
export const weekOf = (door: number): Week => WEEKS.find((w) => door >= w.first && door <= w.last) ?? WEEKS[0];

/** The day a week's box is drawn, as "2026-12-11": the day after its last door. */
export const drawDate = (week: Week) => doorDate(week.last + 1);

/**
 * The door of a calendar day: a number from 4 to 24, 0 before the calendar starts, 25 after it ends.
 * `date` is a Brussels date such as "2026-12-05".
 */
export function doorOfDate(date: string): number {
  const first = doorDate(ADVENT.firstDoor);
  const last = doorDate(ADVENT.lastDoor);
  if (date < first) return 0;
  if (date > last) return ADVENT.lastDoor + 1;
  return Number(date.slice(8, 10));
}

/** Tenths of a second, the Flemish way: 4321 ms becomes "4,3 s". */
export const formatTime = (ms: number) => `${(Math.floor(ms / 100) / 10).toFixed(1).replace('.', ',')} s`;

/** A player's own ID: random, made on the device, 26 characters. Never an e-mail address or a name. */
export const PLAYER_ID = /^[a-z2-7]{26}$/;
