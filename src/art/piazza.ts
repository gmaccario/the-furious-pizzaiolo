/**
 * Procedural Roman piazza: the Colosseum, travertine sidewalk and
 * "sampietrini" cobblestones. Pure pixel buffer (no Phaser), so it can be
 * previewed outside the game. Rendered at logical resolution, scaled up in-game.
 */

export const PIAZZA_W = 480;
export const PIAZZA_H = 270;
/** Logical pixels covered by facades + sidewalk: characters walk below this. */
export const FACADE_H = 72;

type RGB = [number, number, number];

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

const C = {
  outline: hex('#2a2320'),
  cornice: hex('#efe3cf'),
  window: hex('#2b2b35'),
  windowLit: hex('#43435a'),
  shutter: hex('#4f772d'),
  shutterDark: hex('#3a5a20'),
  door: hex('#4a2e1d'),
  travertine: hex('#ddd3c0'),
  travertineDark: hex('#bfb39c'),
  curb: hex('#9c917e'),
  mortar: hex('#3d3935'),
  stones: ['#7a6a5c', '#6b5d52', '#857464', '#5f544b', '#8a7868'].map(hex),
  ring: hex('#cfc4ae'),
  weed: hex('#5a8f3a'),
  awningA: hex('#d62828'),
  awningB: hex('#f6f3ea'),
};

const COLOSSEUM = {
  stone: hex('#d9c7a3'), // travertine
  light: hex('#eadcbd'),
  shadow: hex('#b39d78'),
  dark: hex('#8c7656'),
  arch: hex('#4a3b2c'), // arch interior
  deep: hex('#2e251c'),
  brick: hex('#a86c4c'), // exposed inner ring
  brickDark: hex('#7a4a33'),
  skyTop: hex('#8fc9e8'),
  skyBottom: hex('#d3ecf6'),
  cloud: hex('#ffffff'),
};

/** Small deterministic RNG so the piazza looks the same every time. */
function rng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Returns RGBA pixels (PIAZZA_W x PIAZZA_H). */
export function generatePiazza(seed = 7): Uint8ClampedArray {
  const W = PIAZZA_W;
  const H = PIAZZA_H;
  const out = new Uint8ClampedArray(W * H * 4);
  const rand = rng(seed);
  const pick = <T>(a: T[]): T => a[Math.floor(rand() * a.length)];
  const shade = ([r, g, b]: RGB, f: number): RGB => [r * f, g * f, b * f];

  const set = (x: number, y: number, c: RGB): void => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    out[o] = c[0];
    out[o + 1] = c[1];
    out[o + 2] = c[2];
    out[o + 3] = 255;
  };
  const rect = (x: number, y: number, w: number, h: number, c: RGB): void => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c);
  };

  // ---- Cobblestones (sampietrini) with a travertine ring in the middle ----
  const cx = W / 2;
  const cy = FACADE_H + (H - FACADE_H) / 2;
  const STONE = 6;
  for (let row = 0; (row - 1) * STONE < H; row++) {
    const offset = row % 2 ? STONE / 2 : 0;
    for (let col = -1; col * STONE < W; col++) {
      const x0 = col * STONE + offset;
      const y0 = FACADE_H + row * STONE;
      const mx = x0 + STONE / 2;
      const my = y0 + STONE / 2;
      const d = Math.hypot(mx - cx, (my - cy) * 1.6); // ellipse: ¾ view squash
      const inRing = (d > 66 && d < 80) || (d > 116 && d < 126);
      const base = inRing ? C.ring : pick(C.stones);
      rect(x0, y0, STONE, STONE, C.mortar);
      rect(x0, y0, STONE - 1, STONE - 1, base);
      set(x0, y0, shade(base, 1.18)); // top-left highlight
      set(x0 + STONE - 2, y0 + STONE - 2, shade(base, 0.85));
      if (!inRing && rand() < 0.015) set(x0 + STONE - 1, y0 + STONE - 1, C.weed);
    }
  }

  // ---- Sidewalk ----
  rect(0, FACADE_H - 9, W, 7, C.travertine);
  for (let x = 0; x < W; x += 16) rect(x, FACADE_H - 9, 1, 7, C.travertineDark);
  rect(0, FACADE_H - 2, W, 2, C.curb);

  // ---- The Colosseum ----
  drawColosseum(set, rect, rand, FACADE_H - 9);


  return out;
}

/** Desaturated copy: how Rome looks while La Rete controls it. */
export function toGrey(src: Uint8ClampedArray, amount = 1): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  for (let i = 0; i < src.length; i += 4) {
    const l = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    const grey = l * 0.85 + 10; // a bit darker & flatter: gloomier
    for (let c = 0; c < 3; c++) out[i + c] = src[i + c] + (grey - src[i + c]) * amount;
    out[i + 3] = src[i + 3];
  }
  return out;
}

type SetPixel = (x: number, y: number, c: RGB) => void;
type FillRect = (x: number, y: number, w: number, h: number, c: RGB) => void;

/**
 * A curved, partly ruined Colosseum across the top of the screen.
 * Bays get narrower and darker towards the edges to fake the curve; on the
 * right the outer wall is broken and the brick inner ring shows behind it.
 */
function drawColosseum(set: SetPixel, rect: FillRect, rand: () => number, bottom: number): void {
  const W = PIAZZA_W;
  const K = COLOSSEUM;
  const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
  const shade = ([r, g, b]: RGB, f: number): RGB => [r * f, g * f, b * f];

  // Sky with a couple of clouds
  for (let y = 0; y < bottom; y++) rect(0, y, W, 1, mix(K.skyTop, K.skyBottom, y / bottom));
  for (const [cx, cy, n] of [[70, 6, 5], [400, 4, 6], [250, 3, 3]]) {
    for (let i = 0; i < n; i++) rect(cx + i * 4 - (i % 2) * 2, cy - (i % 2), 8, 3, K.cloud);
  }

  // Tiers, top to bottom: attic + three arcades. y ranges in logical pixels.
  const tiers = [
    { y0: 0, y1: 10, attic: true },
    { y0: 10, y1: 25, attic: false },
    { y0: 25, y1: 43, attic: false },
    { y0: 43, y1: bottom, attic: false },
  ];

  // Ruin profile: top of the outer wall for each column
  const ruinStart = 300;
  const outerTop = (x: number): number => {
    if (x < ruinStart) return 0;
    if (x < ruinStart + 50) return Math.round(((x - ruinStart) / 50) * 25) + Math.floor(rand() * 3);
    return 25 + Math.floor(rand() * 3);
  };
  // The top edge dips towards the sides: reads as an oval seen from the piazza
  const curve = (x: number): number => Math.round(7 * ((x - W / 2) / (W / 2)) ** 2);
  const tops = Array.from({ length: W }, (_, x) => Math.max(outerTop(x), curve(x)));

  // Inner ring (brick) visible above the broken outer wall
  for (let x = ruinStart + 10; x < W; x++) {
    const innerTop = 12 + Math.floor(rand() * 2) + (x > 440 ? Math.floor((x - 440) / 8) : 0);
    for (let y = innerTop; y < tops[x]; y++) set(x, y, (x + y * 3) % 9 === 0 ? K.brickDark : K.brick);
    if (x % 12 < 5 && tops[x] - innerTop > 6) {
      for (let y = innerTop + 4; y < tops[x]; y++) set(x, y, K.deep); // inner arches
    }
  }

  // Bays: project a cylinder so arches narrow towards the edges
  const maxTheta = Phaser_DegToRad(72);
  const R = W / 2 / Math.sin(maxTheta);
  const BAYS = 22;
  const xs = Array.from({ length: BAYS + 1 }, (_, i) => {
    const theta = -maxTheta + (2 * maxTheta * i) / BAYS;
    return Math.round(W / 2 + R * Math.sin(theta));
  });

  for (let b = 0; b < BAYS; b++) {
    const x0 = xs[b];
    const x1 = xs[b + 1];
    const bw = x1 - x0;
    const theta = -maxTheta + (2 * maxTheta * (b + 0.5)) / BAYS;
    const light = 0.78 + 0.22 * Math.cos(theta); // edges turn away from the light
    const stone = shade(K.stone, light);

    for (const t of tiers) {
      // Wall
      for (let x = x0; x < x1; x++) {
        for (let y = Math.max(t.y0, tops[x]); y < t.y1; y++) set(x, y, stone);
      }
      // Cornice at the top of the tier
      for (let x = x0; x < x1; x++) {
        if (tops[x] <= t.y0) {
          set(x, t.y0, shade(K.light, light));
          set(x, t.y0 + 1, shade(K.shadow, light));
        }
      }
      // Half-column between bays
      for (let y = t.y0 + 2; y < t.y1; y++) {
        if (tops[x0] <= y) set(x0, y, shade(K.light, light));
        if (tops[x0 + 1] <= y) set(x0 + 1, y, shade(K.shadow, light));
      }

      if (t.attic) {
        // Small square windows on every other bay
        if (b % 2 === 0 && bw > 8) {
          const wx = x0 + Math.floor(bw / 2) - 1;
          for (let y = 4; y < 7; y++) for (let x = wx; x < wx + 3; x++) if (tops[x] <= y) set(x, y, K.arch);
        }
        continue;
      }

      // Arch opening with a round top
      const inset = Math.max(2, Math.round(bw * 0.22));
      const ox0 = x0 + inset;
      const ow = bw - inset * 2;
      if (ow < 3) continue;
      const r = ow / 2;
      const top = t.y0 + 3;
      const floor = t === tiers[tiers.length - 1] ? t.y1 : t.y1 - 1;
      for (let y = top; y < floor; y++) {
        const dy = top + r - y;
        const half = dy > 0 ? Math.sqrt(Math.max(0, r * r - dy * dy)) : r;
        for (let x = Math.ceil(ox0 + r - half); x < ox0 + r + half; x++) {
          if (tops[x] > y) continue;
          set(x, y, x === Math.ceil(ox0 + r - half) ? K.deep : K.arch);
        }
      }
      // Weathering stains
      if (rand() < 0.35) {
        const sx = x0 + 2 + Math.floor(rand() * Math.max(1, bw - 4));
        for (let y = t.y0 + 2; y < t.y0 + 5; y++) if (tops[sx] <= y) set(sx, y, shade(K.dark, light));
      }
    }
  }

  // Jagged broken edge
  for (let x = ruinStart; x < W; x++) set(x, tops[x], K.dark);
  rect(0, bottom - 1, W, 1, K.deep);
}

function Phaser_DegToRad(d: number): number {
  return (d * Math.PI) / 180;
}
