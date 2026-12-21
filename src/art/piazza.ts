/**
 * Procedural Roman piazza: palazzi, a church dome, an umbrella pine, the Colosseum, travertine sidewalk and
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

  // ---- Cobblestones (sampietrini) ----
  const STONE = 6;
  for (let row = 0; (row - 1) * STONE < H; row++) {
    const offset = row % 2 ? STONE / 2 : 0;
    for (let col = -1; col * STONE < W; col++) {
      const x0 = col * STONE + offset;
      const y0 = FACADE_H + row * STONE;
      const base = pick(C.stones);
      rect(x0, y0, STONE, STONE, C.mortar);
      rect(x0, y0, STONE - 1, STONE - 1, base);
      set(x0, y0, shade(base, 1.18)); // top-left highlight
      set(x0 + STONE - 2, y0 + STONE - 2, shade(base, 0.85));
      if (rand() < 0.015) set(x0 + STONE - 1, y0 + STONE - 1, C.weed);
    }
  }

  // ---- "SPQR" inlaid in travertine, just below the fountain ----
  drawSPQR(set, rect, W / 2, 222);

  // ---- Sidewalk ----
  rect(0, FACADE_H - 9, W, 7, C.travertine);
  for (let x = 0; x < W; x += 16) rect(x, FACADE_H - 9, 1, 7, C.travertineDark);
  rect(0, FACADE_H - 2, W, 2, C.curb);

  // ---- Backdrop: Roman palazzi on the left, a smaller Colosseum on the right ----
  const bottom = FACADE_H - 9;
  drawSky(rect, bottom);
  drawDome(set, rect, 112, bottom);
  drawPalazzi(set, rect, rand, bottom, 0, COLOSSEUM_X0 + 6);
  drawColosseum(set, rect, rand, bottom, COLOSSEUM_X0, W);
  drawUmbrellaPine(set, rect, COLOSSEUM_X0 + 2, bottom);


  return out;
}

/** 5×7 letters for the SPQR inlay. */
const LETTERS: Record<string, string[]> = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
};

/**
 * "SPQR" set into the pavement in travertine blocks, inside a travertine frame.
 * (cx, cy) is the centre of the plaque in logical pixels.
 */
function drawSPQR(set: SetPixel, rect: FillRect, cx: number, cy: number): void {
  const BLOCK = 5; // logical px per letter pixel
  const GAP = 2; // letter pixels between letters
  const word = 'SPQR';
  const textW = (word.length * 5 + (word.length - 1) * GAP) * BLOCK;
  const textH = 7 * BLOCK;
  const x0 = Math.round(cx - textW / 2);
  const y0 = Math.round(cy - textH / 2);
  const stone = C.travertine;
  const stoneDark = C.travertineDark;
  const mortar = C.mortar;

  // Frame: a travertine border (cobbles stay visible inside)
  const pad = 8;
  const fx = x0 - pad;
  const fy = y0 - pad;
  const fw = textW + pad * 2;
  const fh = textH + pad * 2;
  const border = (x: number, y: number, w: number, h: number, c: RGB) => {
    rect(x - 1, y - 1, w + 2, h + 2, mortar);
    rect(x, y, w, h, c);
  };
  border(fx, fy, fw, 3, stone);
  border(fx, fy + fh - 3, fw, 3, stoneDark);
  border(fx, fy, 3, fh, stone);
  border(fx + fw - 3, fy, 3, fh, stoneDark);
  rect(fx, fy, fw, 3, stone); // re-draw corners over the joints
  rect(fx, fy, 3, fh, stone);

  // Letters: solid travertine with a mortar outline and a lit top edge
  const mask = new Set<string>();
  [...word].forEach((ch, i) => {
    const lx = x0 + i * (5 + GAP) * BLOCK;
    LETTERS[ch].forEach((row, ry) =>
      [...row].forEach((px, rx) => {
        if (px !== '#') return;
        for (let y = 0; y < BLOCK; y++)
          for (let x = 0; x < BLOCK; x++) mask.add(`${lx + rx * BLOCK + x},${y0 + ry * BLOCK + y}`);
      }),
    );
  });
  const inLetter = (x: number, y: number) => mask.has(`${x},${y}`);
  for (let y = y0 - 1; y <= y0 + textH; y++) {
    for (let x = x0 - 1; x <= x0 + textW; x++) {
      if (inLetter(x, y)) {
        const lit = !inLetter(x, y - 1);
        const shaded = !inLetter(x, y + 1) || !inLetter(x + 1, y);
        set(x, y, lit ? C.cornice : shaded ? stoneDark : stone);
      } else if (inLetter(x + 1, y) || inLetter(x - 1, y) || inLetter(x, y + 1) || inLetter(x, y - 1)) {
        set(x, y, mortar);
      }
    }
  }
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

/** Where the Colosseum starts: it takes the right half of the backdrop. */
const COLOSSEUM_X0 = 236;

const ROME = {
  walls: ['#e3a857', '#c8643c', '#a8442e', '#efc46a', '#e8a598', '#d98e4a'].map(hex),
  roof: hex('#b5532f'),
  roofDark: hex('#7e3720'),
  cornice: hex('#f3e9d6'),
  window: hex('#2b2b35'),
  shutter: hex('#4f772d'),
  shutterDark: hex('#3a5a20'),
  rail: hex('#2a2320'),
  door: hex('#4a2e1d'),
  awningA: hex('#d62828'),
  awningB: hex('#f6f3ea'),
  awningC: hex('#2a9d8f'),
  dome: hex('#8d9aa5'),
  domeLight: hex('#b3c0ca'),
  domeDark: hex('#66727c'),
  pine: hex('#2f5d34'),
  pineLight: hex('#4a7f45'),
  pineDark: hex('#1f3f24'),
  trunk: hex('#6b4a32'),
};

function drawSky(rect: FillRect, bottom: number): void {
  const K = COLOSSEUM;
  const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
  for (let y = 0; y < bottom; y++) rect(0, y, PIAZZA_W, 1, mix(K.skyTop, K.skyBottom, y / bottom));
  for (const [cx, cy, n] of [[40, 5, 5], [400, 4, 6], [180, 3, 3], [300, 2, 4]]) {
    for (let i = 0; i < n; i++) rect(cx + i * 4 - (i % 2) * 2, cy - (i % 2), 8, 3, K.cloud);
  }
}

/** A generic baroque church dome rising behind the palazzi. */
function drawDome(set: SetPixel, rect: FillRect, cx: number, bottom: number): void {
  const R = ROME;
  const cy = 20;
  const r = 15;
  rect(cx - r - 1, cy, r * 2 + 3, bottom - cy, R.domeDark); // drum
  for (let x = cx - r; x <= cx + r; x += 4) rect(x, cy + 2, 2, 6, R.window); // drum windows
  for (let y = cy - r; y <= cy; y++) {
    const half = Math.sqrt(r * r - (cy - y) ** 2);
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      const t = (x - cx) / r;
      set(x, y, t < -0.35 ? R.domeLight : t > 0.45 ? R.domeDark : R.dome);
    }
  }
  for (const dx of [-9, -3, 3, 9]) for (let y = cy - 12; y < cy; y++) set(cx + dx, y, R.domeDark); // ribs
  rect(cx - 2, cy - r - 5, 5, 5, R.cornice); // lantern
  rect(cx - 1, cy - r - 4, 3, 3, R.window);
  rect(cx, cy - r - 8, 1, 3, R.rail); // cross
  rect(cx - 1, cy - r - 7, 3, 1, R.rail);
}

/** A row of Roman palazzi: warm plaster, green shutters, balconies, doors and shop awnings. */
function drawPalazzi(set: SetPixel, rect: FillRect, rand: () => number, bottom: number, x0: number, x1: number): void {
  const R = ROME;
  const shade = ([r, g, b]: RGB, f: number): RGB => [r * f, g * f, b * f];
  const awnings = [R.awningA, R.awningC];
  let x = x0;
  let i = 0;
  while (x < x1) {
    const w = Math.min(x1 - x, 34 + Math.floor(rand() * 18));
    // Lower in front of the dome, so it shows
    const nearDome = x < 128 && x + w > 96;
    const top = nearDome ? 26 + Math.floor(rand() * 4) : 8 + Math.floor(rand() * 10);
    const wall = R.walls[(i * 4 + Math.floor(rand() * 2)) % R.walls.length];

    // Wall, darker right edge, terracotta roof and white cornice
    rect(x, top, w, bottom - top, wall);
    rect(x + w - 1, top, 1, bottom - top, shade(wall, 0.8));
    rect(x - 1, top - 3, w + 2, 2, R.roof);
    rect(x - 1, top - 1, w + 2, 1, R.roofDark);
    rect(x, top, w, 1, R.cornice);
    rect(x, bottom - 13, w, 1, shade(wall, 0.85)); // string course above the ground floor

    // Upper floors: windows with green shutters, some with a balcony
    const cols = Math.max(2, Math.floor((w - 6) / 9));
    const gap = (w - cols * 5) / (cols + 1);
    for (let fy = top + 4, floor = 0; fy + 7 < bottom - 14; fy += 11, floor++) {
      for (let c = 0; c < cols; c++) {
        const wx = Math.round(x + gap + c * (5 + gap));
        const closed = rand() < 0.3;
        rect(wx, fy, 1, 7, R.shutter);
        rect(wx + 4, fy, 1, 7, R.shutterDark);
        rect(wx + 1, fy, 3, 7, closed ? R.shutter : R.window);
        if (closed) rect(wx + 2, fy, 1, 7, R.shutterDark);
        rect(wx, fy - 1, 5, 1, R.cornice); // window head
      }
      if (floor === 0 && rand() < 0.6) {
        // Iron balcony across the middle windows
        const bx = x + Math.round(gap) - 1;
        const bw = w - Math.round(gap) * 2 + 2;
        rect(bx, fy + 7, bw, 1, R.cornice);
        rect(bx, fy + 4, bw, 1, R.rail);
        for (let k = bx; k < bx + bw; k += 2) set(k, fy + 5, R.rail);
      }
    }

    // Ground floor: a door, and sometimes a shop with a striped awning
    const doorX = x + Math.floor(w / 2) - 3;
    for (let y = bottom - 10; y < bottom; y++) {
      for (let k = 0; k < 6; k++) {
        if (y === bottom - 10 && (k === 0 || k === 5)) continue; // rounded top
        set(doorX + k, y, R.door);
      }
    }
    if (w > 38 && rand() < 0.7) {
      const sx = x + 3;
      const awning = awnings[i % 2];
      rect(sx, bottom - 8, 8, 8, R.window); // shop window
      for (let k = 0; k < 10; k++) rect(sx - 1 + k, bottom - 11, 1, 3, k % 2 ? R.awningB : awning);
    }
    // A few stains
    for (let n = 0; n < 3; n++) {
      const sx = x + 2 + Math.floor(rand() * (w - 4));
      const sy = top + 3 + Math.floor(rand() * (bottom - top - 16));
      rect(sx, sy, 1, 2, shade(wall, 0.9));
    }
    x += w;
    i++;
  }
}

/** Roman umbrella pine: a tall bare trunk and a flat, wide canopy. */
function drawUmbrellaPine(set: SetPixel, rect: FillRect, cx: number, bottom: number): void {
  const R = ROME;
  for (let y = 12; y < bottom; y++) {
    const bend = Math.round(Math.sin((y - 12) / 10) * 3);
    rect(cx + bend, y, 3, 1, R.trunk);
  }
  const top = 1;
  for (let y = top; y < top + 14; y++) {
    const t = (y - top) / 14;
    const half = Math.round(26 * Math.sqrt(Math.sin(Math.PI * Math.min(1, t * 1.4 + 0.12))));
    for (let x = cx - half; x <= cx + half; x++) {
      const bump = (x * 7 + y * 3) % 11 === 0;
      set(x, y, y < top + 4 ? (bump ? R.pine : R.pineLight) : y > top + 10 ? R.pineDark : bump ? R.pineLight : R.pine);
    }
  }
}

/**
 * A curved, partly ruined Colosseum on the right half of the backdrop.
 * Bays get narrower and darker towards the edges to fake the curve; on the
 * right the outer wall is broken and the brick inner ring shows behind it.
 */
function drawColosseum(
  set: SetPixel,
  rect: FillRect,
  rand: () => number,
  bottom: number,
  X0: number,
  X1: number,
): void {
  const CW = X1 - X0; // width it takes on screen
  const K = COLOSSEUM;
  const shade = ([r, g, b]: RGB, f: number): RGB => [r * f, g * f, b * f];

  // Tiers, top to bottom: attic + three arcades. y ranges in logical pixels.
  const tiers = [
    { y0: 0, y1: 10, attic: true },
    { y0: 10, y1: 25, attic: false },
    { y0: 25, y1: 43, attic: false },
    { y0: 43, y1: bottom, attic: false },
  ];

  // Ruin profile: top of the outer wall for each column
  const ruinStart = X0 + Math.round(CW * 0.6);
  const outerTop = (x: number): number => {
    if (x < ruinStart) return 0;
    if (x < ruinStart + 35) return Math.round(((x - ruinStart) / 35) * 25) + Math.floor(rand() * 3);
    return 25 + Math.floor(rand() * 3);
  };
  // The top edge dips towards the sides: reads as an oval seen from the piazza
  const mid = X0 + CW / 2;
  const curve = (x: number): number => Math.round(7 * ((x - mid) / (CW / 2)) ** 2);
  const tops = Array.from({ length: X1 }, (_, x) => Math.max(outerTop(x), curve(x)));

  // Inner ring (brick) visible above the broken outer wall
  const innerFall = X0 + Math.round(CW * 0.85);
  for (let x = ruinStart + 8; x < X1; x++) {
    const innerTop = 12 + Math.floor(rand() * 2) + (x > innerFall ? Math.floor((x - innerFall) / 6) : 0);
    for (let y = innerTop; y < tops[x]; y++) set(x, y, (x + y * 3) % 9 === 0 ? K.brickDark : K.brick);
    if (x % 12 < 5 && tops[x] - innerTop > 6) {
      for (let y = innerTop + 4; y < tops[x]; y++) set(x, y, K.deep); // inner arches
    }
  }

  // Bays: project a cylinder so arches narrow towards the edges
  const maxTheta = Phaser_DegToRad(72);
  const R = CW / 2 / Math.sin(maxTheta);
  const BAYS = 12;
  const xs = Array.from({ length: BAYS + 1 }, (_, i) => {
    const theta = -maxTheta + (2 * maxTheta * i) / BAYS;
    return Math.round(mid + R * Math.sin(theta));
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
  for (let x = ruinStart; x < X1; x++) set(x, tops[x], K.dark);
  rect(0, bottom - 1, PIAZZA_W, 1, K.deep);
}

function Phaser_DegToRad(d: number): number {
  return (d * Math.PI) / 180;
}
