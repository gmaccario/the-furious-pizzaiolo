/**
 * Nonna: Luigi's grandmother, the special attack. Grey bun, round glasses, black dress, white
 * apron, and her weapon of choice: the slipper. Two running frames facing right + the slipper.
 */

export const NONNA_PALETTE: Record<string, string> = {
  K: '#1b1b1f',
  H: '#d4d4d4', // grey hair
  h: '#a8a8a8',
  S: '#f1c27d', // skin
  s: '#d9a066',
  R: '#e8908a', // cheeks
  G: '#9fd3f0', // glasses
  D: '#2b2b30', // black dress
  d: '#45454d',
  A: '#f6f3ea', // apron
  a: '#d6d0c2',
  L: '#5a4a3a', // stockings
  P: '#8a5a3c', // slipper
  p: '#c9a27e',
};

const TOP = [
  '.....KKK......',
  '....KHHHK.....',
  '...KKKKKKK....',
  '..KHHHHHHHK...',
  '..KHHhHHHHHK..',
  '..KHHSSSSSSK..',
  '..KHSKKKSKKKK.',
  '..KHSKGKSKGK..',
  '..KSSKKKSKKK..',
  '..KSSRSSSSRK..',
  '...KSSSKKSK...',
  '....KKSSSKK...',
  '...KDDKKKDDK..',
  '..KDDAAAAADDK.',
  '.KdDDAAAAAADK.',
  '.KSKDAAaAAADK.',
  '..KKDAAAAaADK.',
  '...KDAaAAAADK.',
  '...KDDDDDDDK..',
];

export const NONNA_FRAMES = [
  [...TOP, '...KLLK.KLLK..', '..KLLK...KLLK.', '..KKKK...KKKK.'],
  [...TOP, '....KLLKLLK...', '....KLLKLLK...', '....KKKKKKK...'],
];

export const SLIPPER = [
  '.KKKKKKK.',
  'KPPPPPPPK',
  'KPpPpPpPK',
  'KPPPPPPPK',
  '.KKKKKKK.',
];
