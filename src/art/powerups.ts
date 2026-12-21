/**
 * Power-ups dropped by racists: the moka pot (area bomb), and the peperoncino and garlic
 * (for a few seconds Luigi throws them instead of pizzas, much faster).
 * Text grids like the props; the chili and garlic are also used as the projectiles.
 */

export const POWERUP_PALETTE: Record<string, string> = {
  K: '#1b1b1f',
  q: '#c9ced6', // moka aluminium
  m: '#8a8f99',
  W: '#ffffff',
  h: '#2b2b30', // bakelite handle / knob
  R: '#e63946', // chili
  r: '#ff8fa3',
  d: '#a4161a',
  g: '#2d6a4f', // stem
  G: '#52b788',
  P: '#f8f4ea', // garlic
  p: '#d9cfc0',
  b: '#b08968', // garlic roots
};

/** Generic stovetop coffee pot: octagonal, pinched waist, black knob and handle. */
export const MOKA = [
  '.....KK.....',
  '....KhhK....',
  '..KKKKKKKK..',
  '.KmWqqqqmKKK',
  'KmWqqqqqqmKh',
  '.KmWqqqqmK.h',
  '..KmWqqmK.Kh',
  '...KKKKKKKK.',
  '..KmWqqmK...',
  '.KmWqqqqmK..',
  'KmWqqqqqqmK.',
  'KmWqqqqqqmK.',
  'KmmmmmmmmmK.',
  '.KKKKKKKKK..',
];

export const CHILI = [
  '.........KK',
  '........KgK',
  '...KKKKKGK.',
  '..KRrrRRRRK',
  '.KRRRRRRdK.',
  'KRRdKKKKK..',
  'KdK........',
  '.K.........',
];

export const GARLIC = [
  '....K....',
  '...KgK...',
  '...KPK...',
  '..KPPPK..',
  '.KPpPpPK.',
  'KPPpPpPPK',
  'KPPpPpPPK',
  'KPPpPpPPK',
  '.KPpPpPK.',
  '..KbbbK..',
  '...KKK...',
];
