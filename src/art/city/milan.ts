import { canvas, hex, mix, OUTLINE, shade, type FillRect, type SetPixel } from '../pixels.ts';
import { CROSSING_LANE, PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, STONE, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Milan (level 2): granite slabs with Piazza del Duomo style panels, a UÈ FIGA inlay, a sunset
 * skyline (skyscrapers, Galleria, Duomo, an orange tram), the Vittorio Emanuele II monument in the
 * middle of the square, green "vedovella" drinking fountains and a metro entrance around it.
 */

export const MILAN_ART: CityArt = {
  pavement: (p) => {
    drawSlabs(p);
    drawTramTracks(p);
  },
  skyline: drawMilanSkyline,
  inlay: 'UÈ FIGA',
  manholes: [], // clean granite: nothing to break the lozenge panels
};

/** Two tram rails set into the granite along the crossing lane: steel head + dark groove. */
function drawTramTracks({ rect }: PiazzaPainter): void {
  const steel = hex('#9aa0a8');
  const steelLight = hex('#d5d9de');
  const groove = hex('#2e2e34');
  const bed = hex('#7d766d');
  rect(0, CROSSING_LANE.top + 2, PIAZZA_W, CROSSING_LANE.bottom - CROSSING_LANE.top - 4, bed); // asphalt bed
  for (const y of [CROSSING_LANE.top + 6, CROSSING_LANE.bottom - 8]) {
    rect(0, y, PIAZZA_W, 1, steelLight);
    rect(0, y + 1, PIAZZA_W, 1, steel);
    rect(0, y + 2, PIAZZA_W, 1, groove);
  }
  for (const y of [CROSSING_LANE.top + 1, CROSSING_LANE.bottom - 2]) rect(0, y, PIAZZA_W, 1, STONE.curb); // granite kerbs
}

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

/**
 * "I colori di Milano": the coloured glass panels of a modern Milan façade —
 * coral, red, burgundy, mustard, mint, sky blue, blush, pale pink, white.
 */
const MILAN_COLOURS = ['#f0604e', '#e3261f', '#7a0f16', '#d9b25e', '#a9dcc8', '#4f8fe0', '#e8a99a', '#f2d0cc', '#eef0f2'].map(hex);
const SUNSET_LIGHT = hex('#f0cfa3');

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
  // House fronts in the same colours, warmed a little by the sunset
  wallsLit: MILAN_COLOURS.map((c) => mix(c, SUNSET_LIGHT, 0.3)),
  mullion: hex('#3a3a42'),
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

  // ---- A modern building clad in coloured glass panels ----
  drawGlassPanels(rect, rand, 312, 27, 40, bottom);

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

/**
 * A façade of coloured glass: panels in pairs of the same colour (a thin line between them),
 * in bands separated by dark mullions, colours picked from MILAN_COLOURS.
 */
function drawGlassPanels(rect: FillRect, rand: () => number, x0: number, top: number, w: number, bottom: number): void {
  const PAIR = 8; // two 4-px panels
  const BAND = 9;
  rect(x0 - 1, top - 2, w + 2, 2, M.mullion); // roof edge
  for (let y = top; y < bottom; y += BAND) {
    const h = Math.min(BAND - 1, bottom - y);
    let prev = -1;
    for (let x = x0; x < x0 + w; x += PAIR) {
      let i = Math.floor(rand() * MILAN_COLOURS.length);
      if (i === prev) i = (i + 1) % MILAN_COLOURS.length; // no two neighbours alike
      prev = i;
      const c = MILAN_COLOURS[i];
      const pw = Math.min(PAIR, x0 + w - x);
      rect(x, y, pw, h, c);
      rect(x, y, pw, 1, mix(c, hex('#ffffff'), 0.25)); // sky reflected on the top edge
      if (pw > 4) rect(x + 4, y, 1, h, shade(c, 0.85)); // line between the two panels
    }
    rect(x0, y + h, w, 1, M.mullion);
  }
  rect(x0 + w - 1, top, 1, bottom - top, shade(M.mullion, 0.8)); // shaded side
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
// The tram that crosses the square (side view, faces right; it looks the same both ways)
// =====================================================================

export const TRAM_W = 150;
export const TRAM_H = 44;

/**
 * Milan's articulated orange tram (after the "Jumbo" trams in Piazza del Duomo): three sections
 * joined by dark bellows, grey roof, dark grey skirt, wide grey-framed windows, a sloped cab with
 * a big windscreen at both ends, and a single-arm pantograph up to the wire.
 */
export function generateTram(): Uint8ClampedArray {
  const cv = canvas(TRAM_W, TRAM_H);
  const { rect, set } = cv;
  const T = {
    body: hex('#f39a2b'),
    light: hex('#ffb85a'),
    dark: hex('#c0701a'),
    roof: hex('#9a9da3'),
    roofDark: hex('#6f7379'),
    frame: hex('#70747a'),
    glass: hex('#3d4650'),
    glassLight: hex('#93a6b8'),
    skirt: hex('#4a4d53'),
    iron: hex('#2b2c31'),
    bellows: hex('#33353a'),
    plate: hex('#f4efe2'),
  };
  const ROOF = 10;
  const TOP = 13; // top of the orange body
  const SKIRT = 31;
  const BOTTOM = 37;

  /** One car body from x0 to x1; `cab` slopes the left and/or right end like a windscreen. */
  const section = (x0: number, x1: number, cabLeft: boolean, cabRight: boolean) => {
    for (let y = ROOF; y < BOTTOM; y++) {
      // The cab ends lean back at the top (sloped windscreen)
      const lean = y < TOP + 10 ? Math.ceil((TOP + 10 - y) / 3) : 0;
      const a = x0 + (cabLeft ? lean : 0);
      const b = x1 - (cabRight ? lean : 0);
      const c = y < TOP ? (y === ROOF ? T.roofDark : T.roof) : y >= SKIRT ? T.skirt : y === TOP ? T.light : T.body;
      rect(a, y, b - a, 1, c);
    }
    // Window band: grey frames around dark glass
    const winTop = TOP + 3;
    const winH = 9;
    rect(x0 + 2, winTop - 1, x1 - x0 - 4, winH + 2, T.frame);
    for (let x = x0 + 4; x + 8 <= x1 - 3; x += 10) {
      rect(x, winTop, 8, winH, T.glass);
      rect(x, winTop, 8, 1, T.glassLight); // sky reflection
      set(x, winTop + 1, T.glassLight);
    }
    rect(x0, SKIRT - 1, x1 - x0, 1, T.dark); // crease above the skirt
    // Bogie and wheels under the middle of the section
    const mid = Math.round((x0 + x1) / 2);
    rect(mid - 9, BOTTOM, 18, 2, T.iron);
    for (const wx of [mid - 5, mid + 5]) {
      rect(wx - 2, BOTTOM + 1, 5, 5, T.iron);
      set(wx, BOTTOM + 3, T.roof);
    }
  };

  // Sections: long – short – long, joined by bellows
  section(0, 58, true, false);
  section(62, 90, false, false);
  section(94, TRAM_W, false, true);
  for (const bx of [58, 90]) {
    rect(bx, TOP + 1, 4, BOTTOM - TOP - 2, T.bellows);
    for (let y = TOP + 2; y < BOTTOM - 1; y += 2) rect(bx, y, 4, 1, T.iron); // folds
  }

  // Big windscreens at both cab ends
  for (const [x, dir] of [[2, 1], [TRAM_W - 12, -1]] as const) {
    for (let y = TOP + 2; y < TOP + 13; y++) {
      const lean = y < TOP + 10 ? Math.ceil((TOP + 10 - y) / 3) : 0;
      const from = dir > 0 ? x + lean : x;
      const to = dir > 0 ? x + 10 : x + 10 - lean;
      rect(from, y, to - from, 1, y === TOP + 2 ? T.glassLight : T.glass);
    }
  }
  // Number plates, headlights (front, right) and tail lights (left)
  rect(20, 27, 8, 3, T.plate);
  rect(TRAM_W - 26, 27, 8, 3, T.plate);
  set(TRAM_W - 3, 28, hex('#fff6cf'));
  set(TRAM_W - 3, 29, hex('#fff6cf'));
  set(2, 28, hex('#e63946'));

  // Roof equipment and the single-arm pantograph on the front section
  rect(100, ROOF - 2, 14, 2, T.roofDark); // pantograph base
  rect(20, ROOF - 2, 14, 2, T.roofDark);
  for (let i = 0; i <= 6; i++) set(104 + i, 8 - Math.round(i * 0.67), T.iron); // lower arm, knee forward
  for (let i = 0; i <= 4; i++) set(110 - i, 4 - Math.round(i * 0.75), T.iron); // upper arm, back up
  rect(102, 0, 9, 1, T.iron); // collector bar on the wire
  cv.outline();
  return cv.px;
}

// =====================================================================
// Vedovella: Milan's green cast-iron drinking fountain (Milan's small props)
// =====================================================================

export const VEDOVELLA_W = 16;
export const VEDOVELLA_H = 28;
/** Two frames: the trickle of water moves. */
export const VEDOVELLA_FRAMES = 2;

const IRON = {
  green: hex('#2f6b3f'),
  greenLight: hex('#4f9a5f'),
  greenDark: hex('#1d4528'),
  grate: hex('#2b2b30'),
  water: hex('#8fd3f0'),
  waterLight: hex('#e6f7ff'),
};

/**
 * A "vedovella": a dark green cast-iron column with a domed cap, a dragon-head tap that never
 * stops running, and a round grate in the pavement where the water falls.
 */
export function generateVedovella(frame: number): Uint8ClampedArray {
  const cv = canvas(VEDOVELLA_W, VEDOVELLA_H);
  const { rect, set, ellipse } = cv;
  // Drain grate in the pavement, in front of the column
  ellipse(10, 25, 5, 2, IRON.grate);
  for (let x = 6; x <= 14; x += 2) set(x, 25, STONE.curb);
  // Base ring and column (lit from the left)
  rect(2, 20, 10, 3, IRON.green);
  rect(2, 20, 10, 1, IRON.greenLight);
  rect(2, 22, 10, 1, IRON.greenDark);
  for (let y = 5; y < 20; y++) {
    rect(4, y, 6, 1, IRON.green);
    set(4, y, IRON.greenLight);
    set(5, y, IRON.greenLight);
    set(9, y, IRON.greenDark);
  }
  rect(3, 12, 8, 1, IRON.greenDark); // moulded ring halfway
  rect(3, 11, 8, 1, IRON.greenLight);
  // Domed cap with a little knob
  ellipse(7, 4, 4, 2, (x, y) => (y < 4 ? IRON.greenLight : x > 8 ? IRON.greenDark : IRON.green));
  set(7, 1, IRON.greenDark);
  set(7, 0, IRON.greenLight);
  // Dragon-head tap sticking out to the right
  rect(10, 9, 3, 2, IRON.green);
  rect(12, 10, 2, 1, IRON.greenDark); // snout
  set(11, 9, IRON.greenLight);
  set(11, 10, OUTLINE); // eye
  // Water: a thin stream from the snout to the grate, the highlight moves between frames
  for (let y = 11; y <= 24; y++) set(13, y, (y + frame * 2) % 4 === 0 ? IRON.waterLight : IRON.water);
  set(12, 25, IRON.water);
  set(14, 25, IRON.water);
  if (frame % 2) {
    set(11, 24, IRON.waterLight); // splash
    set(15, 24, IRON.waterLight);
  }
  cv.outline();
  return cv.px;
}

// =====================================================================
// Metro entrance: stairs going down, railings, and the red "M" sign
// =====================================================================

export const METRO_W = 62;
export const METRO_H = 58;

const METRO = {
  sign: hex('#d62828'),
  signLight: hex('#f25c5c'),
  signDark: hex('#8f1414'),
  iron: hex('#3b4048'),
  ironLight: hex('#6b737e'),
  granite: hex('#b9b1a6'),
  graniteLight: hex('#d8d1c6'),
  graniteDark: hex('#8a8278'),
  wall: hex('#5e5852'),
  deep: hex('#26221f'),
};

const LETTER_M = ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'];

/**
 * A metro entrance seen in ¾ view: a granite parapet open at the front, iron railings on top,
 * stairs going down into the dark, and a red "M" sign on a pole at the back-left corner.
 */
export function generateMetroEntrance(): Uint8ClampedArray {
  const cv = canvas(METRO_W, METRO_H);
  const { rect, set } = cv;
  const L = 2; // left parapet x
  const R = METRO_W - 6; // right parapet x
  const BACK = 27; // back parapet top y (the sign on its pole stands above it)
  const FRONT = METRO_H - 3; // front edge (ground level)

  // Stair well: steps going down away from the viewer, darker the deeper they are
  rect(L + 4, BACK + 3, R - L - 4, FRONT - BACK - 3, METRO.deep);
  const steps = 6;
  for (let k = 0; k < steps; k++) {
    const y = FRONT - 1 - 4 * (k + 1);
    const tread = mix(METRO.granite, METRO.deep, 0.25 + 0.7 * Math.pow((k + 1) / steps, 0.8));
    rect(L + 4, y, R - L - 4, 1, mix(tread, METRO.graniteLight, 0.5)); // worn nosing catching the light
    rect(L + 4, y + 1, R - L - 4, 2, tread);
    rect(L + 4, y + 3, R - L - 4, 1, shade(tread, 0.45)); // riser in shadow
  }
  rect(L + 4, FRONT - 1, R - L - 4, 2, METRO.graniteLight); // threshold at street level
  // Shadow cast by the back wall over the deepest steps
  for (let x = L + 4; x < R; x++) for (let y = BACK + 3; y < BACK + 6; y++) set(x, y, METRO.deep);
  // Handrail down the middle
  for (let y = BACK + 7; y < FRONT - 1; y++) set(METRO_W / 2, y, y % 2 ? METRO.ironLight : METRO.iron);

  // Granite parapets: back, left and right (top face light, inner face darker)
  rect(L, BACK, R - L + 4, 3, METRO.graniteLight);
  rect(L + 4, BACK + 3, R - L - 4, 1, OUTLINE); // lip of the back wall
  for (const x of [L, R]) {
    rect(x, BACK, 4, FRONT - BACK, METRO.granite);
    rect(x, BACK, 4, 1, METRO.graniteLight);
    rect(x + (x === L ? 3 : 0), BACK + 3, 1, FRONT - BACK - 3, OUTLINE); // inner edge drops into the well
    rect(x, FRONT, 4, 3, METRO.graniteDark); // front face
  }

  // Iron railings: along the back (posts visible) and along both sides (seen edge-on)
  const RAIL = 6; // railing height
  rect(L, BACK - RAIL, R - L + 4, 1, METRO.iron);
  for (let x = L; x <= R + 3; x += 4) rect(x, BACK - RAIL + 1, 1, RAIL - 1, METRO.iron);
  rect(L, BACK - 2, R - L + 4, 1, METRO.iron);
  for (const x of [L + 1, R + 2]) {
    for (let y = BACK - RAIL; y < FRONT - RAIL + 1; y++) set(x, y, y % 4 === 0 ? METRO.ironLight : METRO.iron);
    rect(x, FRONT - RAIL, 1, RAIL, METRO.iron); // front post down to the parapet
  }

  // Sign pole at the back-left corner, red square sign with a white M on top
  rect(9, 11, 2, BACK - 11, METRO.iron);
  rect(9, 11, 1, BACK - 11, METRO.ironLight);
  rect(2, 0, 16, 11, METRO.sign);
  rect(2, 0, 16, 1, METRO.signLight);
  rect(2, 10, 16, 1, METRO.signDark);
  LETTER_M.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '#') set(8 + x, 2 + y, hex('#ffffff'));
    }),
  );
  cv.outline();
  return cv.px;
}
