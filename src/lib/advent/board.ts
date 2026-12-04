// The look of the calendar board on /advent/: a cardboard calendar like the chocolate ones from the shop, with the
// numbers scattered over a grid of 5 columns and 6 rows. Every door has a shape (drawn in SVG, with a perforated
// edge), a spot and a small tilt, so the board looks printed and die-cut rather than built. Only the page
// src/pages/advent/index.astro reads this; the script src/lib/advent/play.ts finds the doors by data-cell.

export type Shape = 'cookie' | 'round' | 'star' | 'circle' | 'bottle' | 'wide';

export type Spot = {
  door: number;
  row: number;
  col: number;
  rows?: number;
  cols?: number;
  shape: Shape;
  /** Degrees. A die-cut door is never perfectly straight. */
  tilt: number;
  big?: boolean;
};

/** Each shape: its viewBox and its outline. The same outline is the door, its perforation and the hole behind it. */
export const SHAPES: Record<Shape, { box: string; d: string }> = {
  // A square with four round lobes, like a biscuit.
  cookie: {
    box: '0 0 100 100',
    d: 'M38.97 8H61.03A22 22 0 1 1 92 38.97V61.03A22 22 0 1 1 61.03 92H38.97A22 22 0 1 1 8 61.03V38.97A22 22 0 1 1 38.97 8Z',
  },
  round: { box: '0 0 100 100', d: 'M17 5H83Q95 5 95 17V83Q95 95 83 95H17Q5 95 5 83V17Q5 5 17 5Z' },
  circle: { box: '0 0 100 100', d: 'M50 4A46 46 0 1 1 50 96A46 46 0 1 1 50 4Z' },
  star: {
    box: '0 0 100 100',
    d: 'M50 6L68.81 28.11L95.65 39.17L80.44 63.89L78.21 92.83L50 86L21.79 92.83L19.56 63.89L4.35 39.17L31.19 28.11Z',
  },
  bottle: {
    box: '0 0 50 100',
    d: 'M19 2Q19 0 21 0H29Q31 0 31 2V24Q31 32 40 38Q47 43 47 52V93Q47 100 40 100H10Q3 100 3 93V52Q3 43 10 38Q19 32 19 24Z',
  },
  wide: { box: '0 0 200 100', d: 'M16 6H184Q194 6 194 16V84Q194 94 184 94H16Q6 94 6 84V16Q6 6 16 6Z' },
};

/** Where every door sits. Sorted by number, so keyboards and screen readers go 4, 5, 6 ... while the eye searches. */
export const BOARD: Spot[] = (
  [
    { door: 4, row: 1, col: 4, shape: 'round', tilt: 1 },
    { door: 5, row: 3, col: 2, shape: 'round', tilt: -1.5 },
    { door: 6, row: 5, col: 2, shape: 'star', tilt: 1.5 },
    { door: 7, row: 1, col: 1, shape: 'cookie', tilt: -2 },
    { door: 8, row: 6, col: 3, shape: 'round', tilt: 1 },
    { door: 9, row: 4, col: 3, shape: 'round', tilt: 2 },
    { door: 10, row: 3, col: 1, shape: 'cookie', tilt: 1 },
    { door: 11, row: 5, col: 5, shape: 'round', tilt: -1 },
    { door: 12, row: 1, col: 3, rows: 2, shape: 'bottle', tilt: 0 },
    { door: 13, row: 4, col: 5, shape: 'star', tilt: -2 },
    { door: 14, row: 6, col: 1, shape: 'round', tilt: 1.5 },
    { door: 15, row: 1, col: 5, shape: 'cookie', tilt: -1 },
    { door: 16, row: 4, col: 1, cols: 2, shape: 'wide', tilt: 1 },
    { door: 17, row: 6, col: 5, shape: 'cookie', tilt: 2 },
    { door: 18, row: 5, col: 1, shape: 'cookie', tilt: -1 },
    { door: 19, row: 1, col: 2, shape: 'circle', tilt: 1.5 },
    { door: 20, row: 4, col: 4, rows: 2, shape: 'bottle', tilt: 0 },
    { door: 21, row: 2, col: 1, shape: 'star', tilt: 2 },
    { door: 22, row: 3, col: 3, shape: 'circle', tilt: -1 },
    { door: 23, row: 6, col: 2, shape: 'circle', tilt: -2 },
    { door: 24, row: 2, col: 4, rows: 2, cols: 2, shape: 'cookie', tilt: 0, big: true },
  ] satisfies Spot[]
).sort((a, b) => a.door - b.door);

/** The three free spots get a printed ornament, as on a real calendar. */
export const DECOR = [
  { kind: 'star', row: 2, col: 2 },
  { kind: 'glass', row: 5, col: 3 },
  { kind: 'bauble', row: 6, col: 4 },
] as const;

export const gridArea = (s: { row: number; col: number; rows?: number; cols?: number }) =>
  `${s.row} / ${s.col} / span ${s.rows ?? 1} / span ${s.cols ?? 1}`;
