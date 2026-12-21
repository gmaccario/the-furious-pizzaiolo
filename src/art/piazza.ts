// .ts extension: the art preview tools run these files directly in Node
import { drawMilanSkyline } from './milan.ts';
/**
 * Procedural Roman piazza: Rome's skyline as the backdrop (Colosseum, rooftops, bell tower,
 * baroque dome), a travertine sidewalk, "sampietrini" cobblestones and an SPQR inlay. Milan has its
 * own skyline (milan.ts), granite slabs and a MILANO inlay. Pure pixel buffer (no Phaser), so it can be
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
export type City = 'rome' | 'milan';

export function generatePiazza(seed = 7, city: City = 'rome'): Uint8ClampedArray {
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

  if (city === 'milan') {
    // ---- Milan: large granite slabs, grey and pinkish, laid in staggered rows ----
    const SW = 14;
    const SH = 7;
    const slabs = ['#b9b2a8', '#a8a097', '#c4b5a8', '#9e968d', '#b3a79d'].map(hex);
    for (let row = 0; FACADE_H + row * SH < H; row++) {
      const offset = row % 2 ? SW / 2 : 0;
      for (let col = -1; col * SW < W; col++) {
        const x0 = col * SW + offset;
        const y0 = FACADE_H + row * SH;
        const base = pick(slabs);
        rect(x0, y0, SW, SH, C.mortar);
        rect(x0, y0, SW - 1, SH - 1, base);
        rect(x0, y0, SW - 1, 1, shade(base, 1.1));
        if (rand() < 0.3) set(x0 + 2 + Math.floor(rand() * (SW - 4)), y0 + 2 + Math.floor(rand() * 3), shade(base, 0.9));
      }
    }
    // Piazza del Duomo style: pale stone bands drawing big panels, a dark lozenge in each one
    const band = hex('#e9dccf');
    const lozenge = hex('#7d746d');
    const lozengeIn = hex('#c98f7a');
    const PW = 96;
    const PH = 66;
    for (let py = FACADE_H + 8; py < H; py += PH) {
      rect(0, py, W, 2, band);
      for (let px = 0; px <= W; px += PW) {
        rect(px, py, 2, Math.min(PH, H - py), band);
        const cx = px + PW / 2;
        const cy = py + PH / 2;
        for (let d = -12; d <= 12; d++) {
          const w = Math.round((12 - Math.abs(d)) * 1.6);
          for (let k = -w; k <= w; k++) {
            const inner = Math.abs(d) < 8 && Math.abs(k) < (8 - Math.abs(d)) * 1.6;
            set(cx + k, cy + d, inner ? lozengeIn : lozenge);
          }
        }
      }
    }
  }

  // ---- Cobblestones (sampietrini) ----
  const STONE = 6;
  for (let row = 0; city === 'rome' && (row - 1) * STONE < H; row++) {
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

  // ---- Cast-iron manhole covers (ground decoration only) ----
  drawManhole(set, 118, 172);
  drawManhole(set, 392, 204);
  drawManhole(set, 96, 246);

  // ---- City name inlaid in travertine, just below the central monument ----
  drawInlay(set, rect, city === 'rome' ? 'SPQR' : 'MILANO', W / 2, 222);

  // ---- Sidewalk ----
  rect(0, FACADE_H - 9, W, 7, C.travertine);
  for (let x = 0; x < W; x += 16) rect(x, FACADE_H - 9, 1, 7, C.travertineDark);
  rect(0, FACADE_H - 2, W, 2, C.curb);

  // ---- Backdrop: Roman palazzi on the left, a smaller Colosseum on the right ----
  const bottom = FACADE_H - 9;
  if (city === 'rome') drawSkyline(set, rect, rand, bottom);
  else drawMilanSkyline(set, rect, rand, bottom);


  return out;
}

/**
 * Round cast-iron manhole cover seen in ¾ view (an ellipse): dark rim, a ring of studs,
 * a cross-hatched middle with an inner ring, and a few rust spots.
 */
function drawManhole(set: SetPixel, cx: number, cy: number): void {
  const rx = 13;
  const ry = 8;
  const iron = hex('#55555e');
  const ironLight = hex('#7a7a85');
  const ironDark = hex('#34343b');
  const rust = hex('#7a5a44');
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) {
    for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d > 1.08) continue;
      let c: RGB;
      if (d > 0.92) c = ironDark; // gap between cover and frame
      else if (d > 0.78) c = y < cy ? ironLight : iron; // raised rim, lit from above
      else if (d > 0.68) c = (Math.round(Math.atan2((y - cy) * rx / ry, x - cx) * 3) % 2 === 0) ? ironLight : ironDark; // studs
      else if (d > 0.3 && d < 0.4) c = ironLight; // inner ring
      else c = (x + y) % 3 === 0 || (x - y) % 3 === 0 ? ironDark : iron; // cross-hatch
      if ((x * 7 + y * 13) % 17 === 0 && d < 0.9) c = rust;
      set(x, y, c);
    }
  }
}

/** 5×7 letters for the inlays (SPQR, MILANO). */
const LETTERS: Record<string, string[]> = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};

/**
 * A word (SPQR, MILANO) set into the pavement in travertine blocks, inside a travertine frame.
 * (cx, cy) is the centre of the plaque in logical pixels.
 */
function drawInlay(set: SetPixel, rect: FillRect, word: string, cx: number, cy: number): void {
  const BLOCK = word.length > 4 ? 4 : 5; // logical px per letter pixel (smaller for long words)
  const GAP = 2; // letter pixels between letters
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

const SKY = {
  top: hex('#3f9ad8'),
  bottom: hex('#bfe3f5'),
  cloud: hex('#ffffff'),
  cloudShade: hex('#d8e6f1'),
  cloudDeep: hex('#b9cde0'),
  hillFar: hex('#9aa9c9'),
  hillNear: hex('#7486ad'),
  stone: hex('#d9c7a3'),
  stoneLight: hex('#eadcbd'),
  stoneShadow: hex('#b39d78'),
  arch: hex('#4a3b2c'),
  brick: hex('#b0704f'),
  brickDark: hex('#7a4a33'),
  brickLight: hex('#c98a63'),
  roof: hex('#c0603a'),
  roofLight: hex('#d9805a'),
  roofDark: hex('#8a3f22'),
  walls: ['#efe4cf', '#e3c08f', '#f6f1e6', '#d9a873', '#e8cfa9'].map(hex),
  window: hex('#3a3440'),
  green: hex('#3f7d3a'),
  greenLight: hex('#6aa84f'),
  greenDark: hex('#24502a'),
  cypress: hex('#1f4a2c'),
  trunk: hex('#6b4a32'),
  lead: hex('#9aa3ab'),
  leadLight: hex('#c6ccd2'),
  leadDark: hex('#6c757d'),
  rib: hex('#e9dcc4'),
  church: hex('#e2b48c'),
  churchLight: hex('#efcaa6'),
  churchDark: hex('#c08f68'),
};

/**
 * Rome's skyline seen from a hill: blue sky and puffy clouds, distant hills, a small Colosseum
 * with brick ruins, a bell tower, cypresses and umbrella pines, terracotta rooftops, a big
 * baroque dome on the right, and treetops along the bottom.
 */
function drawSkyline(set: SetPixel, rect: FillRect, rand: () => number, bottom: number): void {
  const W = PIAZZA_W;
  const K = SKY;
  const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
  const shade = ([r, g, b]: RGB, f: number): RGB => [r * f, g * f, b * f];
  const ellipse = (cx: number, cy: number, rx: number, ry: number, c: (x: number, y: number) => RGB | null) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) {
          const col = c(x, y);
          if (col) set(x, y, col);
        }
  };

  // ---- Sky ----
  for (let y = 0; y < bottom; y++) rect(0, y, W, 1, mix(K.top, K.bottom, y / bottom));

  // ---- Puffy clouds: clusters of round puffs, shaded underneath ----
  const cloud = (cx: number, cy: number, size: number) => {
    // A flat base of small puffs with a few big round ones on top (cumulus)
    const n = 3 + size;
    const puffs: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1) - 0.5; // -0.5..0.5
      const r = (3 + size * 1.2) * (1 - Math.abs(f) * 0.9) + rand() * 1.5;
      puffs.push([cx + f * (10 + size * 7), cy - r * 0.55, Math.max(2.5, r)]);
    }
    const base = cy + 2;
    for (const [px, py, r] of puffs) {
      ellipse(px, py, r * 1.15, r, (x, y) =>
        y >= base ? null : y >= base - 1 ? K.cloudDeep : y >= base - 3 || x > px + r * 0.6 ? K.cloudShade : K.cloud,
      );
    }
  };
  cloud(36, 10, 3);
  cloud(150, 7, 2);
  cloud(250, 12, 4);
  cloud(330, 5, 2);
  cloud(450, 14, 3);

  // ---- Distant hills ----
  for (let x = 0; x < W; x++) {
    const far = 34 + Math.round(4 * Math.sin(x / 37) + 3 * Math.sin(x / 13 + 1) - 3 * Math.sin(x / 71));
    for (let y = far; y < bottom; y++) set(x, y, K.hillFar);
    const near = 40 + Math.round(3 * Math.sin(x / 29 + 2) + 2 * Math.sin(x / 11));
    for (let y = near; y < bottom; y++) set(x, y, K.hillNear);
  }

  // ---- A small Colosseum on the left (full height on its left, lower ruined side on the right) ----
  const cx0 = 22;
  const cx1 = 160;
  const ctop = 12;
  const cbot = 58;
  const mid = (cx0 + cx1) / 2;
  const half = (cx1 - cx0) / 2;
  const topAt = (x: number) =>
    ctop + Math.round(3 * ((x - mid) / half) ** 2) + (x > cx0 + half * 1.35 ? Math.min(9, Math.round((x - cx0 - half * 1.35) / 3)) : 0);
  const tiers = [ctop, ctop + 7, ctop + 19, ctop + 31, cbot];
  for (let x = cx0; x < cx1; x++) {
    const t = (x - mid) / half; // -1..1 across the curve
    const light = 0.8 + 0.2 * Math.cos(t * 1.2);
    for (let y = topAt(x); y < cbot; y++) set(x, y, shade(K.stone, light));
  }
  // Arches: narrower towards the edges (curved wall)
  const bays = 18;
  for (let b = 0; b < bays; b++) {
    const a0 = -1.15 + (2.3 * b) / bays;
    const a1 = -1.15 + (2.3 * (b + 1)) / bays;
    const bx0 = Math.round(mid + half * Math.sin(a0) / Math.sin(1.15));
    const bx1 = Math.round(mid + half * Math.sin(a1) / Math.sin(1.15));
    const bw = bx1 - bx0;
    for (let k = 1; k < tiers.length - 1; k++) {
      const y0 = tiers[k] + 2;
      const y1 = tiers[k + 1] - 1;
      const aw = Math.max(1, Math.round(bw * 0.55));
      const ax = bx0 + Math.round((bw - aw) / 2);
      for (let y = y0; y < y1; y++)
        for (let x = ax; x < ax + aw; x++) {
          if (y === y0 && aw > 2 && (x === ax || x === ax + aw - 1)) continue; // rounded top
          if (y >= topAt(x)) set(x, y, K.arch);
        }
    }
    if (b % 2 === 0) for (let y = tiers[0] + 2; y < tiers[0] + 4; y++) if (y >= topAt(bx0 + 2)) set(bx0 + 2, y, K.arch); // attic windows
  }
  for (const ty of tiers.slice(1, -1)) for (let x = cx0; x < cx1; x++) if (ty >= topAt(x)) set(x, ty, K.stoneLight); // cornices
  for (let x = cx0; x < cx1; x++) set(x, topAt(x), K.stoneShadow);
  // Clear silhouette: dark edge on both ends
  for (let y = topAt(cx0); y < cbot; y++) set(cx0 - 1, y, K.stoneShadow);
  for (let y = topAt(cx1 - 1); y < cbot; y++) set(cx1, y, K.stoneShadow);
  // Inner brick ring showing above the lower side: plain brick with its own row of arches
  const innerTop = ctop + 5;
  for (let x = Math.round(cx0 + half * 1.35); x < cx1 - 3; x++) {
    for (let y = innerTop; y < topAt(x); y++) {
      const archCol = (x - cx0) % 6;
      const inArch = archCol >= 2 && archCol <= 4 && y >= innerTop + 3 && y < innerTop + 9;
      set(x, y, inArch ? K.arch : y === innerTop ? K.brickLight : K.brick);
    }
  }

  // ---- Brick ruins next to it ----
  for (let x = 164; x < 200; x++) {
    const top = 32 + Math.round(4 * Math.sin(x / 5) + rand() * 3) + (x > 186 ? (x - 186) : 0);
    for (let y = top; y < bottom; y++) set(x, y, (x * 3 + y) % 7 === 0 ? K.brickDark : x % 9 < 2 ? K.brickLight : K.brick);
  }
  for (const [ax, ay] of [[168, 40], [178, 38], [189, 44]]) {
    for (let y = ay; y < ay + 9; y++) for (let x = ax; x < ax + 5; x++) if (!(y === ay && (x === ax || x === ax + 4))) set(x, y, K.arch);
  }

  // ---- Bell tower (Romanesque campanile) ----
  const tx = 226;
  rect(tx, 12, 10, bottom - 12, K.brick);
  rect(tx + 8, 12, 2, bottom - 12, K.brickDark);
  for (let y = 16; y < 46; y += 7) {
    rect(tx - 1, y - 1, 12, 1, K.stoneLight); // string courses
    rect(tx + 2, y + 1, 2, 4, K.window);
    rect(tx + 6, y + 1, 2, 4, K.window);
  }
  for (let y = 6; y < 12; y++) {
    const inset = Math.max(0, 11 - y);
    rect(tx + inset, y, Math.max(2, 10 - inset * 2), 1, y === 11 ? K.roofDark : K.roof); // pyramid roof
  }

  // ---- Trees behind the roofs: round green clumps ----
  for (let x = 196; x < 360; x += 9) {
    const r = 6 + (x % 4);
    ellipse(x + rand() * 4, 44 - (x % 3), r, r * 0.8, (_x, y) => (y < 41 ? K.greenLight : y > 46 ? K.greenDark : K.green));
  }

  // ---- Rooftops: buildings with terracotta roofs, in two rows ----
  const rows: [number, number][] = [
    [44, 0.92], // back row: top y, darker
    [50, 1.0], // front row
  ];
  for (const [rowTop, light] of rows) {
    let x = rowTop === 44 ? 162 : 0;
    while (x < W) {
      const w = 22 + Math.floor(rand() * 22);
      const top = rowTop + Math.floor(rand() * 5) - 2;
      const wall = shade(K.walls[Math.floor(rand() * K.walls.length)], light);
      // Skip where the Colosseum stands in front of the back row
      if (!(x + w > cx0 - 2 && x < cx1 + 2)) {
        rect(x, top + 3, w, bottom - top - 3, wall);
        rect(x + w - 1, top + 3, 1, bottom - top - 3, shade(wall, 0.85));
        // Roof: tiled band with ridge lines
        for (let y = top; y < top + 3; y++) {
          const inset = top + 2 - y;
          for (let k = x - 1 + inset; k < x + w + 1 - inset; k++)
            set(k, y, y === top ? K.roofLight : (k + y) % 3 === 0 ? K.roofDark : shade(K.roof, light));
        }
        // Windows
        for (let wy = top + 5; wy < bottom - 2; wy += 5)
          for (let wx = x + 3; wx < x + w - 3; wx += 5) rect(wx, wy, 2, 3, K.window);
      }
      x += w;
    }
  }

  // ---- Cypresses and umbrella pines in front of the roofs ----
  for (const cxp of [262, 270, 206, 340]) {
    for (let y = 30; y < 58; y++) {
      const t = (y - 30) / 28;
      const hw = Math.round(Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05)) * 3);
      rect(cxp - hw, y, hw * 2 + 1, 1, y % 3 === 0 ? K.greenDark : K.cypress);
    }
  }
  const umbrellaPine = (px: number, top: number, r: number) => {
    for (let y = top + 4; y < bottom; y++) rect(px + Math.round(Math.sin(y / 4)), y, 2, 1, K.trunk);
    ellipse(px, top, r, 4, (x, y) => (y < top - 1 ? K.greenLight : (x + y) % 5 === 0 ? K.greenDark : K.green));
  };
  umbrellaPine(8, 46, 10);
  umbrellaPine(208, 38, 14);
  umbrellaPine(300, 42, 11);

  // ---- Big baroque dome on the right ----
  const dx = 408;
  // Church body
  rect(dx - 44, 40, 88, bottom - 40, K.church);
  for (let px = dx - 40; px < dx + 44; px += 11) rect(px, 42, 2, bottom - 42, K.churchLight); // pilasters
  rect(dx + 40, 40, 4, bottom - 40, K.churchDark);
  for (let px = dx - 34; px < dx + 40; px += 22) rect(px, 47, 4, 7, K.window);
  for (let y = 36; y < 40; y++) {
    const inset = 40 - y;
    for (let k = dx - 46 + inset; k < dx + 46 - inset; k++) set(k, y, y === 36 ? K.roofLight : (k + y) % 3 === 0 ? K.roofDark : K.roof);
  }
  // Drum with windows and scrolls
  rect(dx - 24, 24, 48, 14, K.church);
  rect(dx + 18, 24, 6, 14, K.churchDark);
  rect(dx - 24, 24, 6, 14, K.churchLight);
  for (let px = dx - 17; px < dx + 17; px += 9) {
    rect(px, 28, 4, 7, K.window);
    rect(px - 1, 27, 6, 1, K.rib);
    set(px + 1, 27, K.rib);
  }
  for (const sx of [dx - 26, dx + 23]) rect(sx, 26, 3, 12, K.rib); // corner scrolls
  rect(dx - 26, 23, 52, 2, K.rib); // cornice
  // Dome: lead with stone ribs
  const rx = 25;
  const ry = 19;
  const dcy = 24;
  for (let y = dcy - ry; y <= dcy; y++) {
    const hw = rx * Math.sqrt(1 - ((dcy - y) / ry) ** 2);
    for (let x = Math.round(dx - hw); x <= Math.round(dx + hw); x++) {
      const t = (x - dx) / Math.max(1, hw);
      const ribPhase = Math.asin(Math.max(-1, Math.min(1, t))) / (Math.PI / 2); // -1..1 around the dome
      const rib = Math.abs(((ribPhase + 1) * 3.5) % 1) < 0.16;
      set(x, y, rib ? K.rib : t < -0.4 ? K.leadLight : t > 0.5 ? K.leadDark : K.lead);
    }
  }
  // Lantern + ball + cross
  rect(dx - 4, dcy - ry - 7, 8, 8, K.churchLight);
  rect(dx + 2, dcy - ry - 7, 2, 8, K.churchDark);
  rect(dx - 2, dcy - ry - 5, 2, 4, K.window);
  rect(dx - 5, dcy - ry - 8, 10, 1, K.rib);
  for (let y = dcy - ry - 12; y < dcy - ry - 8; y++) rect(dx - (y > dcy - ry - 10 ? 2 : 1), y, y > dcy - ry - 10 ? 4 : 2, 1, K.leadDark);
  set(dx, dcy - ry - 14, K.trunk);
  set(dx, dcy - ry - 13, K.trunk);

  // ---- Treetops along the bottom (the hill we're looking from) ----
  for (let x = 0; x < W; x++) {
    const h = Math.round(3 + 2 * Math.sin(x / 6) + 1.5 * Math.sin(x / 2.3) + (x % 97 < 30 ? 2 : 0));
    for (let y = bottom - h; y < bottom; y++) {
      const c = y === bottom - h ? K.greenLight : (x * 5 + y * 3) % 7 === 0 ? K.greenDark : K.green;
      set(x, y, c);
    }
  }
  rect(0, bottom - 1, W, 1, K.greenDark);
}
