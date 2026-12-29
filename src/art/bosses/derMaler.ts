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

export const MALER_W = 98; // wider on the right, for the cannon
export const MALER_H = 78;
const CX = 42;
/** The crack in the hull's front plate (the weak spot), art px. */
export const MALER_CRACK = { x: CX, y: 63 };
/** The cannon's muzzle (the brushes are fired from here), art px. */
export const MALER_MUZZLE = { x: CX + 52, y: 53 };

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

  // ---------- The tank: two tracks, a sloped hull, a squat turret (no markings at all) ----------
  // Tracks, seen from the front: two tall bands of links on each side
  for (const tx of [8, 62]) {
    for (let y = 52; y <= 77; y++)
      for (let x = tx; x < tx + 14; x++) {
        const link = (y + bob) % 3 === 0;
        set(x, y, link ? M.trackLight : x === tx || x === tx + 13 ? M.tankDeep : M.track);
      }
    // The front sprocket peeking over the top of the track
    ellipse(tx + 6.5, 55, 4, 3, M.tankDark);
    rect(tx + 6, 54, 2, 2, M.rivet); // a plain round hub (no cross shapes anywhere on the tank)
    // Mudguard over the track
    rect(tx - 1, 50, 16, 2, M.tankLight);
    rect(tx - 1, 52, 16, 1, M.tankDark);
  }
  // Hull front plate between the tracks: lighter glacis on top, darker lower plate
  for (let y = 48; y <= 76; y++) {
    const inset = y < 56 ? Math.round((56 - y) / 3) : 0;
    for (let x = 22 + inset; x <= 61 - inset; x++) {
      const c = y < 56 ? (x < 26 ? M.tankLight : M.tank) : y > 73 ? M.tankDeep : x > 57 ? M.tankDark : M.tank;
      set(x, y, c);
    }
  }
  rect(22, 56, 40, 1, M.tankDeep); // seam between glacis and lower plate
  for (const [rx, ry] of [[25, 58], [58, 58], [25, 71], [58, 71], [33, 52], [50, 52]] as const) set(rx, ry, M.rivet);
  // Two headlights
  for (const hx of [28, 55]) {
    ellipse(hx, 61, 1.8, 1.6, M.tankDeep);
    set(hx - 0.5, 60.5, M.paintLight);
  }

  // The weak spot: a jagged crack across the front plate, glowing from inside
  const crack: [number, number][] = [[CX - 6, 60], [CX - 3, 62], [CX - 1, 61], [CX + 1, 64], [CX + 3, 63], [CX + 6, 66]];
  for (let i = 0; i < crack.length - 1; i++) line(cv, crack[i][0], crack[i][1], crack[i + 1][0], crack[i + 1][1], M.crackGlow, 1);
  set(CX, 62, M.crackHot);
  set(CX + 1, 63, M.crackHot);
  line(cv, CX - 1, 61, CX - 2, 58, M.tankDeep, 1); // hairline branches
  line(cv, CX + 3, 63, CX + 5, 61, M.tankDeep, 1);

  // Turret: a squat rounded box (the cannon is drawn after his arms, so it sits in front)
  for (let y = 36; y <= 50; y++) {
    const r = y < 40 ? Math.round(Math.sqrt(16 - (40 - y) ** 2)) : 4;
    for (let x = 20 + 4 - r; x <= 64 - 4 + r; x++) set(x, y, x < 24 ? M.tankLight : x > 60 ? M.tankDark : y > 48 ? M.tankDark : M.tank);
  }
  for (const rx of [24, 60]) set(rx, 46, M.rivet);
  // The open hatch lid standing up behind his head
  ellipse(CX + 16, 13, 6, 7, M.tankDark);
  ellipse(CX + 16, 13, 4, 5, M.tank);

  // ---------- His left arm (on your right): resting on the turret, holding a palette of greys ----------
  line(cv, CX + 17, 36, CX + 25, 38, M.sleeve, 4);
  ellipse(CX + 30, 37, 7, 3.6, M.palette); // the palette
  rect(CX + 32, 35, 2, 2, hex('#e6dcc8')); // thumb hole (a square, so no cross shape)
  for (const [px, py, c] of [[CX + 26, 36, M.paintLight], [CX + 28, 39, M.paint], [CX + 31, 39, M.paintDark], [CX + 34, 38, hex('#4a4a4a')]] as const)
    cv.rect(px, py, 2, 1, c);
  ellipse(CX + 24, 38, 2, 1.8, M.pig); // trotter holding it
  set(CX + 23, 39, M.hoof);

  // ---------- His right arm (on your left): fully extended, raised about 30° above horizontal, palm down, fingers together ----------
  line(cv, CX - 17, 40, CX - 30, 32 - bob, M.sleeve, 4);
  line(cv, CX - 17, 38, CX - 29, 31 - bob, M.sleeveLight, 1);
  rect(CX - 33, 30 - bob, 3, 4, M.sleeveLight); // cuff
  // The flat trotter-hand: long, thin, straight; the cloven tip dark
  for (let k = 0; k < 8; k++) {
    const hx = CX - 34 - k;
    const hy = 30 - bob - Math.round(k * 0.55);
    set(hx, hy, M.pigLight);
    set(hx, hy + 1, M.pig);
    set(hx, hy + 2, M.pigDark);
  }
  set(CX - 42, 25 - bob, M.hoof);
  set(CX - 42, 26 - bob, M.hoof);
  set(CX - 41, 27 - bob, M.hoof);

  // ---------- The cannon: the turret is turned a little toward you, the long barrel sticks out on your right ----------
  const kick = gun === 'fired' ? 2 : 0; // the barrel recoils after a shot
  rect(CX + 6, 41, 10, 9, M.tankDark); // mantlet: the armoured block the barrel comes out of
  rect(CX + 6, 41, 10, 1, M.tankLight);
  rect(CX + 7, 43, 1, 5, M.tank);
  for (const [rx, ry] of [[CX + 8, 42], [CX + 14, 42], [CX + 8, 48], [CX + 14, 48]] as const) set(rx, ry, M.rivet);
  const ink = hex('#1b1b1f');
  const bx0 = CX + 16;
  const bx1 = CX + 45 - kick;
  for (let x = bx0; x <= bx1; x++) {
    const t = (x - bx0) / (bx1 - bx0);
    const yc = Math.round(45 + t * 5); // a long gun, pointing a little down, toward you
    set(x, yc - 3, ink); // dark edges so it stands out from the turret and hull
    set(x, yc - 2, M.trackLight); // steel: darker than the tank, a bright top highlight
    set(x, yc - 1, M.rivet);
    set(x, yc, M.trackLight);
    set(x, yc + 1, M.track);
    set(x, yc + 2, ink);
  }
  for (const rx of [CX + 24, CX + 34]) rect(rx - kick, 43 + Math.round(((rx - bx0) / (bx1 - bx0)) * 5), 2, 7, M.track); // reinforcing rings
  // Muzzle brake: a fat block at the tip, the dark round bore in its face
  const my0 = 47;
  rect(bx1 - 1, my0 - 1, 7, 9, ink);
  rect(bx1, my0, 5, 7, M.trackLight);
  rect(bx1, my0, 5, 1, M.rivet);
  rect(bx1, my0 + 3, 5, 1, M.track); // its side slot
  ellipse(bx1 + 4, my0 + 3.5, 1.6, 2.6, hex('#0c0c0b')); // the bore
  if (gun === 'loaded') {
    // A brush rammed in, grey bristles poking out of the muzzle
    rect(bx1 + 6, my0 + 1, 4, 5, M.paint);
    rect(bx1 + 6, my0 + 1, 4, 1, M.paintLight);
    for (const dx of [7, 9]) set(bx1 + dx, my0 + 6, M.paintDark); // bristle tips
    set(bx1 + 8, my0 + 8, M.paint); // a drip
  } else {
    // A puff of grey paint where the brush shot out
    for (const [px, py, rx, ry, c] of [[bx1 + 9, my0 + 3, 3, 2.6, M.paint], [bx1 + 12, my0, 2, 1.8, M.paintLight], [bx1 + 12, my0 + 6, 1.8, 1.6, M.paintDark], [bx1 + 14, my0 + 3, 1.2, 1, M.paintLight]] as const)
      ellipse(px, py, rx, ry, c);
  }

  // ---------- The huge pig head, popping out of the hatch ----------
  const hy = 21; // the head stays put; the arm and tracks move
  // Floppy ears, pointing up and folding forward
  for (const side of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const w = 6 - Math.round(k * 0.6);
      for (let i = -w; i <= w; i++) set(CX + side * (12 + k * 0.6) + i * 0.7, hy - 12 - k + Math.abs(i) * 0.3, k > 6 ? M.pigDark : i * side > 2 ? M.pigDark : M.pig);
    }
    ellipse(CX + side * 15, hy - 15, 2, 3, M.pigDeep); // inside of the ear
  }
  // The head: a big round face, cheeks bulging out sideways
  ellipse(CX, hy, 19, 16, (x, y) => (x > CX + 14 || y > hy + 12 ? M.pigDark : x < CX - 14 ? M.pigLight : M.pig));
  ellipse(CX, hy + 6, 18, 9, (x) => (x > CX + 13 ? M.pigDark : x < CX - 14 ? M.pigLight : M.pig)); // jowls
  ellipse(CX - 7, hy - 9, 4, 2, M.pigLight); // forehead shine

  // Tank goggles pushed up on his forehead
  rect(CX - 18, hy - 9, 37, 2, M.goggleStrap);
  for (const side of [-1, 1]) {
    ellipse(CX + side * 6, hy - 9, 4, 3, M.goggleRim);
    ellipse(CX + side * 6, hy - 9, 2.6, 1.8, M.goggleLens);
    set(CX + side * 6 - 1, hy - 10, hex('#ffffff'));
  }

  // Beady, angry little eyes and the brows above them
  for (const side of [-1, 1]) {
    const ex = CX + side * 7;
    const ey = hy - 2;
    if (mood === 'hurt') {
      // Screwed shut: little > < marks
      line(cv, ex - 2, ey - 1, ex + side * 0, ey, M.eye, 1);
      line(cv, ex + 2, ey - 1, ex, ey, M.eye, 1);
      line(cv, ex - 2, ey + 1, ex, ey, M.eye, 1);
      line(cv, ex + 2, ey + 1, ex, ey, M.eye, 1);
    } else {
      ellipse(ex, ey, 2.2, 1.8, M.eyeWhite);
      rect(ex - 1 + (side < 0 ? 1 : 0), ey - 1, 2, 2, M.eye);
    }
    // Brows slant down toward the snout: furious (higher and wobbly when hurt)
    if (mood === 'hurt') line(cv, ex - 3, ey - 5, ex + 3, ey - 4, M.brow, 1);
    else line(cv, ex + side * 3, ey - (mood === 'shout' ? 7 : 6), ex - side * 3, ey - 3, M.brow, 1);
  }

  // The big snout: a flat oval disc, two dark nostrils (flaring when he shouts)
  const sy = hy + 5;
  ellipse(CX, sy, 7.5, 5, (x, y) => (y > sy + 3 ? M.pigDeep : x < CX - 5 ? M.pigLight : M.snout));
  for (const side of [-1, 1]) ellipse(CX + side * 2.8, sy, mood === 'shout' ? 1.6 : 1.1, mood === 'shout' ? 2 : 1.6, M.nostril);
  set(CX - 4, sy - 3, M.pigLight);

  // Mouth under the snout
  const my = hy + 14;
  if (mood === 'idle') {
    // A smug sneer, one corner curled up
    for (let x = -7; x <= 7; x++) set(CX + x, my + (x > 3 ? -Math.round((x - 3) / 2) : 0), M.mouth);
    set(CX + 5, my - 1, M.tooth); // a little tusk
  } else if (mood === 'shout') {
    // Wide open, squealing orders: teeth top and bottom, a tongue, two small tusks
    ellipse(CX, my + 1, 8, 3.6, M.mouth);
    rect(CX - 6, my - 2, 13, 1, M.tooth);
    rect(CX - 4, my + 4, 9, 1, M.tooth);
    ellipse(CX, my + 2.5, 4, 1.4, M.tongue);
    for (const side of [-1, 1]) {
      set(CX + side * 7, my - 3, M.tooth);
      set(CX + side * 7, my - 4, M.tooth);
    }
  } else {
    // Hurt: a wobbly grimace with clenched teeth
    for (let x = -6; x <= 6; x++) {
      rect(CX + x, my + (x % 3 === 0 ? 1 : 0), 1, 3, M.mouth);
      set(CX + x, my + 1 + (x % 3 === 0 ? 1 : 0), x % 2 ? M.tooth : shade(M.tooth, 0.85));
    }
  }
  // A small black toothbrush moustache between the snout and the mouth (it twitches when he shouts)
  if (moustache) {
    const ty = hy + 11 - (mood === 'shout' ? 1 : 0);
    rect(CX - 3, ty, 7, 2, M.eye);
    rect(CX - 2, ty + 2, 5, 1, M.eye);
    set(CX - 1, ty, shade(M.goggleRim, 0.6)); // a glint of wax
  }

  // Rosy-angry cheeks
  for (const side of [-1, 1]) ellipse(CX + side * 13, hy + 5, 2.6, 1.8, mix(M.pig, hex('#ff5d7a'), 0.45));

  cv.outline();
  return cv.px;
}

// ---------- Armour: grey concrete slabs bolted on the hull; pizzas paint them before they break ----------

export const SLAB_W = 14;
export const SLAB_H = 12;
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
  for (let s = 0; s < paint * 3; s++) {
    const col = DAUBS[Math.floor(pr() * DAUBS.length)];
    const sx = 2 + pr() * (SLAB_W - 4);
    const sy = 2 + pr() * (SLAB_H - 4);
    cv.ellipse(sx, sy, 1.6 + pr() * 1.6, 1.2 + pr() * 1.4, col);
    if (pr() < 0.6) cv.set(sx + 0.5, sy + 2.5, col); // a drip
  }
  // Cracks show up as it takes hits (it's about to break)
  if (paint >= 2) line(cv, 3, 0, 6, 5, shade(concrete, 0.55), 1);
  if (paint >= 3) line(cv, 10, SLAB_H - 1, 8, 6, shade(concrete, 0.55), 1);
  cv.outline(hex('#3a3a36'));
  return cv.px;
}

/** Where the slabs hang on the tank (centre, art px): across the glacis, the turret sides and the track guards. */
export const MALER_SLABS: { x: number; y: number }[] = [
  { x: 42, y: 60 }, // right over the crack
  { x: 15, y: 60 },
  { x: 69, y: 60 },
  { x: 32, y: 69 },
  { x: 52, y: 69 },
  { x: 26, y: 45 },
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
