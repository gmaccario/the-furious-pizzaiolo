import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Berlin's boss: Der Maler (The Painter), a cartoon pig dictator in a toy-sized war tank.
 * A huge pink pig face with a small toothbrush moustache with beady angry eyes and tank goggles pushed up on his forehead pokes out of
 * a small grey tank (no flags, no markings, no numbers, no symbols). He hates colour: his brushes drip grey
 * paint, his palette has only greys on it, and he throws the brushes across the square.
 * His armour: grey concrete slabs bolted on the hull (generateSlab), daubed in his talentless white,
 * grey and black (he can only make a black-and-white world; Luigi brings the colour back).
 * Pizzas crack them off. Weak spot: the crack in the hull's front plate, his "chest".
 *
 * His right arm is raised in a stiff salute the whole fight; the brushes are fired from the tank's
 * cannon (`gun`: 'loaded' shows a brush poking out of the muzzle, 'fired' a puff of grey paint).
 */

export const MALER_W = 114; // the saluting hand on the left, the cannon on the right
export const MALER_H = 104;
const CX = 60;
/** Centre of the head, and how much bigger the head is drawn than a plain pig's (the surreal part). */
const HY = 46;
const K = 2.1;
/** The crack in the hull's front plate (the weak spot), art px. */
export const MALER_CRACK = { x: CX, y: 94 };
/** The cannon's muzzle (the brushes are fired from here), art px. */
export const MALER_MUZZLE = { x: CX + 38, y: 85 };
/** His mouth (the shout bubble starts here), art px. */
export const MALER_MOUTH = { x: CX, y: HY + Math.round(13.6 * K) };

/** The cannon: a brush loaded in the muzzle, or just fired (barrel recoiled, a puff of grey paint). */
export type MalerGun = 'loaded' | 'fired';

const M = {
  pig: hex('#f4a3b4'),
  pigLight: hex('#ffc9d4'),
  pigDark: hex('#d97a92'),
  pigDeep: hex('#b85a74'),
  snout: hex('#ec8aa0'),
  nostril: hex('#7a2a40'),
  eye: hex('#1b1b1f'),
  eyeWhite: hex('#fff6f0'),
  brow: hex('#6e2a3c'),
  mouth: hex('#5a1424'),
  tooth: hex('#fbf6e6'),
  tongue: hex('#ff7f9a'),
  tank: hex('#6d7462'),
  tankLight: hex('#8e9682'),
  tankDark: hex('#4b5244'),
  tankDeep: hex('#343a30'),
  track: hex('#2e2f2c'),
  trackLight: hex('#55574f'),
  rivet: hex('#a7ae9a'),
  sleeve: hex('#5c6156'),
  sleeveLight: hex('#7c8274'),
  goggleStrap: hex('#4a3a2c'),
  goggleRim: hex('#9a9a92'),
  goggleLens: hex('#6fb6d6'),
  hoof: hex('#5a3a3a'),
  paint: hex('#9d9d9d'),
  paintLight: hex('#c4c4c4'),
  paintDark: hex('#6a6a6a'),
  handle: hex('#a8743c'),
  handleDark: hex('#6e4a22'),
  ferrule: hex('#c9ccd1'),
  palette: hex('#d2a86a'),
  crackGlow: hex('#ffd166'),
  crackHot: hex('#fffbe0'),
};

export function generateMaler(mood: BossMood, frame: number, gun: MalerGun = 'loaded', moustache = true): Uint8ClampedArray {
  const cv = canvas(MALER_W, MALER_H);
  const { set, rect, ellipse } = cv;
  const bob = frame ? 1 : 0;

  // ---------- The tank: tiny, a toy under that enormous head (no markings at all) ----------
  // Tracks, seen from the front: two narrow bands of links on each side
  for (const tx of [CX - 18, CX + 12]) {
    for (let y = 88; y <= 103; y++)
      for (let x = tx; x < tx + 6; x++) {
        const link = (y + bob) % 3 === 0;
        set(x, y, link ? M.trackLight : x === tx || x === tx + 5 ? M.tankDeep : M.track);
      }
    rect(tx + 2, 89, 2, 2, M.rivet); // a plain round hub (no cross shapes anywhere on the tank)
    rect(tx - 1, 86, 8, 2, M.tankLight); // mudguard
    rect(tx - 1, 88, 8, 1, M.tankDark);
  }
  // Hull front plate between the tracks: lighter glacis on top, darker lower plate
  for (let y = 85; y <= 102; y++) {
    const inset = y < 90 ? Math.round((90 - y) / 3) : 0;
    for (let x = CX - 12 + inset; x <= CX + 11 - inset; x++) {
      const c = y < 90 ? (x < CX - 9 ? M.tankLight : M.tank) : y > 99 ? M.tankDeep : x > CX + 8 ? M.tankDark : M.tank;
      set(x, y, c);
    }
  }
  rect(CX - 12, 90, 24, 1, M.tankDeep); // seam between glacis and lower plate
  for (const [rx, ry] of [[CX - 10, 92], [CX + 9, 92], [CX - 10, 99], [CX + 9, 99]] as const) set(rx, ry, M.rivet);

  // The weak spot: a jagged crack across the front plate, glowing from inside
  const crack: [number, number][] = [[CX - 5, 92], [CX - 2, 94], [CX, 93], [CX + 2, 96], [CX + 5, 98]];
  for (let i = 0; i < crack.length - 1; i++) line(cv, crack[i][0], crack[i][1], crack[i + 1][0], crack[i + 1][1], M.crackGlow, 1);
  set(CX, 94, M.crackHot);
  set(CX + 1, 95, M.crackHot);
  line(cv, CX + 2, 96, CX + 4, 94, M.tankDeep, 1); // a hairline branch

  // Turret: a squat box, mostly hidden under his chin
  for (let y = 76; y <= 86; y++)
    for (let x = CX - 13; x <= CX + 13; x++) set(x, y, x < CX - 10 ? M.tankLight : x > CX + 10 ? M.tankDark : y > 84 ? M.tankDark : M.tank);

  // ---------- His left arm (on your right): holding a palette of greys ----------
  line(cv, CX + 12, 80, CX + 26, 75, M.sleeve, 4);
  ellipse(CX + 33, 74, 7, 3.6, M.palette); // the palette
  rect(CX + 35, 72, 2, 2, hex('#e6dcc8')); // thumb hole (a square, so no cross shape)
  for (const [px, py, c] of [[CX + 29, 73, M.paintLight], [CX + 31, 76, M.paint], [CX + 34, 76, M.paintDark], [CX + 37, 75, hex('#4a4a4a')]] as const)
    cv.rect(px, py, 2, 1, c);
  ellipse(CX + 27, 75, 2, 1.8, M.pig); // trotter holding it
  set(CX + 26, 76, M.hoof);

  // ---------- His right arm (on your left): fully extended, raised about 30° above horizontal, palm down, fingers together ----------
  line(cv, CX - 12, 81, CX - 44, 66 - bob, M.sleeve, 4);
  line(cv, CX - 12, 79, CX - 43, 65 - bob, M.sleeveLight, 1);
  rect(CX - 47, 64 - bob, 3, 4, M.sleeveLight); // cuff
  // The flat trotter-hand: long, thin, straight; the cloven tip dark
  for (let k = 0; k < 8; k++) {
    const hx = CX - 48 - k;
    const hy = 64 - bob - Math.round(k * 0.55);
    set(hx, hy, M.pigLight);
    set(hx, hy + 1, M.pig);
    set(hx, hy + 2, M.pigDark);
  }
  set(CX - 56, 59 - bob, M.hoof);
  set(CX - 56, 60 - bob, M.hoof);
  set(CX - 55, 61 - bob, M.hoof);

  // ---------- The cannon: a short mantlet, the barrel sticking out on your right ----------
  const kick = gun === 'fired' ? 2 : 0; // the barrel recoils after a shot
  rect(CX + 8, 78, 8, 8, M.tankDark); // mantlet: the armoured block the barrel comes out of
  rect(CX + 8, 78, 8, 1, M.tankLight);
  for (const [rx, ry] of [[CX + 9, 79], [CX + 14, 79], [CX + 9, 84], [CX + 14, 84]] as const) set(rx, ry, M.rivet);
  const ink = hex('#1b1b1f');
  const bx0 = CX + 16;
  const bx1 = CX + 31 - kick;
  for (let x = bx0; x <= bx1; x++) {
    const yc = Math.round(82 + ((x - bx0) / (bx1 - bx0)) * 2); // pointing a little down, toward you
    set(x, yc - 2, ink); // dark edges so it stands out
    set(x, yc - 1, M.rivet);
    set(x, yc, M.trackLight);
    set(x, yc + 1, M.track);
    set(x, yc + 2, ink);
  }
  rect(CX + 22 - kick, 80, 2, 5, M.track); // a reinforcing ring
  // Muzzle brake: a fat block at the tip, the dark round bore in its face
  const my0 = 81;
  rect(bx1 - 1, my0 - 1, 6, 8, ink);
  rect(bx1, my0, 4, 6, M.trackLight);
  rect(bx1, my0, 4, 1, M.rivet);
  rect(bx1, my0 + 3, 4, 1, M.track); // its side slot
  ellipse(bx1 + 3, my0 + 3, 1.4, 2.2, hex('#0c0c0b')); // the bore
  if (gun === 'loaded') {
    // A brush rammed in, grey bristles poking out of the muzzle
    rect(bx1 + 5, my0 + 1, 4, 4, M.paint);
    rect(bx1 + 5, my0 + 1, 4, 1, M.paintLight);
    for (const dx of [6, 8]) set(bx1 + dx, my0 + 5, M.paintDark); // bristle tips
    set(bx1 + 7, my0 + 7, M.paint); // a drip
  } else {
    // A puff of grey paint where the brush shot out
    for (const [px, py, rx, ry, c] of [[bx1 + 8, my0 + 3, 3, 2.6, M.paint], [bx1 + 11, my0, 2, 1.8, M.paintLight], [bx1 + 11, my0 + 6, 1.8, 1.6, M.paintDark], [bx1 + 13, my0 + 3, 1.2, 1, M.paintLight]] as const)
      ellipse(px, py, rx, ry, c);
  }

  // ---------- The ENORMOUS pig head, popping out of the hatch (drawn K times a pig's size) ----------
  const X = (d: number) => CX + d * K;
  const Y = (d: number) => HY + d * K;
  const R = (r: number) => r * K;
  const n = (r: number) => Math.round(r * K); // a whole number of pixels
  // Floppy ears, pointing up and folding forward
  const steps = Math.ceil(9 * K);
  for (const side of [-1, 1]) {
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const ecx = X(side * (12 + t * 6));
      const ecy = Y(-11 - t * 10);
      const w = R(6 * (1 - t) + 0.6);
      for (let i = -w; i <= w; i += 0.5) set(ecx + i * 0.7, ecy + Math.abs(i) * 0.3, t > 0.75 ? M.pigDark : i * side > R(2) ? M.pigDark : M.pig);
    }
    ellipse(X(side * 15), Y(-15), R(2), R(3), M.pigDeep); // inside of the ear
  }
  // The head: a big round face, cheeks bulging out sideways
  ellipse(CX, HY, R(19), R(16), (x, y) => (x > X(14) || y > Y(12) ? M.pigDark : x < X(-14) ? M.pigLight : M.pig));
  ellipse(CX, Y(6), R(18), R(9), (x) => (x > X(13) ? M.pigDark : x < X(-14) ? M.pigLight : M.pig)); // jowls
  ellipse(X(-7), Y(-9), R(4), R(2), M.pigLight); // forehead shine

  // Tank goggles pushed up on his forehead
  rect(X(-18.5), Y(-9.5), R(37), n(1.5), M.goggleStrap);
  for (const side of [-1, 1]) {
    ellipse(X(side * 6), Y(-9), R(4), R(3), M.goggleRim);
    ellipse(X(side * 6), Y(-9), R(2.6), R(1.8), M.goggleLens);
    rect(X(side * 6) - n(1.2), Y(-10.2), n(1), n(0.6), hex('#ffffff'));
  }

  // Beady, angry little eyes and the brows above them
  for (const side of [-1, 1]) {
    const ex = Math.round(X(side * 7));
    const ey = Math.round(Y(-2));
    if (mood === 'hurt') {
      // Screwed shut: little > < marks
      const d = n(1.6);
      for (const dy of [-d, d]) line(cv, ex - d, ey + dy, ex, ey, M.eye, 1);
      for (const dy of [-d, d]) line(cv, ex + d, ey + dy, ex, ey, M.eye, 1);
    } else {
      ellipse(ex, ey, R(2.2), R(1.8), M.eyeWhite);
      const p = n(1.6);
      rect(ex - Math.floor(p / 2) + side * -1, ey - Math.floor(p / 2), p, p, M.eye); // pupils looking toward the snout: cross and cross-eyed with fury
      set(ex - Math.floor(p / 2) + side * -1, ey - Math.floor(p / 2), M.eyeWhite); // a glint
    }
    // Brows slant down toward the snout: furious (higher and wobbly when hurt)
    const b = n(3);
    if (mood === 'hurt') line(cv, ex - b, ey - n(5), ex + b, ey - n(4), M.brow, 2);
    else line(cv, ex + side * b, ey - n(mood === 'shout' ? 6.5 : 5.5), ex - side * b, ey - n(3), M.brow, 3);
  }

  // The big snout: a flat oval disc, two dark nostrils (flaring when he shouts)
  const sy = Y(5);
  ellipse(CX, sy, R(7.5), R(5), (x, y) => (y > sy + R(3) ? M.pigDeep : x < X(-5) ? M.pigLight : M.snout));
  for (const side of [-1, 1]) ellipse(X(side * 2.8), sy, R(mood === 'shout' ? 1.6 : 1.1), R(mood === 'shout' ? 2 : 1.6), M.nostril);
  rect(X(-4.5), sy - R(3), n(1.2), n(0.6), M.pigLight);

  // Mouth under the snout
  const my = MALER_MOUTH.y;
  if (mood === 'idle') {
    // A smug sneer, one corner curled up
    const w = n(7);
    for (let x = -w; x <= w; x++) {
      const curl = x > w / 2 ? -Math.round((x - w / 2) / 2) : 0;
      rect(CX + x, my + curl, 1, n(1.2), M.mouth);
    }
    rect(CX + n(5), my - n(2), n(1.2), n(1.4), M.tooth); // a little tusk
  } else if (mood === 'shout') {
    // Wide open, squealing orders: teeth top and bottom, a tongue, two small tusks
    ellipse(CX, my + R(1.2), R(8), R(3.2), M.mouth);
    rect(CX - n(6), my - n(1.6), n(12) + 1, n(1.2), M.tooth);
    rect(CX - n(4), my + n(3.4), n(8) + 1, n(0.8), M.tooth);
    ellipse(CX, my + R(2), R(4), R(1.4), M.tongue);
    for (const side of [-1, 1]) rect(CX + side * n(7) - (side < 0 ? n(1.2) : 0), my - n(3), n(1.2), n(2), M.tooth);
  } else {
    // Hurt: a wobbly grimace with clenched teeth
    const w = n(6);
    for (let x = -w; x <= w; x++) {
      const wob = Math.abs(x) % 5 === 0 ? 1 : 0;
      rect(CX + x, my + wob, 1, n(2.4), M.mouth);
      rect(CX + x, my + 1 + wob, 1, n(1.2), x % 2 ? M.tooth : shade(M.tooth, 0.85));
    }
  }
  // A small black toothbrush moustache between the snout and the mouth (it twitches when he shouts)
  if (moustache) {
    const ty = Math.round(Y(10.2)) - (mood === 'shout' ? 1 : 0);
    const w = n(2.8);
    rect(CX - w, ty, 2 * w + 1, n(1.3), M.eye);
    for (let x = -w; x <= w; x++) if (x % 2 === 0) set(CX + x, ty + n(1.3), M.eye); // bristly lower edge, so it reads as hair
    for (let x = -w + 1; x < w; x += 2) set(CX + x, ty, shade(M.eye, 1.9)); // strands
    rect(CX - w + 2, ty, n(1.2), 1, shade(M.goggleRim, 0.6)); // a glint of wax
  }

  // Rosy-angry cheeks
  for (const side of [-1, 1]) ellipse(X(side * 13), Y(5), R(2.6), R(1.8), mix(M.pig, hex('#ff5d7a'), 0.45));

  cv.outline();
  return cv.px;
}

// ---------- Armour: grey concrete slabs bolted on the hull; pizzas paint them before they break ----------

export const SLAB_W = 10;
export const SLAB_H = 8;
export const SLAB_VARIANTS = 4;
// The Painter has no talent: his daubs are only white, greys and black
const DAUBS = ['#f4f4f2', '#d0d0cc', '#7a7a76', '#4a4a48', '#1e1e1e'].map(hex);

/**
 * A slab of grey concrete with speckles and cracks. `paint` 0..3: how many of his daubs it carries
 * (3 = covered in his dull scribbles and cracked, about to break).
 */
export function generateSlab(v: number, paint = 0): Uint8ClampedArray {
  const cv = canvas(SLAB_W, SLAB_H);
  const r = rng(31 + v * 7);
  const concrete = hex('#9a9a94');
  for (let y = 0; y < SLAB_H; y++)
    for (let x = 0; x < SLAB_W; x++) {
      const n = r();
      const c = y === 0 ? shade(concrete, 1.18) : x === SLAB_W - 1 || y === SLAB_H - 1 ? shade(concrete, 0.72) : n < 0.12 ? shade(concrete, 0.82) : n > 0.93 ? shade(concrete, 1.12) : concrete;
      cv.set(x, y, c);
    }
  // Two bolts in the top corners
  for (const bx of [2, SLAB_W - 3]) cv.set(bx, 2, hex('#5a5a56'));
  // His white, grey and black daubs, more of them the more it has been hit
  const pr = rng(91 + v * 13);
  for (let s = 0; s < paint * 2; s++) {
    const col = DAUBS[Math.floor(pr() * DAUBS.length)];
    const sx = 2 + pr() * (SLAB_W - 4);
    const sy = 2 + pr() * (SLAB_H - 4);
    cv.ellipse(sx, sy, 1 + pr() * 1.2, 0.8 + pr() * 1, col);
    if (pr() < 0.6) cv.set(sx + 0.5, sy + 2, col); // a drip
  }
  // Cracks show up as it takes hits (it's about to break)
  if (paint >= 2) line(cv, 2, 0, 4, 4, shade(concrete, 0.55), 1);
  if (paint >= 3) line(cv, 7, SLAB_H - 1, 6, 4, shade(concrete, 0.55), 1);
  cv.outline(hex('#3a3a36'));
  return cv.px;
}

/** Where the slabs hang on the tiny tank (centre, art px): over the crack, the tracks, the turret, the lower plate. */
export const MALER_SLABS: { x: number; y: number }[] = [
  { x: CX, y: 94 }, // right over the crack
  { x: CX - 15, y: 96 },
  { x: CX + 15, y: 96 },
  { x: CX - 8, y: 84 },
  { x: CX - 7, y: 100 },
  { x: CX + 7, y: 100 },
];

// ---------- His volley: a thrown brush, spinning, dripping grey ----------

export const BRUSH_W = 18;
export const BRUSH_H = 7;

export function generateBrush(): Uint8ClampedArray {
  const cv = canvas(BRUSH_W, BRUSH_H);
  cv.rect(0, 2, 9, 2, M.handle);
  cv.rect(0, 3, 9, 1, M.handleDark);
  cv.ellipse(0.5, 2.5, 1, 1, M.handle);
  cv.rect(9, 1, 3, 4, M.ferrule);
  cv.rect(12, 0, 6, 6, M.paint);
  cv.rect(12, 0, 6, 1, M.paintLight);
  cv.set(17, 6, M.paintDark);
  cv.set(14, 6, M.paint);
  cv.outline();
  return cv.px;
}

// ---------- His ground attack: a giant bucket of grey paint dropped on the square ----------

export const BUCKET_W = 18;
export const BUCKET_H = 20;

/** A tin bucket brimming with grey paint, a wire handle, paint running down its side. */
export function generatePaintBucket(): Uint8ClampedArray {
  const cv = canvas(BUCKET_W, BUCKET_H);
  const tin = hex('#b9bec4');
  const tinDark = hex('#868c93');
  for (let y = 6; y < BUCKET_H; y++) {
    const half = Math.round(7 - (y - 6) * 0.15);
    for (let x = 9 - half; x < 9 + half; x++) cv.set(x, y, x < 9 - half + 2 ? shade(tin, 1.12) : x > 9 + half - 3 ? tinDark : tin);
  }
  cv.rect(2, 9, 14, 1, tinDark); // a rib
  cv.rect(2, 15, 14, 1, tinDark);
  cv.ellipse(8.5, 6, 7, 2.2, M.paintDark); // the paint inside
  cv.ellipse(8, 5.6, 5, 1.4, M.paint);
  cv.set(6, 5, M.paintLight);
  for (let y = 7; y < 13; y++) cv.set(4, y, M.paint); // a run of paint down the side
  cv.set(4, 13, M.paintDark);
  line(cv, 2, 6, 9, 0, tinDark, 1); // the wire handle
  line(cv, 9, 0, 16, 6, tinDark, 1);
  cv.outline();
  return cv.px;
}
