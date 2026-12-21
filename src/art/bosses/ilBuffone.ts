import { canvas, hex, mix, shade } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Il Buffone (the Milan boss): an original grotesque clown head on a fat spotted fish body,
 * his balloons (armour), cream pies (projectiles) and the boxing glove on a spring (ground attack).
 * Pure pixel buffers (no Phaser).
 */

// =====================================================================
// Il Buffone: palettes
// =====================================================================

export const BUFFONE_W = 60;
export const BUFFONE_H = 58;
const HX = 30; // head centre x
/** Red nose = the weak spot (art pixels). */
export const BUFFONE_NOSE = { x: HX, y: 21 };
/** Fin tips the balloon strings are tied to (art pixels). */
export const BUFFONE_STRINGS = [
  { x: 7, y: 35 },
  { x: 44, y: 28 },
];
/** Where the pies come out (the pouting mouth). */
export const BUFFONE_MOUTH = { x: HX, y: 28 };

const CL = {
  face: hex('#fbf7ef'),
  faceShade: hex('#e2dacb'),
  hair: hex('#ff7b1c'),
  hairDark: hex('#c4561a'),
  hat: hex('#7b2cbf'),
  hatLight: hex('#9d4edd'),
  pom: hex('#ffd23f'),
  red: hex('#e01e37'),
  redLight: hex('#ff8fa3'),
  lipDark: hex('#7a0d1f'),
  cheek: hex('#ff6b81'),
  blue: hex('#3a86ff'),
  white: hex('#ffffff'),
  black: hex('#1b1b1f'),
  // Fat char-like fish body: olive back with pale spots, orange belly
  back: hex('#5f7a4a'),
  backDark: hex('#455a36'),
  spot: hex('#efe3b8'),
  spotPink: hex('#ff8fa3'),
  belly: hex('#f08a3c'),
  bellyLight: hex('#ffc27a'),
  fin: hex('#d9603b'),
  finEdge: hex('#fff1d6'),
};

/**
 * Il Buffone: a grotesque clown head on a fat spotted fish body. Smug face: eyes rolled up
 * under heavy lids, raised pinched brows, a big pouting lipstick mouth, chin up.
 * `frame` (0/1) wags the tail.
 */
export function generateBuffone(state: BossMood, frame: number): Uint8ClampedArray {
  const cv = canvas(BUFFONE_W, BUFFONE_H);
  const { rect, set, ellipse } = cv;

  // ---- Tail fin (forked), flapping up/down ----
  const tailCy = frame === 0 ? 40 : 44;
  for (let x = 46; x <= 59; x++) {
    const k = x - 46;
    const cy = 42 + ((tailCy - 42) * k) / 13;
    const half = 1.5 + k * 0.6;
    for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
      if (x > 54 && Math.abs(y - cy) < (x - 54) * 0.9) continue; // fork notch
      set(x, y, Math.abs(y - cy) > half - 1 ? CL.finEdge : (y + x) % 3 ? CL.fin : shade(CL.fin, 0.85));
    }
  }
  // ---- Fat body ----
  ellipse(28, 42, 20, 11, (x, y) => {
    const belly = y > 43 + (x - 28) * 0.05;
    if (belly) return y > 49 ? CL.belly : (x + y) % 9 === 0 ? CL.belly : CL.bellyLight;
    if ((x * 5 + y * 7) % 13 === 0) return (x + y) % 2 ? CL.spot : CL.spotPink; // char spots
    if ((x + y * 2) % 6 === 0) return CL.backDark; // scales
    return CL.back;
  });
  // Dorsal fin (spiky) on the back, behind the collar
  for (let x = 34; x <= 45; x++) {
    const h = 3 + ((x - 34) % 3 === 0 ? 2 : 0) - Math.round((x - 34) / 6);
    for (let y = 32 - h; y < 33; y++) set(x, y, y === 32 - h ? CL.finEdge : CL.fin);
  }
  // Pectoral fins: left one raised (holding the balloon strings), right one hanging
  for (let i = 0; i < 7; i++) rect(13 - i, 41 - i, 3, 2, i > 4 ? CL.finEdge : CL.fin);
  for (let i = 0; i < 6; i++) rect(38 + i, 47 + Math.round(i * 0.6), 2, 3, i > 3 ? CL.finEdge : CL.fin);
  // Little belly fins
  ellipse(22, 53, 3, 2, CL.fin);
  ellipse(32, 53, 3, 2, CL.fin);

  // ---- Ruffled collar where the clown head meets the fish ----
  for (let x = 18; x <= 42; x++) {
    const h = 2 + ((x >> 1) % 2);
    for (let y = 30 - h; y <= 32; y++) set(x, y, (x >> 1) % 2 ? CL.white : CL.pom);
  }

  // ---- Frizzy hair on both sides, tiny cone hat ----
  for (const [hx, hy, r] of [[13, 15, 6.5], [47, 15, 6.5], [16, 8, 4.5], [44, 8, 4.5], [12, 23, 4], [48, 23, 4]] as const) {
    ellipse(hx, hy, r, r, (x, y) => ((x * 3 + y * 5) % 7 === 0 ? CL.hairDark : CL.hair));
  }
  // Big face, chin lifted: wide jaw and heavy jowls sagging over the collar
  ellipse(HX, 17, 13, 12, (x) => (x > HX + 9 ? CL.faceShade : CL.face));
  ellipse(HX, 26, 10, 5, (x) => (x > HX + 7 ? CL.faceShade : CL.face));
  ellipse(HX - 10, 26, 4, 4, (_x, y) => (y > 28 ? CL.faceShade : CL.face));
  ellipse(HX + 10, 26, 4, 4, CL.faceShade);
  rect(HX - 4, 30, 9, 1, CL.faceShade); // double chin
  for (let y = 0; y < 6; y++) {
    const hw = Math.round(y * 0.75);
    for (let x = HX - 2 - hw; x <= HX - 2 + hw; x++) set(x, y, x < HX - 2 ? CL.hatLight : CL.hat);
  }
  ellipse(HX - 2, 0.5, 1.6, 1.2, CL.pom);

  // ---- Eyes ----
  for (const ex of [HX - 6, HX + 6]) {
    ellipse(ex, 16, 4.2, 3.4, CL.white);
    if (state === 'hurt') {
      for (let i = -2; i <= 2; i++) {
        set(ex + i, 16 + i, CL.black); // X eyes
        set(ex + i, 16 - i, CL.black);
      }
    } else if (state === 'shout') {
      rect(ex - 1, 15, 3, 3, CL.black); // bulging, staring
      set(ex - 1, 15, CL.white);
    } else {
      // Rolled up to the sky under heavy half-closed lids: smug and vacant
      rect(ex - 4, 13, 9, 2, CL.faceShade);
      rect(ex - 4, 15, 9, 1, CL.black);
      rect(ex - 1, 16, 3, 1, CL.black);
    }
    const tx = ex + (ex < HX ? -3 : 3); // painted teardrops, on the outer side
    set(tx, 20, CL.blue);
    set(tx, 21, CL.blue);
  }

  // ---- Wild bushy brows: high, thick, pinched upwards in the middle (lowered when angry) ----
  const angry = state === 'shout';
  for (let i = 0; i <= 8; i++) {
    // i = 0 at the outer end, 8 next to the nose bridge
    const y = angry ? 10 + Math.floor(i / 3) : 11 - Math.floor(i / 3);
    for (const dir of [-1, 1]) {
      const x = HX + dir * (11 - i);
      set(x, y, CL.black);
      set(x, y - 1, CL.black);
      if (i % 3 === 1) set(x, y - 2, CL.black); // tufts sticking up
    }
  }

  ellipse(HX - 11, 22, 2.2, 1.6, CL.cheek);
  ellipse(HX + 11, 22, 2.2, 1.6, CL.cheek);
  // A wart on the cheek
  rect(HX + 9, 23, 2, 2, hex('#a8714f'));
  set(HX + 9, 23, hex('#c99273'));
  if (state !== 'idle') {
    for (const [x, y] of [[HX - 14, 5], [HX - 14, 6], [HX + 15, 4], [HX + 15, 5], [HX + 13, 9]]) set(x, y, hex('#9ad1ff')); // sweat
  }

  // ---- Mouth ----
  if (state === 'shout') {
    ellipse(HX, 28, 5.5, 3.5, CL.red); // shouting wide open
    ellipse(HX, 28, 4, 2.4, CL.lipDark);
    rect(HX - 3, 26, 7, 1, CL.white); // gap-toothed
    set(HX, 26, CL.lipDark);
    ellipse(HX + 1, 29.5, 2.2, 1, hex('#ff5c8a')); // tongue
  } else if (state === 'hurt') {
    for (let x = HX - 6; x <= HX + 6; x++) set(x, 28 + Math.round(Math.sin(x)), CL.red); // wobbly
  } else {
    ellipse(HX, 28, 7, 3, CL.red); // big pushed-out pout
    rect(HX - 6, 28, 13, 1, CL.lipDark);
    set(HX - 8, 30, CL.red); // corners turned down
    set(HX + 8, 30, CL.red);
    rect(HX - 3, 26, 2, 1, CL.redLight);
  }

  // ---- Waxed strongman moustache: thick in the middle, curling up into loops ----
  const curl = state === 'hurt' ? 1 : -1; // tips droop when hurt
  for (let i = 0; i <= 10; i++) {
    const y = 25 + (i > 7 ? curl * (i - 7) : 0);
    const thick = i < 4 ? 3 : i < 8 ? 2 : 1;
    for (const dir of [-1, 1]) for (let k = 0; k < thick; k++) set(HX + dir * i, y - k + (thick > 1 ? 1 : 0), CL.black);
  }
  for (const dir of [-1, 1]) {
    set(HX + dir * 11, 25 + curl * 4, CL.black); // loop at the tip
    set(HX + dir * 12, 25 + curl * 4, CL.black);
    set(HX + dir * 12, 25 + curl * 2, CL.black);
  }
  set(HX - 6, 24, hex('#4a4a52')); // wax shine
  set(HX + 6, 24, hex('#4a4a52'));

  // ---- The red nose (the weak spot), big and shiny ----
  ellipse(BUFFONE_NOSE.x, BUFFONE_NOSE.y, 3.8, 3.5, CL.red);
  set(BUFFONE_NOSE.x - 1, BUFFONE_NOSE.y - 2, CL.redLight);
  set(BUFFONE_NOSE.x - 2, BUFFONE_NOSE.y - 1, CL.redLight);
  set(BUFFONE_NOSE.x - 1, BUFFONE_NOSE.y - 1, CL.white);

  cv.outline();
  return cv.px;
}

// ---- Balloons (his armour), cream pies (projectiles), spring + boxing glove (slam) ----

export const BALLOON_W = 9;
export const BALLOON_H = 12;
export const BALLOON_COLOURS = ['#e63946', '#3a86ff', '#ffd23f', '#9b5de5'];

export function generateBalloon(variant: number): Uint8ClampedArray {
  const cv = canvas(BALLOON_W, BALLOON_H);
  const c = hex(BALLOON_COLOURS[variant % BALLOON_COLOURS.length]);
  cv.ellipse(4, 4.5, 3.6, 4.4, (x, y) => (x < 3 && y < 4 ? mix(c, hex('#ffffff'), 0.45) : x > 5 ? shade(c, 0.8) : c));
  cv.set(4, 9, shade(c, 0.7)); // knot
  cv.set(3, 10, shade(c, 0.7));
  cv.set(5, 10, shade(c, 0.7));
  cv.outline();
  cv.set(2, 2, hex('#ffffff')); // shine
  return cv.px;
}

export const PIE = [
  '..KKKKKK..',
  '.KWWWWWWK.',
  'KWWwWWwWWK',
  'KWRWWWWWWK',
  'KbbbbbbbbK',
  '.KBBBBBBK.',
  '..KKKKKK..',
];
export const PIE_PALETTE: Record<string, string> = {
  K: '#1b1b1f',
  W: '#fffaf0',
  w: '#e8dfcf',
  R: '#e01e37', // a cherry on top
  b: '#d9a066',
  B: '#a8b0b8',
};

export const SPRING = ['.KKKK.', 'KqqqqK', 'KqKKqK', 'KqqqqK', '.KKKK.'];
export const GLOVE = [
  '..KKKKKK...',
  '.KRRRRRRK..',
  'KRrRRRRRRK.',
  'KRRRRRRRRRK',
  'KRRRRRRRRRK',
  '.KRRRRRRRK.',
  '..KWWWWWK..',
  '..KKKKKKK..',
];
export const GADGET_PALETTE: Record<string, string> = {
  K: '#1b1b1f',
  q: '#c9ced6',
  R: '#e01e37',
  r: '#ff8fa3',
  W: '#ffffff',
};

