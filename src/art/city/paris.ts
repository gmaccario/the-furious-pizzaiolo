import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type FillRect, type RGB, type SetPixel } from '../pixels.ts';
import { CROSSING_LANE, PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Paris (level 4): a square on the Seine under a grey sky. Across the river, a row of Haussmann
 * buildings (cream stone, iron balconies, zinc mansard roofs with dormers and chimney pots), the
 * Eiffel Tower, and Notre-Dame with its roof on fire; on the river a tour boat; on our quay the bouquinistes' green boxes and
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
    if (Math.abs(cx - 104) < 30) continue; // keep the tower's feet and its arch in view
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

  drawNotreDameOnFire(set, rect, ND.x0, bank);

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
    if (Math.abs(lx - 104) < 20) continue; // not in front of the tower
    rect(lx, q - 18, 1, 18, P.lamp);
    rect(lx - 1, q - 1, 3, 1, P.lamp);
    rect(lx - 2, q - 22, 5, 4, P.lamp); // the lantern
    rect(lx - 1, q - 21, 3, 2, P.lampGlow);
    set(lx, q - 23, P.lamp);
  }
}

/**
 * The Eiffel Tower, its tip at (cx, top) and its feet at `base`, with the real proportions: four
 * legs splayed at the bottom with the big arch between them, the first platform (with its row of
 * little arches) at 0.81 of the height down, the legs still apart up to the second platform at
 * 0.62, then one slender shaft up to the third platform, the cabin and the antenna. Iron lattice
 * (you see the sky through it), lit from the left.
 */
function drawEiffelTower(set: SetPixel, cx: number, top: number, base: number): void {
  const H = base - top;
  const k = (y: number) => (y - top) / H;
  const halfW = (y: number) => 0.8 + 16 * k(y) ** 2.3; // the famous curve
  const y1 = Math.round(top + H * 0.81); // first platform
  const y2 = Math.round(top + H * 0.62); // second
  const y3 = Math.round(top + H * 0.1); // third
  const colour = (x: number, edge: boolean) => (edge ? P.ironDark : x < cx ? P.ironLight : P.iron);

  for (let y = y3; y < base; y++) {
    const hw = halfW(y);
    const legW = y > y1 ? 3.2 + (y - y1) * 0.15 : Math.max(1.6, hw * 0.42); // one leg, seen from the side
    // The opening between the legs: the arch under the first platform, a narrowing slot above it
    let gap = 0;
    if (y > y1) gap = (hw - legW) * Math.sqrt((y - y1) / (base - y1)) ** 0.8;
    else if (y > y2) gap = (hw - legW) * ((y - y2) / (y1 - y2)) * 0.9;
    for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
      const dx = Math.abs(x - cx);
      if (dx > hw + 0.3 || (gap > 0.6 && dx < gap)) continue;
      const outer = dx > hw - 1;
      const inner = gap > 0.6 && dx < gap + 1;
      const lattice = (x + y) % 3 === 0 || (x - y) % 3 === 0;
      if (!outer && !inner && !lattice && dx > 0.6) continue; // see-through ironwork
      set(x, y, colour(x, outer || inner));
    }
  }
  // The shaft above the third platform, the cabin and the antenna
  for (let y = top + 3; y < y3; y++) set(cx, y, P.iron);
  for (let y = top + 3; y < y3; y++) if (y % 2) set(cx - 1, y, P.ironLight);
  set(cx - 1, top + 2, P.ironDark);
  set(cx, top + 2, P.ironDark);
  set(cx + 1, top + 2, P.ironDark);
  for (let y = top - 1; y < top + 2; y++) set(cx, y, P.ironDark);

  // Platforms: the first wide, with its row of little arches; the second smaller; the third tiny
  const platform = (y: number, extra: number, thick: number) => {
    const hw = halfW(y) + extra;
    for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) {
      set(x, y - thick, P.ironLight);
      for (let t = 1 - thick; t <= 0; t++) set(x, y + t, x % 2 && thick > 1 && t === 0 ? P.iron : P.ironDark);
    }
  };
  platform(y1, 2, 2);
  platform(y2, 1.5, 1);
  platform(y3, 1, 1);
}

/** Notre-Dame's layout in art px: where its front starts, the nave, the roof ridge, the spire. */
const ND = { x0: 318, frontW: 34, naveW: 74, ridge: 19, crossAt: 34 };
const ND_NAVE_X = ND.x0 + ND.frontW;
const ND_CROSS_X = ND_NAVE_X + ND.crossAt;

/** The box the waving flames are drawn in (art px, top-left): the whole roof and up the spire. */
export const NOTRE_DAME_FLAMES = { x: ND_NAVE_X - 4, y: 0, w: ND.naveW + 12, h: ND.ridge + 4 };
export const NOTRE_DAME_FLAME_FRAMES = 4;

/**
 * One frame of the fire on Notre-Dame's roof: flames all along it, tallest round the spire,
 * hot yellow at the bottom and red at the tips, and sparks flying up. From frame to frame the
 * tongues of flame rise and fall in a wave, so in turn they look like they're dancing.
 */
export function generateNotreDameFlames(frame: number): Uint8ClampedArray {
  const { x: bx, w, h } = NOTRE_DAME_FLAMES;
  const cv = canvas(w, h);
  const fire = ['#fff1a8', '#ffc640', '#ff8a1f', '#e0461b', '#a8261a'].map(hex);
  const r = rng(91 + frame * 13);
  const phase = (frame / NOTRE_DAME_FLAME_FRAMES) * Math.PI * 2;
  const base = ND.ridge + 2; // flames stand on the roof ridge
  for (let x = 0; x < w; x++) {
    const ax = bx + x;
    if (ax < ND_NAVE_X - 2 || ax > ND_NAVE_X + ND.naveW + 4) continue;
    const nearSpire = Math.max(0, 1 - Math.abs(ax - ND_CROSS_X) / 22);
    const wave = Math.sin(ax * 0.45 - phase) * 1.6 + Math.sin(ax * 0.17 + phase * 2) * 1.2;
    const top = Math.round(3 + wave + (Math.sin(ax * 0.45) + 1) * 2 + r() * 1.5 + nearSpire * 10);
    for (let i = 0; i < top; i++) {
      const y = base - i;
      if (y < 0) break;
      const band = Math.min(4, Math.floor((i / top) * 4.5 + r() * 0.6));
      if (i > top - 3 && r() < 0.35) continue; // ragged tips
      cv.set(x, y, fire[band]);
    }
  }
  // Tongues licking up the spire, and sparks flying off it
  for (let y = 2; y < ND.ridge - 2; y++) {
    const lean = Math.round((ND.ridge - 2 - y) * 0.15);
    if (r() < 0.5) cv.set(ND_CROSS_X - bx + lean + (r() < 0.5 ? -2 : 2), y, fire[1 + Math.floor(r() * 3)]);
  }
  for (let i = 0; i < 7; i++) cv.set(Math.floor(r() * w), Math.floor(r() * (base - 6)), fire[Math.floor(r() * 2)]);
  return cv.px;
}

/**
 * Notre-Dame on its island, its roof on fire: the west front on the left (two square towers, the
 * rose window, the gallery of kings, three portals), the long nave seen from the side with its
 * pointed windows and flying buttresses, the spire over the crossing and the round apse, red-hot.
 * A plume of smoke drifts up and away to the right. The flames on the roof are drawn apart, in
 * frames, so they can wave (generateNotreDameFlames, at NOTRE_DAME_FLAMES).
 */
function drawNotreDameOnFire(set: SetPixel, rect: FillRect, x0: number, base: number): void {
  const N = {
    stone: hex('#cbbf9f'),
    light: hex('#e2d8bd'),
    shade: hex('#a3967a'),
    dark: hex('#6d624f'),
    opening: hex('#3a3530'),
    lead: hex('#4b5560'),
    rose: hex('#5d6f9a'),
    roseLit: hex('#e3a64a'),
    fire: [hex('#fff1a8'), hex('#ffc640'), hex('#ff8a1f'), hex('#e0461b'), hex('#a8261a')],
    smoke: [hex('#4a4542'), hex('#5f5955'), hex('#7a736d'), hex('#958e86')],
  };
  const r = rng(77);

  // The smoke first (behind everything): puffs rising from the roof, growing and drifting right
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const px = x0 + 56 + t * t * 120 + (r() - 0.5) * 8;
    const py = 14 - Math.sqrt(t) * 14 + (r() - 0.5) * 3;
    const rad = 4 + t * 9 + r() * 3;
    for (let y = -rad; y <= rad; y++)
      for (let x = -rad * 1.5; x <= rad * 1.5; x++) {
        const d = (x / 1.5) ** 2 + y * y;
        if (d > rad * rad || py + y < 0) continue;
        if (d > (rad - 1.5) ** 2 && (x + y) % 2) continue; // ragged, see-through edge
        const tone = Math.min(3, Math.floor(t * 2.2 + (y < 0 ? 1 : 0) + (x > 0 ? 0.6 : 0)));
        set(Math.round(px + x), Math.round(py + y), N.smoke[tone]);
      }
  }

  // ---------- The west front: two towers and the middle between them ----------
  const towerW = 11;
  const towerTop = 6;
  const midTop = 15;
  const frontW = ND.frontW;
  for (const tx of [x0, x0 + towerW + 12]) {
    rect(tx, towerTop, towerW, base - towerTop, N.stone);
    rect(tx, towerTop, 1, base - towerTop, N.light);
    rect(tx + towerW - 1, towerTop, 1, base - towerTop, N.shade);
    rect(tx - 1, towerTop - 1, towerW + 2, 1, N.dark); // flat top, a balustrade
    for (let bx = tx; bx < tx + towerW; bx += 2) set(bx, towerTop - 2, N.shade);
    // Two tall belfry openings
    for (const ox of [tx + 2, tx + 6]) {
      rect(ox, towerTop + 3, 3, 10, N.opening);
      set(ox + 1, towerTop + 2, N.opening); // pointed top
      for (let ly = towerTop + 5; ly < towerTop + 13; ly += 2) rect(ox, ly, 3, 1, N.dark); // louvres
    }
  }
  rect(x0 + towerW, midTop, 12, base - midTop, N.stone);
  for (let bx = x0 + towerW; bx < x0 + towerW + 12; bx += 2) set(bx, midTop - 1, N.shade); // open gallery
  rect(x0, midTop + 2, frontW, 1, N.shade); // the line of the gallery across the whole front
  // The rose window, glowing from the fire inside
  const rx = x0 + towerW + 6;
  const ry = midTop + 8;
  for (let y = -4; y <= 4; y++)
    for (let x = -4; x <= 4; x++) {
      const d = x * x + y * y;
      if (d > 17) continue;
      set(rx + x, ry + y, d > 12 ? N.dark : (x + y) % 2 ? N.roseLit : N.rose);
    }
  // The gallery of kings: a row of niches across the front
  for (let gx = x0 + 1; gx < x0 + frontW - 1; gx += 2) set(gx, ry + 7, N.dark);
  rect(x0, ry + 8, frontW, 1, N.shade);
  // Three portals: pointed arches, the middle one the biggest
  for (const [cx, w, h] of [[x0 + 5, 5, 9], [x0 + frontW / 2, 7, 11], [x0 + frontW - 6, 5, 9]] as const) {
    const left = Math.round(cx - w / 2);
    rect(left, base - h + 2, w, h - 2, N.opening);
    rect(left + 1, base - h, w - 2, 2, N.opening);
    set(Math.round(cx), base - h - 1, N.dark);
  }

  // ---------- The nave, seen from the river: walls, windows, buttresses, the lead roof ----------
  const naveX = x0 + frontW;
  const naveEnd = naveX + ND.naveW;
  const wallTop = 27;
  const ridge = ND.ridge;
  rect(naveX, wallTop, naveEnd - naveX, base - wallTop, N.stone);
  rect(naveX, wallTop, naveEnd - naveX, 1, N.light);
  for (let wx = naveX + 4; wx < naveEnd - 4; wx += 7) {
    rect(wx, wallTop + 4, 3, 7, N.opening); // tall pointed windows, some lit by the fire
    set(wx + 1, wallTop + 3, N.opening);
    if ((wx / 7) % 2 < 1) rect(wx + 1, wallTop + 6, 1, 4, N.roseLit);
    rect(wx, wallTop + 14, 3, 3, N.opening); // the low aisle's windows
  }
  // Flying buttresses: piers along the bank and arms leaning up to the wall
  for (let bx = naveX + 2; bx < naveEnd; bx += 7) {
    rect(bx, wallTop + 6, 2, base - wallTop - 6, N.shade);
    set(bx, wallTop + 5, N.dark);
    for (let i = 0; i < 5; i++) set(bx + 2 + i, wallTop + 5 - Math.round(i * 0.8), N.dark);
  }
  // The lead roof: steep, from the wall up to the ridge
  for (let y = ridge; y < wallTop; y++) rect(naveX - (y > ridge + 2 ? 0 : -1), y, naveEnd - naveX, 1, y === ridge ? hex('#6c7682') : N.lead);
  // The transept: a gable sticking out, with its own rose
  const crossX = naveX + ND.crossAt;
  for (let y = ridge - 3; y < base; y++) {
    const half = y < ridge + 3 ? (y - ridge + 3) * 1.5 : 5;
    rect(Math.round(crossX - half), y, Math.round(half * 2) + 1, 1, y < wallTop ? N.lead : N.stone);
  }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y < 6) set(crossX + x, wallTop + 4 + y, x * x + y * y > 2 ? N.dark : N.roseLit);
  // The round apse at the far end
  for (let y = wallTop - 4; y < base; y++) {
    const w = y < wallTop ? (y - wallTop + 5) * 1.2 : 7;
    rect(naveEnd, y, Math.round(w), 1, y < wallTop ? N.lead : y % 6 === 0 ? N.shade : N.stone);
  }

  // ---------- The fire (the flames themselves wave on top: generateNotreDameFlames) ----------
  // A bed of fire along the ridge stays in the picture (the story photos show it too); the tall
  // tongues dance over it
  for (let fx = naveX - 1; fx < naveEnd + 3; fx++) {
    const near = Math.max(0, 1 - Math.abs(fx - crossX) / 22);
    const h = 2 + Math.round(near * 4 + ((fx * 7) % 3) * 0.5);
    for (let i = 0; i < h; i++) set(fx, ridge + 2 - i, N.fire[Math.min(4, Math.floor((i / h) * 3.5))]);
  }
  // The spire over the crossing, leaning a little, red-hot
  for (let y = 0; y < ridge - 2; y++) {
    const lean = Math.round((ridge - 2 - y) * 0.15);
    const w = y > ridge - 8 ? 1 : 0;
    for (let x = -w; x <= w; x++) set(crossX + lean + x, y, y % 3 === 0 ? N.fire[3] : y % 3 === 1 ? N.fire[2] : N.fire[4]); // red-hot
  }
  // The glow of the fire on the towers' right side
  for (let y = towerTop + 4; y < base - 10; y += 2) set(x0 + frontW - 1, y, N.roseLit);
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
