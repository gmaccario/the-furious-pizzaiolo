import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type FillRect, type RGB, type SetPixel } from '../pixels.ts';
import { CROSSING_LANE, PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Paris (level 4): a square on the Seine under a grey sky. Across the river, a row of Haussmann
 * buildings (cream stone, iron balconies, zinc mansard roofs with dormers and chimney pots) and
 * the Eiffel Tower; on the river a tour boat; on our quay the bouquinistes' green boxes and
 * lamp posts. Granite cobbles laid in fans, and OH LÀ LÀ, PUTAIN inlaid in stone. Along the
 * bottom, the métro's rails, set into the cobbles.
 */

export const PARIS_ART: CityArt = {
  pavement: (p) => {
    drawFanCobbles(p);
    drawMetroTrack(p);
  },
  skyline: drawParisSkyline,
  inlay: 'OH LÀ LÀ, PUTAIN',
  manholes: [],
};

const P = {
  skyTop: hex('#8d99ae'),
  skyLow: hex('#d9dee4'),
  cloud: hex('#c3cad3'),
  cloudDark: hex('#a7b0bb'),
  iron: hex('#6b5446'),
  ironLight: hex('#8f7563'),
  ironDark: hex('#4a3a31'),
  stone: hex('#e8dcc4'),
  stoneShade: hex('#cdbf9f'),
  stoneDark: hex('#a99b7e'),
  zinc: hex('#7d8b99'),
  zincLight: hex('#a3b0bd'),
  zincDark: hex('#5c6874'),
  glass: hex('#38465a'),
  glassLit: hex('#f2d59a'),
  balcony: hex('#1f2226'),
  chimney: hex('#b5643c'),
  water: hex('#5f7f8f'),
  waterDeep: hex('#46636f'),
  ripple: hex('#9ab7c2'),
  quay: hex('#cdbf9f'),
  quayDark: hex('#a99b7e'),
  bouquiniste: hex('#2f5d3a'),
  bouquinisteLight: hex('#4c8a5a'),
  lamp: hex('#1f2226'),
  lampGlow: hex('#ffe9a8'),
  tree: hex('#4f7a46'),
  treeLight: hex('#6f9a58'),
  cobbles: ['#a9a59c', '#b5b0a6', '#9d998f', '#bdb8ad', '#a19c91', '#aea89c', '#c4bfb3'].map(hex),
  mortar: hex('#6a655d'),
};

// ---------------------------------------------------------------- Pavement

/** Integer hash → 0..1 (same stone, same colour). */
const hash = (a: number, b: number, c: number) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** The métro's track along the crossing lane: a dark bed with sleepers, two steel rails, the third rail beside them. */
function drawMetroTrack({ rect }: PiazzaPainter): void {
  const { top, bottom } = CROSSING_LANE;
  const steel = hex('#9aa0a8');
  const steelLight = hex('#dfe3e8');
  rect(0, top + 2, PIAZZA_W, bottom - top - 4, hex('#57534d')); // bed
  for (let x = 1; x < PIAZZA_W; x += 6) rect(x, top + 4, 3, bottom - top - 8, hex('#6e665c')); // sleepers
  for (const y of [top + 6, bottom - 8]) {
    rect(0, y, PIAZZA_W, 1, steelLight);
    rect(0, y + 1, PIAZZA_W, 1, steel);
  }
  rect(0, top + 3, PIAZZA_W, 1, hex('#b08a3e')); // the power rail
  for (let x = 4; x < PIAZZA_W; x += 24) rect(x, top + 4, 2, 1, hex('#e8c46a')); // its insulators
  for (const y of [top + 1, bottom - 2]) rect(0, y, PIAZZA_W, 1, hex('#c9c4ba')); // granite kerbs
}

/** Grey granite pavés laid in overlapping fans (pavés en éventail), as in old Paris squares. */
function drawFanCobbles({ set }: PiazzaPainter): void {
  const top = SKYLINE_BOTTOM + 9;
  const CW = 48; // fan width
  const CH = 20; // rows of fans
  const RING = 5; // stone height (px)
  for (let y = top; y < PIAZZA_H; y++) {
    for (let x = 0; x < PIAZZA_W; x++) {
      // Each fan opens upward from the bottom-centre of its cell; rows shift by half a fan
      const row = Math.floor((y - top) / CH);
      const shift = row % 2 ? CW / 2 : 0;
      const col = Math.floor((x + shift) / CW);
      const cx = col * CW - shift + CW / 2;
      const cy = top + (row + 1) * CH;
      const dx = x - cx;
      const dy = (cy - y) * 1.9;
      const d = Math.hypot(dx, dy);
      const ring = Math.floor(d / RING);
      const ang = Math.atan2(dy, dx); // 0..π
      const stoneW = 6 / Math.max(RING, (ring + 0.5) * RING); // about the same width on every ring
      const k = Math.floor(ang / stoneW + (ring % 2) * 0.5);
      const fracRing = (d / RING) % 1;
      const fracStone = (ang / stoneW + (ring % 2) * 0.5) % 1;
      const n = hash(col, row, ring * 97 + k);
      let c = P.cobbles[Math.floor(n * P.cobbles.length)];
      if (fracRing < 0.2 || fracStone < 0.1) c = P.mortar;
      else if (fracRing > 0.8) c = shade(c, 0.9); // the near edge of each stone
      else if (fracRing < 0.4 && n > 0.5) c = shade(c, 1.06); // a lit far edge here and there
      set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- Skyline

function drawParisSkyline(p: PiazzaPainter): void {
  const { set, rect, rand } = p;
  const bottom = SKYLINE_BOTTOM;
  const bank = 46; // the far bank: buildings stand on it
  // Grey sky, low clouds
  for (let y = 0; y < bottom; y++) rect(0, y, PIAZZA_W, 1, mix(P.skyTop, P.skyLow, y / bank));
  for (const [cx, cy, r] of [[60, 8, 16], [150, 5, 12], [250, 9, 18], [360, 6, 14], [440, 10, 16]]) {
    for (let y = -r; y <= r; y++)
      for (let x = -r * 3; x <= r * 3; x++) {
        if ((x / 3) ** 2 + y * y > r * r) continue;
        set(cx + x, cy + Math.round(y * 0.4), y > r * 0.2 ? P.cloudDark : P.cloud);
      }
  }

  drawEiffelTower(set, 104, 1, bank);

  // Trees on the far bank, round the foot of the tower
  for (let tx = 20; tx < 190; tx += 22) {
    const cx = tx + Math.floor(rand() * 8);
    for (let y = -6; y <= 6; y++)
      for (let k = -10; k <= 10; k++) {
        if ((k / 10) ** 2 + (y / 6) ** 2 > 1) continue;
        set(cx + k, bank - 6 + y, (k + y * 2) % 5 === 0 ? P.treeLight : y > 2 ? shade(P.tree, 0.85) : P.tree);
      }
  }

  // Haussmann buildings, edge to edge, across the right of the river
  let x = 178;
  while (x < PIAZZA_W) {
    const w = 38 + Math.floor(rand() * 14);
    drawHaussmann(set, rect, rand, x, w, 14 + Math.floor(rand() * 6), bank);
    x += w;
  }

  // The Seine, a tour boat on it
  for (let y = bank; y < bank + 9; y++) rect(0, y, PIAZZA_W, 1, mix(P.waterDeep, P.water, (y - bank) / 9));
  for (let i = 0; i < 60; i++) rect(Math.floor(rand() * PIAZZA_W), bank + 2 + Math.floor(rand() * 6), 2 + Math.floor(rand() * 4), 1, P.ripple);
  drawTourBoat(set, rect, 236, bank + 6);

  // Our quay: a stone parapet with the bouquinistes' green boxes, lamp posts
  const q = bank + 9;
  rect(0, q, PIAZZA_W, bottom - q, P.quay);
  rect(0, q, PIAZZA_W, 1, P.stone);
  for (let k = 0; k < PIAZZA_W; k += 12) rect(k, q + 1, 1, bottom - q - 1, P.quayDark);
  for (let bx = 8; bx < PIAZZA_W - 20; bx += 34 + Math.floor(rand() * 12)) {
    rect(bx, q - 4, 16, 4, P.bouquiniste);
    rect(bx, q - 5, 16, 1, P.bouquinisteLight); // the lid
    rect(bx + 1, q - 4, 14, 1, shade(P.bouquiniste, 0.75));
  }
  for (let lx = 30; lx < PIAZZA_W; lx += 74) {
    rect(lx, q - 18, 1, 18, P.lamp);
    rect(lx - 1, q - 1, 3, 1, P.lamp);
    rect(lx - 2, q - 22, 5, 4, P.lamp); // the lantern
    rect(lx - 1, q - 21, 3, 2, P.lampGlow);
    set(lx, q - 23, P.lamp);
  }
}

/** The Eiffel Tower, at (cx, top) down to its feet at `base`: brown iron lattice, three platforms, the arch. */
function drawEiffelTower(set: SetPixel, cx: number, top: number, base: number): void {
  const H = base - top;
  const halfW = (y: number) => 1 + 22 * ((y - top) / H) ** 2.2; // the famous curve
  const archTop = top + H * 0.74;
  for (let y = top + 3; y < base; y++) {
    const hw = halfW(y);
    for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
      const dx = Math.abs(x - cx);
      // Under the first platform: the arch between the four legs
      if (y > archTop) {
        const k = (y - archTop) / (base - archTop);
        const gap = (hw - 3.5) * Math.sqrt(k);
        if (dx < gap) continue;
      }
      const edge = dx > hw - 1.2;
      const lattice = (x + y) % 3 === 0 || (x - y) % 3 === 0;
      if (!edge && !lattice && dx > 1) continue; // see-through ironwork
      set(x, y, edge ? P.ironDark : x < cx ? P.ironLight : P.iron);
    }
  }
  // Platforms: wider bands at three heights
  for (const [k, extra] of [[0.74, 3], [0.46, 2], [0.2, 1]] as const) {
    const y = Math.round(top + H * k);
    const hw = halfW(y) + extra;
    for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
      set(x, y, P.ironDark);
      set(x, y - 1, P.ironLight);
    }
  }
  // The very top and its antenna
  for (let y = top; y < top + 4; y++) set(cx, y, P.ironDark);
  set(cx, top - 1, P.ironLight);
}

/** One Haussmann building: cream stone, ground-floor arcades, tall windows, iron balconies, a zinc mansard roof. */
function drawHaussmann(set: SetPixel, rect: FillRect, rand: () => number, x0: number, w: number, top: number, base: number): void {
  const roofTop = top;
  const cornice = top + 7;
  // Mansard roof: zinc, steep sides, dormers, chimney pots on top
  for (let y = roofTop; y < cornice; y++) {
    const inset = Math.round((cornice - y) * 0.6);
    rect(x0 + inset, y, w - inset * 2, 1, y === roofTop ? P.zincLight : (y + x0) % 2 ? P.zinc : P.zincDark);
  }
  for (let dx = x0 + 6; dx < x0 + w - 8; dx += 9) {
    rect(dx, cornice - 5, 5, 5, P.stone); // dormer
    rect(dx + 1, cornice - 4, 3, 3, P.glass);
    set(dx + 2, cornice - 6, P.stone);
  }
  for (let ch = x0 + 4; ch < x0 + w - 4; ch += 14 + Math.floor(rand() * 6)) {
    rect(ch, roofTop - 3, 3, 3, P.stoneShade);
    set(ch, roofTop - 4, P.chimney);
    set(ch + 2, roofTop - 4, P.chimney);
  }
  // The stone front
  rect(x0, cornice, w, base - cornice, P.stone);
  rect(x0 + w - 1, cornice, 1, base - cornice, P.stoneShade);
  rect(x0, cornice, w, 1, P.stoneDark); // cornice line
  // Windows: tall, in columns; balconies along the 2nd and the top floor
  const cols = Math.floor((w - 4) / 7);
  const gap = (w - cols * 3) / (cols + 1);
  const floors = [cornice + 3, cornice + 10, cornice + 17];
  for (const [fi, fy] of floors.entries()) {
    if (fy + 5 > base - 8) continue;
    for (let c = 0; c < cols; c++) {
      const wx = Math.round(x0 + gap + c * (3 + gap));
      rect(wx, fy, 3, 5, rand() < 0.18 ? P.glassLit : P.glass);
      set(wx + 1, fy + 2, P.stoneShade); // glazing bar
    }
    if (fi === 0 || fi === 1) {
      // Wrought-iron balcony: a rail and little balusters
      const by = fy + 5;
      rect(x0 + 1, by, w - 2, 1, P.balcony);
      for (let bx = x0 + 1; bx < x0 + w - 1; bx += 2) set(bx, by - 1, P.balcony);
    }
  }
  // Ground floor: arcades and shop fronts, darker stone
  const gy = base - 8;
  rect(x0, gy, w, 8, P.stoneShade);
  for (let ax = x0 + 2; ax < x0 + w - 5; ax += 8) {
    rect(ax, gy + 2, 5, 6, P.glass);
    rect(ax + 1, gy + 1, 3, 1, P.glass); // round-headed
    if (rand() < 0.35) rect(ax + 1, gy + 3, 3, 2, P.glassLit);
  }
}

/** A long low tour boat (generic), glass roof, heading left. */
function drawTourBoat(set: SetPixel, rect: FillRect, x0: number, waterline: number): void {
  const w = 70;
  rect(x0, waterline - 3, w, 3, hex('#f1f1ec'));
  rect(x0 + 2, waterline - 1, w - 4, 1, hex('#2b3a55'));
  for (let k = 0; k < 3; k++) set(x0 - k, waterline - 3 + k, hex('#f1f1ec')); // the bow
  rect(x0 + 6, waterline - 6, w - 12, 3, hex('#8fb3c6')); // glass cabin
  for (let gx = x0 + 9; gx < x0 + w - 8; gx += 5) rect(gx, waterline - 6, 1, 3, hex('#d9e7ee'));
  rect(x0 + 6, waterline - 7, w - 12, 1, hex('#f1f1ec'));
}

// ---------------------------------------------------------------- Props

export const CAROUSEL_W = 64;
export const CAROUSEL_H = 60;
export const CAROUSEL_FRAMES = 2;

/**
 * An old Paris carousel: a striped conical roof with a scalloped valance and light bulbs, a
 * gold finial (no flag), a painted centre column, gold poles, white horses with coloured
 * saddles going up and down (two frames), on a round wooden platform.
 */
export function generateCarousel(frame: number): Uint8ClampedArray {
  const cv = canvas(CAROUSEL_W, CAROUSEL_H);
  const { set, rect, ellipse } = cv;
  const cx = 32;
  const red = hex('#c1121f');
  const cream = hex('#fbf3dc');
  const gold = hex('#e9c46a');
  const goldDark = hex('#b8860b');
  const wood = hex('#7b3f2a');
  const woodLight = hex('#a0583a');
  const blue = hex('#3a6ea5');
  // Platform: a wide ellipse, its painted rim
  ellipse(cx, 52, 30, 7, wood);
  ellipse(cx, 51, 29, 6, woodLight);
  for (let a = 0; a < Math.PI; a += 0.05) set(cx + Math.cos(a) * 29.5, 52 + Math.sin(a) * 6.5, gold);
  rect(cx - 30, 52, 61, 5, red);
  for (let x = cx - 30; x <= cx + 30; x += 4) rect(x, 53, 2, 3, gold); // panels round the base
  // Centre column: painted panels and mirrors
  rect(cx - 5, 22, 11, 30, hex('#2b5d8a'));
  for (let y = 24; y < 50; y += 6) {
    rect(cx - 3, y, 3, 4, hex('#d9e7ee'));
    rect(cx + 1, y, 3, 4, gold);
  }
  // Poles and horses: three in front (the middle one lower), bobbing in turn
  const horses: [number, number, RGB][] = [[-19, 0, red], [0, 1, blue], [19, 0, hex('#2a9d8f')]];
  for (const [dx, phase, saddle] of horses) {
    const hx = cx + dx;
    const bob = (frame + phase) % 2 ? -3 : 0;
    rect(hx, 18, 1, 32, gold); // pole
    drawHorse(cv, hx, 40 + bob + (dx === 0 ? 3 : 0), dx < 0 ? -1 : 1, saddle);
  }
  // Roof: cone in red and cream stripes
  for (let y = 4; y <= 18; y++) {
    const hw = Math.round(((y - 4) / 14) * 31);
    for (let x = cx - hw; x <= cx + hw; x++) {
      const stripe = Math.floor(((x - cx) / Math.max(1, hw)) * 6 + 6) % 2;
      set(x, y, stripe ? red : cream);
    }
  }
  // Valance: scallops, bulbs that blink in turn
  for (let x = cx - 31; x <= cx + 31; x++) {
    const sc = Math.abs(Math.sin(((x - cx) / 5) * Math.PI)) * 2;
    for (let y = 19; y <= 19 + Math.round(sc); y++) set(x, y, red);
    set(x, 19, gold);
  }
  for (let x = cx - 30; x <= cx + 30; x += 5) set(x, 22, (x / 5 + frame) % 2 ? hex('#fff1a8') : goldDark);
  // Gold finial on top
  ellipse(cx, 3, 2, 2, gold);
  set(cx, 0, goldDark);
  set(cx, 1, gold);
  cv.outline();
  return cv.px;
}

/** A small white carousel horse, facing `dir`, centred at (x, y). */
function drawHorse(cv: ReturnType<typeof canvas>, x: number, y: number, dir: number, saddle: RGB): void {
  const white = hex('#f6f3ea');
  const shadeC = hex('#cfc6b3');
  cv.ellipse(x, y, 6, 3, white); // body
  cv.rect(x - 4, y + 2, 1, 4, shadeC); // legs
  cv.rect(x + 3, y + 2, 1, 4, shadeC);
  cv.rect(x - 2, y + 2, 1, 3, white);
  cv.rect(x + 1, y + 2, 1, 3, white);
  line(cv, x + dir * 5, y - 1, x + dir * 6, y - 4, white, 2); // neck
  cv.ellipse(x + dir * 7.5, y - 4, 2.6, 1.6, white); // head
  cv.set(x + dir * 9, y - 3, shadeC); // muzzle
  cv.set(x + dir * 6, y - 6, hex('#b5651d')); // mane
  cv.set(x + dir * 5, y - 5, hex('#b5651d'));
  cv.rect(x - 2, y - 3, 4, 2, saddle);
  cv.set(x - dir * 6, y, hex('#b5651d')); // tail
  cv.set(x - dir * 7, y + 1, hex('#b5651d'));
}

export const BISTRO_W = 24;
export const BISTRO_H = 20;

/** A café terrace table: round marble top on a black iron foot, two woven rattan chairs. */
export function generateBistroTable(): Uint8ClampedArray {
  const cv = canvas(BISTRO_W, BISTRO_H);
  const iron = hex('#1f2226');
  const marble = hex('#f1efe9');
  const marbleShade = hex('#cfcbc2');
  const rattan = hex('#c9a46a');
  const rattanDark = hex('#8a6a3c');
  const weaveA = hex('#c1121f');
  const weaveB = hex('#f1efe9');
  // Chairs either side: a woven seat and a curved back
  for (const side of [-1, 1]) {
    const x = 12 + side * 8;
    for (let y = 4; y < 12; y++)
      for (let k = -2; k <= 2; k++) cv.set(x + k, y, (y + k) % 3 === 0 ? (side < 0 ? weaveA : weaveB) : rattan);
    cv.rect(x - 3, 3, 7, 1, rattanDark); // top of the back
    cv.rect(x - 3, 12, 7, 2, rattan); // seat
    cv.rect(x - 3, 13, 7, 1, rattanDark);
    for (const lx of [x - 3, x + 3]) cv.rect(lx, 14, 1, 5, rattanDark);
  }
  // The table
  cv.ellipse(12, 9, 6, 2.5, marble);
  cv.rect(7, 10, 11, 1, marbleShade);
  cv.rect(11, 11, 2, 7, iron);
  cv.rect(9, 18, 6, 1, iron);
  // A coffee and a croissant
  cv.rect(10, 7, 2, 2, hex('#f6f3ea'));
  cv.set(10, 7, hex('#6f4518'));
  cv.rect(13, 8, 3, 1, hex('#d99a4e'));
  cv.outline();
  return cv.px;
}

export const MORRIS_W = 18;
export const MORRIS_H = 44;

/** A Morris column: dark green, a little dome and crown on top, covered in (wordless) posters. */
export function generateMorrisColumn(): Uint8ClampedArray {
  const cv = canvas(MORRIS_W, MORRIS_H);
  const green = hex('#2f5d3a');
  const greenLight = hex('#4c8a5a');
  const greenDark = hex('#1d3a26');
  const cx = 9;
  // Base ring
  cv.rect(cx - 8, 39, 17, 4, green);
  cv.rect(cx - 8, 39, 17, 1, greenLight);
  // The drum, papered with posters in bright colours (pictures only, no words)
  const posters = ['#e63946', '#ffd166', '#3a86ff', '#f1efe9', '#ff9f1c', '#8338ec', '#06d6a0'].map(hex);
  for (let y = 12; y < 39; y++)
    for (let x = cx - 7; x <= cx + 7; x++) {
      const band = Math.floor((y - 12) / 9);
      const panel = Math.floor((x - cx + 7) / 5);
      let c = posters[(band * 3 + panel) % posters.length];
      if (x === cx - 7) c = shade(c, 1.1);
      if (x >= cx + 5) c = shade(c, 0.78); // round: darker on the right
      if ((y - 12) % 9 === 0) c = greenDark; // poster edges
      cv.set(x, y, c);
    }
  // Little pictures on the posters: a face, a star, a note
  cv.ellipse(cx - 4, 17, 1.5, 1.5, hex('#1b1b1f'));
  cv.set(cx + 1, 25, hex('#1b1b1f'));
  cv.rect(cx + 1, 22, 1, 3, hex('#1b1b1f'));
  // The cornice, the dome and its crown
  cv.rect(cx - 8, 9, 17, 3, green);
  cv.rect(cx - 8, 9, 17, 1, greenLight);
  cv.ellipse(cx, 8, 7, 4, (x, y) => (y < 6 ? greenLight : x > cx + 3 ? greenDark : green));
  cv.rect(cx - 1, 1, 3, 3, green);
  cv.set(cx, 0, hex('#e9c46a'));
  cv.outline();
  return cv.px;
}

export const SANISETTE_W = 30;
export const SANISETTE_H = 40;

/**
 * A Paris sanisette (self-cleaning public toilet), seen from the front: a rounded grey-green
 * cabin with a curved roof, a lit sign on top, ribbed panels, the sliding door on the right side
 * (flip the image for the left). Free: the door is open, a green light. Busy (Luigi inside): door
 * shut, the red light on, his shoes showing under the door.
 */
export function generateSanisette(occupied: boolean): Uint8ClampedArray {
  const cv = canvas(SANISETTE_W, SANISETTE_H);
  const body = hex('#7c8c86');
  const bodyLight = hex('#a3b3ad');
  const bodyDark = hex('#56645f');
  const side = hex('#66766f');
  const base = SANISETTE_H - 1;
  const front = { x0: 2, x1: 21 };
  // Drain plate / step on the ground
  cv.ellipse(15, base - 1, 14, 2.2, hex('#6c6f72'));
  // Front face: ribbed panels, rounded top corners
  for (let y = 9; y < base - 2; y++)
    for (let x = front.x0; x <= front.x1; x++) {
      const k = (x - front.x0) / (front.x1 - front.x0);
      let c = k < 0.15 ? bodyLight : k > 0.85 ? bodyDark : body;
      if ((x - front.x0) % 4 === 0 && y > 12) c = mix(c, bodyDark, 0.5); // ribs
      cv.set(x, y, c);
    }
  // A map panel on the front, a little sink sign
  cv.rect(6, 15, 9, 11, hex('#e6ebe8'));
  cv.rect(7, 16, 7, 6, hex('#9cc5a1'));
  cv.rect(8, 18, 3, 1, hex('#3a86ff'));
  cv.rect(7, 23, 7, 1, hex('#56645f'));
  // Side face with the sliding door (the way in, on the right)
  for (let y = 10; y < base - 2; y++) for (let x = front.x1 + 1; x <= 28; x++) cv.set(x, y, side);
  if (occupied) {
    cv.rect(23, 13, 5, base - 15, hex('#8e9c97')); // door shut
    cv.rect(23, 13, 1, base - 15, bodyDark);
    cv.rect(24, base - 2, 2, 1, hex('#3b2a20')); // his shoes under the door
    cv.rect(26, base - 2, 2, 1, hex('#3b2a20'));
  } else {
    cv.rect(23, 13, 5, base - 15, hex('#e9efe9')); // open: the clean white inside
    cv.rect(24, base - 8, 3, 2, hex('#cfd6d1')); // the bowl
  }
  // The light by the door: green free, red busy
  cv.rect(22, 11, 1, 2, occupied ? hex('#ff2d2d') : hex('#38d66b'));
  // Curved roof and the lit sign on top
  cv.ellipse(15, 9, 14, 4, (x, y) => (y < 7 ? bodyLight : x > 22 ? bodyDark : body));
  cv.rect(9, 1, 12, 5, hex('#1f2a44'));
  cv.rect(10, 2, 10, 3, hex('#3a86ff'));
  cv.rect(12, 3, 2, 1, hex('#ffffff')); // a little pictogram
  cv.rect(16, 3, 2, 1, hex('#ffffff'));
  cv.outline();
  return cv.px;
}

export const BARRICADE_W = 44;
export const BARRICADE_H = 34;
export const BARRICADE_FRAMES = 2;

/** The casseurs' burning barricade: pallets, a tyre, a tipped-over bin, flames flickering on top. */
export function generateBarricade(frame: number): Uint8ClampedArray {
  const cv = canvas(BARRICADE_W, BARRICADE_H);
  const r = rng(5 + frame * 11);
  const plank = hex('#9c6b3e');
  const plankDark = hex('#6b4526');
  const tyre = hex('#1f1f22');
  // Pallets, tilted
  for (let k = 0; k < 3; k++) {
    const y0 = 20 + k * 3;
    for (let x = 4 + k * 4; x < 32 + k * 2; x++) {
      const y = y0 + Math.round((x - 4) * 0.08 * (k % 2 ? -1 : 1));
      cv.rect(x, y, 1, 2, x % 6 === 0 ? plankDark : plank);
    }
  }
  // A tyre and a green bin on its side
  cv.ellipse(34, 27, 6, 5, tyre);
  cv.ellipse(34, 27, 2.5, 2, hex('#4a4a50'));
  cv.rect(6, 25, 12, 7, hex('#2f5d3a'));
  cv.rect(6, 25, 12, 1, hex('#4c8a5a'));
  cv.ellipse(6, 28, 1.5, 3.5, hex('#1d3a26'));
  // Flames: three tongues, tall and flickering (two frames)
  const flame = [hex('#d62828'), hex('#ff6b1a'), hex('#ffb703'), hex('#fff1a8')];
  for (const [fx, fh] of [[14, 14], [22, 18], [30, 12]] as const) {
    const h = fh + (frame ? (fx % 3) - 1 : 1 - (fx % 3));
    for (let y = 0; y < h; y++) {
      const t = y / h;
      const hw = Math.max(0.6, (1 - t) * 5 + Math.sin(y * 1.3 + frame * 2) * 0.8);
      for (let x = -Math.ceil(hw); x <= Math.ceil(hw); x++) {
        if (Math.abs(x) > hw) continue;
        const heat = 1 - Math.abs(x) / (hw + 0.01);
        const c = flame[Math.min(3, Math.floor(heat * 2 + (1 - t) * 1.6))];
        cv.set(fx + x + (frame && t > 0.5 ? 1 : 0), 24 - y, c);
      }
    }
  }
  for (let k = 0; k < 4; k++) cv.set(8 + Math.floor(r() * 28), 2 + Math.floor(r() * 6), flame[2]); // sparks
  cv.outline(hex('#3d0a0a'));
  return cv.px;
}

/** The riot cops' tear-gas canister (grid, PROP-style palette in sprites' PALETTE). */
export const GAS_CAN = ['.KKK.', 'KIIIK', 'KiIiK', 'KIIIK', 'KMMMK', 'KIIIK', 'KiiiK', '.KKK.'];

// =====================================================================
// The métro that crosses the square along the bottom lane (side view, faces right)
// =====================================================================

export const METRO_CAR_W = 66;
export const METRO_TRAIN_W = METRO_CAR_W * 3 + 8;
export const METRO_TRAIN_H = 40;

/**
 * An old-style Paris métro train of three cars: two dark green ones with a red one in the
 * middle, grey rounded roofs, arched windows, double sliding doors with brass handles, a
 * headlight at the front. No lettering, no logos.
 */
export function generateMetro(): Uint8ClampedArray {
  const cv = canvas(METRO_TRAIN_W, METRO_TRAIN_H);
  const { rect, set } = cv;
  const C = {
    roof: hex('#8a8f96'),
    roofLight: hex('#b3b8bf'),
    roofDark: hex('#5d6168'),
    glass: hex('#33404b'),
    glassLight: hex('#9fb4c6'),
    door: hex('#2a2c30'),
    brass: hex('#e0b24a'),
    skirt: hex('#3a3c41'),
    iron: hex('#24252a'),
  };
  const ROOF = 6;
  const TOP = 10; // top of the painted body
  const SKIRT = 30;
  const BOTTOM = 34;

  const car = (x0: number, paint: RGB, front: boolean, back: boolean) => {
    const x1 = x0 + METRO_CAR_W;
    const dark = shade(paint, 0.7);
    // Rounded roof
    rect(x0 + 3, ROOF - 1, METRO_CAR_W - 6, 1, C.roofDark);
    rect(x0 + 1, ROOF, METRO_CAR_W - 2, 1, C.roofLight);
    rect(x0, ROOF + 1, METRO_CAR_W, TOP - ROOF - 1, C.roof);
    // Body: a light line under the roof, a dark one above the skirt
    rect(x0, TOP, METRO_CAR_W, SKIRT - TOP, paint);
    rect(x0, TOP, METRO_CAR_W, 1, shade(paint, 1.3));
    rect(x0, SKIRT - 2, METRO_CAR_W, 1, dark);
    rect(x0, SKIRT, METRO_CAR_W, BOTTOM - SKIRT, C.skirt);
    // Two double doors with brass handles
    for (const dx of [12, METRO_CAR_W - 20]) {
      rect(x0 + dx, TOP + 2, 8, SKIRT - TOP - 2, C.door);
      rect(x0 + dx + 4, TOP + 2, 1, SKIRT - TOP - 2, dark);
      rect(x0 + dx + 1, TOP + 3, 2, 6, C.glass);
      rect(x0 + dx + 5, TOP + 3, 2, 6, C.glass);
      set(x0 + dx + 3, TOP + 12, C.brass);
      set(x0 + dx + 5, TOP + 12, C.brass);
    }
    // Arched windows between the doors, square ones at the ends
    for (let wx = x0 + 23; wx + 6 <= x1 - 22; wx += 8) {
      rect(wx, TOP + 4, 6, 7, C.glass);
      set(wx, TOP + 4, paint);
      set(wx + 5, TOP + 4, paint);
      rect(wx + 1, TOP + 4, 4, 1, C.glassLight);
    }
    rect(x0 + 3, TOP + 4, 7, 7, C.glass);
    rect(x1 - 10, TOP + 4, 7, 7, C.glass);
    if (front) {
      rect(x1 - 3, TOP + 4, 2, 7, C.glassLight); // windscreen catching the light
      rect(x1 - 2, TOP + 15, 1, 2, hex('#fff3c4')); // headlight
    }
    if (back) set(x0 + 1, TOP + 15, hex('#e63946')); // tail light
    // Two bogies with small wheels, and the shoe on the third rail
    for (const bx of [x0 + 10, x1 - 22]) {
      rect(bx, BOTTOM, 12, 2, C.iron);
      for (const wx of [bx + 2, bx + 8]) {
        rect(wx - 1, BOTTOM + 1, 4, 4, C.iron);
        set(wx, BOTTOM + 2, C.roof);
      }
      rect(bx + 5, BOTTOM + 2, 2, 2, C.brass);
    }
  };

  const green = hex('#2f5d3f');
  car(0, green, false, true);
  car(METRO_CAR_W + 4, hex('#9c2b2b'), false, false);
  car(METRO_CAR_W * 2 + 8, green, true, false);
  for (const cx of [METRO_CAR_W, METRO_CAR_W * 2 + 4]) {
    rect(cx, TOP + 4, 4, 14, C.iron); // gangway
    rect(cx, SKIRT - 4, 4, 3, hex('#2e3035')); // coupler
  }
  cv.outline();
  return cv.px;
}
