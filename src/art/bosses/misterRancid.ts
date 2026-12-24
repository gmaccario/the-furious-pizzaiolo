import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Paris's boss: Mister Rancid, an original character, no resemblance to anyone real.
 * A pompous, round nationalist who treats every attack like a televised press conference: a dark,
 * lacquered comb-over swept into a towering crest, huge electric-blue mirrored aviators, a ruddy
 * round face with jowls and a double chin, and an enormous grin with one gold tooth. An elegant royal-blue suit with satin lapels and padded shoulders, a puffy crimson
 * cravat, a carnation and a pocket square. He boasts from behind a press lectern made of a mouldy
 * cheese wheel, two microphones on top; chunks of its wax rind are his armour (generateRind).
 * He throws glowing chunks of uranium (generateUranium).
 * His wide-open boasting mouth is the weak spot.
 */

export const RANCID_W = 64;
export const RANCID_H = 74;
const CX = 32;
/** Mouth (stink comes out of it, and it's the weak spot), art px. */
export const RANCID_MOUTH = { x: CX, y: 29 };

const R = {
  skin: hex('#f2b48f'),
  skinLight: hex('#f9cfae'),
  skinDark: hex('#d98a68'),
  blush: hex('#ee7b6b'),
  nose: hex('#e8906f'),
  hair: hex('#3b2a22'),
  hairLight: hex('#7a5f4e'),
  hairDark: hex('#1f1511'),
  brow: hex('#24180f'),
  frame: hex('#ffd24a'),
  frameDark: hex('#b8860b'),
  lensTop: hex('#3ff3ff'),
  lensMid: hex('#1aa3ff'),
  lensBottom: hex('#2a3cff'),
  glint: hex('#ffffff'),
  mouth: hex('#4a0d12'),
  tooth: hex('#fbf6e6'),
  gold: hex('#ffcf33'),
  goldLight: hex('#fff2a8'),
  goldDark: hex('#c48a00'),
  tongue: hex('#ff8fa3'),
  toothShade: hex('#d9d2bd'),
  jacket: hex('#2f58c8'),
  jacketLight: hex('#5580e6'),
  jacketDark: hex('#1d3a8e'),
  satin: hex('#3f6ad8'),
  satinDark: hex('#1a3278'),
  shirt: hex('#ffffff'),
  cravat: hex('#c1121f'),
  cravatLight: hex('#e5383b'),
  cravatDark: hex('#7a0a12'),
  wax: hex('#b3202a'),
  waxLight: hex('#e04b50'),
  waxDark: hex('#6e1016'),
  carnation: hex('#ff4d6d'),
  cheese: hex('#f6c945'),
  cheeseLight: hex('#ffe07a'),
  cheeseDark: hex('#c9962a'),
  rind: hex('#b5722c'),
  mould: hex('#7fa35b'),
  mouldDark: hex('#4f7a3a'),
  mic: hex('#2b2b30'),
  micLight: hex('#6a6a72'),
  onAir: hex('#ff2d2d'),
};

/** Mirrored lens: bright sky at the top, deep electric blue at the bottom, a white glint. */
function lensColour(y: number, top: number, bottom: number): RGB {
  const t = (y - top) / Math.max(1, bottom - top);
  return t < 0.5 ? mix(R.lensTop, R.lensMid, t * 2) : mix(R.lensMid, R.lensBottom, (t - 0.5) * 2);
}

export function generateRancid(mood: BossMood, frame: number): Uint8ClampedArray {
  const cv = canvas(RANCID_W, RANCID_H);
  const { set, rect, ellipse } = cv;
  const bob = frame ? 1 : 0;

  // ---------- Body: an elegant royal-blue suit with padded shoulders and a round belly ----------
  for (let y = 36; y <= 60; y++) {
    const t = (y - 36) / 24;
    const half = Math.round(18 + Math.sin(t * Math.PI * 0.85) * 5); // padded shoulders, round belly
    for (let x = CX - half; x <= CX + half; x++) {
      const c = x < CX - half + 2 ? R.jacketLight : x > CX + half - 3 ? R.jacketDark : R.jacket;
      set(x, y, c);
    }
  }
  // Shoulder pads stick out like little shelves
  for (const side of [-1, 1]) rect(side < 0 ? CX - 22 : CX + 18, 36, 5, 3, side < 0 ? R.jacketLight : R.jacketDark);
  // Shirt front in the V of the jacket
  for (let y = 36; y <= 50; y++) {
    const half = Math.round(7 - ((y - 36) / 14) * 6);
    for (let x = CX - half; x <= CX + half; x++) set(x, y, R.shirt);
  }
  // Wide shawl lapels of satin
  for (const side of [-1, 1])
    for (let y = 36; y <= 52; y++) {
      const inner = Math.round(7 - ((y - 36) / 16) * 6);
      for (let k = 0; k < 4; k++) set(CX + side * (inner + 1 + k), y, k === 3 ? R.satinDark : R.satin);
    }
  // Shirt studs
  for (const y of [43, 46]) set(CX, y, R.gold);
  // Red carnation on his lapel
  ellipse(CX - 11, 41, 1.6, 1.4, R.carnation);
  set(CX - 11, 41, R.cravatDark);
  // White pocket square, folded in points
  rect(CX + 9, 41, 4, 1, R.shirt);
  set(CX + 10, 40, R.shirt);
  set(CX + 12, 40, R.shirt);
  // A seam and two buttons down the front, under the lapels
  for (const y of [53, 57]) set(CX, y, R.satinDark);

  // ---------- Head ----------
  // Neck hidden by the jowls; round face, heavy cheeks, a double chin
  ellipse(CX, 23, 12, 12, (x) => (x > CX + 8 ? R.skinDark : x < CX - 9 ? R.skinLight : R.skin));
  ellipse(CX, 30, 13, 6, (x) => (x > CX + 9 ? R.skinDark : x < CX - 10 ? R.skinLight : R.skin)); // jowls
  ellipse(CX, 35, 8, 2.6, R.skin); // double chin
  for (let x = -6; x <= 6; x++) set(CX + x, 34 + Math.round((x * x) / 18), R.skinDark); // its fold
  // Little ears
  for (const side of [-1, 1]) ellipse(CX + side * 12.5, 22, 1.8, 2.6, R.skinDark);
  // Rosy cheeks
  for (const side of [-1, 1]) {
    ellipse(CX + side * 9, 26, 2.4, 1.6, R.blush);
  }

  // ---------- The comb-over: long dark strands combed from a parting just above his left ear,
  // up over the shiny scalp and lacquered into a swooping crest that curls over on the right ----------
  ellipse(CX, 17, 11, 9, (x) => (x > CX + 7 ? R.skinDark : R.skin)); // the high dome of his head
  ellipse(CX + 4, 11, 2, 1, R.skinLight); // scalp shine
  rect(CX - 13, 15, 3, 7, R.hairDark); // short sides
  rect(CX + 11, 15, 2, 7, R.hairDark);
  // Two thin strands across the bare scalp (it shows between them)
  for (const off of [0, 3]) for (let x = CX - 9; x <= CX + 10; x++) set(x, 14 - off - Math.round(((x - CX + 9) / 19) * 2), R.hair);
  // The crest: thick strands rising from the left temple, arching up and over, the tip curling down
  for (let st = 0; st < 5; st++) {
    for (let k = 0; k <= 60; k++) {
      const t = k / 60;
      const x = CX - 12 + t * 25 + st * 0.4;
      const y = 15 - Math.sin(Math.min(t, 0.82) / 0.82 * Math.PI * 0.62) * (13 - st * 1.2) + (t > 0.82 ? ((t - 0.82) / 0.18) ** 2 * 8 : 0) + (t > 0.5 ? bob : 0) - st * 0.2;
      const c = st === 0 ? R.hairLight : st === 4 ? R.hairDark : (k + st * 3) % 11 === 0 ? R.hairLight : R.hair;
      set(x, y, c);
      set(x, y + 1, c);
    }
  }
  // Lacquer shine along the top of the crest
  for (let k = 0; k < 6; k++) set(CX - 6 + k * 2, 3 - Math.round(k / 3) + (k > 2 ? bob : 0), R.hairLight);

  // ---------- Brows peeking over the frames: one hoisted in vanity ----------
  if (mood === 'shout') {
    line(cv, CX - 11, 11, CX - 4, 13, R.brow, 1); // furrowed: boasting hard
    line(cv, CX + 4, 13, CX + 11, 11, R.brow, 1);
  } else if (mood === 'hurt') {
    line(cv, CX - 11, 13, CX - 4, 11, R.brow, 1);
    line(cv, CX + 4, 11, CX + 11, 13, R.brow, 1);
  } else {
    rect(CX - 10, 13, 6, 1, R.brow);
    line(cv, CX + 4, 12, CX + 10, 10, R.brow, 1);
  }

  // ---------- Huge electric-blue mirrored aviators, wider than his face ----------
  for (const side of [-1, 1]) {
    const lx = CX + side * 8; // lens centre
    const top = 15;
    const bottom = 24;
    for (let y = top; y <= bottom; y++) {
      // Teardrop: wide on top, rounded and narrower at the bottom (toward the outside)
      const t = (y - top) / (bottom - top);
      const halfW = Math.round(7.5 - t * t * 4.5);
      const shift = Math.round(t * 1.5) * side;
      for (let x = lx - halfW + shift; x <= lx + halfW + shift; x++) set(x, y, lensColour(y, top, bottom));
    }
    // Gold rim along the top, thin gold edge round the rest
    rect(lx - 8, top - 1, 17, 1, R.frame);
    set(lx - 8, top, R.frameDark);
    set(lx + 8, top, R.frameDark);
    // Glint: a white diagonal streak across each lens (cracked when hurt)
    if (mood === 'hurt' && side > 0) {
      line(cv, lx - 4, top + 1, lx + 2, bottom - 1, R.glint, 1);
      line(cv, lx + 2, top + 2, lx - 2, top + 6, R.glint, 1);
    } else {
      line(cv, lx - 5 + bob, top + 1, lx - 2 + bob, top + 4, R.glint, 1);
      set(lx + 3, top + 2, R.glint);
    }
  }
  rect(CX - 1, 15, 3, 2, R.frame); // bridge
  for (const side of [-1, 1]) rect(side < 0 ? CX - 17 : CX + 16, 15, 2, 1, R.frameDark); // arms to the ears

  // ---------- Big round nose ----------
  ellipse(CX, 26, 2.8, 2.3, R.nose);
  set(CX - 1, 25, R.skinLight);
  set(CX - 1, 27, R.skinDark);
  set(CX + 1, 27, R.skinDark);

  // ---------- An enormous grin, cheek to cheek, with ONE gold tooth ----------
  const my = RANCID_MOUTH.y + 1;
  const GOLD_X = CX + 2; // the gold tooth, just right of centre
  if (mood === 'idle') {
    // Huge closed grin: the corners curl up into the jowls, a full row of shiny teeth
    for (let x = -9; x <= 9; x++) {
      const lift = Math.round((x * x) / 30);
      const h = Math.abs(x) > 7 ? 1 : 4;
      rect(CX + x, my - lift, 1, h, R.mouth);
      if (Math.abs(x) <= 7) {
        set(CX + x, my - lift + 1, (x + 9) % 3 === 0 ? R.toothShade : R.tooth); // upper teeth
        set(CX + x, my - lift + 2, (x + 9) % 3 === 0 ? R.toothShade : R.tooth); // lower teeth, clenched in a grin
      }
    }
    rect(GOLD_X, my, 2, 2, R.gold);
    set(GOLD_X, my, R.goldLight);
  } else if (mood === 'shout') {
    // Wide open, boasting: the grin gapes, teeth top and bottom, the gold one flashing
    for (let x = -9; x <= 9; x++) {
      const lift = Math.round((x * x) / 30);
      const depth = Math.round(5 - (x * x) / 20);
      rect(CX + x, my - lift, 1, Math.max(1, depth + 1), R.mouth);
      if (Math.abs(x) <= 7) {
        set(CX + x, my - lift, (x + 9) % 3 === 0 ? R.toothShade : R.tooth);
        if (depth > 2) set(CX + x, my - lift + depth, R.tooth);
      }
    }
    rect(CX - 3, my + 3, 6, 1, R.tongue);
    rect(GOLD_X, my, 2, 1, R.gold);
    set(GOLD_X, my, R.goldLight);
    // Sparkle off the gold tooth
    set(GOLD_X + 4, my - 4, R.goldLight);
    set(GOLD_X + 5, my - 5, R.goldLight);
    set(GOLD_X + 6, my - 4, R.goldLight);
    set(GOLD_X + 5, my - 3, R.goldLight);
  } else {
    // Hurt: the grin turns into a clenched, wobbly grimace; the gold tooth still shows
    for (let x = -7; x <= 7; x++) {
      const drop = Math.abs(x) > 5 ? 1 : 0;
      rect(CX + x, my + drop, 1, 3, R.mouth);
      set(CX + x, my + drop + 1, x % 2 ? R.toothShade : R.tooth);
    }
    set(GOLD_X, my + 1, R.gold);
  }

  // ---------- Puffy crimson cravat under the chin, gold pin ----------
  ellipse(CX, 39, 5, 3, R.cravat);
  ellipse(CX - 3, 41, 2.2, 2.6, R.cravatDark);
  ellipse(CX + 3, 41, 2.2, 2.6, R.cravat);
  rect(CX - 1, 42, 3, 5, R.cravat);
  set(CX - 2, 38, R.cravatLight);
  set(CX - 1, 37, R.cravatLight);
  set(CX, 39, R.gold);

  // ---------- Hands on the lectern, gold signet ring ----------
  for (const side of [-1, 1]) {
    line(cv, CX + side * 20, 42, CX + side * 15, 54, side < 0 ? R.jacketLight : R.jacketDark, 4);
    rect(CX + side * 15 - 2, 54, 5, 2, R.shirt); // cuff
    ellipse(CX + side * 15, 57, 3, 2, R.skin);
  }
  set(CX - 16, 57, R.gold);

  // ---------- The press lectern: a mouldy cheese wheel, two microphones on top ----------
  const r = rng(77);
  const ly = 58;
  for (let y = ly; y <= 73; y++) {
    const half = 16 + Math.round(((y - ly) / 15) * 3);
    for (let x = CX - half; x <= CX + half; x++) {
      const n = r();
      const c = y < ly + 2 ? R.cheeseLight : y > 71 ? R.rind : x > CX + half - 3 ? R.cheeseDark : R.cheese;
      set(x, y, n > 0.965 && y > ly + 2 ? R.mould : c);
    }
  }
  // Cheese holes and mould patches
  for (const [hx, hy, hr] of [[CX - 9, 63, 1.8], [CX + 6, 66, 2.2], [CX - 2, 69, 1.4], [CX + 11, 62, 1.3], [CX - 13, 68, 1.5]] as const)
    ellipse(hx, hy, hr, hr * 0.8, R.cheeseDark);
  for (const [mx, my2] of [[CX - 15, 60], [CX + 14, 70], [CX + 2, 61]] as const) {
    ellipse(mx, my2, 2, 1.4, R.mould);
    set(mx, my2, R.mouldDark);
  }
  rect(CX - 16, ly, 33, 1, R.rind); // rind lip on top
  // Microphones, pointing at his mouth
  for (const side of [-1, 1]) {
    line(cv, CX + side * 10, ly - 1, CX + side * 7, 45, R.mic, 1);
    ellipse(CX + side * 7, 44, 1.8, 2, R.mic);
    set(CX + side * 7, 43, R.micLight);
  }
  set(CX - 5, ly + 2, frame ? R.onAir : R.cheeseDark); // the red "on air" light blinks

  cv.outline();
  return cv.px;
}

// ---------- Wax rind (armour): chunks of red wax on his cheese lectern, pizzas knock them off ----------

export const RIND_W = 14;
export const RIND_H = 10;
export const RIND_VARIANTS = 3;

/** A curved chunk of red wax rind with a lighter top edge, a crack and a bit of cheese showing. */
export function generateRind(v: number): Uint8ClampedArray {
  const cv = canvas(RIND_W, RIND_H);
  const r = rng(31 + v * 7);
  for (let y = 0; y < RIND_H; y++)
    for (let x = 0; x < RIND_W; x++) {
      const t = x / (RIND_W - 1);
      const top = 1 + Math.round(Math.sin(t * Math.PI) * -1 + 1) + (v === 1 && x > 9 ? 1 : 0);
      const bottom = RIND_H - 1 - Math.round(Math.abs(t - 0.5) * 3) - (v === 2 && x < 4 ? 1 : 0);
      if (y < top || y > bottom) continue;
      const n = r();
      cv.set(x, y, y === top ? R.waxLight : y >= bottom - 1 ? R.waxDark : n < 0.07 ? R.waxDark : R.wax);
    }
  // A crack, and cheese showing through a chip
  line(cv, 4 + v, 2, 6 + v, 6, R.waxDark, 1);
  cv.set(9 - v, 4, R.cheese);
  cv.set(10 - v, 4, R.cheeseLight);
  cv.set(3, 2, R.waxLight);
  cv.outline(R.waxDark);
  return cv.px;
}

// ---------- His volleys: glowing chunks of uranium ----------

export const URANIUM_W = 11;
export const URANIUM_H = 11;

/**
 * A cartoon chunk of uranium: a lumpy lime-green rock glowing from inside (bright core,
 * darker edges), with a faint halo around it.
 */
export function generateUranium(): Uint8ClampedArray {
  const cv = canvas(URANIUM_W, URANIUM_H);
  const halo = hex('#c6ff4a');
  const rock = hex('#5fd12e');
  const edge = hex('#2f8a1c');
  const core = hex('#eaff9a');
  const c = (URANIUM_W - 1) / 2;
  // The halo: scattered pale-green pixels around the rock
  for (const [x, y] of [[1, 3], [9, 2], [0, 6], [10, 7], [3, 10], [7, 0], [2, 0], [8, 10]] as const) cv.set(x, y, halo);
  // A lumpy rock: an ellipse with a bump, shaded from the glowing core out to dark edges
  cv.ellipse(c, c, 3.6, 3.2, (x, y) => {
    const d = Math.hypot(x - c + 0.5, y - c + 0.5);
    return d < 1.4 ? core : d < 2.6 ? rock : edge;
  });
  cv.ellipse(c + 2.2, c - 2, 1.4, 1.2, rock); // the bump
  cv.set(c - 1, c - 2, core); // glints
  cv.set(c + 2, c - 2, core);
  cv.outline(hex('#1d4d12'));
  return cv.px;
}

// ---------- His ground attack: cheese wheels rolling across the square ----------

export const WHEEL_SIZE = 22;

/** A whole cheese wheel seen side on (it rolls, so the game spins it): rind ring, holes, mould. */
export function generateCheeseWheel(): Uint8ClampedArray {
  const cv = canvas(WHEEL_SIZE, WHEEL_SIZE);
  const c = (WHEEL_SIZE - 1) / 2;
  cv.ellipse(c, c, 10.5, 10.5, R.rind);
  cv.ellipse(c, c, 9, 9, (x, y) => (x + y < c * 2 - 6 ? R.cheeseLight : x + y > c * 2 + 8 ? R.cheeseDark : R.cheese));
  // A cut wedge (shows the spin), holes, mould
  for (let k = 0; k < 9; k++) {
    cv.set(c + k * 0.9, c - k * 0.35, R.rind);
    cv.set(c + k * 0.9, c + k * 0.35, R.rind);
  }
  for (const [hx, hy, hr] of [[6, 7, 1.6], [13, 14, 2], [7, 15, 1.2], [15, 6, 1.1]] as const) cv.ellipse(hx, hy, hr, hr, R.cheeseDark);
  for (const [mx, my] of [[10, 4], [4, 12], [16, 16]] as const) {
    cv.ellipse(mx, my, 1.6, 1.2, R.mould);
    cv.set(mx, my, R.mouldDark);
  }
  cv.outline(hex('#5a3a12'));
  return cv.px;
}
