import { canvas, hex, outlineBuffer, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';
/**
 * Lady Bufala (the Rome boss) as a giant floating concrete head with hair made of torn
 * propaganda posters. Original character: grotesque, furious, screaming.
 * Pure pixel buffer (no Phaser) so it can be previewed outside the game.
 */

export const HEAD_W = 56;
export const HEAD_H = 58;
/** Mouth centre in logical pixels (the weak spot shows here). */
export const MOUTH = { x: 28, y: 42 };



const P = {
  outline: hex('#1b1b1f'),
  stone: hex('#b8b0a3'), // concrete skin
  stoneLight: hex('#d3ccbf'),
  stoneShadow: hex('#8f877b'),
  stoneDeep: hex('#6e675d'),
  paper: ['#f2d98b', '#e8c766', '#f6e7b0', '#d9b95a'].map(hex), // poster-strip hair
  paperShadow: hex('#b8963f'),
  ink: hex('#3a3a44'),
  red: hex('#e63946'),
  eye: hex('#ffd166'),
  eyeHot: hex('#fff3b0'),
  mouth: hex('#3d0a10'),
  tongue: hex('#c1121f'),
  teeth: hex('#f4f1ea'),
  teethShadow: hex('#c9c2b1'),
  lip: hex('#a8203a'), // lipstick
  lipLight: hex('#d9475f'),
  blush: hex('#c9958c'),
};

const EMPTY = 0;
const HAIR = 1;
const FACE = 2;

export function generateBufalaHead(state: BossMood, cracks: number): Uint8ClampedArray {
  const W = HEAD_W;
  const H = HEAD_H;
  const color: (RGB | null)[] = new Array(W * H).fill(null);
  const region = new Uint8Array(W * H);
  let seed = 11;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const inB = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
  const put = (x: number, y: number, c: RGB, r?: number): void => {
    x = Math.round(x);
    y = Math.round(y);
    if (!inB(x, y)) return;
    color[y * W + x] = c;
    if (r !== undefined) region[y * W + x] = r;
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: RGB, thick = 1): void => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      for (let t = 0; t < thick; t++) put(x, y + t, c);
    }
  };

  // ---- Hair: a mane of vertical poster strips ----
  const hcx = 28;
  const hcy = 25;
  for (let x = 1; x < W - 1; x++) {
    const strip = Math.floor(x / 4);
    const base = P.paper[strip % P.paper.length];
    const edge = Math.abs(x - hcx) / 27;
    let end = 44 + ((strip * 7) % 9) + (edge > 0.6 ? 4 : 0); // ragged ends, longer at the sides
    if (Math.abs(x - hcx) < 12) end = Math.min(end, 46); // keep the hair behind the jaw
    for (let y = 1; y < Math.min(end, H - 2); y++) {
      const dx = (x - hcx) / 27;
      const dy = (y - hcy) / 25;
      if (dy < 0 && dx * dx + dy * dy > 1) continue; // round top
      let c = base;
      if (x % 4 === 3) c = P.paperShadow; // gap between strips
      else if (edge > 0.8) c = P.paperShadow;
      put(x, y, c, HAIR);
    }
    // Torn-poster details: red headers and lines of "text"
    const isHair = (yy: number) => region[yy * W + x] === HAIR && region[yy * W + x + 1] === HAIR;
    const ry0 = 6 + (strip % 3) * 3;
    if (strip % 2 === 0 && x % 4 === 1 && isHair(ry0)) {
      put(x, ry0, P.red);
      put(x + 1, ry0, P.red);
    }
    const iy = 30 + (strip % 4) * 3;
    if (strip % 3 === 1 && x % 4 !== 3 && region[iy * W + x] === HAIR) put(x, iy, P.ink);
  }

  // ---- Face: concrete oval ----
  const fcx = 28;
  const fcy = 32;
  const rx = 17;
  const ry = 21;
  for (let y = fcy - ry; y <= fcy + ry; y++) {
    for (let x = fcx - rx; x <= fcx + rx; x++) {
      const dy = (y - fcy) / ry;
      // Softer, narrower jaw tapering to a small chin
      const taper = 1 - 0.22 * Math.max(0, dy) ** 1.6;
      const dx = (x - fcx) / (rx * taper);
      if (dx * dx + dy * dy > 1) continue;
      // Broken, jagged jaw line
      if (y > fcy + ry - 2 && (x * 5 + y * 3) % 7 < 3) continue;
      let c = P.stone;
      if (dx > 0.62) c = P.stoneShadow;
      else if (dx < -0.7) c = P.stoneShadow;
      else if (dx < -0.2 && dy > -0.2 && dy < 0.1) c = P.stoneLight; // cheekbone highlight
      if (Math.abs(dx) > 0.35 && Math.abs(dx) < 0.62 && dy > 0.08 && dy < 0.2) c = P.blush;
      put(x, y, c, FACE);
    }
  }

  // Fringe of poster strips over the forehead, with a centre parting
  for (let x = fcx - rx + 2; x <= fcx + rx - 2; x++) {
    const strip = Math.floor(x / 4);
    const depth = 16 + ((strip * 5) % 3) - Math.floor(Math.abs(x - fcx) / 8);
    for (let y = fcy - ry; y < depth; y++) {
      put(x, y, x % 4 === 3 ? P.paperShadow : P.paper[strip % P.paper.length], HAIR);
    }
  }

  // ---- Forehead wrinkles & furrow ----
  line(26, 22, 27, 25, P.stoneShadow); // a frown, but smooth skin
  line(30, 22, 29, 25, P.stoneShadow);

  // ---- Eyes ----
  if (state === 'hurt') {
    // Squeezed shut: > <
    line(17, 26, 22, 28, P.outline);
    line(17, 30, 22, 28, P.outline);
    line(39, 26, 34, 28, P.outline);
    line(39, 30, 34, 28, P.outline);
  } else if (state === 'shout') {
    // Wide open, glaring: big hot eyes, tiny pupils, heavy eyeliner
    for (const [ex, dir] of [[20.5, 1], [35.5, -1]] as const) {
      for (let i = -3; i <= 3; i++) {
        const top = Math.abs(i) === 3 ? 28 : 27;
        for (let y = top; y <= 30; y++) put(ex + i, y, y === 27 || Math.abs(i) === 3 ? P.eye : P.eyeHot);
      }
      put(ex + dir * 0.5, 28, P.outline); // pinprick pupil, staring at you
      put(ex + dir * 0.5, 29, P.outline);
      line(ex - 3, 26, ex + 3, 26, P.outline);
      put(ex - 4 * dir, 26, P.outline);
      put(ex - 5 * dir, 25, P.outline);
      line(ex - 2, 31, ex + 2, 31, P.stoneShadow); // bags under the eyes
    }
  } else {
    for (const [ex, dir] of [[20.5, 1], [35.5, -1]] as const) {
      // Narrowed glowing slit, tilted down towards the nose
      for (let i = -3; i <= 3; i++) {
        const y = 28 + (i * dir > 0 ? 1 : 0);
        put(ex + i, y, P.eye);
        put(ex + i, y + 1, i === 0 || i === dir ? P.eyeHot : P.eye);
      }
      put(ex + dir, 28 + (dir > 0 ? 1 : 0), P.outline); // pupil
      put(ex + dir, 29 + (dir > 0 ? 1 : 0), P.outline);
      // Eyeliner along the upper lid + lashes flicking up at the outer corner
      const outer = ex - 4 * dir;
      line(ex - 3, 27, ex + 3, 27, P.outline);
      put(outer, 27, P.outline);
      put(outer - dir, 26, P.outline);
      put(outer, 26, P.outline);
      put(outer - dir, 25, P.outline);
    }
  }

  // ---- Brows: thin, arched, still plunging in anger (shouting: thick, steep, knotted) ----
  if (state === 'shout') {
    line(14, 20, 18, 19, P.outline, 2);
    line(18, 19, 26, 25, P.outline, 3);
    line(42, 20, 38, 19, P.outline, 2);
    line(38, 19, 30, 25, P.outline, 3);
    // Deep furrows between the brows and up the forehead
    line(27, 21, 27, 26, P.stoneDeep);
    line(29, 21, 29, 26, P.stoneDeep);
    line(25, 18, 31, 18, P.stoneShadow);
  } else {
    line(15, 22, 18, 20, P.outline, 2);
    line(18, 20, 25, 24, P.outline, 2);
    line(41, 22, 38, 20, P.outline, 2);
    line(38, 20, 31, 24, P.outline, 2);
  }

  // ---- Nose: snarl ----
  // Small, neat nose with flared nostrils
  line(27, 29, 27, 33, P.stoneShadow);
  put(26, 34, P.outline);
  put(30, 34, P.outline);
  line(27, 35, 29, 35, P.stoneLight);
  line(24, 35, 22, 38, P.stoneShadow); // faint snarl lines
  line(32, 35, 34, 38, P.stoneShadow);
  if (state === 'shout') {
    // Wrinkled nose, deep snarl lines down to the mouth
    line(25, 30, 26, 31, P.stoneDeep);
    line(31, 30, 30, 31, P.stoneDeep);
    line(24, 34, 20, 40, P.stoneDeep);
    line(32, 34, 36, 40, P.stoneDeep);
  }

  // ---- Mouth: screaming, narrow at the top and wide at the bottom (corners pulled down) ----
  const wide = state !== 'idle';
  const mw = state === 'shout' ? 23 : wide ? 19 : 14;
  const mh = state === 'shout' ? 13 : wide ? 10 : 6;
  const mTop = MOUTH.y - Math.floor(mh / 2);
  for (let j = 0; j < mh; j++) {
    const t = j / (mh - 1);
    const half = (mw / 2) * (0.6 + 0.4 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2)) - (j === mh - 1 ? 1 : 0);
    for (let x = Math.round(MOUTH.x - half); x <= Math.round(MOUTH.x + half); x++) {
      let c = P.mouth;
      if (j < (wide ? 2 : 1) + 1 && j > 0) c = (x + j) % 4 === 0 ? P.teethShadow : P.teeth; // top teeth
      else if (j === mh - 1 || (wide && j === mh - 2 && x % 3 !== 0)) c = P.teeth; // bottom teeth
      else if (j > mh / 2 && Math.abs(x - MOUTH.x) < half - 2) c = P.tongue;
      put(x, mTop + j, c, FACE);
    }
  }
  // Lipstick lips: sides, a full upper lip with a cupid's bow, a full lower lip
  for (let j = 0; j <= mh; j++) {
    const t = Math.min(1, j / (mh - 1));
    const half = (mw / 2) * (0.6 + 0.4 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2)) + 1;
    put(MOUTH.x - half, mTop + j, P.lip);
    put(MOUTH.x + half, mTop + j, P.lip);
  }
  const top = mw * 0.3 + 1;
  line(MOUTH.x - top, mTop - 1, MOUTH.x + top, mTop - 1, P.lip);
  line(MOUTH.x - top + 1, mTop - 2, MOUTH.x - 1, mTop - 2, P.lipLight);
  line(MOUTH.x + 1, mTop - 2, MOUTH.x + top - 1, mTop - 2, P.lipLight); // gap = cupid's bow
  line(MOUTH.x - mw / 2 + 1, mTop + mh, MOUTH.x + mw / 2 - 1, mTop + mh, P.lip);
  line(MOUTH.x - mw / 2 + 2, mTop + mh + 1, MOUTH.x + mw / 2 - 2, mTop + mh + 1, P.lipLight);
  // Corners dragged down into the chin (still furious)
  line(MOUTH.x - mw / 2 - 1, mTop + mh - 1, MOUTH.x - mw / 2 - 2, mTop + mh + 1, P.stoneShadow);
  line(MOUTH.x + mw / 2 + 1, mTop + mh - 1, MOUTH.x + mw / 2 + 2, mTop + mh + 1, P.stoneShadow);

  // ---- Cracks: one more per life point lost ----
  const CRACKS = [
    [[14, 33], [18, 36], [17, 41], [21, 46]],
    [[42, 20], [39, 26], [41, 31], [38, 37], [40, 42]],
    [[24, 48], [27, 51], [31, 49], [33, 52]],
  ];
  for (const path of CRACKS.slice(0, cracks)) {
    for (let i = 0; i < path.length - 1; i++) line(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], P.outline);
  }

  // ---- Floating debris under the broken jaw ----
  for (const [dx, dy] of [[20, 55], [27, 56], [34, 54], [24, 57]]) {
    put(dx, dy, P.stoneShadow, FACE);
    put(dx + 1, dy, P.stone, FACE);
  }
  void rand;

  // ---- Outline pass: thick fumetto contour around everything + hair/face border ----
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let c = color[i];
      const r = region[i];
      const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ox, oy]) =>
        inB(x + ox, y + oy) ? region[(y + oy) * W + x + ox] : EMPTY,
      );
      if (r === EMPTY && neighbours.some((n) => n !== EMPTY)) c = P.outline;
      else if (r === FACE && neighbours.some((n) => n === HAIR)) c = P.outline;
      if (!c) continue;
      out[i * 4] = c[0];
      out[i * 4 + 1] = c[1];
      out[i * 4 + 2] = c[2];
      out[i * 4 + 3] = 255;
    }
  }
  return out;
}

// ---------------- Microphone (her sound-wave attack) ----------------

export const MIC_W = 9;
export const MIC_H = 20;

/** A stage microphone: round grille on top, a silver band, a black handle with a red light. */
export function generateMicrophone(): Uint8ClampedArray {
  const cv = canvas(MIC_W, MIC_H);
  const grille = hex('#4a4a55');
  const mesh = hex('#8d8d96');
  cv.ellipse(4, 4, 3.6, 3.6, (x, y) => ((x + y) % 2 === 0 ? mesh : grille));
  cv.set(3, 2, hex('#e8e8ee')); // shine
  cv.rect(2, 8, 5, 2, hex('#c9ced6'));
  for (let y = 10; y < MIC_H - 1; y++) {
    const w = y < 14 ? 4 : 3;
    cv.rect(Math.floor((MIC_W - w) / 2), y, w, 1, P.outline);
    cv.set(Math.floor((MIC_W - w) / 2), y, hex('#3a3a44'));
  }
  cv.set(5, 12, P.red);
  cv.outline();
  return cv.px;
}

// ---------------- Body & tentacles ----------------

export const BODY_W = 26;
export const BODY_H = 18;

const fill = (out: Uint8ClampedArray, W: number, x: number, y: number, c: RGB): void => {
  const o = (y * W + x) * 4;
  out[o] = c[0];
  out[o + 1] = c[1];
  out[o + 2] = c[2];
  out[o + 3] = 255;
};

/** Small hunched torso the tentacles sprout from, with a couple of poster scraps glued on. */
export function generateBufalaBody(): Uint8ClampedArray {
  const W = BODY_W;
  const H = BODY_H;
  const px = new Uint8ClampedArray(W * H * 4);
  const cx = W / 2;
  const cy = H / 2 + 1;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const dx = (x + 0.5 - cx) / (W / 2 - 1);
      const dy = (y + 0.5 - cy) / (H / 2 - 1);
      if (dx * dx + dy * dy > 1) continue;
      let c = P.stone;
      if (dy > 0.35) c = P.stoneShadow;
      else if (dx < -0.4 && dy < 0) c = P.stoneLight;
      if (dy > 0.7) c = P.stoneDeep;
      fill(px, W, x, y, c);
    }
  }
  // Poster scraps
  for (const [x0, y0, w, h] of [[5, 5, 5, 6], [15, 4, 6, 5]]) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) fill(px, W, x, y, y === y0 ? P.red : P.paper[(x + y) % 3]);
    fill(px, W, x0 + 1, y0 + 2, P.ink);
    fill(px, W, x0 + 2, y0 + 3, P.ink);
  }
  outlineBuffer(px, W, H, P.outline);
  return px;
}

/** Round tentacle segment of logical radius r (size 2r+3), with a sucker on the bigger ones. */
export function generateTentacleSegment(r: number): { px: Uint8ClampedArray; size: number } {
  const size = r * 2 + 3;
  const px = new Uint8ClampedArray(size * size * 4);
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - c;
      const dy = y + 0.5 - c;
      const d = Math.hypot(dx, dy);
      if (d > r + 0.4) continue;
      let col = P.stone;
      if (dy > r * 0.3) col = P.stoneShadow; // underside
      if (dx < -r * 0.2 && dy < -r * 0.2) col = P.stoneLight; // top-left light
      fill(px, size, x, y, col);
    }
  }
  if (r >= 3) {
    // Sucker: a pale ring on the underside
    fill(px, size, Math.floor(c), Math.floor(c + r * 0.4), P.paper[2]);
    fill(px, size, Math.floor(c) - 1, Math.floor(c + r * 0.4), P.stoneDeep);
  }
  outlineBuffer(px, size, size, P.outline);
  return { px, size };
}

/** Segment radii from base to tip (logical px). */
export const TENTACLE_RADII = [5, 4, 4, 3, 3, 2, 2, 1];

/** Where each tentacle leaves the body (degrees: 0 = right, 90 = down) and its wave phase. */
const TENTACLE_BASES = [
  { deg: 165, phase: 0.0 },
  { deg: 135, phase: 1.7 },
  { deg: 105, phase: 3.1 },
  { deg: 75, phase: 0.9 },
  { deg: 45, phase: 2.4 },
  { deg: 15, phase: 4.0 },
];

export interface Segment {
  x: number;
  y: number;
  r: number;
}

/**
 * Tentacle segment positions at time `t` (ms), in logical px relative to the body centre.
 * `agitation` 1 = calm sway, 2+ = flailing (shouting / hurt).
 */
export function tentaclePose(t: number, agitation = 1): Segment[][] {
  const speed = 0.0025 * (0.7 + agitation * 0.5);
  const amp = 0.28 * agitation;
  return TENTACLE_BASES.map(({ deg, phase }) => {
    let a = (deg * Math.PI) / 180;
    let x = Math.cos(a) * 10;
    let y = Math.sin(a) * 6 + 2;
    const segs: Segment[] = [];
    TENTACLE_RADII.forEach((r, i) => {
      segs.push({ x, y, r });
      const next = TENTACLE_RADII[i + 1] ?? r;
      a += Math.sin(t * speed + phase + i * 0.7) * amp; // ripple travelling down the arm
      a += (Math.PI / 2 - a) * 0.06; // droop under its own weight
      const step = (r + next) * 0.85;
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
    });
    return segs;
  });
}

// =====================================================================
// Her armour (campaign posters) and projectiles (leaflets)
// =====================================================================

const C = {
  outline: hex('#1b1b1f'),
  paper: hex('#f4ecd8'),
  paperShade: hex('#d9ccae'),
  paperDeep: hex('#b8a988'),
  ink: hex('#5a5a66'),
  tape: hex('#e9dfa8'),
  red: hex('#d62839'),
  blue: hex('#2b59c3'),
  gold: hex('#e0a526'),
  lip: hex('#c9184a'),
  white: hex('#ffffff'),
};

// ---------------- Posters ----------------

export const POSTER_W = 11;
export const POSTER_H = 14;
export const POSTER_VARIANTS = 3;

/**
 * Campaign poster with a torn bottom edge and tape on the top corners.
 * 0: red band + big "!"   1: blue band + her lipstick smile   2: gold band + star and slogan lines
 */
export function generatePoster(variant: number): Uint8ClampedArray {
  const cv = canvas(POSTER_W, POSTER_H);
  const torn = [13, 13, 12, 13, 13, 13, 12, 12, 13, 13, 13]; // last paper row per column
  // Paper (inside a 1px border left for the outline)
  for (let x = 1; x < POSTER_W - 1; x++) {
    for (let y = 1; y <= torn[x] - 1; y++) {
      cv.set(x, y, x === POSTER_W - 2 || y === torn[x] - 1 ? C.paperShade : C.paper);
    }
  }
  const band = [C.red, C.blue, C.gold][variant % 3];
  for (let x = 1; x < POSTER_W - 1; x++) for (let y = 1; y <= 3; y++) cv.set(x, y, band);
  // Unreadable headline in the band
  for (const x of [3, 4, 6, 7]) cv.set(x, 2, C.white);

  if (variant % 3 === 0) {
    // Big exclamation mark
    for (let y = 5; y <= 8; y++) {
      cv.set(4, y, C.red);
      cv.set(5, y, C.red);
    }
    cv.set(4, 10, C.red);
    cv.set(5, 10, C.red);
    cv.set(7, 6, C.ink);
    cv.set(7, 8, C.ink); // small print
  } else if (variant % 3 === 1) {
    // Her lipstick smile: a "trust me" grin
    for (const [x, y] of [[2, 6], [3, 7], [4, 8], [5, 8], [6, 8], [7, 7], [8, 6]]) cv.set(x, y, C.lip);
    for (const [x, y] of [[4, 7], [5, 7], [6, 7]]) cv.set(x, y, C.white);
    for (const x of [2, 3, 4, 6, 7]) cv.set(x, 10, C.ink);
  } else {
    // Star + slogan lines
    const star = ['....#....', '...###...', '#########', '.#######.', '..##.##..', '.##...##.'];
    star.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && cv.set(x + 1, y + 4, C.gold)));
    for (const x of [2, 3, 4, 5, 6, 7, 8]) cv.set(x, 10, C.ink);
  }
  // A wrinkle
  cv.set(8, 5, C.paperShade);
  cv.set(8, 9, C.paperShade);
  cv.outline(C.outline);
  // Tape over the top corners (on top of the outline)
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [9, 0], [10, 0], [9, 1], [10, 1]]) cv.set(x, y, C.tape, 230);
  return cv.px;
}

// ---------------- Flyers ----------------

export const FLYER_W = 7;
export const FLYER_H = 7;

/** A small leaflet with a dog-eared corner (it spins and flips in flight). */
export function generateFlyer(): Uint8ClampedArray {
  const cv = canvas(FLYER_W, FLYER_H);
  for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) cv.set(x, y, C.paper);
  for (let x = 1; x < 6; x++) cv.set(x, 1, C.red);
  cv.set(2, 3, C.ink);
  cv.set(3, 3, C.ink);
  cv.set(4, 3, C.ink);
  cv.set(2, 4, C.ink);
  cv.set(3, 4, C.ink);
  cv.set(5, 5, C.paperDeep); // folded corner
  cv.set(4, 5, C.paperShade);
  cv.set(5, 4, C.paperShade);
  cv.outline(C.outline);
  return cv.px;
}
