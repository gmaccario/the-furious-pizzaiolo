import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type Canvas, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * MOCKUP (not in the game yet). The Marble Colossus (IT: Il Colosso di Marmo): Washington itself
 * turned into a living monster of monumental architecture, an original character (no person).
 * Its head is the domed Capitol, a face in its drum: two arched windows glowing as eyes, a
 * jagged grin of column teeth; an all-seeing eye in a gold triangle is set in the dome. Its
 * shoulders are the Capitol's wings, a miniature White House is set in its chest like an organ,
 * its arms are twisted columns with stone hands, the right one clutching a crooked obelisk like a
 * club. Cracks all over show toxic green and blood-red light. Black-and-gold geometric trim, gold
 * pyramids, a huge pyramid shadow behind it. No real organisation's emblem (no square and
 * compass), no flags, no seals, no text.
 */

export const COLOSSUS_W = 108;
export const COLOSSUS_H = 118;
const CX = 52;

const M = {
  marble: hex('#cfc8b6'),
  marbleLight: hex('#e6e0d0'),
  marbleShade: hex('#a39c8b'),
  marbleDark: hex('#7a7466'),
  white: hex('#f1eee6'),
  whiteShade: hex('#c9c4b6'),
  charcoal: hex('#2b2a2e'),
  burgundy: hex('#5a1a26'),
  burgundyDark: hex('#3a0f1a'),
  gold: hex('#c9a13f'),
  goldLight: hex('#f0d684'),
  goldDark: hex('#8a6a22'),
  green: hex('#8cff4a'),
  greenDark: hex('#3fae2a'),
  red: hex('#ff3b3b'),
  redDark: hex('#a4161a'),
  eyeWhite: hex('#f6f1dc'),
};

/** Marble lit from the top left. */
function marbleAt(x: number, x0: number, x1: number): RGB {
  const t = (x - x0) / Math.max(1, x1 - x0);
  return t < 0.18 ? M.marbleLight : t > 0.78 ? M.marbleShade : M.marble;
}

/** A glowing crack: a jagged line of light with dark edges. */
function crack(cv: Canvas, x: number, y: number, len: number, seed: number, glow: RGB): void {
  const r = rng(seed);
  let cx = x;
  let cy = y;
  let dir = r() < 0.5 ? -1 : 1;
  for (let i = 0; i < len; i++) {
    if (r() < 0.25) dir = -dir;
    const nx = cx + (r() < 0.4 ? dir : 0);
    const ny = cy + 1;
    if (cv.get(nx, ny)) {
      cv.set(nx + 1, ny, M.marbleDark);
      cv.set(nx, ny, glow);
    }
    cx = nx;
    cy = ny;
  }
}

/** A fluted column segment from (x0, y0) to (x1, y1), `w` wide, with a twist of light and shadow bands. */
function twistedColumn(cv: Canvas, x0: number, y0: number, x1: number, y1: number, w: number, twist: number): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (let k = -w / 2; k <= w / 2; k++) {
      const band = Math.floor(t * 9 + k * 0.5 + twist) % 3;
      const c = band === 0 ? M.marbleLight : band === 1 ? M.marble : M.marbleShade;
      cv.set(x + k, y, c);
    }
  }
}

/** A stone hand: a palm and four blunt fingers. */
function stoneHand(cv: Canvas, cx: number, cy: number, up: boolean): void {
  cv.ellipse(cx, cy, 5, 4, (x) => (x < cx - 2 ? M.marbleLight : x > cx + 2 ? M.marbleShade : M.marble));
  for (let f = 0; f < 4; f++) {
    const fx = cx - 4 + f * 2.6;
    cv.rect(fx, up ? cy - 7 : cy + 3, 2, 4, f % 2 ? M.marbleShade : M.marble);
  }
}

export const PYRAMID_W = 170;
export const PYRAMID_H = 128;

/** The huge pyramid shadow that stands behind it: dark burgundy courses of stone, gold edges, a glow at the apex. */
export function generatePyramidShadow(): Uint8ClampedArray {
  const cv = canvas(PYRAMID_W, PYRAMID_H);
  const cx = PYRAMID_W / 2;
  for (let y = 0; y < PYRAMID_H; y++) {
    const half = (y / (PYRAMID_H - 1)) * (PYRAMID_W / 2 - 1);
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      const edge = x <= cx - half + 1 || x >= cx + half - 1;
      const course = y % 8 === 0 || ((x + Math.floor(y / 8) * 6) % 12 === 0 && y % 8 < 8);
      const c = edge ? M.goldDark : course ? M.burgundy : M.burgundyDark;
      cv.set(x, y, c, edge ? 200 : 150);
    }
  }
  for (let y = 0; y < 6; y++) for (let x = cx - y; x <= cx + y; x++) cv.set(x, y, M.goldLight, 220); // the glowing capstone
  return cv.px;
}

export function generateColossus(mood: BossMood, frame: number): Uint8ClampedArray {
  const cv = canvas(COLOSSUS_W, COLOSSUS_H);
  const { set, rect, ellipse } = cv;
  const flicker = frame ? 1 : 0.85;
  const glowEye = mood === 'hurt' ? M.redDark : mood === 'shout' ? hex('#ff6a4a') : M.red;

  // ---------- Legs: two fluted columns on stepped plinths ----------
  for (const lx of [32, 62]) {
    for (let y = 88; y < 108; y++)
      for (let x = lx; x < lx + 12; x++) set(x, y, (x - lx) % 3 === 0 ? M.marbleShade : marbleAt(x, lx, lx + 11));
    rect(lx - 1, 87, 14, 2, M.marbleLight); // capital
    rect(lx - 3, 107, 18, 4, M.marble); // plinth
    rect(lx - 3, 107, 18, 1, M.marbleLight);
    rect(lx - 5, 111, 22, 4, M.marbleShade);
  }

  // ---------- Left arm: a twisted column hanging down, the stone hand open ----------
  twistedColumn(cv, 18, 62, 8, 92 + frame, 7, 0);
  stoneHand(cv, 8, 96 + frame, false);

  // ---------- The Capitol's wings as shoulders and body ----------
  for (let y = 56; y < 88; y++) for (let x = 14; x < 92; x++) set(x, y, marbleAt(x, 14, 91));
  rect(12, 55, 82, 2, M.marbleLight); // cornice
  rect(12, 57, 82, 1, M.marbleDark);
  for (let x = 16; x < 90; x += 5) {
    if (x > 36 && x < 68) continue; // the White House in the middle
    rect(x, 60, 2, 24, M.marbleLight);
    rect(x + 2, 60, 1, 24, M.marbleDark);
  }
  // Black-and-gold geometric trim: a meander along the waist
  rect(14, 84, 78, 4, M.charcoal);
  for (let x = 14; x < 92; x += 6) {
    rect(x, 84, 4, 1, M.gold);
    rect(x + 3, 85, 1, 2, M.gold);
    rect(x + 1, 86, 3, 1, M.gold);
    rect(x + 1, 87, 5, 1, M.goldDark);
  }
  // Gold pyramids on the shoulders
  for (const px of [20, 84]) for (let k = 0; k < 6; k++) rect(px - k, 49 + k, k * 2 + 1, 1, k < 2 ? M.goldLight : k % 2 ? M.goldDark : M.gold);

  // ---------- The White House set in its chest like an organ ----------
  const hx0 = 38;
  const hx1 = 66;
  rect(hx0, 64, hx1 - hx0, 20, M.white);
  rect(hx1 - 3, 64, 3, 20, M.whiteShade);
  rect(hx0 - 1, 62, hx1 - hx0 + 2, 2, M.whiteShade); // the roofline
  // Its portico: a pediment and four columns
  for (let k = 0; k < 5; k++) rect(CX - 8 + k, 63 - k, 16 - k * 2, 1, M.white);
  for (let x = CX - 6; x <= CX + 6; x += 4) rect(x, 68, 1, 14, M.whiteShade);
  // Windows glowing toxic green, a tiny triangle in each
  for (const wy of [67, 75])
    for (const wx of [40, 44, 58, 62]) {
      rect(wx, wy, 3, 4, mix(M.greenDark, M.green, flicker));
      set(wx + 1, wy + 1, M.goldLight);
    }
  // A door like a hidden entrance, black with a gold frame
  rect(CX - 2, 77, 5, 7, M.charcoal);
  rect(CX - 3, 76, 7, 1, M.gold);
  // It beats: a red glow leaking out round the edges
  for (let y = 64; y < 84; y += 3) {
    set(hx0 - 1, y, M.redDark);
    set(hx1, y + 1, M.redDark);
  }

  // ---------- Right arm: a twisted column raised, clutching the crooked obelisk ----------
  twistedColumn(cv, 88, 62, 98, 48 - frame, 7, 1);
  // The obelisk, crooked, held like a club
  const obTop = 6 - frame;
  for (let y = obTop + 8; y < 104; y++) {
    const t = (y - obTop) / (104 - obTop);
    const bend = Math.sin(t * Math.PI) * 4; // crooked
    const half = 2 + t * 2.4;
    const cx = 101 + bend;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) set(x, y, x < cx - half + 1.5 ? M.marbleLight : x > cx + half - 1.5 ? M.marbleDark : M.marble);
  }
  for (let k = 0; k < 8; k++) rect(101 - k * 0.3, obTop + k, 1 + k * 0.6, 1, k < 3 ? M.goldLight : M.gold); // gilded tip
  stoneHand(cv, 100, 50 - frame, true);
  crack(cv, 103, 72, 12, 5, M.red);

  // ---------- The head: the drum with its face, then the dome ----------
  const dx0 = 30;
  const dx1 = 74;
  for (let y = 30; y < 56; y++) for (let x = dx0; x < dx1; x++) set(x, y, marbleAt(x, dx0, dx1 - 1));
  rect(dx0 - 2, 29, dx1 - dx0 + 4, 2, M.marbleLight);
  for (let x = dx0 + 2; x < dx1 - 1; x += 4) rect(x, 32, 1, 22, M.marbleShade); // drum columns
  // Eyes: two tall arched windows glowing red, a pupil of shadow that follows you
  for (const ex of [40, 62]) {
    const h = mood === 'shout' ? 11 : 9;
    rect(ex - 3, 35, 7, h, M.charcoal);
    ellipse(ex, 35, 3.5, 2.5, M.charcoal);
    rect(ex - 2, 36, 5, h - 2, glowEye);
    ellipse(ex, 36, 2.5, 1.8, glowEye);
    if (mood === 'hurt') {
      line(cv, ex - 2, 37, ex + 2, 41, M.charcoal);
      line(cv, ex + 2, 37, ex - 2, 41, M.charcoal);
    } else {
      rect(ex - (ex < CX ? -1 : 1) - 1, 38, 2, 3, M.burgundyDark); // pupils looking at the middle
      set(ex - 1, 36, hex('#ffd0c0'));
    }
    // Heavy stone brows, angled down to the middle
    for (let k = -4; k <= 4; k++) {
      const inward = ex < CX ? k : -k;
      set(ex + k, 33 + Math.round(inward * 0.35), M.marbleDark);
      set(ex + k, 32 + Math.round(inward * 0.35), M.marbleShade);
    }
  }
  // The grin: a jagged dark mouth full of column teeth
  const open = mood === 'shout' ? 7 : mood === 'hurt' ? 4 : 3 + frame;
  rect(34, 48, 36, open + 2, M.burgundyDark);
  rect(35, 48 + 1, 34, open, M.burgundy);
  for (let x = 35; x < 69; x += 3) {
    rect(x, 48, 2, 2 + (x % 2), M.white); // top teeth: little columns
    if (open > 3) rect(x + 1, 48 + open, 2, 2, M.whiteShade);
  }
  if (mood === 'shout') for (let x = 38; x < 66; x += 5) set(x, 52, M.green); // green glow from its throat

  // The dome: ribbed dirty marble, lit from the left
  const domeBase = 30;
  for (let y = domeBase - 22; y <= domeBase; y++)
    for (let x = CX - 24; x <= CX + 24; x++) {
      if (((x - CX) / 24) ** 2 + ((y - domeBase) / 22) ** 2 > 1) continue;
      let c = marbleAt(x, CX - 24, CX + 24);
      if ((x - CX) % 6 === 0) c = M.marbleShade; // ribs
      set(x, y, c);
    }
  // The all-seeing eye in a gold triangle, set in the front of the dome
  const ty0 = 11;
  const ty1 = 28;
  for (let y = ty0; y <= ty1; y++) {
    const half = ((y - ty0) / (ty1 - ty0)) * 10;
    for (let x = Math.round(CX - half); x <= Math.round(CX + half); x++) {
      const edge = x <= CX - half + 1 || x >= CX + half - 1 || y >= ty1 - 1;
      if (edge) set(x, y, y === ty1 || x > CX ? M.goldDark : M.gold);
      else set(x, y, M.charcoal);
    }
  }
  const eyeY = 22;
  ellipse(CX, eyeY, 5.5, mood === 'shout' ? 3 : 2.4, M.eyeWhite);
  ellipse(CX, eyeY, 2.2, 2.2, mood === 'hurt' ? M.redDark : M.greenDark);
  ellipse(CX, eyeY, 1, mood === 'shout' ? 1.6 : 1, M.charcoal); // a slit pupil when it shouts
  set(CX - 1, eyeY - 1, hex('#ffffff'));
  // Gold rays around the triangle
  for (const [x, y] of [[CX, 8], [CX - 9, 12], [CX + 9, 12], [CX - 14, 20], [CX + 14, 20]] as const) set(x, y, M.goldLight);
  // Lantern and a tiny gold pyramid on top
  rect(CX - 3, 4, 7, 5, M.marble);
  rect(CX - 3, 4, 1, 5, M.marbleLight);
  for (let k = 0; k < 4; k++) rect(CX - k, k, k * 2 + 1, 1, k < 2 ? M.goldLight : M.gold);

  // ---------- Cracks: toxic green and blood red light under the marble ----------
  crack(cv, 34, 12, 14, 1, M.green);
  crack(cv, 70, 14, 12, 2, M.green);
  crack(cv, 24, 58, 18, 3, M.red);
  crack(cv, 80, 60, 16, 4, M.green);
  crack(cv, 66, 90, 14, 6, M.red);
  if (mood === 'hurt') {
    crack(cv, 46, 32, 14, 7, M.red);
    crack(cv, 58, 60, 12, 8, M.red);
  }

  cv.outline(shade(M.charcoal, 0.6));
  return cv.px;
}
