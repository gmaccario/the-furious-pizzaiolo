/**
 * Piazza props: fountain (procedural, animated water), scooters and café tables (text grids).
 * Pure data / pixel buffers (no Phaser) so they can be previewed outside the game.
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

// ---------------- Grid props (use PALETTE from sprites.ts + these extra colours) ----------------

export const PROP_PALETTE: Record<string, string> = {
  K: '#1b1b1f',
  A: '#8fd3c1', // mint scooter
  a: '#5fa897',
  F: '#d64545', // red scooter
  f: '#9e2b2b',
  U: '#6cb6e8', // sky blue scooter
  u: '#3f86b8',
  Y: '#f4cf3c', // yellow scooter
  y: '#c29a1c',
  O: '#f08a3c', // orange scooter
  o: '#b85e1f',
  E: '#efe3c4', // cream scooter
  e: '#bfae86',
  b: '#5a3a22', // seat leather / wood
  Q: '#55555f', // tyres
  q: '#c9ced6', // chrome
  c: '#fff3b0', // headlight
  R: '#d62828', // parasol stripes
  W: '#f6f3ea',
  w: '#c9c2b1',
  t: '#e9e4d8', // table top
  m: '#8a8f99', // metal legs
};

/** Scooter, side view facing right. Body colour letters: A/a (swap to F/f for the red one). */
export const SCOOTER = [
  '................KKKKKKK.',
  '................KqqKqqK.',
  '................KKKAKKK.',
  '..................KAAcK.',
  '...KKKKKKKKK.....KAAAK..',
  '..KbbbbbbbbbK....KAAAK..',
  '..KKKKKKKKKKK....KAAAK..',
  '..KAAAAAAAAAAK...KAAAK..',
  '.KAAAAAAAAAAAAK..KAAAK..',
  '.KAAAAAAAAAAAAAKKKAAAK..',
  '.KAAAAAAAAAAAAAqqqAAAK..',
  '.KaaaaaaaaaaaaKKKKaaaK..',
  '..KKKaaaaaKKK....KKKK...',
  '...KQQQQK........KQQQK..',
  '...KQqqQK........KQqQK..',
  '....KKKK..........KKK...',
];

/** Café table under a striped parasol, with two chairs. */
export const CAFE_TABLE = [
  '.......KKKKKK.......',
  '.....KKRWRWRWKK.....',
  '...KKRWRWRWRWRWKK...',
  '..KRWRWRWRWRWRWRWK..',
  '..KKKKKKKKKKKKKKKK..',
  '.........KK.........',
  '.........KK.........',
  '.KK......KK......KK.',
  '.KbK..KKKKKKKK..KbK.',
  '.KbK.KttttttttK.KbK.',
  '.KbK..KKKKKKKK..KbK.',
  '.KbKKK...KK...KKKbK.',
  '.KbbbK...KK...KbbbK.',
  '.KKKKK...mm...KKKKK.',
  '.K..K...KmmK...K..K.',
  '.K..K..KKKKKK..K..K.',
];

/** Scooter colour variants: name → [body, body shade] palette letters. */
export const SCOOTER_COLOURS: Record<string, [string, string]> = {
  mint: ['A', 'a'],
  red: ['F', 'f'],
  sky: ['U', 'u'],
  yellow: ['Y', 'y'],
  orange: ['O', 'o'],
  cream: ['E', 'e'],
};

export const scooterGrid = (colour: string): string[] => {
  const [body, shade] = SCOOTER_COLOURS[colour];
  return recolorGrid(SCOOTER, { A: body, a: shade });
};

export const recolorGrid = (rows: string[], map: Record<string, string>): string[] =>
  rows.map((r) => [...r].map((ch) => map[ch] ?? ch).join(''));

// ---------------- Fountain (procedural) ----------------

export const FOUNTAIN_W = 56;
export const FOUNTAIN_H = 44;

const P = {
  outline: hex('#1b1b1f'),
  stone: hex('#ddd3c0'),
  stoneLight: hex('#efe7d6'),
  stoneShadow: hex('#b3a68e'),
  stoneDeep: hex('#8f8470'),
  water: hex('#4f9fcf'),
  waterDeep: hex('#3a7fae'),
  waterLight: hex('#9fd3f0'),
  foam: hex('#e8f6fd'),
};

/** Round basin, column with a small bowl and a jet. `frame` (0/1) shifts the ripples and drops. */
export function generateFountain(frame: number): Uint8ClampedArray {
  const W = FOUNTAIN_W;
  const H = FOUNTAIN_H;
  const px = new Uint8ClampedArray(W * H * 4);
  const set = (x: number, y: number, c: RGB): void => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    px[o] = c[0];
    px[o + 1] = c[1];
    px[o + 2] = c[2];
    px[o + 3] = 255;
  };
  const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

  // Basin
  const cx = W / 2;
  const cy = 30;
  const rx = 26;
  const ry = 9;
  const wall = 5;
  // Front wall (the cylinder's side), drawn under the top
  for (let x = 0; x < W; x++) {
    const dx = (x + 0.5 - cx) / rx;
    if (Math.abs(dx) > 1) continue;
    const yb = cy + ry * Math.sqrt(1 - dx * dx);
    for (let y = Math.floor(yb); y < yb + wall; y++) {
      set(x, y, dx < -0.6 ? P.stoneLight : dx > 0.55 ? P.stoneShadow : P.stone);
    }
    set(x, Math.floor(yb + wall), P.stoneDeep);
  }
  // Rim + water
  for (let y = cy - ry; y <= cy + ry; y++) {
    for (let x = 0; x < W; x++) {
      if (!inEllipse(x + 0.5, y + 0.5, cx, cy, rx, ry)) continue;
      const inner = inEllipse(x + 0.5, y + 0.5, cx, cy + 0.5, rx - 3, ry - 2);
      if (!inner) {
        set(x, y, y < cy ? P.stoneLight : P.stone);
        continue;
      }
      let c = (y - cy) > 2 ? P.waterDeep : P.water;
      // Ripples: short light dashes that shift each frame
      if ((x + y * 3 + frame * 3) % 9 === 0 && (y + frame) % 2 === 0) c = P.waterLight;
      set(x, y, c);
    }
  }

  // Column
  for (let y = 12; y < cy + 1; y++) {
    for (let x = cx - 3; x < cx + 3; x++) {
      set(x, y, x < cx - 1 ? P.stoneLight : x >= cx + 1 ? P.stoneShadow : P.stone);
    }
  }
  // Small bowl on top
  for (let y = 8; y <= 14; y++) {
    for (let x = 0; x < W; x++) {
      if (!inEllipse(x + 0.5, y + 0.5, cx, 11, 10, 3)) continue;
      set(x, y, inEllipse(x + 0.5, y + 0.5, cx, 11, 8, 2) ? P.water : y < 11 ? P.stoneLight : P.stone);
    }
  }
  for (let x = cx - 9; x < cx + 9; x++) set(x, 14, P.stoneShadow);

  // Outline
  const opaque = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 0;
  const edges: [number, number][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (!opaque(x, y) && (opaque(x + 1, y) || opaque(x - 1, y) || opaque(x, y + 1) || opaque(x, y - 1)))
        edges.push([x, y]);
  for (const [x, y] of edges) set(x, y, P.outline);

  // Moving water on top, without outlines
  // Jet: up from the bowl, falling back as droplets
  for (let y = 1; y < 10; y++) set(cx - 1 + (y % 2), y, P.foam);
  for (let i = 0; i < 7; i++) {
    const t = (i + frame * 0.5) / 7;
    const dx = 3 + t * 5;
    const dy = -2 + t * t * 12;
    set(cx - dx, 4 + dy, P.waterLight);
    set(cx + dx, 4 + dy, P.waterLight);
  }
  // Cascades from the bowl into the basin
  for (let y = 15; y < cy - 2; y++) {
    if ((y + frame) % 3 === 0) continue;
    set(cx - 9, y, P.waterLight);
    set(cx + 8, y, P.waterLight);
  }
  // Splashes where they land
  set(cx - 10, cy - 2, P.foam);
  set(cx - 8, cy - 2, P.foam);
  set(cx + 7, cy - 2, P.foam);
  set(cx + 9, cy - 2, P.foam);

  return px;
}

/** Grid → RGBA buffer, for the grey/colour pipeline. */
export function gridToBuffer(rows: string[], palette: Record<string, string>): Uint8ClampedArray {
  const W = rows[0].length;
  const out = new Uint8ClampedArray(W * rows.length * 4);
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const [r, g, b] = hex(palette[ch]);
      const o = (y * W + x) * 4;
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }),
  );
  return out;
}
