import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Amsterdam's boss: The Polder Devil / Il Diavolo del Polder (original character, no resemblance
 * to anyone real). A tall, gaunt grey-faced devil out of Amsterdam's torture museum: long white hair,
 * black horns, yellow slit eyes that glow orange when he's angry, a thin cruel smile. He wears a
 * long black leather robe with crossed straps and iron buckles, a chain across his waist and
 * broken shackles on his wrists. His blood-red gargoyle wings are his armour (separate pieces, see
 * generateWing); his open, glowing mouth is the weak spot.
 */

export const DEVIL_W = 64;
export const DEVIL_H = 66;
const CX = 32;
/** Mouth (fire comes out of it, and it's the weak spot) and the wing roots (art px). */
export const DEVIL_MOUTH = { x: CX, y: 26 };

const D = {
  skin: hex('#8e9095'),
  skinLight: hex('#aeb0b5'),
  skinDark: hex('#5d5f64'),
  hair: hex('#f4f1ea'),
  hairShade: hex('#cfc9bd'),
  hairDark: hex('#9e978a'),
  horn: hex('#3a3236'),
  hornDark: hex('#141114'),
  eye: hex('#ffd23f'),
  eyeHot: hex('#ff7b00'),
  pupil: hex('#1b1b1f'),
  brow: hex('#3d0a0a'),
  mouth: hex('#2b0507'),
  tooth: hex('#f6f1dc'),
  tongue: hex('#ff8fa3'),
  leather: hex('#2a2327'),
  leatherLight: hex('#4a3f45'),
  leatherDark: hex('#151114'),
  strap: hex('#5c4a3d'),
  iron: hex('#9a9a9e'),
  ironDark: hex('#5c5c62'),
  claw: hex('#efe6d2'),
  flame: [hex('#d62828'), hex('#ff6b1a'), hex('#ffb703'), hex('#fff1a8'), hex('#ffffff')],
};

export function generateDevil(mood: BossMood, frame: number): Uint8ClampedArray {
  const cv = canvas(DEVIL_W, DEVIL_H);
  const { set, rect, ellipse } = cv;
  const angry = mood !== 'idle';
  const sway = frame ? 1 : 0;

  // Long white hair behind him: a rounded crown, then strands falling past the shoulders with
  // ragged ends that sway between frames
  for (let x = CX - 14; x <= CX + 14; x++) {
    const k = Math.abs(x - CX);
    const top = Math.round(19 - Math.sqrt(Math.max(0, 1 - (k / 14.5) ** 2)) * 13);
    const len = 37 + Math.round(Math.sin(x * 2.1) * 2.5) - Math.round(k / 6);
    for (let y = top; y <= len; y++) {
      const dx = y > 30 ? sway * (x < CX ? -1 : 1) : 0;
      const c = k > 12 || (x + 1) % 3 === 0 ? D.hairShade : y > len - 3 ? D.hairDark : D.hair;
      set(x + dx, y, c);
    }
  }

  // Tail from under the robe, curling up on the right, with an arrow tip
  for (let k = 0; k <= 18; k++) {
    const t = k / 18;
    const x = 44 + t * 14;
    const y = 60 - Math.sin(t * Math.PI) * 8 - t * 10 + sway;
    rect(Math.round(x), Math.round(y), 2, 2, D.skinDark);
  }
  rect(56, 48 + sway, 6, 1, D.skinDark);
  rect(57, 47 + sway, 4, 1, D.skinDark);
  rect(58, 46 + sway, 2, 1, D.skinDark);

  // Long leather robe: narrow shoulders flaring to the hem
  for (let y = 30; y <= 62; y++) {
    const half = Math.round(10 + ((y - 30) / 32) * 7);
    for (let x = CX - half; x <= CX + half; x++) {
      const edge = x - (CX - half);
      const c = edge < 2 ? D.leatherLight : x > CX + half - 3 ? D.leatherDark : (x - CX) % 6 === 0 && y > 44 ? D.leatherDark : D.leather;
      set(x, y, c);
    }
  }
  // Split at the front, showing red legs, and pointed black boots
  for (let y = 50; y <= 62; y++) set(CX, y, D.leatherDark);
  for (const side of [-1, 1]) {
    const bx = CX + side * 5;
    rect(bx - 3, 63, 7, 2, D.leatherDark);
    rect(side < 0 ? bx - 5 : bx + 4, 64, 2, 1, D.leatherDark);
  }
  // Crossed straps with iron buckles, studs on the shoulders
  line(cv, CX - 10, 31, CX + 9, 49, D.strap, 2);
  line(cv, CX + 10, 31, CX - 9, 49, D.strap, 2);
  rect(CX - 2, 39, 4, 4, D.iron);
  rect(CX - 1, 40, 2, 2, D.leatherDark);
  for (const sx of [-9, -6, 6, 9]) set(CX + sx, 31, D.iron);
  // Chain hanging across the waist
  for (let x = -12; x <= 12; x++) {
    const y = 49 + Math.round((1 - (x * x) / 144) * 4);
    set(CX + x, y, x % 2 === 0 ? D.iron : D.ironDark);
  }
  // A meat hook hanging from the chain
  rect(CX + 7, 53, 1, 3, D.ironDark);
  set(CX + 6, 56, D.iron);
  set(CX + 5, 55, D.iron);

  // Long sleeves, red clawed hands, broken shackles with a dangling chain
  for (const side of [-1, 1]) {
    line(cv, CX + side * 11, 32, CX + side * 17, 46, D.leather, 4);
    const hx = CX + side * 18;
    rect(hx - 2, 45, 4, 2, D.iron);
    rect(hx - 2, 46, 4, 1, D.ironDark);
    ellipse(hx, 49, 2.5, 2, D.skin);
    for (let c = -1; c <= 1; c++) set(hx + c * side, 52, D.claw);
    set(hx, 53 + sway, hex('#a4161a')); // a drop of blood from his claws
    set(hx - side, 50, hex('#a4161a'));
    for (let k = 0; k < 3; k++) set(hx + side * 2, 47 + k * 2 + sway, k % 2 ? D.ironDark : D.iron);
  }
  // High stiff collar behind the neck
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) rect(CX + side * (6 + k) - (side < 0 ? 1 : 0), 27 + k, 2, 5 - k, D.leatherLight);
  rect(CX - 3, 29, 6, 2, D.skinDark); // neck

  // Two long locks falling over his chest, ragged ends swaying
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = CX + side * (7 + k);
      const end = 42 - k + Math.round(Math.sin(x * 1.9) * 2);
      for (let y = 26; y <= end; y++) set(x + (y > 36 ? sway * side : 0), y, k === 3 || (y + k) % 4 === 0 ? D.hairShade : y > end - 2 ? D.hairDark : D.hair);
    }
  }
  // Gaunt head with hollow cheeks and a long chin
  ellipse(CX, 19, 9, 11, (x) => (x > CX + 5 ? D.skinDark : x < CX - 6 ? D.skinLight : D.skin));
  for (const side of [-1, 1]) rect(CX + side * 6 - (side > 0 ? 1 : 0), 22, 2, 3, D.skinDark); // cheekbones
  // Hair parted in the middle: the fringe sweeps down to the temples, locks frame the face
  for (let x = CX - 10; x <= CX + 10; x++) {
    const k = Math.abs(x - CX);
    const top = Math.round(19 - Math.sqrt(Math.max(0, 1 - (k / 11) ** 2)) * 12);
    const bottom = k >= 8 ? 30 - (k === 8 ? 4 : 0) : 9 + Math.round(k / 1.6);
    for (let y = top; y <= bottom; y++) set(x, y, k === 0 || (x + y) % 4 === 0 ? D.hairShade : D.hair);
  }
  if (mood === 'hurt') for (const [x, y] of [[CX - 12, 6], [CX - 11, 7], [CX + 11, 6], [CX + 12, 5], [CX - 3, 6], [CX + 4, 6]]) set(x, y, D.hair); // messed up

  // Black horns curving up through the hair
  for (const side of [-1, 1]) {
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const x = CX + side * (6 + t * 3 + t * t * 6);
      const y = 9 - t * 9 + t * t * 2;
      const w = Math.max(1, Math.round(4 - t * 3));
      rect(Math.round(x) - (side < 0 ? w - 1 : 0), Math.round(y), w, 1, t > 0.5 ? D.hornDark : D.horn);
    }
  }

  // Devil's eyes: yellow with slit pupils (glowing orange when angry), sharp angled brows
  for (const side of [-1, 1]) {
    const ex = CX + side * 4;
    if (mood === 'hurt') {
      line(cv, ex - 2, 15, ex + 2, 19, D.pupil, 1); // squeezed X
      line(cv, ex - 2, 19, ex + 2, 15, D.pupil, 1);
      continue;
    }
    ellipse(ex, 17, 2.4, 1.6, angry ? D.eyeHot : D.eye);
    rect(ex, 16, 1, 3, D.pupil); // vertical slit
    line(cv, ex - 3 * side, 13, ex + 3 * side, 15, D.brow, 1);
  }
  // Dark lines under the eyes
  for (const side of [-1, 1]) rect(CX + side * 4 - 1, 20, 3, 1, D.skinDark);

  // Mouth
  const my = DEVIL_MOUTH.y;
  if (mood === 'idle') {
    // Thin cruel smile, corners curled up
    for (let x = -5; x <= 5; x++) set(CX + x, my - Math.round((x * x) / 10), D.mouth);
    set(CX - 2, my + 1, D.tooth);
    set(CX + 2, my + 1, D.tooth);
  } else {
    // Wide open: fangs, tongue, the fire inside glowing
    ellipse(CX, my, 5, mood === 'hurt' ? 3 : 4, D.mouth);
    ellipse(CX, my + 1, 3, 2, mix(D.mouth, hex('#ff6b1a'), mood === 'shout' ? 0.7 : 0.2));
    set(CX - 3, my - 3, D.tooth);
    set(CX - 3, my - 2, D.tooth);
    set(CX + 3, my - 3, D.tooth);
    set(CX + 3, my - 2, D.tooth);
    rect(CX - 1, my + 2, 3, 1, D.tongue);
  }

  cv.outline();
  return cv.px;
}

// ---------- Wings (armour) ----------

export const WING_W = 30;
export const WING_H = 26;
/** Three pieces per side: top (by the shoulder), middle, tip. Drawn for the LEFT wing. */
export const WING_PIECES = 3;

const STONE = {
  base: hex('#9d0208'),
  light: hex('#c1121f'),
  dark: hex('#6a040f'),
  crack: hex('#3d0a0a'),
  moss: hex('#e5383b'),
};

/** One blood-red stone segment of his left gargoyle wing: a ridged spar, cracked membrane, scalloped edge. */
export function generateWing(piece: number): Uint8ClampedArray {
  const cv = canvas(WING_W, WING_H);
  const r = rng(17 + piece * 31);
  // Tapered: shallow at the outer tip (x = 0), deep by his body, the edge scalloped between the fingers
  const bottomAt = (x: number) =>
    7 + (x / (WING_W - 1)) * (16 - piece * 2) - Math.abs(Math.sin(((x + 2) / 8) * Math.PI)) * 4;
  for (let y = 0; y < WING_H; y++)
    for (let x = 0; x < WING_W; x++) {
      const top = 4 + Math.round((1 - x / (WING_W - 1)) * piece);
      const bottom = bottomAt(x);
      if (y < top || y > bottom) continue;
      const n = r();
      const c = y > bottom - 1.5 ? STONE.dark : y < top + 2 ? STONE.light : n < 0.08 ? STONE.dark : n > 0.94 ? STONE.light : STONE.base;
      cv.set(x, y, n > 0.985 && y > bottom - 3 ? STONE.moss : c);
    }
  // Thick stone spar on top with a claw at the outer end; finger ridges fanning down
  line(cv, 0, 4 + piece, WING_W - 1, 3, STONE.dark, 2);
  cv.set(0, 2 + piece, STONE.crack);
  cv.set(1, 3 + piece, STONE.crack);
  for (const vx of [6, 14, 22]) line(cv, vx, 4, vx - 2, bottomAt(vx) - 1, STONE.dark, 1);
  // Cracks
  let cx = 9 + piece * 3;
  let cy = 6;
  for (let k = 0; k < 7; k++) {
    cx += r() < 0.5 ? 1 : 0;
    cy += 1;
    if (cy <= bottomAt(cx) - 1) cv.set(cx, cy, STONE.crack);
  }
  cv.outline(STONE.crack);
  return cv.px;
}

// ---------- Blood stains (left on the ground as he moves) ----------

export const BLOOD_W = 13;
export const BLOOD_H = 8;
export const BLOOD_VARIANTS = 3;

export function generateBloodStain(v: number): Uint8ClampedArray {
  const cv = canvas(BLOOD_W, BLOOD_H);
  const r = rng(101 + v * 13);
  const dark = hex('#3d0306');
  const mid = hex('#6a040f');
  const wet = hex('#c1121f');
  cv.ellipse(6, 4, 5 - v * 0.7, 2.6, dark);
  cv.ellipse(6, 4, 3.6 - v * 0.6, 1.6, mid);
  cv.set(4 + v, 3, wet);
  cv.set(5 + v, 3, wet);
  for (let k = 0; k < 3; k++) cv.set(Math.floor(r() * BLOOD_W), Math.floor(r() * BLOOD_H), dark); // spatters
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
