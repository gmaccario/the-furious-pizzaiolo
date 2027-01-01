import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type RGB } from '../pixels.ts';
import { PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Washington (level 6): a grand avenue at dusk in the media city. On the skyline, glass
 * skyscrapers covered in giant screens (all shouting static and red alerts, no words, no
 * logos), a white domed building on its podium in the middle, and a row of stately stone
 * buildings with columns at street level. The avenue is paved in big pale granite slabs laid in
 * a diamond pattern, with red-brick strips along the sides; HOLY MOLY! is inlaid in stone. In
 * the square: the white obelisk, the rally stage with its speaker stacks, a taco truck, TV news
 * vans and cherry trees in blossom. No flags, no seals, no symbols.
 */

export const WASHINGTON_ART: CityArt = {
  pavement: drawAvenue,
  skyline: drawWashingtonSkyline,
  inlay: 'HOLY MOLY!',
  manholes: [
    [64, 120],
    [420, 236],
  ],
};

const W = {
  skyTop: hex('#2b2d5c'),
  skyMid: hex('#7a4f8f'),
  skyLow: hex('#f29e6d'),
  star: hex('#e8e6ff'),
  glass: ['#35507a', '#2e4468', '#405e8c', '#283a5a'].map(hex),
  glassLight: hex('#6f93c4'),
  windowLit: hex('#ffe3a3'),
  screenFrame: hex('#15161c'),
  screens: ['#e63946', '#3a86ff', '#ffbe0b', '#ff006e', '#06d6a0'].map(hex),
  marble: hex('#eeeae0'),
  marbleLight: hex('#fbf9f3'),
  marbleShade: hex('#c9c3b4'),
  marbleDark: hex('#a59f90'),
  stone: ['#d9cfbd', '#cfc3ad', '#e2d9c8'].map(hex),
  stoneDark: hex('#a89c86'),
  window: hex('#3c3f52'),
  slab: ['#d6d2c8', '#cfcbc0', '#dcd8ce', '#c9c4b9'].map(hex),
  slabJoint: hex('#9d988c'),
  diamond: hex('#b7b1a3'),
  brick: ['#a4483a', '#954034', '#b0513f'].map(hex),
  brickMortar: hex('#6e3a30'),
  tree: hex('#3f6b3a'),
  treeDark: hex('#2c4f2a'),
};

/** Small stable hash → 0..1 (same input, same value). */
function hash(a: number, b: number, c = 0): number {
  const r = rng(a * 73856093 ^ b * 19349663 ^ c * 83492791);
  return r();
}

// ---------------------------------------------------------------- Pavement

/** Pale granite slabs with a diamond pattern down the middle, red-brick strips on both sides. */
function drawAvenue({ set }: PiazzaPainter): void {
  const top = SKYLINE_BOTTOM + 9;
  const BRICK = 46; // width of the brick strips at the sides
  for (let y = top; y < PIAZZA_H; y++) {
    for (let x = 0; x < PIAZZA_W; x++) {
      const yy = y - top;
      if (x < BRICK || x >= PIAZZA_W - BRICK) {
        // Red bricks in a herringbone-ish running bond (6 × 3), dark mortar
        const row = Math.floor(yy / 3);
        const sx = x + (row % 2) * 3;
        const c = yy % 3 === 2 || sx % 6 === 5 ? W.brickMortar : W.brick[Math.floor(hash(Math.floor(sx / 6), row) * W.brick.length)];
        set(x, y, c);
        continue;
      }
      if (x === BRICK || x === PIAZZA_W - BRICK - 1) {
        set(x, y, W.stoneDark); // granite curb between bricks and slabs
        continue;
      }
      // Big granite slabs 32 × 20
      const row = Math.floor(yy / 20);
      const col = Math.floor((x - BRICK) / 32);
      const fx = (x - BRICK) % 32;
      const fy = yy % 20;
      let c = W.slab[Math.floor(hash(col, row, 3) * W.slab.length)];
      if (fx === 0 || fy === 0) c = W.slabJoint;
      else if (fy === 1) c = shade(c, 1.05);
      else if (hash(x, y, 9) < 0.06) c = shade(c, 0.92);
      // A diamond inlaid in each slab of the middle band: darker granite lines
      const mid = Math.abs(x - PIAZZA_W / 2) < 112;
      if (mid && fx > 0 && fy > 0 && Math.abs(Math.abs(fx - 16) / 16 + Math.abs(fy - 10) / 10 - 0.8) < 0.07) c = W.diamond;
      set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- Skyline

function drawWashingtonSkyline(p: PiazzaPainter): void {
  const { set, rect, rand } = p;
  const bottom = SKYLINE_BOTTOM;
  // Dusk sky: deep blue at the top, purple, a warm orange glow at the horizon; a few stars
  for (let y = 0; y < bottom; y++) {
    const t = y / bottom;
    const c = t < 0.55 ? mix(W.skyTop, W.skyMid, t / 0.55) : mix(W.skyMid, W.skyLow, (t - 0.55) / 0.45);
    for (let x = 0; x < PIAZZA_W; x++) set(x, y, c);
  }
  for (let i = 0; i < 26; i++) set(rand() * PIAZZA_W, rand() * 14, W.star);

  // Far towers: glass skyscrapers, some with a giant screen on them
  const towers: [x: number, w: number, top: number][] = [
    [0, 30, 10], [26, 22, 4], [50, 34, 14], [92, 26, 2], [120, 30, 12],
    [300, 28, 6], [330, 36, 0], [368, 24, 12], [394, 34, 3], [430, 26, 9], [456, 24, 15],
  ];
  towers.forEach(([x0, w, top], i) => {
    const glass = W.glass[i % W.glass.length];
    for (let y = top; y < bottom; y++)
      for (let x = x0; x < x0 + w; x++) {
        let c = x === x0 ? W.glassLight : x === x0 + w - 1 ? shade(glass, 0.8) : glass;
        if ((x - x0) % 4 === 2 && (y - top) % 3 === 1) c = hash(x, y, i) < 0.3 ? W.windowLit : shade(glass, 1.15);
        set(x, y, c);
      }
    rect(x0 + Math.floor(w / 2), top - 3, 1, 3, W.screenFrame); // an antenna
    set(x0 + Math.floor(w / 2), top - 4, hex('#ff4d4d'));
    if (i % 2 === 0 || w > 30) drawScreen(p, x0 + 3, top + 5, w - 6, Math.min(18, bottom - top - 24), i);
  });

  // The domed building on its podium, in the middle: wings with columns, a drum, the dome, a lantern
  drawDome(p, PIAZZA_W / 2, bottom);

  // Near row: stately stone buildings with columns and tall windows, cherry trees in front
  const near: [x: number, w: number, h: number][] = [
    [0, 64, 20], [64, 58, 24], [130, 44, 18], [290, 46, 18], [340, 62, 24], [404, 76, 20],
  ];
  near.forEach(([x0, w, h], i) => {
    const stone = W.stone[i % W.stone.length];
    const top = bottom - h;
    rect(x0, top, w, h, stone);
    rect(x0, top, w, 2, shade(stone, 1.08)); // cornice
    rect(x0, top + 2, w, 1, W.stoneDark);
    for (let x = x0 + 3; x < x0 + w - 3; x += 6) {
      rect(x, top + 5, 2, h - 7, shade(stone, 1.06)); // columns
      rect(x + 2, top + 5, 1, h - 7, W.stoneDark);
      rect(x + 3, top + 7, 2, h - 12, W.window); // tall windows between them
    }
  });
  for (const x of [40, 112, 166, 300, 372, 448]) drawSkylineTree(p, x, bottom);
}

/** A giant screen on a tower: a dark frame, glowing static, a red alert bar. No words, no logos. */
function drawScreen({ set, rect }: PiazzaPainter, x0: number, y0: number, w: number, h: number, seed: number): void {
  if (w < 8 || h < 6) return;
  rect(x0 - 1, y0 - 1, w + 2, h + 2, W.screenFrame);
  const base = W.screens[seed % W.screens.length];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const n = hash(x0 + x, y0 + y, seed);
      set(x0 + x, y0 + y, n < 0.35 ? shade(base, 0.6) : n < 0.8 ? base : mix(base, hex('#ffffff'), 0.5));
    }
  // The "alert" bar along the bottom and a big exclamation mark
  rect(x0, y0 + h - 3, w, 3, hex('#e63946'));
  for (let x = x0 + 1; x < x0 + w - 1; x += 3) set(x, y0 + h - 2, hex('#ffe3e3'));
  const cx = x0 + Math.floor(w / 2);
  rect(cx, y0 + 2, 2, Math.max(2, h - 9), hex('#ffffff'));
  rect(cx, y0 + h - 6, 2, 2, hex('#ffffff'));
}

/** The white domed building: a long podium, two wings with columns, the drum, the dome, a lantern. */
function drawDome({ set, rect }: PiazzaPainter, cx: number, bottom: number): void {
  const marble = (x: number) => (x < cx - 2 ? W.marbleLight : x > cx + 30 ? W.marbleShade : W.marble);
  // Wings
  rect(cx - 74, bottom - 18, 148, 18, W.marble);
  rect(cx - 74, bottom - 18, 148, 2, W.marbleLight);
  rect(cx - 74, bottom - 16, 148, 1, W.marbleDark);
  for (let x = cx - 70; x < cx + 72; x += 5) {
    rect(x, bottom - 14, 2, 12, W.marbleLight);
    rect(x + 2, bottom - 14, 1, 12, W.marbleShade);
  }
  rect(cx - 74, bottom - 2, 148, 2, W.marbleShade); // the steps
  // Central portico with a pediment
  for (let y = 0; y < 8; y++) {
    const half = 26 - y * 3;
    rect(cx - half, bottom - 26 + y, half * 2, 1, y === 0 ? W.marbleShade : W.marble);
  }
  // Drum with columns
  rect(cx - 22, bottom - 36, 44, 12, W.marble);
  for (let x = cx - 20; x < cx + 21; x += 4) rect(x, bottom - 35, 1, 10, W.marbleShade);
  rect(cx - 24, bottom - 37, 48, 2, W.marbleLight);
  // The dome: a half ellipse, lit from the left, ribbed
  const domeTop = bottom - 37;
  for (let y = domeTop - 20; y <= domeTop; y++)
    for (let x = cx - 20; x <= cx + 20; x++) {
      if (((x - cx) / 20) ** 2 + ((y - domeTop) / 20) ** 2 > 1) continue;
      let c = marble(x + 18);
      if ((x - cx) % 5 === 0) c = W.marbleShade; // ribs
      if (x > cx + 10) c = shade(c, 0.9);
      set(x, y, c);
    }
  // Lantern and a small spire (no statue, no flag)
  rect(cx - 3, domeTop - 25, 6, 6, W.marble);
  rect(cx - 3, domeTop - 25, 1, 6, W.marbleLight);
  rect(cx - 1, domeTop - 30, 2, 5, W.marbleShade);
  set(cx, domeTop - 31, W.marbleLight);
}

function drawSkylineTree({ set }: PiazzaPainter, cx: number, bottom: number): void {
  const pink = hex('#f7b6cc');
  const pinkDark = hex('#e58aaa');
  for (let y = bottom - 14; y < bottom - 3; y++)
    for (let x = cx - 7; x <= cx + 7; x++) {
      if (((x - cx) / 7) ** 2 + ((y - bottom + 9) / 6) ** 2 > 1) continue;
      set(x, y, hash(x, y, 5) < 0.35 ? pinkDark : pink);
    }
  for (let y = bottom - 4; y < bottom; y++) set(cx, y, hex('#5a3d2b'));
}

// ---------------------------------------------------------------- Props

export const OBELISK_W = 30;
export const OBELISK_H = 132;

/** The white obelisk: a stepped plinth, a tall tapering marble shaft, a pointed tip, red lights. */
export function generateObelisk(): Uint8ClampedArray {
  const cv = canvas(OBELISK_W, OBELISK_H);
  const { set, rect } = cv;
  const cx = OBELISK_W / 2;
  // Plinth: two steps
  rect(0, OBELISK_H - 5, OBELISK_W, 5, W.marbleShade);
  rect(0, OBELISK_H - 5, OBELISK_W, 1, W.marbleLight);
  rect(3, OBELISK_H - 9, OBELISK_W - 6, 4, W.marble);
  rect(3, OBELISK_H - 9, OBELISK_W - 6, 1, W.marbleLight);
  // Shaft: 16 px wide at the foot, 10 at the top
  const shaftTop = 14;
  const shaftBottom = OBELISK_H - 9;
  for (let y = shaftTop; y < shaftBottom; y++) {
    const t = (y - shaftTop) / (shaftBottom - shaftTop);
    const half = 5 + t * 3;
    const lower = y > shaftBottom - 42; // the lower stones are a shade warmer
    for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) {
      let c = x < cx - half + 2 ? W.marbleLight : x >= cx + half - 3 ? W.marbleShade : W.marble;
      if (lower) c = mix(c, hex('#e6dcc6'), 0.5);
      if ((y - shaftTop) % 9 === 0) c = shade(c, 0.95); // the courses of stone
      set(x, y, c);
    }
  }
  // The pointed tip
  for (let y = 4; y < shaftTop; y++) {
    const half = ((y - 4) / (shaftTop - 4)) * 5;
    for (let x = Math.round(cx - half); x < Math.round(cx + half) || x === Math.round(cx - half); x++) set(x, y, x < cx ? W.marbleLight : W.marbleShade);
  }
  // Little red warning lights near the top, and two small windows
  for (const x of [cx - 5, cx + 4]) set(x, shaftTop + 3, hex('#ff3b3b'));
  rect(cx - 3, shaftTop + 6, 2, 2, W.window);
  rect(cx + 1, shaftTop + 6, 2, 2, W.window);
  cv.outline();
  return cv.px;
}

export const STAGE_W = 118;
export const STAGE_H = 60;

/**
 * The rally stage: a platform skirted in dark cloth, steps on the left, a lectern with two
 * microphones, a big screen at the back (static and a red alert bar) and pennants in plain
 * colours. No flags, no slogans, no symbols.
 */
export function generateStage(): Uint8ClampedArray {
  const cv = canvas(STAGE_W, STAGE_H);
  const { set, rect } = cv;
  // The screen at the back, on two truss legs
  const truss = hex('#5b5f6b');
  for (const x of [14, STAGE_W - 17]) {
    rect(x, 4, 3, 38, truss);
    for (let y = 6; y < 40; y += 4) line(cv, x, y, x + 2, y + 3, hex('#8a8f9c'));
  }
  rect(18, 2, STAGE_W - 36, 30, W.screenFrame);
  for (let y = 4; y < 30; y++)
    for (let x = 20; x < STAGE_W - 20; x++) {
      const n = hash(x, y, 77);
      set(x, y, n < 0.3 ? hex('#1f3a66') : n < 0.75 ? hex('#2f5ea8') : hex('#6f9be0'));
    }
  rect(20, 25, STAGE_W - 40, 5, hex('#e63946'));
  for (let x = 22; x < STAGE_W - 22; x += 4) set(x, 27, hex('#ffd9d9'));
  // A giant shouting mouth on the screen (no face: just the mouth)
  const mx = STAGE_W / 2;
  cv.ellipse(mx, 14, 14, 7, hex('#3a0f1f'));
  rect(mx - 11, 9, 22, 2, hex('#fbf7e3'));
  rect(mx - 9, 18, 18, 1, hex('#fbf7e3'));
  // Pennants along the top of the screen
  const pennants = ['#ffbe0b', '#06d6a0', '#ff9f1c', '#8ecae6'].map(hex);
  for (let i = 0; i < 12; i++) {
    const x = 20 + i * 7;
    for (let k = 0; k < 4; k++) rect(x + k, 0 + k, 5 - k * 1.2, 1, pennants[i % pennants.length]);
  }
  // The platform: top deck and the dark cloth skirt
  const deck = hex('#7d5a3c');
  rect(0, 38, STAGE_W, 5, deck);
  rect(0, 38, STAGE_W, 1, shade(deck, 1.25));
  const cloth = hex('#2a2f45');
  rect(0, 43, STAGE_W, STAGE_H - 43, cloth);
  for (let x = 2; x < STAGE_W; x += 6) rect(x, 44, 1, STAGE_H - 45, shade(cloth, 0.75)); // folds
  rect(0, 43, STAGE_W, 1, shade(cloth, 1.4));
  // Steps on the left
  for (let s = 0; s < 3; s++) rect(-2 + s * 3, 48 + s * 4, 10, 4, s % 2 ? shade(deck, 0.9) : deck);
  // The lectern with two microphones
  rect(mx - 7, 28, 14, 12, hex('#3d2b1e'));
  rect(mx - 7, 28, 14, 2, hex('#6b4a33'));
  for (const dx of [-4, 3]) {
    line(cv, mx + dx, 28, mx + dx + (dx < 0 ? -2 : 2), 23, hex('#1b1b1f'));
    rect(mx + dx + (dx < 0 ? -3 : 2), 21, 2, 3, hex('#3a3a40'));
  }
  cv.outline();
  return cv.px;
}

export const RALLY_SPEAKER_W = 20;
export const RALLY_SPEAKER_H = 32;
/** Frames: 0, 1 (pumping: the cones push out), 2 = knocked out (cracked, tilted, smoking). */
export const RALLY_SPEAKER_FRAMES = 3;

/** A rally speaker stack: two black cabinets with big cones, a red power light. */
export function generateRallySpeaker(frame: number): Uint8ClampedArray {
  const cv = canvas(RALLY_SPEAKER_W, RALLY_SPEAKER_H);
  const { set, rect, ellipse } = cv;
  const box = hex('#24242a');
  const edge = hex('#3e3e48');
  const broken = frame === 2;
  for (const [y, r] of [[2, 6], [17, 6]] as const) {
    rect(1, y, RALLY_SPEAKER_W - 2, 14, box);
    rect(1, y, RALLY_SPEAKER_W - 2, 1, edge);
    const push = frame === 1 ? 0.8 : 0;
    ellipse(10, y + 7, r + push, r + push, hex('#4a4a55'));
    ellipse(10, y + 7, r - 2 + push, r - 2 + push, hex('#2e2e36'));
    ellipse(10, y + 7, 1.6, 1.6, broken ? hex('#2e2e36') : hex('#8a8a96'));
    if (broken) {
      // Torn cones: cracks across them
      line(cv, 5, y + 3, 14, y + 11, hex('#15151a'));
      line(cv, 13, y + 2, 7, y + 12, hex('#15151a'));
    }
  }
  rect(3, RALLY_SPEAKER_H - 2, RALLY_SPEAKER_W - 6, 2, hex('#15151a')); // feet
  set(16, 4, broken ? hex('#3a3a3a') : hex('#ff3030')); // power light
  cv.outline();
  return cv.px;
}

export const TACO_TRUCK_W = 70;
export const TACO_TRUCK_H = 44;
export const TACO_TRUCK_FRAMES = 2;

/**
 * Rosa's taco truck: a teal-and-white food truck with an open serving hatch, a striped awning,
 * a string of little chilli lights (blinking with the frame) and a painted taco on the side.
 */
export function generateTacoTruck(frame: number): Uint8ClampedArray {
  const cv = canvas(TACO_TRUCK_W, TACO_TRUCK_H);
  const { set, rect, ellipse } = cv;
  const teal = hex('#2a9d8f');
  const white = hex('#f4f1e8');
  // Body
  rect(2, 10, 56, 26, white);
  rect(2, 28, 56, 8, teal);
  rect(2, 10, 56, 1, hex('#ffffff'));
  // Cab on the right
  rect(56, 16, 12, 20, teal);
  rect(58, 18, 8, 7, hex('#9fd3e6'));
  rect(58, 18, 2, 7, hex('#d8f1fa'));
  // Serving hatch with the cook's warm light and the awning above it
  rect(10, 14, 32, 12, hex('#ffb347'));
  rect(10, 24, 32, 2, hex('#8a5a2b')); // counter
  for (let x = 8; x < 44; x++) {
    const c = Math.floor(x / 3) % 2 ? hex('#e76f51') : hex('#ffd166');
    rect(x, 8, 1, 5, c);
    if (x % 3 === 0) set(x, 13, c);
  }
  // Tacos on the counter
  for (const x of [15, 24, 33]) {
    ellipse(x, 23, 3, 1.6, hex('#f2c14e'));
    rect(x - 2, 22, 4, 1, hex('#6a994e'));
    set(x, 22, hex('#e63946'));
  }
  // A painted taco on the side, below the hatch
  ellipse(48, 21, 5, 3, hex('#f2c14e'));
  rect(44, 19, 8, 1, hex('#6a994e'));
  set(47, 19, hex('#e63946'));
  set(50, 19, hex('#e63946'));
  // Chilli lights along the roof
  for (let i = 0; i < 9; i++) {
    const x = 5 + i * 6;
    const on = (i + frame) % 2 === 0;
    rect(x, 5 + (i % 2), 2, 3, on ? hex('#ff3b30') : hex('#8f1b1b'));
    set(x, 4 + (i % 2), hex('#2f6b2f'));
  }
  line(cv, 2, 5, 58, 5, hex('#3a3a40'));
  // Wheels
  for (const x of [14, 50]) {
    ellipse(x, 37, 5, 5, hex('#1e1e22'));
    ellipse(x, 37, 2, 2, hex('#a0a0a8'));
  }
  cv.outline();
  return cv.px;
}

export const NEWS_VAN_W = 56;
export const NEWS_VAN_H = 40;

/** A TV news van: white, a coloured stripe (no logo), a satellite dish and a mast on the roof. */
export function generateNewsVan(stripe: number): Uint8ClampedArray {
  const cv = canvas(NEWS_VAN_W, NEWS_VAN_H);
  const { set, rect, ellipse } = cv;
  const white = hex('#eceef2');
  const col = [hex('#3a86ff'), hex('#e63946')][stripe % 2];
  rect(2, 14, 50, 20, white);
  rect(2, 14, 50, 1, hex('#ffffff'));
  rect(40, 16, 12, 8, hex('#9fb8d6')); // windscreen
  rect(40, 16, 3, 8, hex('#d2e2f2'));
  rect(2, 26, 50, 3, col);
  rect(4, 18, 30, 5, shade(white, 0.92)); // side panel (blank)
  // Roof: the dish on its stand and the folded mast
  rect(12, 10, 4, 4, hex('#8a8f9c'));
  ellipse(14, 6, 7, 4, hex('#d9dde6'));
  ellipse(14, 6, 5, 2.6, hex('#b9bfcc'));
  line(cv, 14, 6, 20, 2, hex('#6b7080'));
  rect(26, 11, 14, 2, hex('#6b7080'));
  set(39, 10, hex('#ff3b30'));
  for (const x of [12, 44]) {
    ellipse(x, 35, 5, 5, hex('#1e1e22'));
    ellipse(x, 35, 2, 2, hex('#a0a0a8'));
  }
  cv.outline();
  return cv.px;
}

export const CHERRY_W = 40;
export const CHERRY_H = 48;

/** A cherry tree in full blossom: a dark twisting trunk, clouds of pink flowers, petals falling. */
export function generateCherryTree(): Uint8ClampedArray {
  const cv = canvas(CHERRY_W, CHERRY_H);
  const { set, rect } = cv;
  const rand = rng(31);
  const bark = hex('#4a3226');
  rect(18, 24, 4, 24, bark);
  line(cv, 20, 30, 10, 18, bark, 2);
  line(cv, 20, 28, 30, 16, bark, 2);
  const pinks: RGB[] = ['#f7b6cc', '#f4a3bf', '#fbd3e0', '#e58aaa'].map(hex);
  for (const [cx, cy, r] of [[12, 16, 10], [28, 14, 11], [20, 8, 10], [20, 20, 9]] as const)
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r || rand() < 0.08) continue;
        const lit = x + y < cx + cy - 3;
        set(x, y, lit ? pinks[2] : pinks[Math.floor(rand() * 2)]);
        if (rand() < 0.05) set(x, y, pinks[3]);
      }
  // A few petals on the ground
  for (let i = 0; i < 6; i++) set(8 + rand() * 24, 44 + rand() * 3, pinks[2]);
  cv.outline();
  return cv.px;
}
