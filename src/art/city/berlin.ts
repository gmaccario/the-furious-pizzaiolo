import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type RGB } from '../pixels.ts';
import { CROSSING_LANE, PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Berlin (level 5): a wide grey square under a pale northern sky. On the skyline, rows of
 * prefab tower blocks with coloured balconies, the TV tower with its silver ball, the golden
 * Victory Column far off on the left, and a row of
 * old stucco buildings with a Späti and a club door at street level. The square is paved in big
 * granite slabs between strips of small mosaic cobbles, SCHNAUZE! inlaid in stone. In the
 * square: the Brandenburg Gate, leftover segments of the old Wall covered in murals (generic, made up: no copies of
 * real murals), a U-Bahn entrance, a döner stand and a techno speaker stack. Along the bottom,
 * the U-Bahn's track in a gravel bed: the yellow train rattles through now and then.
 */

export const BERLIN_ART: CityArt = {
  pavement: (p) => {
    drawSlabsAndMosaic(p);
    drawUBahnTrack(p);
  },
  skyline: drawBerlinSkyline,
  inlay: 'SCHNAUZE!',
  manholes: [
    [70, 150],
    [410, 160],
  ],
};

const B = {
  skyTop: hex('#9aa6b5'),
  skyLow: hex('#dde2e7'),
  cloud: hex('#c8ced6'),
  slab: ['#b3b1ab', '#aba9a3', '#bab8b1', '#a6a49e'].map(hex),
  slabJoint: hex('#7d7b76'),
  mosaic: ['#8e8b85', '#9d9a93', '#7f7c77', '#a8a59e', '#6f6c68'].map(hex),
  mosaicMortar: hex('#5e5b57'),
  platte: hex('#c9c6bd'),
  platteShade: hex('#a9a69d'),
  platteFar: hex('#b4bac2'),
  window: hex('#4a5566'),
  windowLit: hex('#f0d59a'),
  balconies: ['#d9614c', '#e8b04a', '#5f9bb8', '#7fae63'].map(hex),
  stucco: ['#e3c48f', '#d99b8a', '#a9cdb5', '#cbb9d9', '#e8dcc0'].map(hex),
  roof: hex('#6e5a4e'),
  roofDark: hex('#4e3f37'),
  tower: hex('#b9bec4'),
  towerDark: hex('#8a9097'),
  ball: hex('#c9d0d8'),
  ballLight: hex('#eef2f6'),
  ballDark: hex('#8f98a2'),
  antenna: hex('#d64545'),
  tree: hex('#5e7f4a'),
  treeLight: hex('#7fa05e'),
  spatiSign: hex('#3a86ff'),
  clubDoor: hex('#1b1b1f'),
};

/** Integer hash → 0..1 (same stone, same colour). */
const hash = (a: number, b: number, c = 0) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- Pavement

/** Wide bands of big granite slabs, with strips of small mosaic cobbles between them. */
function drawSlabsAndMosaic({ set }: PiazzaPainter): void {
  const top = SKYLINE_BOTTOM + 9;
  const BAND = 64; // slabs band height, then a mosaic strip
  const STRIP = 14;
  for (let y = top; y < PIAZZA_H; y++) {
    const yy = (y - top) % (BAND + STRIP);
    const band = Math.floor((y - top) / (BAND + STRIP));
    for (let x = 0; x < PIAZZA_W; x++) {
      if (yy >= BAND) {
        // Mosaic: little square cobbles (3×3) in staggered rows, dark mortar between them
        const my = yy - BAND;
        const row = Math.floor(my / 3);
        const sx = x + (row % 2) * 1;
        const col = Math.floor(sx / 3);
        const c = my % 3 === 2 || sx % 3 === 2 ? B.mosaicMortar : B.mosaic[Math.floor(hash(col, row, band) * B.mosaic.length)];
        set(x, y, c);
        continue;
      }
      // Granite slabs 30 × 16, each a slightly different grey, with speckles and a lit top edge
      const row = Math.floor(yy / 16);
      const sx = x + (row % 2) * 15;
      const col = Math.floor(sx / 30);
      const fx = sx % 30;
      const fy = yy % 16;
      const n = hash(col, row, band + 7);
      let c = B.slab[Math.floor(n * B.slab.length)];
      if (fx === 0 || fy === 0) c = B.slabJoint;
      else if (fy === 1) c = shade(c, 1.07);
      else if (hash(x, y) < 0.08) c = shade(c, 0.9); // speckles in the granite
      if (n > 0.92 && fx > 4 && fx < 12 && fy === 8) c = shade(c, 0.82); // a crack here and there
      set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- Skyline

/**
 * The Victory Column, far off on the left: a red granite base, a pillared hall, the sandstone
 * shaft with three gilded bands, and on top the golden winged figure holding up a laurel
 * wreath (no flag, no symbols). Its foot is hidden behind the near row of buildings.
 */
function drawVictoryColumn({ set, rect }: PiazzaPainter, cx: number, bottom: number): void {
  const stone = hex('#cfc3a8');
  const stoneLight = hex('#e6dcc4');
  const stoneDark = hex('#a3967d');
  const granite = hex('#9a5a4e');
  const gold = hex('#e8b923');
  const goldLight = hex('#ffe58a');
  const goldDark = hex('#a97c12');

  // Base and the pillared hall (mostly behind the near buildings)
  rect(cx - 9, 32, 19, bottom - 32, granite);
  rect(cx - 9, 32, 19, 1, shade(granite, 1.2));
  rect(cx - 7, 26, 15, 6, stoneDark);
  for (let x = cx - 6; x <= cx + 6; x += 2) rect(x, 27, 1, 5, stoneLight); // the little pillars
  rect(cx - 8, 25, 17, 1, stoneLight);

  // The shaft, slightly tapering, with three gilded bands
  for (let y = 12; y < 25; y++) {
    const half = y > 18 ? 3 : 2;
    rect(cx - half, y, half * 2 + 1, 1, stone);
    set(cx - half, y, stoneLight);
    set(cx + half, y, stoneDark);
  }
  for (const y of [22, 18, 14]) {
    const half = y > 18 ? 4 : 3;
    rect(cx - half, y, half * 2 + 1, 2, gold);
    rect(cx - half, y, half * 2 + 1, 1, goldLight);
    set(cx + half, y + 1, goldDark);
  }
  rect(cx - 3, 11, 7, 1, stoneLight); // the capital
  rect(cx - 2, 10, 5, 1, stoneDark);

  // The golden winged figure: wings spread up and out behind her, a long robe, one arm raised
  // with the laurel wreath. Dark gold edges so she stands out against the pale sky.
  for (const side of [-1, 1]) {
    // each wing: a feathered wedge from the shoulder up and out
    for (let k = 0; k < 5; k++) {
      const wx = cx + side * (2 + k);
      const top = 5 - k; // the tip is highest
      for (let y = top; y <= 7 - Math.floor(k / 2); y++) set(wx, y, y === top ? goldDark : k % 2 ? gold : goldLight);
    }
  }
  rect(cx - 1, 4, 3, 7, gold); // robe
  rect(cx - 2, 9, 5, 2, gold); // its hem, flaring
  set(cx - 1, 5, goldLight);
  set(cx - 2, 10, goldDark);
  set(cx + 2, 10, goldDark);
  rect(cx - 1, 2, 2, 2, goldLight); // head
  set(cx + 1, 3, goldDark);
  // the raised right arm, and the wreath: a little ring held high
  set(cx + 2, 3, gold);
  set(cx + 3, 2, gold);
  for (const [wx, wy] of [[cx + 3, 0], [cx + 4, 0], [cx + 5, 0], [cx + 3, 1], [cx + 5, 1]] as const) set(wx, wy, goldDark);
  set(cx + 4, 1, hex('#b9c4cf')); // sky through the ring
}

function drawBerlinSkyline(p: PiazzaPainter): void {
  const { set, rect, rand } = p;
  const bottom = SKYLINE_BOTTOM;

  // Pale sky, a few long flat clouds
  for (let y = 0; y < bottom; y++) rect(0, y, PIAZZA_W, 1, mix(B.skyTop, B.skyLow, y / bottom));
  for (const [cx, cy, w] of [[60, 8, 70], [210, 5, 90], [420, 10, 60], [300, 14, 40]] as const) {
    rect(cx - w / 2, cy, w, 2, B.cloud);
    rect(cx - w / 3, cy - 1, (w * 2) / 3, 1, B.cloud);
  }

  // Far prefab tower blocks (Plattenbau): pale, window grids, a few coloured balconies
  const far: [number, number, number][] = [[0, 22, 48], [52, 16, 40], [130, 20, 56], [250, 14, 44], [310, 24, 52], [400, 18, 46], [446, 26, 40]];
  for (const [x0, y0, w] of far) {
    rect(x0, y0, w, bottom - y0, B.platteFar);
    rect(x0, y0, w, 1, shade(B.platteFar, 1.08));
    rect(x0 + w - 2, y0, 2, bottom - y0, shade(B.platteFar, 0.88));
    for (let y = y0 + 3; y < bottom - 4; y += 4)
      for (let x = x0 + 2; x < x0 + w - 3; x += 4) {
        set(x, y, hash(x, y) < 0.15 ? B.windowLit : B.window);
        set(x + 1, y, hash(x, y) < 0.15 ? B.windowLit : B.window);
        if (hash(x, y, 3) < 0.12) rect(x - 1, y + 1, 4, 1, B.balconies[Math.floor(hash(x, y, 5) * B.balconies.length)]);
      }
  }

  // The TV tower: a tall shaft, a big silver ball near the top, a red-and-white antenna
  const TX = 372;
  for (let y = 22; y < bottom; y++) {
    const half = y > 40 ? 3 : 2;
    rect(TX - half, y, half * 2 + 1, 1, B.tower);
    set(TX + half, y, B.towerDark);
  }
  for (let y = 0; y < 6; y++) set(TX, y, y % 2 === 0 ? hex('#ffffff') : B.antenna);
  rect(TX - 1, 3, 3, 1, B.antenna);
  for (let y = 5; y <= 25; y++)
    for (let x = TX - 11; x <= TX + 11; x++) {
      const d = Math.hypot(x - TX, (y - 15) * 1.05);
      if (d > 9.5) continue;
      const c = x < TX - 3 && y < 13 ? B.ballLight : x > TX + 4 || y > 21 ? B.ballDark : B.ball;
      set(x, y, (y === 13 || y === 17) && x % 2 === 0 ? B.window : c); // two rings of windows
    }
  rect(TX - 3, 25, 7, 2, B.towerDark); // the collar under the ball

  drawVictoryColumn(p, 110, bottom);

  // Near row: old stucco buildings (Altbau) in pastel colours, dark roofs, a shop at street level
  let x = 0;
  let k = 0;
  while (x < PIAZZA_W) {
    const w = 34 + Math.floor(rand() * 20);
    const y0 = 34 + Math.floor(rand() * 6);
    const colour = B.stucco[k % B.stucco.length];
    rect(x, y0, w, bottom - y0, colour);
    rect(x, y0 - 3, w, 3, B.roof); // a mansard roof edge
    rect(x, y0 - 4, w, 1, B.roofDark);
    rect(x + w - 1, y0, 1, bottom - y0, shade(colour, 0.8));
    rect(x, y0 + 1, w, 1, shade(colour, 1.1)); // cornice
    // Tall windows with light stucco frames, three rows
    for (let wy = y0 + 4; wy < bottom - 11; wy += 7)
      for (let wx = x + 3; wx < x + w - 4; wx += 6) {
        rect(wx - 1, wy - 1, 4, 6, shade(colour, 1.12));
        rect(wx, wy, 2, 4, hash(wx, wy) < 0.18 ? B.windowLit : B.window);
      }
    // Street level: a shop (Späti with a blue sign), a club's black door, or a plain door
    const kind = k % 3;
    if (kind === 0) {
      rect(x + 4, bottom - 9, w - 8, 9, B.window);
      rect(x + 5, bottom - 8, w - 10, 7, B.windowLit);
      rect(x + 4, bottom - 12, w - 8, 3, B.spatiSign);
    } else if (kind === 1) {
      rect(x + Math.floor(w / 2) - 3, bottom - 10, 6, 10, B.clubDoor);
      rect(x + Math.floor(w / 2) - 5, bottom - 12, 10, 2, hex('#2a2a30'));
    } else {
      rect(x + Math.floor(w / 2) - 2, bottom - 8, 5, 8, B.roofDark);
    }
    x += w;
    k++;
  }

  // Street trees along the sidewalk
  for (const tx of [30, 150, 268, 330, 448]) {
    rect(tx, bottom - 6, 2, 6, B.roofDark);
    for (let y = bottom - 18; y < bottom - 4; y++)
      for (let xx = tx - 7; xx <= tx + 8; xx++)
        if (Math.hypot(xx - tx - 0.5, (y - bottom + 11) * 1.2) < 7.5) set(xx, y, hash(xx, y) < 0.3 ? B.treeLight : B.tree);
  }
}

// ---------------------------------------------------------------- Props

export const WALL_W = 26;
export const WALL_H = 46;
export const WALL_VARIANTS = 4;

const MURAL = ['#ff006e', '#ffbe0b', '#3a86ff', '#06d6a0', '#fb5607', '#8338ec', '#f15bb5', '#00bbf9'].map(hex);

/**
 * A segment of the old Wall, seen from the front: a tall concrete slab with a round pipe on top,
 * covered in colourful (made-up) murals and graffiti: big blobs, a heart, a cartoon face, stripes.
 * The grey version (toGrey) is how it looks while the Haters rule. Each variant has its own mural.
 */
export function generateWallSegment(v: number): Uint8ClampedArray {
  const cv = canvas(WALL_W, WALL_H);
  const { rect, set, ellipse } = cv;
  const r = rng(200 + v * 17);
  const concrete = hex('#b8b5ad');
  // The slab, with a slightly darker foot where it meets the ground
  rect(0, 4, WALL_W, WALL_H - 4, concrete);
  rect(0, WALL_H - 4, WALL_W, 4, shade(concrete, 0.8));
  rect(WALL_W - 2, 4, 2, WALL_H - 4, shade(concrete, 0.85));
  // The round pipe along the top
  rect(0, 0, WALL_W, 5, shade(concrete, 1.05));
  rect(0, 0, WALL_W, 1, shade(concrete, 1.18));
  rect(0, 4, WALL_W, 1, shade(concrete, 0.7));

  // Mural: a background wash, then shapes
  const base = MURAL[v % MURAL.length];
  for (let y = 6; y < WALL_H - 5; y++)
    for (let x = 1; x < WALL_W - 2; x++) set(x, y, r() < 0.08 ? shade(concrete, 0.92) : mix(base, concrete, 0.2 + 0.25 * (y / WALL_H))); // a faded wash, concrete showing through
  const pick = () => MURAL[Math.floor(r() * MURAL.length)];
  if (v % 4 === 0) {
    // A big cartoon face with a wide grin
    ellipse(12.5, 22, 8, 9, hex('#ffbe0b'));
    for (const ex of [9, 16]) {
      ellipse(ex, 19, 1.8, 2.2, hex('#ffffff'));
      set(ex, 20, hex('#1b1b1f'));
    }
    for (let x = 7; x <= 18; x++) set(x, 26 + Math.round(((x - 12.5) ** 2) / -14 + 2), hex('#d62839'));
  } else if (v % 4 === 1) {
    // A heart and wavy stripes
    for (let y = 8; y < 38; y += 5) for (let x = 1; x < WALL_W - 2; x++) set(x, y + Math.round(Math.sin(x / 3) * 1.5), pick());
    ellipse(9.5, 22, 3.6, 3.4, hex('#ff006e'));
    ellipse(15.5, 22, 3.6, 3.4, hex('#ff006e'));
    for (let y = 22; y < 31; y++) {
      const half = Math.round(7 - (y - 22) * 0.8);
      for (let x = 12.5 - half; x <= 12.5 + half; x++) set(x, y, hex('#ff006e'));
    }
  } else if (v % 4 === 2) {
    // Bubble letters (no real words): fat rounded blobs with a dark outline and shine
    for (let i = 0; i < 4; i++) {
      const cx = 5 + i * 5;
      const cy = 18 + (i % 2) * 6;
      const c = pick();
      ellipse(cx, cy, 3.4, 5, shade(c, 0.6));
      ellipse(cx, cy, 2.6, 4.2, c);
      set(cx - 1, cy - 2, hex('#ffffff'));
    }
  } else {
    // Splashes and drips, and a sun
    for (let i = 0; i < 6; i++) {
      const c = pick();
      const sx = 3 + r() * (WALL_W - 7);
      const sy = 10 + r() * 24;
      ellipse(sx, sy, 2 + r() * 2.5, 1.6 + r() * 2, c);
      for (let d = 1; d < 4 + r() * 5; d++) set(sx, sy + 2 + d, c);
    }
    ellipse(12.5, 14, 4, 4, hex('#ffd166'));
    for (let a = 0; a < 8; a++) set(12.5 + Math.cos(a) * 6, 14 + Math.sin(a) * 6, hex('#ffd166'));
  }
  // A few tags scribbled near the bottom (just lines, no words)
  for (let i = 0; i < 3; i++) {
    const tx = 2 + Math.floor(r() * 18);
    line(cv, tx, 37, tx + 3, 34, hex('#1b1b1f'), 1);
    line(cv, tx + 3, 34, tx + 5, 38, hex('#1b1b1f'), 1);
  }
  cv.outline();
  return cv.px;
}

export const UBAHN_W = 60;
export const UBAHN_H = 52;

/**
 * A U-Bahn entrance: stairs going down behind grey railings, and a white "U" on a blue square
 * sign on its pole (the racists come up the stairs).
 */
export function generateUBahn(): Uint8ClampedArray {
  const cv = canvas(UBAHN_W, UBAHN_H);
  const { rect, set } = cv;
  const top = 22;
  const front = UBAHN_H - 2;
  const granite = hex('#8c8a86');
  const deep = hex('#2b2c30');
  rect(4, top, UBAHN_W - 8, front - top, deep);
  for (let k = 0; k < 6; k++) {
    const y = front - 1 - 4 * (k + 1);
    const tread = mix(granite, deep, 0.2 + 0.13 * k);
    rect(6, y, UBAHN_W - 12, 1, shade(tread, 1.3));
    rect(6, y + 1, UBAHN_W - 12, 2, tread);
    rect(6, y + 3, UBAHN_W - 12, 1, shade(tread, 0.5));
  }
  rect(6, front - 1, UBAHN_W - 12, 2, shade(granite, 1.2));
  // Railings: grey posts and a top rail on three sides
  const rail = hex('#5f6670');
  const railLight = hex('#9aa3ad');
  rect(2, top - 4, UBAHN_W - 4, 1, railLight);
  for (const x of [2, UBAHN_W - 3]) {
    rect(x, top - 4, 1, front - top + 4, railLight);
    rect(x + 1, top - 4, 1, front - top + 4, rail);
  }
  for (let x = 6; x < UBAHN_W - 4; x += 6) rect(x, top - 3, 1, 4, rail);
  for (let y = top; y < front; y += 6) {
    set(1, y, rail);
    set(UBAHN_W - 2, y, rail);
  }
  // The sign on its pole: a blue square with a white U
  const pole = UBAHN_W - 10;
  rect(pole, 8, 2, top - 6, rail);
  const blue = hex('#1f5fbf');
  rect(pole - 6, 0, 14, 12, blue);
  rect(pole - 6, 0, 14, 1, shade(blue, 1.3));
  const white = hex('#ffffff');
  rect(pole - 3, 2, 2, 7, white);
  rect(pole + 3, 2, 2, 7, white);
  rect(pole - 2, 8, 6, 2, white);
  cv.outline();
  return cv.px;
}

export const DOENER_W = 44;
export const DOENER_H = 40;
export const DOENER_FRAMES = 2;

/** A döner stand: a little kiosk with a striped awning, a meat spit turning in the window, a counter. */
export function generateDoener(frame: number): Uint8ClampedArray {
  const cv = canvas(DOENER_W, DOENER_H);
  const { rect, set, ellipse } = cv;
  const wall = hex('#e9e2d0');
  const wallShade = hex('#c9c0aa');
  rect(2, 10, DOENER_W - 4, DOENER_H - 12, wall);
  rect(DOENER_W - 4, 10, 2, DOENER_H - 12, wallShade);
  // Striped awning
  for (let x = 0; x < DOENER_W; x++) {
    const c = Math.floor(x / 4) % 2 ? hex('#d62839') : hex('#ffd166');
    rect(x, 4, 1, 6, c);
    if (x % 4 === 1) set(x, 10, c); // the scalloped edge
  }
  rect(0, 3, DOENER_W, 1, hex('#8f1b1b'));
  // Sign board on the roof: a drawn kebab (no letters)
  rect(10, 0, 24, 4, hex('#2b2d42'));
  ellipse(22, 2, 4, 1.4, hex('#c9822b'));
  // The window: the spit turning (stripes of meat shift with the frame), the warm grill behind it
  rect(6, 13, 18, 14, hex('#4a3a31'));
  rect(7, 14, 16, 12, hex('#ff9f1c'));
  for (let y = 15; y < 26; y++) {
    const half = Math.round(4 - (y - 15) * 0.25);
    for (let x = 15 - half; x <= 15 + half; x++) set(x, y, (x + y + frame) % 3 === 0 ? hex('#8a4b1f') : hex('#b5652b'));
  }
  rect(15, 14, 1, 12, hex('#d9d9d9')); // the skewer
  // Counter with a stack of bread and a sauce bottle
  rect(26, 18, 14, 3, hex('#9aa0a8'));
  ellipse(30, 17, 3, 1.4, hex('#e8c48a'));
  rect(36, 14, 2, 4, hex('#ffffff'));
  rect(2, 27, DOENER_W - 4, 2, hex('#9aa0a8')); // the counter ledge outside
  rect(2, DOENER_H - 3, DOENER_W - 4, 1, wallShade);
  cv.outline();
  return cv.px;
}

export const SPEAKER_W = 24;
export const SPEAKER_H = 40;
export const SPEAKER_FRAMES = 2;

/** A techno sound system: two stacked black cabinets with big woofers; frame 1 = the cones pump out. */
export function generateSpeaker(frame: number): Uint8ClampedArray {
  const cv = canvas(SPEAKER_W, SPEAKER_H);
  const { rect, ellipse, set } = cv;
  const box = hex('#26262c');
  const boxLight = hex('#3c3c44');
  for (const [y0, h] of [[0, 16], [17, 22]] as const) {
    rect(0, y0, SPEAKER_W, h, box);
    rect(0, y0, SPEAKER_W, 1, boxLight);
    rect(0, y0, 1, h, boxLight);
  }
  const pump = frame ? 1 : 0;
  // Tweeter on top, a big woofer below
  ellipse(11.5, 8, 4 + pump * 0.5, 4 + pump * 0.5, hex('#55555e'));
  ellipse(11.5, 8, 2, 2, hex('#9aa0a8'));
  ellipse(11.5, 28, 8 + pump, 8 + pump, hex('#55555e'));
  ellipse(11.5, 28, 6 + pump, 6 + pump, hex('#3a3a42'));
  ellipse(11.5, 28, 2.4 + pump * 0.6, 2.4 + pump * 0.6, hex('#9aa0a8'));
  set(10, 27, hex('#ffffff'));
  // A little green power light
  set(20, 2, frame ? hex('#80ed99') : hex('#2f8a4a'));
  cv.outline();
  return cv.px;
}

// =====================================================================
// The U-Bahn: its track along the crossing lane, and the yellow train (side view, faces right)
// =====================================================================

/** The U-Bahn's track along the crossing lane: grey gravel, concrete sleepers, two rails, the power rail. */
function drawUBahnTrack({ set, rect }: PiazzaPainter): void {
  const { top, bottom } = CROSSING_LANE;
  const gravel = ['#6f6b66', '#7d7972', '#5e5a56', '#8a857d'].map(hex);
  for (let y = top + 2; y < bottom - 2; y++)
    for (let x = 0; x < PIAZZA_W; x++) set(x, y, gravel[Math.floor(hash(x, y, 7) * gravel.length)]);
  for (let x = 2; x < PIAZZA_W; x += 7) {
    rect(x, top + 4, 4, bottom - top - 8, hex('#a9a69e')); // concrete sleepers
    rect(x, bottom - 5, 4, 1, hex('#8c8981'));
  }
  const steel = hex('#9aa0a8');
  const steelLight = hex('#e3e6ea');
  for (const y of [top + 6, bottom - 8]) {
    rect(0, y, PIAZZA_W, 1, steelLight);
    rect(0, y + 1, PIAZZA_W, 1, steel);
  }
  rect(0, top + 3, PIAZZA_W, 1, hex('#5d6066')); // the power rail, under its cover
  for (let x = 10; x < PIAZZA_W; x += 30) rect(x, top + 2, 3, 2, hex('#e8c33a')); // yellow brackets
  for (const y of [top + 1, bottom - 2]) rect(0, y, PIAZZA_W, 1, B.platte); // concrete kerbs
}

export const UBAHN_CAR_W = 92;
export const UBAHN_TRAIN_W = UBAHN_CAR_W * 2 + 4;
export const UBAHN_TRAIN_H = 40;

/**
 * Berlin's yellow U-Bahn train, two cars: bright yellow bodies with a black window band, grey
 * roofs, sliding doors, a rounded cab with a big windscreen at the front. No lettering, no logos.
 */
export function generateUBahnTrain(): Uint8ClampedArray {
  const cv = canvas(UBAHN_TRAIN_W, UBAHN_TRAIN_H);
  const { rect, set } = cv;
  const C = {
    yellow: hex('#f5c518'),
    yellowLight: hex('#ffe066'),
    yellowDark: hex('#c99a0e'),
    band: hex('#1e1f24'),
    glass: hex('#3a4a5c'),
    glassLight: hex('#a9c2d6'),
    roof: hex('#9a9da3'),
    roofLight: hex('#c4c7cc'),
    roofDark: hex('#6a6d73'),
    door: hex('#e0ae10'),
    skirt: hex('#3b3d42'),
    iron: hex('#24252a'),
  };
  const ROOF = 7;
  const TOP = 10;
  const SKIRT = 30;
  const BOTTOM = 34;

  const car = (x0: number, front: boolean, back: boolean) => {
    const x1 = x0 + UBAHN_CAR_W;
    const round = (y: number, end: boolean) => (end ? Math.max(0, 4 - (y - ROOF)) : 0); // the rounded cab corner
    // Roof, with a low hump for the cooling
    rect(x0 + 2, ROOF - 1, UBAHN_CAR_W - 4, 1, C.roofDark);
    rect(x0 + 30, ROOF - 3, 30, 2, C.roof);
    rect(x0 + 30, ROOF - 3, 30, 1, C.roofLight);
    for (let y = ROOF; y < TOP; y++) rect(x0 + round(y, back), y, UBAHN_CAR_W - round(y, back) - round(y, front), 1, y === ROOF ? C.roofLight : C.roof);
    // Yellow body, a light line at the top, a darker one low down
    for (let y = TOP; y < SKIRT; y++) {
      const c: RGB = y === TOP ? C.yellowLight : y >= SKIRT - 2 ? C.yellowDark : C.yellow;
      rect(x0, y, UBAHN_CAR_W, 1, c);
    }
    // The black window band all along
    rect(x0, TOP + 3, UBAHN_CAR_W, 8, C.band);
    for (let wx = x0 + 4; wx + 8 <= x1 - 4; wx += 11) {
      rect(wx, TOP + 4, 8, 6, C.glass);
      rect(wx + 1, TOP + 4, 3, 1, C.glassLight);
    }
    // Three pairs of sliding doors (they cut through the band)
    for (const dx of [14, 42, 70]) {
      rect(x0 + dx, TOP + 2, 10, SKIRT - TOP - 2, C.door);
      rect(x0 + dx + 5, TOP + 2, 1, SKIRT - TOP - 2, C.yellowDark);
      rect(x0 + dx + 1, TOP + 4, 3, 7, C.glass);
      rect(x0 + dx + 6, TOP + 4, 3, 7, C.glass);
      rect(x0 + dx, TOP + 2, 10, 1, C.yellowDark);
    }
    if (front) {
      // Rounded cab: a big windscreen, the headlights
      rect(x1 - 6, TOP + 2, 5, 10, C.band);
      rect(x1 - 5, TOP + 3, 3, 8, C.glassLight);
      rect(x1 - 2, TOP + 15, 2, 2, hex('#fff3c4'));
      rect(x1 - 1, ROOF, 1, TOP - ROOF, C.roofDark);
    }
    if (back) rect(x0, TOP + 15, 2, 2, hex('#e63946')); // tail lights
    rect(x0, SKIRT, UBAHN_CAR_W, BOTTOM - SKIRT, C.skirt);
    // Two bogies with small wheels and the shoe for the power rail
    for (const bx of [x0 + 8, x1 - 22]) {
      rect(bx, BOTTOM, 14, 2, C.iron);
      for (const wx of [bx + 2, bx + 9]) {
        rect(wx - 1, BOTTOM + 1, 4, 4, C.iron);
        set(wx, BOTTOM + 2, C.roof);
      }
      rect(bx + 6, BOTTOM + 2, 2, 2, hex('#e8c33a'));
    }
  };

  car(0, false, true);
  car(UBAHN_CAR_W + 4, true, false);
  rect(UBAHN_CAR_W, TOP + 4, 4, 14, C.iron); // gangway
  rect(UBAHN_CAR_W, SKIRT - 4, 4, 3, hex('#2e3035')); // coupler
  cv.outline();
  return cv.px;
}

// =====================================================================
// The Brandenburg Gate (front view): six columns, five passages, the chariot on top
// =====================================================================

export const GATE_W = 106;
export const GATE_H = 72;
/** Left edges of the six columns (art px); the passages between them are open (walk through). */
export const GATE_COLUMNS = [3, 21, 39, 61, 79, 97];
const GATE_COL_W = 6;

/**
 * The Brandenburg Gate: sandstone, six fluted Doric columns with open passages between them
 * (the middle one wider), the frieze, the attic with its reliefs, and on top the copper
 * chariot: four horses and the goddess with a laurel wreath on her staff. No eagle, no cross,
 * no flag. Grey in the grey city; the colour version is warm sandstone and green copper.
 */
export function generateBrandenburgGate(): Uint8ClampedArray {
  const cv = canvas(GATE_W, GATE_H);
  const { rect, set, ellipse } = cv;
  const S = {
    stone: hex('#d8c28e'),
    light: hex('#efe0b4'),
    shade: hex('#b49e6c'),
    deep: hex('#8a7650'),
    under: hex('#6e5f42'),
    copper: hex('#5fa08a'),
    copperLight: hex('#8fcab3'),
    copperDark: hex('#3e7464'),
  };
  const CXG = GATE_W / 2;

  // ---------- The columns, their capitals and bases ----------
  const flute = [S.light, S.stone, S.light, S.stone, S.shade, S.deep];
  for (const c of GATE_COLUMNS) {
    for (let y = 37; y < 66; y++) for (let i = 0; i < GATE_COL_W; i++) set(c + i, y, flute[i]);
    rect(c - 1, 34, GATE_COL_W + 2, 2, S.light); // capital
    rect(c - 1, 36, GATE_COL_W + 2, 1, S.shade);
    rect(c - 1, 66, GATE_COL_W + 2, 3, S.stone); // base block
    rect(c - 1, 66, GATE_COL_W + 2, 1, S.light);
    rect(c - 1, 69, GATE_COL_W + 2, 3, S.shade);
    rect(c + GATE_COL_W, 67, 1, 5, S.deep);
  }

  // ---------- Entablature: architrave, frieze with triglyphs, cornice ----------
  rect(0, 30, GATE_W, 4, S.stone); // architrave
  rect(0, 33, GATE_W, 1, S.shade);
  rect(1, 34, GATE_W - 2, 1, S.under); // its underside, in shadow over the passages
  rect(0, 25, GATE_W, 5, S.stone); // frieze
  for (let x = 2; x < GATE_W - 2; x += 5) {
    rect(x, 26, 1, 3, S.deep); // triglyphs
    rect(x + 2, 26, 1, 3, S.deep);
  }
  rect(0, 29, GATE_W, 1, S.shade);
  rect(-1, 23, GATE_W + 2, 2, S.light); // cornice, sticking out a little
  rect(0, 24, GATE_W, 1, S.shade);

  // ---------- The attic: a wide block with relief panels, a stepped plinth in the middle ----------
  rect(6, 15, GATE_W - 12, 8, S.stone);
  rect(6, 15, GATE_W - 12, 1, S.light);
  rect(6, 22, GATE_W - 12, 1, S.shade);
  for (const [px, pw] of [[9, 26], [GATE_W - 35, 26]] as const) {
    rect(px, 17, pw, 4, S.shade); // relief panels: little figures as bumps
    for (let x = px + 2; x < px + pw - 1; x += 4) rect(x, 18, 2, 2, S.light);
  }
  rect(37, 17, GATE_W - 74, 4, S.shade); // the plain middle panel (no inscription)
  rect(36, 11, GATE_W - 72, 4, S.stone); // the stepped plinth the chariot stands on
  rect(36, 11, GATE_W - 72, 1, S.light);
  rect(36, 14, GATE_W - 72, 1, S.shade);

  // ---------- The chariot on top: four horses rearing, the goddess with her laurel wreath ----------
  for (const [hx, side] of [[CXG - 13, -1], [CXG - 6, -1], [CXG + 6, 1], [CXG + 13, 1]] as const) {
    ellipse(hx, 8, 3, 1.6, S.copper); // body
    set(hx - 1, 7, S.copperLight);
    for (const lx of [hx - 2, hx + 2]) rect(lx, 9, 1, 2, S.copperDark); // back legs
    rect(hx + side * 2, 5, 1, 3, S.copper); // neck
    rect(hx + side * 2 + (side > 0 ? 0 : -1), 4, 2, 1, S.copper); // head
    set(hx + side * 3, 7, S.copperDark); // a front leg, raised
  }
  rect(CXG - 3, 7, 7, 3, S.copperDark); // the chariot
  rect(CXG - 3, 7, 7, 1, S.copper);
  rect(CXG - 1, 2, 3, 5, S.copper); // the goddess
  set(CXG, 1, S.copperLight); // head
  for (const side of [-1, 1]) {
    set(CXG + side * 2, 3, S.copperLight); // wings
    set(CXG + side * 3, 2, S.copper);
  }
  rect(CXG + 2, 0, 1, 7, S.copperDark); // her staff
  for (const [wx, wy] of [[CXG + 1, -1], [CXG + 3, -1], [CXG + 1, 1], [CXG + 3, 1]] as const) set(wx, wy + 1, S.copperLight); // the laurel wreath (a ring, nothing inside)

  cv.outline();
  return cv.px;
}
