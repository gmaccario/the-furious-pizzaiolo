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
  N: '#1f3566', // auto blu body
  n: '#142347',
  h: '#3d5c9e',
  D: '#17233f', // darker auto blu
  d: '#0e1630',
  H: '#2c4372',
  g: '#8fb8d0', // car glass
  G: '#e0f1fa',
  L: '#4cc9ff', // blue roof light
  l: '#1e88c7',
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

/**
 * "Auto blu": the dark-blue official car of the privileged (generic sedan, no brand),
 * side view facing right, with a blue light on the roof.
 */
export const AUTO_BLU = [
  '.....................KKKK...................',
  '....................KlLLLK..................',
  '................KKKKKLLLlKKKKK..............',
  '...............KNNNNNNNNNNNNNNK.............',
  '..............KNgGgggggNgGggggNK............',
  '.............KNgGggggggNGggggggNK...........',
  '............KNgggggggggNggggggggNK..........',
  '....KKKKKKKKNNgggggggggNggggggggNNKKKKKKK...',
  '..KKNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNK..',
  '.KNhhhhhhhhhhhhhhhhhhhhnhhhhhhhhhhhhhhhhhNK.',
  'KRNNNNNNNNNNNNNNNNqNNNNnNNNNqNNNNNNNNNNNNNcK',
  'KRNNNNNNNNNNNNNNNNNNNNNnNNNNNNNNNNNNNNNNNNcK',
  'KNNNNNnnQQQnnNNNNNNNNNNnNNNNNNNnnQQQnnNNNNNK',
  'KqqqqqnQQQQQnnnnnnnnnnnnnnnnnnnnQQQQQnqqqqqK',
  '.KnnnnQQqqqQQnnnnnnnnnnnnnnnnnnQQqqqQQnnnnK.',
  '..KKKKQQqqqQQKKKKKKKKKKKKKKKKKKQQqqqQQKKKK..',
  '.....KQQqqqQQK................KQQqqqQQK.....',
  '......KQQQQQK..................KQQQQQK......',
  '.......KQQQK....................KQQQK.......',
  '........KKK......................KKK........',
];

/** Auto blu shades: navy and a darker midnight blue. */
export const CAR_COLOURS: Record<string, Record<string, string>> = {
  navy: {},
  midnight: { N: 'D', n: 'd', h: 'H' },
};

/** Parked car (glass windows) or the one Luigi drives (driver's windows see-through). */
export const carGrid = (colour: string, riding = false): string[] =>
  recolorGrid(AUTO_BLU, { ...CAR_COLOURS[colour], ...(riding ? { g: '.', G: '.' } : {}) });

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

export const FOUNTAIN_W = 72;
export const FOUNTAIN_H = 61;

const P = {
  outline: hex('#1b1b1f'),
  stone: hex('#ddd3c0'),
  stoneLight: hex('#efe7d6'),
  stoneShadow: hex('#b3a68e'),
  stoneDeep: hex('#8f8470'),
  niche: hex('#7d7262'),
  nicheDeep: hex('#5f5649'),
  statue: hex('#f7f2e6'),
  statueShade: hex('#cfc6b2'),
  water: hex('#4f9fcf'),
  waterDeep: hex('#3a7fae'),
  waterLight: hex('#9fd3f0'),
  foam: hex('#e8f6fd'),
};

/**
 * Trevi-style fountain, free-standing: a Baroque façade piece (columns, central niche with a
 * statue on a shell, two side niches), rocks with waterfalls, and a wide basin in front.
 * `frame` (0/1) animates the water.
 */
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
  const rect = (x0: number, y0: number, x1: number, y1: number, c: RGB) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const hash = (x: number, y: number) => {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const cx = 36;

  // ---- Façade ----
  rect(12, 6, 59, 30, P.stone); // wall
  rect(10, 2, 61, 5, P.stoneLight); // entablature
  for (let x = 10; x <= 61; x++) set(x, 5, P.stoneShadow);
  rect(22, 0, 49, 1, P.stone); // attic
  rect(33, 0, 38, 0, P.stoneLight); // crest
  // Columns: lit left edge, shaded right edge, capital on top
  for (const x0 of [13, 22, 46, 55]) {
    rect(x0, 6, x0 + 3, 30, P.stoneLight);
    rect(x0 + 2, 6, x0 + 3, 30, P.stoneShadow);
    set(x0 + 1, 6, P.stone);
    rect(x0 - 1, 6, x0 + 4, 7, P.stoneLight);
    rect(x0 - 1, 7, x0 + 4, 7, P.stoneShadow);
  }
  // Central arched niche
  for (let y = 9; y <= 30; y++) {
    for (let x = 27; x <= 44; x++) {
      const inArch = y >= 15 || (x - 35.5) ** 2 + (y - 15) ** 2 <= 8.5 ** 2;
      if (!inArch) continue;
      set(x, y, x > 40 || y < 12 ? P.nicheDeep : P.niche);
    }
  }
  // Side niches with small statues
  for (const nx of [18, 52]) {
    for (let y = 11; y <= 24; y++) for (let x = nx - 2; x <= nx + 2; x++) {
      if (y >= 13 || (x - nx) ** 2 + (y - 13) ** 2 <= 5) set(x, y, P.niche);
    }
    set(nx, 14, P.statue);
    rect(nx - 1, 15, nx, 21, P.statue);
    set(nx + 1, 16, P.statueShade);
    rect(nx - 1, 22, nx + 1, 23, P.statueShade); // pedestal
  }
  // Central statue: a sea god with arms open, on a big shell
  rect(34, 12, 37, 14, P.statue); // head
  set(37, 13, P.statueShade);
  rect(33, 15, 38, 21, P.statue); // torso
  rect(37, 15, 38, 21, P.statueShade);
  rect(29, 16, 32, 17, P.statue); // left arm, raised
  set(29, 15, P.statue);
  rect(39, 16, 42, 17, P.statueShade); // right arm
  set(42, 15, P.statueShade);
  for (let y = 22; y <= 26; y++) rect(33 - (y - 22) / 2, y, 38 + (y - 22) / 2, y, y % 2 ? P.statueShade : P.statue); // robe
  // Shell (scalloped)
  for (let x = 28; x <= 43; x++) {
    const top = 27 - Math.round(1.5 * Math.sin(((x - 28) / 15) * Math.PI));
    for (let y = top; y <= 29; y++) set(x, y, (x % 3 === 0) ? P.statueShade : P.statue);
  }

  // ---- Basin (behind the rocks' front, in front of the façade) ----
  const bcy = 47;
  const brx = 34;
  const bry = 7;
  const wall = 5;
  for (let x = 0; x < W; x++) {
    const dx = (x + 0.5 - cx) / brx;
    if (Math.abs(dx) > 1) continue;
    const yb = bcy + bry * Math.sqrt(1 - dx * dx);
    for (let y = Math.floor(yb); y < yb + wall; y++) {
      set(x, y, dx < -0.6 ? P.stoneLight : dx > 0.55 ? P.stoneShadow : P.stone);
    }
    set(x, Math.floor(yb + wall), P.stoneDeep);
  }
  for (let y = bcy - bry; y <= bcy + bry; y++) {
    for (let x = 0; x < W; x++) {
      if (!inEllipse(x + 0.5, y + 0.5, cx, bcy, brx, bry)) continue;
      const inner = inEllipse(x + 0.5, y + 0.5, cx, bcy + 0.5, brx - 3, bry - 2);
      if (!inner) {
        set(x, y, y < bcy ? P.stoneLight : P.stone);
        continue;
      }
      let c = y - bcy > 1 ? P.waterDeep : P.water;
      if ((x + y * 3 + frame * 3) % 9 === 0 && (y + frame) % 2 === 0) c = P.waterLight;
      set(x, y, c);
    }
  }

  // ---- Rocks (scogliera) between the façade and the water ----
  for (let y = 28; y <= 44; y++) {
    const half = Math.min(31, 22 + (y - 28) * 0.8);
    for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
      const edge = 28 + Math.round(hash(x, 7) * 3);
      if (y < edge) continue;
      // Bottom edge is ragged too
      if (y > 41 + Math.round(hash(x, 3) * 3)) continue;
      const blob = hash(Math.floor(x / 4), Math.floor(y / 3));
      let c = blob < 0.3 ? P.stoneShadow : blob < 0.85 ? P.stone : P.stoneLight;
      if (hash(x, y) < 0.12) c = P.stoneDeep;
      set(x, y, c);
    }
  }

  // ---- Outline ----
  const opaque = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 0;
  const edges: [number, number][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (!opaque(x, y) && (opaque(x + 1, y) || opaque(x - 1, y) || opaque(x, y + 1) || opaque(x, y - 1)))
        edges.push([x, y]);
  for (const [x, y] of edges) set(x, y, P.outline);

  // ---- Moving water on top, without outlines ----
  // Central sheet falling from the shell over the rocks
  for (let y = 30; y <= 42; y++) {
    for (let x = 31; x <= 40; x++) {
      const streak = (x * 2 + y + frame * 2) % 5 === 0;
      set(x, y, streak ? P.foam : (x + frame) % 3 === 0 ? P.waterLight : P.water);
    }
  }
  // Side streams over the rocks
  for (const sx of [17, 24, 47, 54]) {
    for (let y = 31; y <= 42; y++) {
      if ((y + frame + sx) % 4 === 0) continue;
      set(sx, y, P.waterLight);
      if (y > 36) set(sx + 1, y, P.water);
    }
  }
  // Foam where it lands
  for (let x = 14; x <= 58; x++) {
    if ((x + frame) % 3 === 0) set(x, 43 + ((x + frame) % 2), P.foam);
  }
  for (let x = 30; x <= 41; x++) if ((x + frame) % 2 === 0) set(x, 43, P.foam);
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
