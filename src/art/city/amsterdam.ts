import { line, wheel } from '../fatbike.ts';
import { canvas, hex, mix, shade, type FillRect, type RGB, type SetPixel } from '../pixels.ts';
import { CROSSING_LANE, PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, STONE, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Amsterdam (level 3): a canal-side square under a cloudy sky. Narrow gabled canal houses at the
 * top, red-brown brick paving, a canal across the middle with two bridges and a houseboat, the
 * GODVERDOMME inlay, and a red bike lane along the bottom (the crossing lane: packs of cyclists).
 */

/** The canal across the square (art px): quay wall at the top edge, coping stone at the bottom. */
export const CANAL = { top: 138, bottom: 166 };
/** The two bridges over it: centre x and deck width (art px). */
export const BRIDGES = [
  { x: 110, w: 44 },
  { x: 370, w: 44 },
];

export const AMSTERDAM_ART: CityArt = {
  pavement: (p) => {
    drawBricks(p);
    drawCanal(p);
    drawBikeLane(p);
  },
  skyline: drawAmsterdamSkyline,
  inlay: 'GODVERDOMME',
  manholes: [], // the krul urinals stand there instead (see the level's hideouts)
};

const A = {
  skyTop: hex('#8fa3b5'),
  skyLow: hex('#d9dfe3'),
  cloud: hex('#eef1f3'),
  cloudShade: hex('#c3ccd4'),
  // Canal house fronts: brick browns and reds, black, bottle green, grey-blue, cream
  walls: ['#7a3b2a', '#8c2f23', '#5b2b22', '#2b2b2e', '#2f4a3a', '#5c6b78', '#e3d5b8', '#9a5a3c', '#3f3a52'].map(hex),
  trim: hex('#f3efe6'),
  glass: hex('#2c3440'),
  glassLit: hex('#f2d59a'),
  door: hex('#1f3d2e'),
  beam: hex('#3a2a20'),
  tree: hex('#3f6b3a'),
  treeLight: hex('#5f8f4a'),
  bricks: ['#8a4b3a', '#9a5643', '#7b3f31', '#a3604a', '#86493b'].map(hex),
  brickGrey: hex('#7d746c'),
  water: hex('#2f585c'),
  waterDeep: hex('#21434a'),
  ripple: hex('#5d8f90'),
  quayWall: hex('#5a3328'),
  algae: hex('#3d5a34'),
  coping: hex('#9a958c'),
  copingLight: hex('#bdb8ae'),
  bollard: hex('#5e2a1e'),
  bollardLight: hex('#8a4535'),
  rail: hex('#f3efe6'),
  railShade: hex('#b8b2a6'),
  flower: hex('#e63946'),
  bikeLane: hex('#a8453a'),
  bikeLaneDark: hex('#94392f'),
  paint: hex('#f1ede4'),
};

// ---------------------------------------------------------------- Pavement

/** Red-brown clinker bricks in a stretcher bond, a grey one here and there. */
function drawBricks({ set, rect, rand, pick }: PiazzaPainter): void {
  const top = SKYLINE_BOTTOM + 9;
  const BW = 6;
  const BH = 3;
  for (let row = 0; top + row * BH < PIAZZA_H; row++) {
    const offset = row % 2 ? BW / 2 : 0;
    for (let col = -1; col * BW < PIAZZA_W; col++) {
      const x0 = col * BW + offset;
      const y0 = top + row * BH;
      const c = rand() < 0.06 ? A.brickGrey : pick(A.bricks);
      rect(x0, y0, BW, BH, STONE.mortar);
      rect(x0, y0, BW - 1, BH - 1, c);
      if (rand() < 0.25) set(x0 + 1 + Math.floor(rand() * 3), y0, shade(c, 1.12));
    }
  }
}

/** The canal: quay wall, water with ripples, a houseboat, the bridges with railings and flowers. */
function drawCanal({ set, rect, rand }: PiazzaPainter): void {
  const { top, bottom } = CANAL;
  // North quay: coping stone, then the wall face going down to the water (with an algae line)
  rect(0, top - 2, PIAZZA_W, 2, A.copingLight);
  for (let y = top; y < top + 5; y++)
    for (let x = 0; x < PIAZZA_W; x++) set(x, y, (x + (y % 2) * 3) % 6 === 0 ? STONE.mortar : shade(A.quayWall, 1 - (y - top) * 0.06));
  rect(0, top + 5, PIAZZA_W, 1, A.algae);
  // Water: darker near the wall, ripples catching the light
  for (let y = top + 6; y < bottom - 2; y++) rect(0, y, PIAZZA_W, 1, mix(A.waterDeep, A.water, (y - top - 6) / (bottom - top - 8)));
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * PIAZZA_W);
    const y = top + 8 + Math.floor(rand() * (bottom - top - 12));
    rect(x, y, 2 + Math.floor(rand() * 4), 1, A.ripple);
  }
  // South quay: just the coping stone (we look at it from above)
  rect(0, bottom - 2, PIAZZA_W, 2, A.coping);
  rect(0, bottom - 2, PIAZZA_W, 1, A.copingLight);

  // Amsterdammertjes: the little red-brown bollards along both quays
  for (let x = 6; x < PIAZZA_W; x += 22) {
    if (BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2 + 4)) continue;
    for (const y of [top - 8, bottom]) {
      rect(x, y, 2, 6, A.bollard);
      set(x, y, A.bollardLight);
      set(x, y + 2, A.paint); // the white band with the three crosses
    }
  }

  drawHouseboat(rect, set, 196, top, bottom);
  for (const b of BRIDGES) drawBridge(set, rect, b.x, b.w, top, bottom);
}

/** A woonboot moored along the quay: black hull, a green-and-white cabin, plants on the roof. */
function drawHouseboat(rect: FillRect, set: SetPixel, x0: number, top: number, bottom: number): void {
  const w = 96;
  const hullTop = top + 12;
  rect(x0, hullTop, w, bottom - 5 - hullTop, hex('#1f2226')); // hull
  rect(x0, hullTop, w, 1, hex('#3a3f45'));
  rect(x0 + 1, bottom - 6, w - 2, 1, A.waterDeep); // waterline
  // Cabin
  const cabinTop = top + 4;
  rect(x0 + 8, cabinTop, w - 16, hullTop - cabinTop, hex('#3f6b55'));
  rect(x0 + 8, cabinTop, w - 16, 1, A.trim); // roof edge
  for (let wx = x0 + 14; wx < x0 + w - 16; wx += 12) {
    rect(wx, cabinTop + 3, 7, 4, A.trim);
    rect(wx + 1, cabinTop + 4, 5, 2, A.glass);
  }
  // Plants and a red geranium box on the roof
  for (let k = 0; k < 6; k++) {
    const px = x0 + 12 + k * 13;
    rect(px, cabinTop - 2, 4, 2, k % 2 ? A.tree : A.treeLight);
    if (k % 3 === 1) set(px + 1, cabinTop - 3, A.flower);
  }
  // Mooring ropes to the quay
  set(x0 + 4, hullTop - 1, hex('#c9b48a'));
  set(x0 + 3, hullTop - 2, hex('#c9b48a'));
  set(x0 + w - 4, hullTop - 1, hex('#c9b48a'));
  set(x0 + w - 3, hullTop - 2, hex('#c9b48a'));
}

/** A brick bridge over the canal: paved deck, white iron railings with flower boxes, two lamps. */
function drawBridge(set: SetPixel, rect: FillRect, cx: number, w: number, top: number, bottom: number): void {
  const x0 = cx - w / 2;
  const y0 = top - 4;
  const y1 = bottom + 2;
  // Shadow of the bridge on the water (light from the upper left), and a dark outline
  rect(x0 + w, top + 6, 4, bottom - top - 8, shade(A.waterDeep, 0.7));
  rect(x0 - 1, y0, w + 2, y1 - y0, hex('#3a2420'));
  // Deck: lighter bricks laid across the bridge
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x0 + w; x++) {
      const joint = y % 3 === 0 || (x + (Math.floor(y / 3) % 2) * 3) % 6 === 0;
      set(x, y, joint ? STONE.mortar : (x * 7 + y * 3) % 5 ? hex('#a86a55') : hex('#b77a62'));
    }
  // Stone kerbs and the white railings on both sides
  for (const rx of [x0, x0 + w - 3]) {
    rect(rx, y0, 3, y1 - y0, STONE.travertineDark);
    rect(rx + 1, y0 - 3, 1, y1 - y0 + 3, A.rail);
    rect(rx + (rx === x0 ? 2 : 0), y0 - 3, 1, y1 - y0 + 3, A.railShade);
    for (let y = y0 - 3; y < y1; y += 4) rect(rx, y, 3, 1, A.rail);
    // Flower boxes on the railing
    for (let y = y0 + 4; y < y1 - 4; y += 9) {
      rect(rx, y, 3, 3, hex('#5a3a22'));
      set(rx, y - 1, A.flower);
      set(rx + 2, y - 1, A.treeLight);
      set(rx + 1, y - 1, A.flower);
    }
  }
  // Lamp posts at the four corners
  for (const lx of [x0 + 1, x0 + w - 2])
    for (const ly of [y0 - 1, y1 - 1]) {
      rect(lx, ly - 9, 1, 9, hex('#2b2b2e'));
      rect(lx - 1, ly - 11, 3, 2, A.glassLit);
    }
  // The arch seen at the front edge of the bridge
  for (let k = 0; k < w - 6; k++) {
    const t = (k / (w - 6)) * 2 - 1;
    const h = Math.round(Math.sqrt(1 - t * t) * 3);
    rect(x0 + 3 + k, y1, 1, h, hex('#4a2a22'));
  }
}

/** The red fietspad along the bottom of the square: white edge lines and bike pictograms. */
function drawBikeLane({ set, rect, rand }: PiazzaPainter): void {
  const { top, bottom } = CROSSING_LANE;
  rect(0, top, PIAZZA_W, bottom - top, A.bikeLane);
  for (let i = 0; i < 400; i++) set(Math.floor(rand() * PIAZZA_W), top + Math.floor(rand() * (bottom - top)), A.bikeLaneDark);
  for (let x = 0; x < PIAZZA_W; x += 8) {
    rect(x, top + 1, 4, 1, A.paint); // dashed edge lines
    rect(x, bottom - 2, 4, 1, A.paint);
  }
  rect(0, top - 1, PIAZZA_W, 1, STONE.curb);
  // Bike pictograms painted on the asphalt
  for (let bx = 40; bx < PIAZZA_W; bx += 120) {
    const by = top + 11;
    for (const wx of [bx, bx + 9]) {
      for (let a = 0; a < 12; a++) set(Math.round(wx + Math.cos((a / 12) * Math.PI * 2) * 3), Math.round(by + Math.sin((a / 12) * Math.PI * 2) * 3), A.paint);
    }
    for (let k = 0; k <= 9; k++) set(bx + k, by - Math.round(k < 5 ? k * 0.6 : (9 - k) * 0.6), A.paint); // frame
    rect(bx + 4, by - 5, 3, 1, A.paint); // saddle
  }
}

// ---------------------------------------------------------------- Skyline

type Gable = 'step' | 'bell' | 'neck' | 'spout';

/** Cloudy Dutch sky, a church tower behind, a row of narrow gabled canal houses with elms. */
function drawAmsterdamSkyline({ set, rect, rand, pick }: PiazzaPainter): void {
  const bottom = SKYLINE_BOTTOM;
  for (let y = 0; y < bottom; y++) rect(0, y, PIAZZA_W, 1, mix(A.skyTop, A.skyLow, y / bottom));
  // Big soft clouds
  for (const [cx, cy, r] of [[40, 10, 14], [70, 8, 10], [170, 12, 16], [205, 9, 11], [330, 7, 13], [420, 11, 15], [455, 8, 9]]) {
    for (let y = -r; y <= r; y++)
      for (let x = -r * 2; x <= r * 2; x++) {
        const d = (x / 2) ** 2 + y * y;
        if (d > r * r) continue;
        set(cx + x, cy + Math.round(y * 0.5), y > r * 0.3 ? A.cloudShade : A.cloud);
      }
  }

  // Church tower behind the houses: brick, a white clock, a green copper spire
  const tx = 300;
  rect(tx, 10, 12, bottom - 10, hex('#7b4a3a'));
  rect(tx + 9, 10, 3, bottom - 10, hex('#5f382c'));
  rect(tx - 1, 9, 14, 2, A.trim);
  for (let y = 0; y < 14; y++) {
    const hw = Math.round((14 - y) * 0.42);
    rect(tx + 6 - hw, 9 - y, hw * 2, 1, y % 4 === 0 ? hex('#8fb8a4') : hex('#5f9a82'));
  }
  rect(tx + 5, -7, 2, 3, hex('#e9c46a')); // gilded tip
  rect(tx + 3, 14, 6, 6, A.trim);
  set(tx + 6, 16, A.glass);
  set(tx + 6, 17, A.glass);
  set(tx + 7, 17, A.glass);

  // The canal houses, edge to edge
  const gables: Gable[] = ['step', 'bell', 'neck', 'spout'];
  let x = -4;
  let i = 0;
  while (x < PIAZZA_W) {
    const w = 15 + Math.floor(rand() * 8);
    const top = 14 + Math.floor(rand() * 12);
    const wall = A.walls[(i * 4 + Math.floor(rand() * 3)) % A.walls.length];
    drawCanalHouse(set, rect, rand, x, w, top, bottom, wall, pick(gables));
    x += w;
    i++;
  }

  // Elms along the canal, in front of the ground floors
  for (let ex = 12; ex < PIAZZA_W; ex += 58) {
    const cx = ex + Math.floor(rand() * 14);
    rect(cx, bottom - 12, 2, 12, hex('#4a3a2e'));
    for (let y = -9; y <= 9; y++)
      for (let k = -12; k <= 12; k++) {
        if ((k / 12) ** 2 + (y / 9) ** 2 > 1) continue;
        set(cx + k, bottom - 20 + y, (k + y * 2) % 5 === 0 ? A.treeLight : y > 4 ? shade(A.tree, 0.85) : A.tree);
      }
  }

  // Bikes parked along the sidewalk railings
  for (let bx = 4; bx < PIAZZA_W; bx += 11 + Math.floor(rand() * 18)) {
    const c = pick([hex('#1b1b1f'), hex('#2f4a3a'), hex('#8c2f23'), hex('#5c6b78')]);
    for (const wx of [bx, bx + 5]) {
      set(wx - 1, bottom - 2, c);
      set(wx + 1, bottom - 2, c);
      set(wx, bottom - 3, c);
      set(wx, bottom - 1, c);
    }
    rect(bx, bottom - 4, 6, 1, c);
    set(bx + 5, bottom - 5, c); // handlebar
  }
}

/** One narrow canal house: brick front, white window frames, a gable on top with a hoisting beam. */
function drawCanalHouse(
  set: SetPixel,
  rect: FillRect,
  rand: () => number,
  x0: number,
  w: number,
  top: number,
  bottom: number,
  wall: RGB,
  gable: Gable,
): void {
  const light = wall[0] + wall[1] + wall[2] > 500; // the cream house gets dark frames
  const trim = light ? hex('#4a4038') : A.trim;
  const body = top + 8; // where the gable starts
  rect(x0, body, w, bottom - body, wall);
  rect(x0 + w - 1, body, 1, bottom - body, shade(wall, 0.8));
  rect(x0, body, w, 1, trim); // cornice

  // The gable
  const cx = x0 + w / 2;
  for (let y = top; y < body; y++) {
    const t = (y - top) / 8; // 0 at the very top
    let hw: number;
    if (gable === 'step') hw = Math.round(w * (0.18 + Math.floor(t * 3) * 0.12)); // three steps
    else if (gable === 'bell') hw = Math.round(w * 0.5 * Math.sqrt(Math.min(1, t * 1.3)));
    else if (gable === 'neck') hw = t < 0.6 ? Math.round(w * 0.22) : Math.round(w * 0.5 * (t - 0.2));
    else hw = Math.round(w * 0.5 * t); // spout: a plain point
    if (hw < 1) hw = 1;
    rect(Math.round(cx - hw), y, hw * 2, 1, wall);
    set(Math.round(cx - hw), y, trim); // white outline of the gable
    set(Math.round(cx + hw) - 1, y, trim);
  }
  rect(Math.round(cx) - 1, top - 1, 2, 1, trim);
  // Hoisting beam with its hook, under the top of the gable
  rect(Math.round(cx) - 1, top + 2, 2, 1, A.beam);
  set(Math.round(cx), top + 3, A.beam);
  set(Math.round(cx), top + 4, hex('#9a958c'));
  // Attic window in the gable
  rect(Math.round(cx) - 1, top + 5, 3, 2, A.glass);

  // Windows: two or three per floor, tall, with white frames
  const cols = w >= 19 ? 3 : 2;
  const gap = Math.floor((w - cols * 3) / (cols + 1));
  for (let fy = body + 3; fy < bottom - 9; fy += 7) {
    for (let c = 0; c < cols; c++) {
      const wx = x0 + gap + c * (3 + gap);
      rect(wx - 1, fy - 1, 5, 6, trim);
      rect(wx, fy, 3, 4, rand() < 0.2 ? A.glassLit : A.glass);
      set(wx + 1, fy + 2, trim); // glazing bar
    }
  }
  // Ground floor: a green door up a couple of steps, a big shop-style window
  const dx = x0 + 2;
  rect(dx, bottom - 8, 4, 8, A.door);
  rect(dx, bottom - 9, 4, 1, trim);
  rect(dx - 1, bottom - 1, 6, 1, STONE.travertineDark);
  rect(dx + 6, bottom - 7, w - 10, 5, trim);
  rect(dx + 7, bottom - 6, w - 12, 3, rand() < 0.4 ? A.glassLit : A.glass);
}

// ---------------------------------------------------------------- Cyclists (rush hour)

export const CYCLIST_W = 34;
export const CYCLIST_H = 34;
export const CYCLIST_VARIANTS = 4;

/** Who rides by: coat colour, hair colour, and whether it's a cargo bike (bakfiets). */
const RIDERS = [
  { coat: '#2d4a7a', hair: '#e9c46a', bakfiets: false, bike: '#1b1b1f' },
  { coat: '#d62828', hair: '#5a3a22', bakfiets: false, bike: '#2f4a3a' },
  { coat: '#f4a261', hair: '#1b1b1f', bakfiets: false, bike: '#5c6b78' },
  { coat: '#2a9d8f', hair: '#c9772e', bakfiets: true, bike: '#1b1b1f' },
];

/** An Amsterdammer on an upright omafiets (or a bakfiets with a box of flowers), side view. */
export function generateCyclist(variant: number): Uint8ClampedArray {
  const r = RIDERS[variant % RIDERS.length];
  const cv = canvas(CYCLIST_W, CYCLIST_H);
  const bike = hex(r.bike);
  const coat = hex(r.coat);
  const rear = { x: 7, y: 28 };
  const front = r.bakfiets ? { x: 29, y: 30 } : { x: 25, y: 28 };
  wheel(cv, rear.x, rear.y, 5.5, 1.5, 0);
  wheel(cv, front.x, front.y, r.bakfiets ? 3.5 : 5.5, 1.5, 0);
  // Upright frame, chain guard, rear carrier
  line(cv, rear.x, rear.y, 14, 27, bike, 1);
  line(cv, 14, 27, 11, 17, bike, 1);
  line(cv, rear.x, rear.y, 11, 17, bike, 1);
  line(cv, 14, 27, 20, 16, bike, 1);
  line(cv, 20, 16, r.bakfiets ? 22 : front.x, r.bakfiets ? 27 : front.y, bike, 1);
  line(cv, 19, 12, 20, 16, bike, 1); // stem
  line(cv, 17, 12, 20, 12, bike, 1); // swept-back handlebar
  cv.rect(3, 20, 8, 1, bike); // carrier
  cv.rect(9, 16, 4, 1, hex('#5a3a22')); // saddle
  if (r.bakfiets) {
    cv.rect(20, 20, 13, 8, hex('#b07a45')); // the wooden box
    cv.rect(20, 20, 13, 1, hex('#d19a62'));
    for (const [fx, fc] of [[22, '#e63946'], [25, '#ffd166'], [28, '#e63946'], [31, '#f1ede4']] as const) {
      cv.rect(fx, 17, 2, 3, hex('#3f6b3a'));
      cv.set(fx, 16, hex(fc)); // tulips!
      cv.set(fx + 1, 16, hex(fc));
    }
  }
  // Rider sitting up straight: legs, long coat, arm to the handlebar
  line(cv, 11, 16, 15, 20, hex('#3a3c44'), 2);
  line(cv, 15, 20, 15, 26, hex('#3a3c44'), 2);
  cv.rect(14, 26, 3, 1, hex('#5a3a22'));
  cv.rect(9, 6, 5, 11, coat);
  cv.rect(9, 6, 1, 11, shade(coat, 1.15));
  line(cv, 13, 8, 17, 12, coat, 2);
  cv.set(18, 12, hex('#f2c29b'));
  // Head and hair
  cv.ellipse(12, 3, 3, 3, hex('#f2c29b'));
  cv.rect(9, 0, 5, 2, hex(r.hair));
  cv.rect(9, 0, 2, 6, hex(r.hair));
  cv.set(14, 3, hex('#1b1b1f'));
  cv.outline();
  return cv.px;
}

// ---------------------------------------------------------------- Windmill

export const WINDMILL_W = 72;
export const WINDMILL_H = 100;
export const WINDMILL_FRAMES = 4;

/**
 * A smock mill in the middle of the square: tapered green wooden tower on a brick base, white
 * windows, a stage all round, a thatched cap and four lattice sails (each frame turns them 22.5°).
 */
export function generateWindmill(frame: number): Uint8ClampedArray {
  const cv = canvas(WINDMILL_W, WINDMILL_H);
  const cx = WINDMILL_W / 2;
  const base = WINDMILL_H - 1;
  // Brick base
  cv.rect(cx - 17, base - 12, 34, 12, hex('#8c4a36'));
  for (let y = base - 12; y < base; y += 3) for (let x = cx - 17 + ((y / 3) % 2) * 3; x < cx + 17; x += 6) cv.set(x, y, hex('#5a2e22'));
  cv.rect(cx - 4, base - 9, 8, 9, hex('#1f3d2e')); // door
  cv.rect(cx - 4, base - 10, 8, 1, A.trim);
  // Tapered tower: dark green planks, light from the left
  const top = 34;
  for (let y = top; y < base - 12; y++) {
    const t = (y - top) / (base - 12 - top);
    const hw = Math.round(9 + t * 7);
    for (let x = cx - hw; x < cx + hw; x++) {
      const k = (x - (cx - hw)) / (hw * 2);
      let c = k < 0.3 ? hex('#4f7a5e') : k > 0.75 ? hex('#2a4636') : hex('#3b5e4a');
      if ((x - cx + 20) % 4 === 0) c = shade(c, 0.85); // planks
      cv.set(x, y, c);
    }
  }
  for (const [wy, wx] of [[46, cx - 2], [62, cx - 6], [62, cx + 3]] as const) {
    cv.rect(wx - 1, wy - 1, 5, 6, A.trim);
    cv.rect(wx, wy, 3, 4, A.glass);
  }
  // The stage (gallery) with its railing
  cv.rect(cx - 22, base - 26, 44, 2, hex('#6b4a2e'));
  for (let x = cx - 22; x <= cx + 22; x += 4) cv.rect(x, base - 31, 1, 5, hex('#6b4a2e'));
  cv.rect(cx - 22, base - 31, 44, 1, A.trim);
  // Cap: thatched, rounded
  cv.ellipse(cx, top, 12, 7, (x, y) => (y < top - 3 ? hex('#5a5048') : (x + y) % 3 === 0 ? hex('#3f3832') : hex('#4a423b')));
  // Sails turning around the hub
  const hub = { x: cx, y: top + 1 };
  const angle0 = (frame / WINDMILL_FRAMES) * (Math.PI / 2);
  for (let k = 0; k < 4; k++) {
    const a = angle0 + (k * Math.PI) / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const vx = -uy; // across the sail
    const vy = ux;
    line(cv, hub.x, hub.y, hub.x + ux * 33, hub.y + uy * 33, hex('#5a3a22'), 1); // the stock
    for (let d = 6; d <= 33; d++) {
      for (let w = 1; w <= 6; w++) {
        const x = hub.x + ux * d + vx * w;
        const y = hub.y + uy * d + vy * w;
        const lattice = d % 4 === 0 || w === 6;
        cv.set(x, y, lattice ? hex('#6b4a2e') : hex('#efe6d2'));
      }
    }
  }
  cv.ellipse(hub.x, hub.y, 2.5, 2.5, hex('#2b2b2e'));
  cv.outline();
  return cv.px;
}

// ---------- The krul: Amsterdam's green cast-iron street urinal ----------

export const URINAL_W = 24;
export const URINAL_H = 34;

/**
 * A "krul" (curl) urinal, seen from the front: a dark green cast-iron screen that curls round on
 * itself, open at the top, raised on short legs, an openwork band along the top, a lamp-post
 * finial in the middle, and the way in on the right (flip the image for the left).
 * Occupied: Luigi's red hat shows over the rim and his shoes in the gap under the screen.
 */
export function generateUrinal(occupied: boolean): Uint8ClampedArray {
  const cv = canvas(URINAL_W, URINAL_H);
  const cx = 11;
  const base = URINAL_H - 1;
  const iron = hex('#2f5a43');
  const ironLight = hex('#4f8a68');
  const ironDark = hex('#1d3a2b');
  const inside = hex('#13241b');
  const rimY = 10; // top edge of the screen
  const bottomY = base - 6; // the screen stops here: legs and a gap below
  const hw = 9; // half width
  const openFrom = cx + 4; // the way in: from here to the right edge

  // Drain plate on the ground
  cv.ellipse(cx + 1, base - 1, 11, 2.5, hex('#6c6f72'));
  cv.ellipse(cx + 1, base - 1, 6, 1.2, hex('#4a4d50'));
  // The inside, seen through the open top and the way in (the back of the curl)
  cv.ellipse(cx, rimY, hw, 3, inside);
  for (let x = openFrom; x <= cx + hw; x++) {
    // the inner face of the curl, catching a little light towards the far edge
    const k = (x - openFrom) / (cx + hw - openFrom);
    cv.rect(x, rimY, 1, bottomY - rimY, mix(inside, ironDark, k * 0.9));
  }
  // Occupied: the shoes under the screen, the hat over the rim
  if (occupied) {
    cv.rect(cx - 3, bottomY, 2, 4, hex('#2b3a67')); // trousers
    cv.rect(cx + 1, bottomY, 2, 4, hex('#2b3a67'));
    cv.rect(cx - 4, bottomY + 4, 3, 2, hex('#3b2a20')); // shoes
    cv.rect(cx + 1, bottomY + 4, 3, 2, hex('#3b2a20'));
    cv.ellipse(cx - 1, rimY - 1, 5, 3.5, (x, y) => (y < rimY - 3 && x < cx - 2 ? hex('#ff6b6b') : y < rimY ? hex('#e63946') : hex('#9d0208')));
  }
  // Short cast-iron legs
  for (const lx of [cx - 8, openFrom - 1, cx + hw]) cv.rect(lx, bottomY, 1, 5, ironDark);
  // The front of the screen: a curved sheet, lit from the left
  for (let y = rimY; y < bottomY; y++) {
    for (let x = cx - hw; x < openFrom; x++) {
      const k = (x - (cx - hw)) / (openFrom - (cx - hw));
      let c = k < 0.25 ? ironLight : k > 0.8 ? ironDark : iron;
      if ((x - cx) % 3 === 0 && y > rimY + 5) c = shade(c, 0.85); // cast ribs
      cv.set(x, y, c);
    }
  }
  // The edge where the curl turns in (the far side of the way in)
  cv.rect(cx + hw, rimY + 1, 1, bottomY - rimY - 1, ironDark);
  cv.rect(openFrom, rimY + 1, 1, bottomY - rimY - 1, ironLight); // the lip of the curl
  // Openwork band along the top: little holes you can see into
  for (let x = cx - hw + 1; x < openFrom - 1; x += 2) {
    cv.set(x, rimY + 2, inside);
    cv.set(x, rimY + 4, inside);
    if (x % 4 === 0) cv.set(x, rimY + 3, inside);
  }
  cv.rect(cx - hw, rimY + 5, openFrom - (cx - hw), 1, ironLight); // moulding under the band
  cv.rect(cx - hw, bottomY - 1, openFrom - (cx - hw), 1, ironDark); // and along the bottom
  // The rim, round the open top
  for (let a = Math.PI; a <= Math.PI * 2.0001; a += 0.05) {
    cv.set(Math.round(cx + Math.cos(a) * hw), Math.round(rimY + Math.sin(a) * 3), ironLight);
  }
  // Lamp-post finial in the middle (behind the hat when occupied, so off to the back)
  cv.rect(cx + 4, 3, 1, rimY - 4, ironDark);
  cv.rect(cx + 3, 1, 3, 2, ironLight);
  cv.set(cx + 4, 0, hex('#ffd166'));
  cv.outline();
  return cv.px;
}

// ---------- Boats on the canal (¾ view like the square, heading right; flip to go left) ----------

export type BoatKind = 'small' | 'medium' | 'big';

/** Art size of each boat. The bottom row is the waterline (the game sits the boat on it). */
export const BOAT_SIZE: Record<BoatKind, { w: number; h: number }> = {
  small: { w: 40, h: 20 },
  medium: { w: 56, h: 23 },
  big: { w: 112, h: 32 },
};

const BOAT = {
  white: hex('#eef1f3'),
  skin: ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'].map(hex),
  hair: ['#2b1d14', '#e8c872', '#a0522d', '#d9d9d9', '#1b1b1f', '#c0392b'].map(hex),
  shirts: ['#e63946', '#2a9d8f', '#ffd166', '#8338ec', '#f4a261', '#3a86ff'].map(hex),
  black: hex('#1b1b1f'),
  shirt: hex('#2b2b2e'),
  hood: hex('#6c7480'),
  orange: hex('#ff7b00'),
  foam: hex('#dff3f5'),
};

interface HullColours {
  side: RGB;
  light: RGB;
  dark: RGB;
  gunwale: RGB;
  inner: RGB;
  floor: RGB;
}

interface HullShape {
  x0: number;
  x1: number;
  water: number;
  /** Height of the hull side at mid-ships. */
  side: number;
  /** How much of the inside shows (seen from a little above), at mid-ships. */
  deck: number;
  /** How much the gunwale rises at bow and stern. */
  sheer: number;
}

/**
 * A hull seen from the side and a little above: the near side (shaded top to bottom, rising at
 * the ends, a raked bow on the right), and above it the inside, between the near gunwale and the
 * far one. Returns where the near and far gunwales are, for the details.
 */
function drawHull(cv: ReturnType<typeof canvas>, h: HullShape, c: HullColours): { near: (x: number) => number; far: (x: number) => number } {
  const mid = (h.x0 + h.x1) / 2;
  const half = (h.x1 - h.x0) / 2;
  const u = (x: number) => (x - mid) / half; // -1 stern … 1 bow
  const near = (x: number) => {
    const k = u(x);
    return Math.round(h.water - h.side - h.sheer * k * k * (k > 0 ? 1.4 : 1));
  };
  const far = (x: number) => {
    const k = Math.abs(u(x));
    const lens = u(x) > 0 ? Math.sqrt(Math.max(0, 1 - k ** 1.7)) : Math.sqrt(Math.max(0, 1 - k ** 4));
    return Math.round(near(x) - h.deck * lens);
  };
  for (let x = h.x0; x <= h.x1; x++) {
    const k = u(x);
    const top = near(x);
    // The bottom rises at the bow (raked stem) and a little at the stern
    const lift = k > 0.55 ? ((k - 0.55) / 0.45) ** 1.4 * (h.water - top) * 0.95 : k < -0.9 ? ((-k - 0.9) / 0.1) * 2 : 0;
    const bottom = Math.round(h.water - lift);
    for (let y = top; y <= bottom; y++) {
      const t = (y - top) / Math.max(1, h.water - top);
      cv.set(x, y, t < 0.25 ? c.light : t > 0.75 ? c.dark : c.side);
    }
    // The inside: the far side's inner face just under its gunwale, then the floor
    const f = far(x);
    for (let y = f; y < top; y++) cv.set(x, y, y <= f + 1 ? c.inner : c.floor);
    if (f < top) cv.set(x, f, c.gunwale);
    cv.set(x, top, c.gunwale);
  }
  return { near, far };
}

/** A line of pixels from (x0, y0) to (x1, y1). */
function seg(cv: ReturnType<typeof canvas>, x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) cv.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
}

/** Someone sitting in a boat, seen from the side and a little above: head on top, torso, the seat under. */
function sitter(
  canvasRef: ReturnType<typeof canvas>,
  x: number,
  seat: number,
  look: 'balaclava' | 'blackshirt' | 'hoodie' | number,
  hidden: (x: number) => number = () => Infinity,
): void {
  // Inside the boat: nothing shows below the near gunwale (`hidden` gives its y at each x)
  const cv = {
    set: (px: number, py: number, c: RGB) => py < hidden(px) && canvasRef.set(px, py, c),
    rect: (rx: number, ry: number, w: number, h: number, c: RGB) => {
      for (let yy = ry; yy < ry + h; yy++) for (let xx = rx; xx < rx + w; xx++) if (yy < hidden(xx)) canvasRef.set(xx, yy, c);
    },
  };
  if (typeof look === 'number') {
    const skin = BOAT.skin[look % BOAT.skin.length];
    const hair = BOAT.hair[(look * 3 + 1) % BOAT.hair.length];
    const top = BOAT.shirts[look % BOAT.shirts.length];
    cv.rect(x - 2, seat - 4, 5, 4, top);
    cv.rect(x - 2, seat - 4, 1, 4, shade(top, 1.2));
    cv.rect(x - 1, seat - 8, 4, 4, skin);
    cv.rect(x - 1, seat - 9, 4, 2, hair);
    if (look % 4 === 1) cv.rect(x - 2, seat - 9, 6, 1, hex('#f1faee')); // a sun hat
    if (look % 5 === 2) cv.set(x + 3, seat - 5, hex('#1b1b1f')); // a camera
    return;
  }
  const torso = look === 'hoodie' ? BOAT.hood : BOAT.shirt;
  cv.rect(x - 3, seat - 6, 7, 6, torso);
  cv.rect(x - 3, seat - 6, 1, 6, shade(torso, 1.35));
  if (look === 'balaclava') {
    cv.rect(x - 3, seat - 4, 7, 1, BOAT.white); // the black-and-white jacket
    cv.rect(x - 2, seat - 12, 5, 6, BOAT.black);
    cv.rect(x - 1, seat - 10, 4, 1, BOAT.skin[0]); // the eye slit
    cv.set(x, seat - 10, BOAT.black);
  } else if (look === 'hoodie') {
    cv.rect(x - 2, seat - 12, 6, 6, BOAT.hood);
    cv.rect(x, seat - 11, 3, 4, BOAT.skin[1]);
    cv.set(x + 1, seat - 10, BOAT.black);
  } else {
    cv.rect(x - 2, seat - 12, 5, 6, BOAT.skin[4]); // shaved head
    cv.rect(x - 2, seat - 12, 5, 1, shade(BOAT.skin[4], 0.85));
    cv.set(x + 1, seat - 10, BOAT.black);
    cv.rect(x - 3, seat - 6, 7, 1, hex('#1b1b1f'));
  }
}

/** White foam where the bow cuts the water. */
function bowFoam(cv: ReturnType<typeof canvas>, x: number, water: number): void {
  cv.rect(x - 5, water, 7, 1, BOAT.foam);
  cv.rect(x - 2, water - 1, 3, 1, BOAT.foam);
}

/**
 * Small: a varnished wooden rowboat, one racist (balaclava) at the oars. Medium: a white Amsterdam
 * sloop with cushions and an outboard, two racists. Big: a long, low canal tour boat under a
 * curved glass roof, full of tourists, the skipper up front.
 */
export function generateBoat(kind: BoatKind): Uint8ClampedArray {
  const { w, h } = BOAT_SIZE[kind];
  const cv = canvas(w, h);
  const water = h - 1;
  if (kind === 'small') {
    const wood = { side: hex('#9a5b2e'), light: hex('#c98a4b'), dark: hex('#6b3c1c'), gunwale: hex('#e8b273'), inner: hex('#b5743c'), floor: hex('#7a4a24') };
    // The far oar first (behind the boat), out over the water
    seg(cv, 21, 7, 31, 1, hex('#c98a4b'));
    cv.rect(30, 0, 4, 2, hex('#e8b273'));
    const hull = drawHull(cv, { x0: 2, x1: 38, water, side: 5, deck: 5, sheer: 2 }, wood);
    for (let x = 4; x < 34; x++) if (x % 2 === 0) cv.set(x, hull.near(x) + 3, wood.dark); // lapstrake planks
    // The thwart he sits on
    cv.rect(18, hull.far(18), 3, hull.near(18) - hull.far(18), hex('#d79a5a'));
    sitter(cv, 19, hull.near(19) + 2, 'balaclava', hull.near);
    // The near oar, from his hands down into the water, with a splash
    seg(cv, 17, hull.near(17) - 3, 8, water - 1, hex('#f0c48a'));
    seg(cv, 18, hull.near(18) - 3, 9, water - 1, hex('#c98a4b'));
    cv.rect(5, water - 1, 5, 1, hex('#e8b273'));
    cv.rect(4, water, 7, 1, BOAT.foam);
    bowFoam(cv, 37, water);
  } else if (kind === 'medium') {
    const hullC = { side: hex('#e9eef2'), light: hex('#ffffff'), dark: hex('#aeb9c4'), gunwale: hex('#b07a48'), inner: hex('#c49a6c'), floor: hex('#a57a4c') };
    // Outboard motor at the stern, behind the hull
    cv.rect(0, water - 12, 5, 6, hex('#2b2b2e'));
    cv.rect(0, water - 12, 5, 1, hex('#55555f'));
    cv.rect(1, water - 11, 2, 1, BOAT.orange);
    cv.rect(2, water - 6, 2, 6, hex('#55555f'));
    const hull = drawHull(cv, { x0: 4, x1: 54, water, side: 7, deck: 7, sheer: 2 }, hullC);
    for (let x = 6; x < 48; x++) cv.set(x, hull.near(x) + 3, hex('#24406e')); // navy stripe
    for (let x = 6; x < 48; x++) cv.set(x, hull.near(x) + 4, hex('#24406e'));
    // Navy cushions along the far side and across the stern
    for (let x = 8; x < 44; x++) cv.rect(x, hull.far(x) + 1, 1, 2, x % 6 === 0 ? hex('#1a2e52') : hex('#2b4a80'));
    cv.rect(7, hull.far(7) + 1, 4, hull.near(7) - hull.far(7) - 1, hex('#2b4a80'));
    // Console with a little windscreen, up front
    cv.rect(38, hull.near(38) - 6, 5, 5, hex('#d9dee3'));
    cv.rect(38, hull.near(38) - 9, 6, 3, hex('#a9d6e5'));
    cv.set(39, hull.near(38) - 9, BOAT.white);
    // Stainless rail at the bow
    for (let x = 45; x < 52; x++) cv.set(x, hull.near(x) - 2, hex('#cfd6dc'));
    sitter(cv, 12, hull.near(12) + 3, 'blackshirt', hull.near); // at the tiller
    sitter(cv, 28, hull.near(28) + 3, 'hoodie', hull.near);
    bowFoam(cv, 54, water);
  } else {
    const navy = { side: hex('#1f3357'), light: hex('#2f4c7d'), dark: hex('#14213a'), gunwale: hex('#eef1f3'), inner: hex('#1f3357'), floor: hex('#1f3357') };
    const hull = drawHull(cv, { x0: 2, x1: 110, water, side: 7, deck: 0, sheer: 1.5 }, navy);
    for (let x = 4; x < 104; x++) cv.set(x, hull.near(x) + 1, hex('#c1121f')); // thin red line
    // Cabin: a wall of windows with the tourists behind the glass
    const c0 = 12;
    const c1 = 96;
    const wallTop = hull.near(54) - 11;
    for (let x = c0; x <= c1; x++) {
      const base = hull.near(x);
      for (let y = wallTop; y < base; y++) cv.set(x, y, mix(hex('#5f97ad'), hex('#a9d6e5'), (base - y) / 11));
    }
    for (let i = 0; i < 11; i++) {
      const x = c0 + 5 + i * 7.4;
      const look = i;
      const skin = BOAT.skin[look % BOAT.skin.length];
      const hair = BOAT.hair[(look * 3 + 1) % BOAT.hair.length];
      const g = (c: RGB) => mix(c, hex('#a9d6e5'), 0.3); // behind the glass
      const base = hull.near(Math.round(x));
      cv.rect(Math.round(x) - 2, base - 4, 5, 4, g(BOAT.shirts[look % BOAT.shirts.length]));
      cv.rect(Math.round(x) - 1, base - 8, 4, 4, g(skin));
      cv.rect(Math.round(x) - 1, base - 9, 4, 2, g(hair));
      if (look % 3 === 1) cv.set(Math.round(x) + 3, base - 6, g(hex('#1b1b1f'))); // camera up
    }
    for (let x = c0; x <= c1; x += 7) cv.rect(x, wallTop, 1, hull.near(x) - wallTop, hex('#dfe7ec')); // window posts
    // The curved glass roof, seen from above: sky-blue, white streaks of reflected light
    const roofDepth = 7;
    for (let x = c0; x <= c1; x++) {
      const k = (x - c0) / (c1 - c0);
      const round = Math.sqrt(Math.max(0, 1 - ((k - 0.5) * 2) ** 8));
      const top = Math.round(wallTop - roofDepth * round);
      for (let y = top; y < wallTop; y++) {
        const t = (y - top) / roofDepth;
        let col = mix(hex('#e3f2f8'), hex('#8ec3d6'), t);
        if ((x + (y - top) * 2) % 19 < 2) col = hex('#ffffff'); // reflections
        cv.set(x, y, col);
      }
      if ((x - c0) % 7 === 0) for (let y = top; y < wallTop; y++) cv.set(x, y, hex('#c9d6de')); // roof ribs
      cv.set(x, top, hex('#f1faee'));
    }
    cv.rect(c0, wallTop, c1 - c0 + 1, 1, hex('#f1faee')); // the roof's edge
    // The wheelhouse up front: taller glass, the skipper in his cap
    const wx = 98;
    const wb = hull.near(wx + 3);
    cv.rect(wx, wb - 14, 8, 14, hex('#eef1f3'));
    cv.rect(wx + 1, wb - 12, 6, 6, hex('#a9d6e5'));
    cv.set(wx + 1, wb - 12, BOAT.white);
    cv.rect(wx + 3, wb - 10, 3, 3, BOAT.skin[2]);
    cv.rect(wx + 2, wb - 12, 5, 2, hex('#1f3357'));
    cv.rect(wx, wb - 15, 8, 1, hex('#1f3357'));
    // Open deck at the stern, with a railing
    for (let x = 3; x < c0; x++) cv.set(x, hull.near(x) - 3, hex('#dfe7ec'));
    for (let x = 3; x < c0; x += 3) cv.rect(x, hull.near(x) - 3, 1, 3, hex('#dfe7ec'));
    // Tyre fenders hanging along the side
    for (let x = 18; x < 100; x += 16) {
      cv.rect(x, hull.near(x) + 2, 3, 3, hex('#2b2b2e'));
      cv.set(x + 1, hull.near(x) + 3, hex('#14213a'));
    }
    bowFoam(cv, 110, water);
  }
  cv.outline();
  return cv.px;
}

export const SWIMMER_W = 10;
export const SWIMMER_H = 9;

/** A tourist from the sunk tour boat, swimming in an orange-and-white life ring. */
export function generateSwimmer(look: number): Uint8ClampedArray {
  const cv = canvas(SWIMMER_W, SWIMMER_H);
  cv.ellipse(4.5, 6, 4.5, 2.2, (x) => (Math.floor(x / 2) % 2 ? BOAT.white : BOAT.orange));
  cv.ellipse(4.5, 6, 2, 0.8, hex('#2f585c'));
  cv.rect(3, 1, 3, 4, BOAT.skin[look % BOAT.skin.length]);
  cv.rect(3, 0, 3, 1, BOAT.hair[(look * 3 + 1) % BOAT.hair.length]);
  cv.rect(1, 2, 1, 2, BOAT.skin[look % BOAT.skin.length]); // waving arm
  cv.outline();
  return cv.px;
}
