import { line } from '../fatbike.ts';
import { canvas, hex, mix, shade, type Canvas, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Paris's boss: Mister Rancid, an original character, no resemblance to anyone real.
 * A pompous, round nationalist who treats every attack like a televised press conference: a dark,
 * lacquered comb-over swept into a towering crest, huge electric-blue mirrored aviators, a ruddy
 * round face with jowls and a double chin, and an enormous grin with one gold tooth. An elegant royal-blue suit with satin lapels and padded shoulders, a puffy crimson
 * cravat, a carnation and a pocket square. He boasts from behind a solid-gold press lectern, two
 * microphones on top; reporters' microphones clamped all over its front are his armour
 * (generateMicArmor).
 * He holds a glowing chunk of uranium up in his right hand and throws it (generateUranium); after a
 * throw his hand is empty for a moment (the 'empty' frames).
 * His wide-open boasting mouth is the weak spot.
 */

export const RANCID_W = 64;
export const RANCID_H = 74;
const CX = 32;
/** Mouth (his shouts come out of it, and it's the weak spot), art px. */
export const RANCID_MOUTH = { x: CX, y: 29 };
/** The uranium in his raised hand (his volleys start here), art px. */
export const RANCID_HAND = { x: CX + 26, y: 21 };
/** His right hand: holding up a chunk of uranium, or empty, swung forward after a throw. */
export type RancidHand = 'full' | 'empty';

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
  carnation: hex('#ff4d6d'),
  mic: hex('#2b2b30'),
  micLight: hex('#6a6a72'),
  onAir: hex('#ff2d2d'),
};

/** Mirrored lens: bright sky at the top, deep electric blue at the bottom, a white glint. */
function lensColour(y: number, top: number, bottom: number): RGB {
  const t = (y - top) / Math.max(1, bottom - top);
  return t < 0.5 ? mix(R.lensTop, R.lensMid, t * 2) : mix(R.lensMid, R.lensBottom, (t - 0.5) * 2);
}

export function generateRancid(mood: BossMood, frame: number, hand: RancidHand = 'full'): Uint8ClampedArray {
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

  // ---------- Left hand on the lectern, gold signet ring ----------
  line(cv, CX - 20, 42, CX - 15, 54, R.jacketLight, 4);
  rect(CX - 17, 54, 5, 2, R.shirt); // cuff
  ellipse(CX - 15, 57, 3, 2, R.skin);
  set(CX - 16, 57, R.gold);

  // ---------- Right hand: holding up the uranium, or swung forward after the throw ----------
  if (hand === 'full') {
    const wave = bob; // the hand bobs with the frame, showing off his treasure
    line(cv, CX + 20, 40, CX + 24, 30 - wave, R.jacketDark, 4); // raised arm
    rect(CX + 22, 29 - wave, 5, 2, R.shirt); // cuff
    ellipse(CX + 25, 26 - wave, 2.6, 2.2, R.skin); // fist under the rock
    set(CX + 23, 26 - wave, R.skinDark);
    set(CX + 24, 27 - wave, R.gold); // another ring
    paintUranium(cv, RANCID_HAND.x - 5, RANCID_HAND.y - 5 - wave);
  } else {
    line(cv, CX + 20, 42, CX + 23, 52, R.jacketDark, 4); // arm swung down and forward
    rect(CX + 21, 52, 5, 2, R.shirt);
    ellipse(CX + 23, 55, 3, 2, R.skin); // open hand, fingers spread
    for (const fx of [-2, 0, 2]) set(CX + 23 + fx, 57, R.skin);
    set(CX + 26, 54, R.skin); // thumb
    // A few green sparks where the rock left his hand
    for (const [gx, gy] of [[CX + 27, 50], [CX + 29, 47], [CX + 25, 47]] as const) set(gx, gy, hex('#c6ff4a'));
  }

  // ---------- The press lectern: solid gold, fluted, two microphones on top ----------
  const ly = 58;
  for (let y = ly; y <= 73; y++) {
    const half = 16 + Math.round(((y - ly) / 15) * 3);
    for (let x = CX - half; x <= CX + half; x++) {
      const edgeR = x > CX + half - 3;
      const edgeL = x < CX - half + 2;
      const flute = (x - CX + 40) % 5 === 0 && y > ly + 3 && y < 71; // vertical grooves
      const c = y < ly + 2 ? R.goldLight : y > 71 ? R.goldDark : edgeR ? R.goldDark : edgeL ? R.goldLight : flute ? R.goldDark : R.gold;
      set(x, y, c);
    }
  }
  rect(CX - 17, ly + 2, 35, 1, R.goldDark); // the moulding under the top
  rect(CX - 18, 71, 37, 1, R.goldLight); // and the plinth
  for (const [gx, gy] of [[CX - 10, ly + 4], [CX + 7, ly + 9], [CX - 3, ly + 12], [CX + 13, ly + 5]] as const) set(gx, gy, R.glint); // shine
  // Microphones, pointing at his mouth
  for (const side of [-1, 1]) {
    line(cv, CX + side * 10, ly - 1, CX + side * 7, 45, R.mic, 1);
    ellipse(CX + side * 7, 44, 1.8, 2, R.mic);
    set(CX + side * 7, 43, R.micLight);
  }
  set(CX - 5, ly, frame ? R.onAir : R.goldDark); // the red "on air" light blinks

  cv.outline();
  return cv.px;
}

// ---------- Armour: reporters' microphones clamped on his gold lectern, pizzas knock them off ----------

export const PRESS_MIC_W = 9;
export const PRESS_MIC_H = 13;
/** The colours of the cubes TV stations put on their microphones (no logos, no letters). */
const MIC_CUBES = ['#d62839', '#2f6fdb', '#f4f1e8', '#f2b705'].map(hex);
export const PRESS_MIC_VARIANTS = MIC_CUBES.length;

/** A press microphone, pointing up: a black foam ball, a coloured cube, a short black handle. */
export function generateMicArmor(v: number): Uint8ClampedArray {
  const cv = canvas(PRESS_MIC_W, PRESS_MIC_H);
  const cube = MIC_CUBES[v % PRESS_MIC_VARIANTS];
  const c = (PRESS_MIC_W - 1) / 2;
  cv.ellipse(c, 2.5, 2.6, 2.4, (x, y) => ((x + y) % 2 ? R.mic : R.micLight)); // foam ball, a grid look
  cv.set(c - 1, 1, hex('#9a9aa2'));
  for (let y = 5; y < 10; y++)
    for (let x = 1; x < PRESS_MIC_W - 1; x++) cv.set(x, y, y === 5 ? shade(cube, 1.2) : x === PRESS_MIC_W - 2 ? shade(cube, 0.7) : x === 1 ? shade(cube, 1.1) : cube);
  cv.rect(3, 7, 3, 1, shade(cube, 0.8)); // a blank stripe where a logo would be
  cv.rect(c - 0.5, 10, 2, 3, R.mic); // handle
  cv.outline(hex('#1b1b20'));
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
  paintUranium(cv, 0, 0);
  cv.outline(hex('#1d4d12'));
  return cv.px;
}

/** The uranium rock in an 11×11 box from (ox, oy): halo, glowing core, dark edges. */
function paintUranium(cv: Canvas, ox: number, oy: number): void {
  const halo = hex('#c6ff4a');
  const rock = hex('#5fd12e');
  const edge = hex('#2f8a1c');
  const core = hex('#eaff9a');
  const c = (URANIUM_W - 1) / 2;
  // The halo: scattered pale-green pixels around the rock
  for (const [x, y] of [[1, 3], [9, 2], [0, 6], [10, 7], [3, 10], [7, 0], [2, 0], [8, 10]] as const) cv.set(ox + x, oy + y, halo);
  // A lumpy rock: an ellipse with a bump, shaded from the glowing core out to dark edges
  cv.ellipse(ox + c, oy + c, 3.6, 3.2, (x, y) => {
    const d = Math.hypot(x - ox - c + 0.5, y - oy - c + 0.5);
    return d < 1.4 ? core : d < 2.6 ? rock : edge;
  });
  cv.ellipse(ox + c + 2.2, oy + c - 2, 1.4, 1.2, rock); // the bump
  cv.set(ox + c - 1, oy + c - 2, core); // glints
  cv.set(ox + c + 2, oy + c - 2, core);
}

// ---------- His ground attack: giant gold coins rolling across the square ----------

export const COIN_SIZE = 22;

/** A giant gold coin (it rolls, so the game spins it): a milled rim and, of course, his own aviators on it. */
export function generateGoldCoin(): Uint8ClampedArray {
  const cv = canvas(COIN_SIZE, COIN_SIZE);
  const c = (COIN_SIZE - 1) / 2;
  cv.ellipse(c, c, 10.5, 10.5, (x, y) => ((Math.round(Math.atan2(y - c, x - c) * 6) % 2 ? R.goldDark : R.gold))); // milled rim
  cv.ellipse(c, c, 8.5, 8.5, (x, y) => (x + y < c * 2 - 5 ? R.goldLight : x + y > c * 2 + 6 ? R.goldDark : R.gold));
  cv.ellipse(c, c, 7, 7, (x, y) => (Math.hypot(x - c, y - c) > 6.3 ? R.goldDark : null)); // inner ring
  // His aviators and grin embossed in the middle
  for (const side of [-1, 1]) cv.ellipse(c + side * 2.6, c - 1, 2, 1.5, R.lensMid);
  cv.rect(c - 1, c - 2, 2, 1, R.goldDark);
  cv.rect(c - 3, c + 3, 7, 1, R.goldDark);
  cv.set(c + 1, c + 3, R.goldLight); // the gold tooth, on gold
  cv.set(c - 4, c - 5, R.glint);
  cv.outline(hex('#6b4a00'));
  return cv.px;
}
