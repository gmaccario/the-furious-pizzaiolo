import { canvas, hex, mix, OUTLINE, shade, type FillRect, type SetPixel } from '../pixels.ts';
import { PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, STONE, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Milan (level 2): granite slabs with Piazza del Duomo style panels, a MILANO inlay, a sunset
 * skyline (skyscrapers, Galleria, Duomo, an orange tram), the Vittorio Emanuele II monument in the
 * middle of the square and big flower pots around it.
 */

export const MILAN_ART: CityArt = {
  pavement: drawSlabs,
  skyline: drawMilanSkyline,
  inlay: 'MILANO',
  manholes: [], // clean granite: nothing to break the lozenge panels
};

/** Large granite slabs in staggered rows, crossed by pale bands with a lozenge in each panel. */
function drawSlabs({ set, rect, rand, pick }: PiazzaPainter): void {
  const FACADE_H = SKYLINE_BOTTOM + 9;
    const SW = 14;
  const SH = 7;
  const slabs = ['#b9b2a8', '#a8a097', '#c4b5a8', '#9e968d', '#b3a79d'].map(hex);
  for (let row = 0; FACADE_H + row * SH < PIAZZA_H; row++) {
    const offset = row % 2 ? SW / 2 : 0;
    for (let col = -1; col * SW < PIAZZA_W; col++) {
      const x0 = col * SW + offset;
      const y0 = FACADE_H + row * SH;
      const base = pick(slabs);
      rect(x0, y0, SW, SH, STONE.mortar);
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
  for (let py = FACADE_H + 8; py < PIAZZA_H; py += PH) {
    rect(0, py, PIAZZA_W, 2, band);
    for (let px = 0; px <= PIAZZA_W; px += PW) {
      rect(px, py, 2, Math.min(PH, PIAZZA_H - py), band);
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

// =====================================================================
// Skyline
// =====================================================================

const M = {
  skyTop: hex('#5d6f9a'),
  skyMid: hex('#e9965a'),
  skyLow: hex('#f7c97a'),
  streak: hex('#f4b26b'),
  sun: hex('#fff1c2'),
  towerFar: hex('#8f8aa3'),
  towerLit: hex('#d9a46c'),
  towerGlass: hex('#9fb3c8'),
  towerShade: hex('#6f6a86'),
  green: hex('#4f7a3a'),
  roof: hex('#b4643d'),
  roofDark: hex('#7e3d22'),
  wallsLit: ['#e7b98a', '#d9a36f', '#f0cfa3', '#c98f5e'].map(hex),
  window: hex('#4a3a3a'),
  windowLit: hex('#ffd98a'),
  stone: hex('#efd2a9'),
  stoneShade: hex('#c99a6c'),
  stoneDark: hex('#8f6644'),
  arch: hex('#3d2b22'),
  glass: hex('#7d8f8a'),
  glassLight: hex('#b5c4bc'),
  marble: hex('#f6e0c2'),
  marbleShade: hex('#d8b48c'),
  marbleDark: hex('#a07a58'),
  gold: hex('#ffd166'),
};

/** Milan at sunset: towers on the horizon, rooftops, the Galleria's arch and glass dome, the Duomo. */
function drawMilanSkyline({ set, rect, rand }: PiazzaPainter): void {
  const W = PIAZZA_W;
  const bottom = SKYLINE_BOTTOM;
  // Sky: dusky blue → orange → gold at the horizon
  for (let y = 0; y < bottom; y++) {
    const t = y / bottom;
    rect(0, y, W, 1, t < 0.45 ? mix(M.skyTop, M.skyMid, t / 0.45) : mix(M.skyMid, M.skyLow, (t - 0.45) / 0.55));
  }
  // Long thin clouds catching the light
  for (const [x0, y0, len] of [[20, 8, 60], [140, 5, 40], [250, 10, 70], [380, 6, 50], [60, 16, 30]]) {
    rect(x0, y0, len, 1, M.streak);
    rect(x0 + 6, y0 + 1, len - 14, 1, shade(M.streak, 0.92));
  }
  // Low sun glow
  for (let r = 10; r > 0; r--) {
    const c = mix(M.skyLow, M.sun, 1 - r / 10);
    for (let x = -r; x <= r; x++) set(250 + x, 30 - Math.round(Math.sqrt(r * r - x * x) * 0.5), c);
  }

  // ---- Skyscrapers on the horizon ----
  const tower = (x: number, w: number, top: number, glass = false) => {
    for (let y = top; y < bottom; y++)
      for (let k = 0; k < w; k++) {
        const lit = k < Math.ceil(w / 3);
        let c = lit ? M.towerLit : glass ? M.towerGlass : M.towerFar;
        if (k === w - 1) c = M.towerShade;
        if (!lit && (y - top) % 3 === 1 && k % 2 === 1) c = shade(c, 0.85); // floors
        set(x + k, y, c);
      }
  };
  tower(50, 6, 26);
  tower(62, 7, 22);
  // Tall tower with the spire
  tower(112, 10, 16, true);
  for (let y = 0; y < 16; y++) set(116, y, M.towerShade);
  for (let y = 6; y < 16; y++) set(117, y, M.towerLit);
  // Two "vertical forest" towers with green balconies
  for (const bx of [128, 138]) {
    tower(bx, 8, bx === 128 ? 22 : 25);
    for (let y = 24; y < bottom; y += 2) for (let k = 0; k < 8; k += 2) if (rand() < 0.6) set(bx + k, y, M.green);
  }
  tower(100, 8, 24);
  // Right cluster: a slender tower, a twisted one, a curved crown
  tower(250, 7, 18, true);
  for (let y = 14; y < bottom; y++) {
    const off = Math.round(Math.sin(y / 9) * 2);
    for (let k = 0; k < 7; k++) set(268 + off + k, y, k < 2 ? M.towerLit : M.towerGlass);
  }
  for (let y = 20; y < bottom; y++) {
    const w = 9 - Math.max(0, Math.round((26 - y) / 2));
    for (let k = 0; k < w; k++) set(290 + k, y, k < 3 ? M.towerLit : M.towerFar);
  }
  tower(230, 6, 28);
  tower(306, 6, 26);

  // ---- Rooftops ----
  let x = 0;
  while (x < W) {
    const w = 10 + Math.floor(rand() * 14);
    const top = 40 + Math.floor(rand() * 8);
    const wall = M.wallsLit[Math.floor(rand() * M.wallsLit.length)];
    rect(x, top + 2, w, bottom - top - 2, wall);
    rect(x + w - 1, top + 2, 1, bottom - top - 2, shade(wall, 0.82));
    for (let k = x - 1; k < x + w + 1; k++) {
      set(k, top, M.roof);
      set(k, top + 1, (k + top) % 3 ? M.roof : M.roofDark);
    }
    for (let wy = top + 4; wy < bottom - 1; wy += 4)
      for (let wx = x + 2; wx < x + w - 2; wx += 4) set(wx, wy, rand() < 0.25 ? M.windowLit : M.window);
    x += w;
  }

  // ---- An orange tram running in front of the houses ----
  drawTram(set, rect, 196, bottom);

  // ---- Galleria: triumphal arch with the iron-and-glass dome behind it (left) ----
  const gx = 70;
  for (let y = 26; y <= 38; y++) {
    const hw = 18 * Math.sqrt(1 - ((38 - y) / 12) ** 2);
    for (let k = Math.round(gx - hw); k <= Math.round(gx + hw); k++) {
      const rib = (k - gx + 40) % 5 === 0 || (y - 26) % 4 === 0;
      set(k, y, rib ? M.glass : k < gx - 4 ? M.glassLight : shade(M.glass, 1.1));
    }
  }
  // Flanking palazzo with arcades
  rect(26, 40, 96, bottom - 40, M.stone);
  rect(26, 40, 96, 2, M.stoneShade);
  for (let k = 30; k < 120; k += 6) {
    if (k > 54 && k < 86) continue;
    rect(k, 45, 3, 4, M.window);
    rect(k, 53, 4, bottom - 53, M.arch); // ground-floor arcade
    set(k, 52, M.stoneShade);
    set(k + 3, 52, M.stoneShade);
  }
  // The arch itself
  rect(54, 32, 32, bottom - 32, M.stone);
  rect(54, 32, 32, 2, M.stoneShade);
  rect(82, 34, 4, bottom - 34, M.stoneShade);
  for (const cx of [57, 80]) rect(cx, 38, 2, bottom - 38, M.stoneShade); // columns
  for (let y = 41; y < bottom; y++) {
    const hw = y < 47 ? Math.round(Math.sqrt(36 - (47 - y) ** 2)) : 6;
    rect(70 - hw, y, hw * 2, 1, M.arch);
  }
  for (const wx of [60, 76]) rect(wx, 36, 3, 4, M.window);

  // ---- Duomo: white-pink marble facade bristling with spires (right) ----
  const dx0 = 352;
  const dx1 = 476;
  rect(dx0, 38, dx1 - dx0, bottom - 38, M.marble);
  // Stepped gable of the facade
  for (let y = 30; y < 38; y++) {
    const inset = (y - 30) * -4 + 36;
    rect(dx0 + Math.max(0, inset), y, dx1 - dx0 - Math.max(0, inset) * 2, 1, M.marble);
  }
  rect(dx1 - 6, 38, 6, bottom - 38, M.marbleShade);
  // Pointed windows and doors
  for (let k = dx0 + 6; k < dx1 - 8; k += 12) {
    rect(k, 44, 3, 8, M.marbleDark);
    set(k + 1, 43, M.marbleDark);
    rect(k, 55, 4, bottom - 55, M.arch);
  }
  // Spires: many thin pinnacles, taller in the middle, the golden Madonnina on the highest
  // Buttresses: vertical ribs down the facade, each topped by a big pinnacle
  for (let k = dx0 + 4; k < dx1 - 2; k += 15) {
    rect(k, 30, 3, bottom - 30, M.marbleShade);
    rect(k + 2, 30, 1, bottom - 30, M.marbleDark);
    const top = 14 + Math.round(Math.abs(k - (dx0 + dx1) / 2) / 8);
    for (let y = top; y < 30; y++) rect(k + (y < top + 4 ? 1 : 0), y, y < top + 4 ? 1 : 3, 1, y < top + 4 ? M.marble : M.marbleShade);
  }
  // Rows of thin pinnacles between them, short and varied (the "forest" of spires)
  for (let k = dx0 + 2; k < dx1; k += 3) {
    const mid = (dx0 + dx1) / 2;
    const tall = 8 + Math.round((60 - Math.abs(k - mid)) / 10) + Math.floor(rand() * 4);
    for (let y = 38 - tall; y < 38; y++) set(k, y, y < 38 - tall + 2 ? M.marbleShade : M.marble);
  }
  const mid = Math.round((dx0 + dx1) / 2);
  for (let y = 6; y < 38; y++) {
    const w = y < 14 ? 1 : y < 24 ? 2 : 3;
    rect(mid - Math.floor(w / 2), y, w, 1, y % 4 === 0 ? M.marbleShade : M.marble);
  }
  set(mid, 4, M.gold);
  set(mid, 5, M.gold);
  set(mid - 1, 5, M.gold);
  set(mid + 1, 5, M.gold);

  rect(0, bottom - 1, W, 1, M.arch);
}

/** Milan's orange tram, side view, for the skyline (drawn on the backdrop). */
function drawTram(set: SetPixel, rect: FillRect, x: number, bottom: number): void {
  const body = hex('#f2a541');
  const dark = hex('#b86f1c');
  const cream = hex('#f7e7c6');
  const glass = hex('#4a5560');
  const top = bottom - 13;
  rect(x, top + 2, 46, 9, body);
  rect(x + 1, top + 1, 44, 1, body);
  rect(x, top + 8, 46, 1, cream); // cream band
  rect(x, top + 10, 46, 1, dark);
  for (let k = 3; k < 44; k += 6) rect(x + k, top + 3, 4, 4, glass); // windows
  rect(x + 2, top, 42, 1, dark); // roof
  // Pantograph and the overhead wire
  for (let i = 0; i < 4; i++) set(x + 20 + i, top - 1 - i, dark);
  for (let i = 0; i < 4; i++) set(x + 26 - i, top - 1 - i, dark);
  for (let k = x - 30; k < x + 80; k++) set(k, top - 5, hex('#3d3d45'));
  for (const wx of [x + 7, x + 37]) {
    set(wx, bottom - 2, OUTLINE);
    set(wx + 1, bottom - 2, OUTLINE);
  }
}

// =====================================================================
// Monument: Vittorio Emanuele II on horseback (Piazza del Duomo)
// =====================================================================

export const MONUMENT_W = 52;
export const MONUMENT_H = 66;

const B = {
  bronze: hex('#3e4a44'),
  bronzeLight: hex('#62746b'),
  bronzeDark: hex('#28302c'),
  granite: hex('#b9a99b'),
  graniteLight: hex('#d3c5b8'),
  graniteDark: hex('#8f8073'),
  marble: hex('#ddd6c8'),
  marbleShade: hex('#b8af9e'),
};

/** Equestrian statue on a tall pedestal with a bronze relief band, and a stone lion at the base. */
export function generateMonument(): Uint8ClampedArray {
  const cv = canvas(MONUMENT_W, MONUMENT_H);
  const { rect, set, ellipse } = cv;
  // Steps
  rect(2, 58, 48, 7, B.granite);
  rect(2, 58, 48, 1, B.graniteLight);
  rect(5, 54, 42, 4, B.granite);
  rect(5, 54, 42, 1, B.graniteLight);
  // Pedestal
  rect(10, 32, 32, 22, B.granite);
  rect(10, 32, 4, 22, B.graniteLight);
  rect(38, 32, 4, 22, B.graniteDark);
  // Bronze relief band (crowd of figures)
  rect(12, 40, 28, 9, B.bronze);
  for (let k = 13; k < 39; k += 3) {
    set(k, 41, B.bronzeLight);
    rect(k, 42, 2, 5, k % 2 ? B.bronzeLight : B.bronzeDark);
  }
  // Cornice + eagle plaque
  rect(8, 29, 36, 3, B.graniteLight);
  rect(8, 31, 36, 1, B.graniteDark);
  rect(23, 34, 6, 4, B.bronze);
  set(22, 35, B.bronze);
  set(29, 35, B.bronze);
  // Horse (walking, facing left) and rider, all bronze
  ellipse(27, 20, 10, 4.5, (x, y) => (y < 18 ? B.bronzeLight : x > 33 ? B.bronzeDark : B.bronze)); // body
  for (let i = 0; i < 7; i++) rect(17 - i * 0.6, 17 - i, 4, 2, i < 3 ? B.bronze : B.bronzeLight); // neck
  rect(10, 10, 6, 3, B.bronze); // head
  rect(9, 12, 3, 2, B.bronzeDark); // muzzle
  set(14, 9, B.bronzeDark); // ear
  for (const lx of [20, 23]) rect(lx, 23, 2, 6, B.bronzeDark); // front legs
  rect(17, 22, 2, 3, B.bronze); // raised foreleg
  rect(16, 24, 2, 2, B.bronze);
  for (const lx of [31, 34]) rect(lx, 23, 2, 6, B.bronzeDark); // hind legs
  for (let i = 0; i < 6; i++) set(37 + i * 0.4, 18 + i, B.bronzeDark); // tail
  rect(13, 28, 26, 1, B.bronzeDark); // plinth
  // Rider: torso, plumed hat, sword
  rect(25, 9, 5, 8, B.bronze);
  rect(25, 9, 2, 8, B.bronzeLight);
  rect(25, 5, 5, 4, B.bronze); // head
  rect(24, 3, 7, 2, B.bronzeDark); // hat
  rect(29, 1, 2, 2, B.bronzeLight); // plume
  for (let i = 0; i < 9; i++) set(30 + i * 0.3, 11 + i, B.bronzeLight); // sword hanging
  rect(26, 16, 3, 5, B.bronzeDark); // leg
  // Stone lion lying at the base, front-left
  ellipse(17, 59, 9, 3, (_x, y) => (y < 58 ? B.marble : B.marbleShade));
  ellipse(8, 55, 4, 4, (x) => (x < 7 ? B.marble : B.marbleShade)); // maned head
  rect(5, 57, 3, 2, B.marbleShade); // paws
  set(7, 54, OUTLINE); // eye
  cv.outline();
  return cv.px;
}

// =====================================================================
// Flower pots (Milan's props instead of the café tables)
// =====================================================================

export const POT_W = 22;
export const POT_H = 26;
export const POT_VARIANTS = 3;

/**
 * Big planters overflowing with flowers. 0: terracotta urn with red geraniums,
 * 1: stone vase with lavender, 2: terracotta with yellow and pink daisies.
 */
export function generateFlowerPot(variant: number): Uint8ClampedArray {
  const cv = canvas(POT_W, POT_H);
  const { rect, set, ellipse } = cv;
  const stone = variant === 1;
  const body = hex(stone ? '#d8cfc2' : '#c8643c');
  const light = hex(stone ? '#f0e9de' : '#e8935f');
  const dark = hex(stone ? '#a89c8c' : '#8f3f22');
  const leaf = hex('#3f7d3a');
  const leafLight = hex('#6aa84f');
  const flowers = [
    ['#e63946', '#ff8fa3'],
    ['#8e6bbf', '#c4a7e7'],
    ['#ffd23f', '#ff8fab'],
  ][variant % POT_VARIANTS].map(hex);

  // Urn: rim, belly, narrow foot
  for (let y = 12; y <= 21; y++) {
    const t = (y - 12) / 9;
    const hw = Math.round(8 - Math.abs(t - 0.35) * 6);
    for (let x = 11 - hw; x <= 10 + hw; x++) set(x, y, x < 11 - hw + 2 ? light : x > 10 + hw - 2 ? dark : body);
  }
  rect(2, 10, 18, 3, light); // rim
  rect(2, 12, 18, 1, dark);
  rect(7, 22, 8, 2, body); // foot
  rect(6, 24, 10, 2, dark);
  if (!stone) for (let x = 6; x <= 15; x += 3) set(x, 16, dark); // decoration band
  else rect(5, 16, 12, 1, light);

  // Foliage dome spilling over the rim
  ellipse(11, 7, 10, 6, (x, y) => ((x * 7 + y * 3) % 5 === 0 ? leafLight : leaf));
  ellipse(3, 12, 2.5, 2, leaf); // trailing leaves
  ellipse(19, 13, 2.5, 2.5, leaf);
  // Flowers
  const spots = [[5, 5], [10, 2], [15, 4], [8, 8], [13, 8], [18, 8], [3, 9], [11, 5]];
  spots.forEach(([fx, fy], i) => {
    const c = flowers[i % 2 === 0 || variant !== 2 ? 0 : 1];
    if (variant === 1) {
      // lavender spikes
      for (let k = 0; k < 3; k++) set(fx, fy - k, k === 2 ? flowers[1] : c);
      return;
    }
    set(fx, fy, c);
    set(fx + 1, fy, c);
    set(fx, fy + 1, c);
    set(fx + 1, fy + 1, c);
    set(fx - 1, fy, shade(c, 0.85));
    set(fx + 1, fy - 1, variant === 2 ? hex('#ffffff') : flowers[1]); // shine / petal tip
  });
  cv.outline();
  return cv.px;
}
