import { line } from '../fatbike.ts';
import { canvas, hex, mix, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Amsterdam's boss: The Polder Devil / Il Diavolo del Polder (original character, no resemblance
 * to anyone real). A fat red devil with curved horns, a crest of flames for hair (white-hot when
 * he's angry), yellow slit eyes, a crooked grin, an orange scarf, goat legs in wooden clogs and a
 * pointed tail. His leathery wings are his armour (separate pieces, see generateWing); his open,
 * glowing mouth is the weak spot.
 */

export const DEVIL_W = 64;
export const DEVIL_H = 66;
const CX = 32;
/** Mouth (fire comes out of it, and it's the weak spot) and the wing roots (art px). */
export const DEVIL_MOUTH = { x: CX, y: 26 };

const D = {
  red: hex('#d62828'),
  redLight: hex('#ef5350'),
  redDark: hex('#8f1b1b'),
  belly: hex('#e8625a'),
  horn: hex('#efe6d2'),
  hornDark: hex('#b9ab8c'),
  eye: hex('#ffd23f'),
  pupil: hex('#1b1b1f'),
  brow: hex('#2b0d0d'),
  mouth: hex('#3d0a0a'),
  tooth: hex('#f6f1dc'),
  tongue: hex('#ff8fa3'),
  scarf: hex('#f4a261'),
  scarfDark: hex('#c9772e'),
  fur: hex('#6b4a2e'),
  furDark: hex('#4a321f'),
  clog: hex('#f2c14e'),
  clogDark: hex('#c8962a'),
  flame: [hex('#d62828'), hex('#ff6b1a'), hex('#ffb703'), hex('#fff1a8'), hex('#ffffff')],
};

export function generateDevil(mood: BossMood, frame: number): Uint8ClampedArray {
  const cv = canvas(DEVIL_W, DEVIL_H);
  const { set, rect, ellipse } = cv;

  // Tail behind him, curling up on the right, with an arrow tip
  for (let k = 0; k <= 20; k++) {
    const t = k / 20;
    const x = 40 + t * 16;
    const y = 52 - Math.sin(t * Math.PI) * 10 - t * 6 + (frame ? 1 : 0);
    rect(Math.round(x), Math.round(y), 2, 2, D.redDark);
  }
  for (let k = 0; k < 4; k++) rect(55 - k, 34 + k, 1 + k * 2 - k, 1, D.redDark);
  rect(53, 34, 6, 1, D.redDark);
  rect(54, 33, 4, 1, D.redDark);
  rect(55, 32, 2, 1, D.redDark);

  // Goat legs and clogs
  for (const side of [-1, 1]) {
    const lx = CX + side * 7;
    ellipse(lx, 54, 4, 4, D.fur);
    rect(lx - 2 + side, 56, 4, 5, D.furDark);
    // Wooden clog, pointy toe outwards
    rect(lx - 4, 60, 9, 5, D.clog);
    rect(lx - 4, 63, 9, 2, D.clogDark);
    rect(side < 0 ? lx - 6 : lx + 5, 62, 2, 2, D.clog);
  }

  // Pot belly
  ellipse(CX, 41, 15, 13, (x) => (x > CX + 8 ? D.redDark : x < CX - 9 ? D.redLight : D.red));
  ellipse(CX, 44, 9, 8, D.belly);
  set(CX, 46, D.redDark); // navel
  // Little arms with claws
  for (const side of [-1, 1]) {
    line(cv, CX + side * 13, 34, CX + side * 18, 42, D.red, 3);
    for (let c = 0; c < 3; c++) set(CX + side * (17 + c), 45, D.horn);
  }
  // Orange scarf with an end hanging down
  rect(CX - 10, 28, 20, 3, D.scarf);
  rect(CX - 10, 30, 20, 1, D.scarfDark);
  rect(CX + 4, 31, 4, 7, D.scarf);
  rect(CX + 4, 37, 4, 1, D.scarfDark);

  // Head
  ellipse(CX, 19, 12, 10, (x) => (x > CX + 7 ? D.redDark : D.red));
  // Pointy ears
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) rect(CX + side * (11 + k) - (side < 0 ? 1 : 0), 16 - k, 2, 3 - Math.floor(k / 2), D.red);
  }
  // Curved horns
  for (const side of [-1, 1]) {
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const x = CX + side * (7 + t * 7 + Math.sin(t * 2) * 2);
      const y = 11 - t * 10;
      const w = Math.max(1, Math.round(3 - t * 2));
      rect(Math.round(x) - (side < 0 ? w - 1 : 0), Math.round(y), w, 1, t > 0.6 ? D.hornDark : D.horn);
    }
  }

  // Crest of flames for hair: hotter (whiter) when he's angry; flickers between frames
  const angry = mood !== 'idle';
  for (let x = CX - 7; x <= CX + 7; x++) {
    const k = x - (CX - 7);
    const h = 6 + Math.round(Math.abs(Math.sin(k * 1.3 + frame * 1.7)) * 5) - Math.abs(x - CX) / 3;
    for (let y = 0; y < h; y++) {
      const level = Math.min(4, Math.floor((y / h) * 4) + (angry ? 1 : 0));
      set(x, 11 - y, D.flame[level]);
    }
  }

  // Eyes: yellow, slit pupils, heavy angled brows
  for (const side of [-1, 1]) {
    const ex = CX + side * 5;
    if (mood === 'hurt') {
      line(cv, ex - 2, 15, ex + 2, 19, D.pupil, 1); // squeezed X
      line(cv, ex - 2, 19, ex + 2, 15, D.pupil, 1);
      continue;
    }
    ellipse(ex, 17, 2.6, 2, D.eye);
    rect(ex + (side < 0 ? 1 : -1), 16, 1, 3, D.pupil); // sly side-glance
    line(cv, ex - 3 * side, 13, ex + 3 * side, 15, D.brow, 1);
  }

  // Mouth
  const my = DEVIL_MOUTH.y;
  if (mood === 'idle') {
    // Smug crooked grin, a few teeth showing
    for (let x = -6; x <= 6; x++) {
      const y = my + 1 - Math.round((x * x) / 12) - (x > 0 ? 1 : 0); // corners up: a smirk, higher on one side
      set(CX + x, y, D.mouth);
      if (Math.abs(x) < 5) set(CX + x, y - 1, x % 3 === 0 ? D.mouth : D.tooth);
    }
  } else {
    // Wide open: fangs, tongue, the fire inside glowing
    ellipse(CX, my, 6, mood === 'hurt' ? 3 : 4, D.mouth);
    ellipse(CX, my + 1, 3, 2, mix(D.mouth, hex('#ff6b1a'), mood === 'shout' ? 0.7 : 0.2));
    set(CX - 4, my - 3, D.tooth);
    set(CX - 4, my - 2, D.tooth);
    set(CX + 4, my - 3, D.tooth);
    set(CX + 4, my - 2, D.tooth);
    rect(CX - 1, my + 2, 3, 1, D.tongue);
  }
  // Pointed goatee
  rect(CX - 2, 29, 5, 1, D.brow);
  rect(CX - 1, 30, 3, 2, D.brow);
  set(CX, 32, D.brow);

  cv.outline();
  return cv.px;
}

// ---------- Wings (armour) ----------

export const WING_W = 30;
export const WING_H = 26;
/** Three pieces per side: top (by the shoulder), middle, tip. Drawn for the LEFT wing. */
export const WING_PIECES = 3;

/** One leathery segment of his left wing: a bone spar on top, red membrane, scalloped edge. */
export function generateWing(piece: number): Uint8ClampedArray {
  const cv = canvas(WING_W, WING_H);
  // Tapered: shallow at the outer tip (x = 0), deep by his body, the edge scalloped between the fingers
  const membrane = (x: number, y: number): RGB | null => {
    const t = x / (WING_W - 1);
    const top = 4 + Math.round((1 - t) * piece);
    const bottom = 7 + t * (16 - piece * 2) - Math.abs(Math.sin(((x + 2) / 8) * Math.PI)) * 4;
    if (y < top || y > bottom) return null;
    return (x * 2 + y) % 9 === 0 ? hex('#b5121b') : y > bottom - 1.5 ? hex('#6a040f') : hex('#9d0208');
  };
  for (let y = 0; y < WING_H; y++)
    for (let x = 0; x < WING_W; x++) {
      const c = membrane(x, y);
      if (c) cv.set(x, y, c);
    }
  // Bone along the top with a claw at the outer end; veins fanning down
  line(cv, 0, 4 + piece, WING_W - 1, 3, hex('#5a1414'), 2);
  cv.set(0, 2 + piece, hex('#efe6d2'));
  cv.set(1, 3 + piece, hex('#efe6d2'));
  for (const vx of [6, 14, 22]) line(cv, vx, 4, vx - 2, 7 + (vx / (WING_W - 1)) * (16 - piece * 2) - 1, hex('#5a1414'), 1); // finger bones
  cv.outline();
  return cv.px;
}

// ---------- Fireball ----------

export const FIREBALL_SIZE = 10;

export function generateFireball(): Uint8ClampedArray {
  const cv = canvas(FIREBALL_SIZE, FIREBALL_SIZE);
  const c = (FIREBALL_SIZE - 1) / 2;
  for (const [r, col] of [[4.6, D.flame[0]], [3.6, D.flame[1]], [2.6, D.flame[2]], [1.4, D.flame[3]]] as const)
    cv.ellipse(c, c, r, r, col);
  cv.set(3, 3, D.flame[4]);
  cv.outline(hex('#5a1414'));
  return cv.px;
}
