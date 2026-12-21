/**
 * Props shared by every city: scooters, the auto blu and café tables (text grids + palette).
 * Pure data / pixel buffers (no Phaser) so they can be previewed outside the game.
 */

import { recolorGrid } from './pixels.ts';

// ---------------- Grid props (use PALETTE from sprites.ts + these extra colours) ----------------

export const PROP_PALETTE: Record<string, string> = {
  K: '#1b1b1f',
  A: '#8fd3c1', // mint scooter
  a: '#5fa897',
  F: '#d64545', // red scooter
  f: '#9e2b2b',
  U: '#6cb6e8', // sky blue scooter
  u: '#3f86b8',
  Y: '#f4cf3c', // yellow scooter
  y: '#c29a1c',
  O: '#f08a3c', // orange scooter
  o: '#b85e1f',
  E: '#efe3c4', // cream scooter
  e: '#bfae86',
  b: '#5a3a22', // seat leather / wood
  Q: '#55555f', // tyres
  q: '#c9ced6', // chrome
  c: '#fff3b0', // headlight
  R: '#d62828', // parasol stripes
  W: '#f6f3ea',
  w: '#c9c2b1',
  N: '#1f3566', // auto blu body
  n: '#142347',
  h: '#3d5c9e',
  D: '#17233f', // darker auto blu
  d: '#0e1630',
  H: '#2c4372',
  g: '#8fb8d0', // car glass
  G: '#e0f1fa',
  L: '#4cc9ff', // blue roof light
  l: '#1e88c7',
  t: '#e9e4d8', // table top
  m: '#8a8f99', // metal legs
};

/** Scooter, side view facing right. Body colour letters: A/a (swap to F/f for the red one). */
export const SCOOTER = [
  '................KKKKKKK.',
  '................KqqKqqK.',
  '................KKKAKKK.',
  '..................KAAcK.',
  '...KKKKKKKKK.....KAAAK..',
  '..KbbbbbbbbbK....KAAAK..',
  '..KKKKKKKKKKK....KAAAK..',
  '..KAAAAAAAAAAK...KAAAK..',
  '.KAAAAAAAAAAAAK..KAAAK..',
  '.KAAAAAAAAAAAAAKKKAAAK..',
  '.KAAAAAAAAAAAAAqqqAAAK..',
  '.KaaaaaaaaaaaaKKKKaaaK..',
  '..KKKaaaaaKKK....KKKK...',
  '...KQQQQK........KQQQK..',
  '...KQqqQK........KQqQK..',
  '....KKKK..........KKK...',
];

/** Café table under a striped parasol, with two chairs. */
export const CAFE_TABLE = [
  '.......KKKKKK.......',
  '.....KKRWRWRWKK.....',
  '...KKRWRWRWRWRWKK...',
  '..KRWRWRWRWRWRWRWK..',
  '..KKKKKKKKKKKKKKKK..',
  '.........KK.........',
  '.........KK.........',
  '.KK......KK......KK.',
  '.KbK..KKKKKKKK..KbK.',
  '.KbK.KttttttttK.KbK.',
  '.KbK..KKKKKKKK..KbK.',
  '.KbKKK...KK...KKKbK.',
  '.KbbbK...KK...KbbbK.',
  '.KKKKK...mm...KKKKK.',
  '.K..K...KmmK...K..K.',
  '.K..K..KKKKKK..K..K.',
];

/**
 * "Auto blu": the dark-blue official car of the privileged (generic sedan, no brand),
 * side view facing right, with a blue light on the roof.
 */
export const AUTO_BLU = [
  '.....................KKKK...................',
  '....................KlLLLK..................',
  '................KKKKKLLLlKKKKK..............',
  '...............KNNNNNNNNNNNNNNK.............',
  '..............KNgGgggggNgGggggNK............',
  '.............KNgGggggggNGggggggNK...........',
  '............KNgggggggggNggggggggNK..........',
  '....KKKKKKKKNNgggggggggNggggggggNNKKKKKKK...',
  '..KKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNK..',
  '.KNhhhhhhhhhhhhhhhhhhhhnhhhhhhhhhhhhhhhhhNK.',
  'KRNNNNNNNNNNNNNNNNqNNNNnNNNNqNNNNNNNNNNNNNcK',
  'KRNNNNNNNNNNNNNNNNNNNNNnNNNNNNNNNNNNNNNNNNcK',
  'KNNNNNnnQQQnnNNNNNNNNNNnNNNNNNNnnQQQnnNNNNNK',
  'KqqqqqnQQQQQnnnnnnnnnnnnnnnnnnnnQQQQQnqqqqqK',
  '.KnnnnQQqqqQQnnnnnnnnnnnnnnnnnnQQqqqQQnnnnK.',
  '..KKKKQQqqqQQKKKKKKKKKKKKKKKKKKQQqqqQQKKKK..',
  '.....KQQqqqQQK................KQQqqqQQK.....',
  '......KQQQQQK..................KQQQQQK......',
  '.......KQQQK....................KQQQK.......',
  '........KKK......................KKK........',
];

/** Auto blu shades: navy and a darker midnight blue. */
export const CAR_COLOURS: Record<string, Record<string, string>> = {
  navy: {},
  midnight: { N: 'D', n: 'd', h: 'H' },
};

/** Parked car (glass windows) or the one Luigi drives (driver's windows see-through). */
export const carGrid = (colour: string, riding = false): string[] =>
  recolorGrid(AUTO_BLU, { ...CAR_COLOURS[colour], ...(riding ? { g: '.', G: '.' } : {}) });

/** Scooter colour variants: name → [body, body shade] palette letters. */
export const SCOOTER_COLOURS: Record<string, [string, string]> = {
  mint: ['A', 'a'],
  red: ['F', 'f'],
  sky: ['U', 'u'],
  yellow: ['Y', 'y'],
  orange: ['O', 'o'],
  cream: ['E', 'e'],
};

export const scooterGrid = (colour: string): string[] => {
  const [body, shade] = SCOOTER_COLOURS[colour];
  return recolorGrid(SCOOTER, { A: body, a: shade });
};
