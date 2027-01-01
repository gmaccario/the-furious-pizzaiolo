import { canvas, hex, mix, rng, shade, type RGB, type SetPixel } from '../pixels.ts';
import { FACADE_H, PIAZZA_H, PIAZZA_W, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Level 7: the secret datacenter (look approved). The back wall is a hall of
 * server racks with blinking LEDs and glass mesh doors, bundles of coloured cables sagging from the
 * ceiling tray under cold strip lights, a big cooling unit with a fan at each end and, in the
 * middle, a wall of surveillance monitors, each watching one of the cities Luigi freed (green
 * night-vision silhouettes). The floor is raised tiles with perforated vents, glowing circuit
 * traces running in from the edges to a ring in the middle (where The Algorithm floats), pools
 * of cold light and fog low on the floor. No logos, no real company's kit.
 */
export const DATACENTER_ART: CityArt = {
  pavement: drawFloor,
  skyline: drawServerHall,
  inlay: 'SUDO HATE',
  inlayStyle: { light: hex('#d8fdff'), mid: hex('#3ee0f5'), dark: hex('#1688a8'), mortar: hex('#06202e') },
  // Floor vents in the manholes' places: the cooling vapour hisses out of them
  manholes: [
    [92, 118],
    [388, 118],
    [84, 246],
    [396, 246],
  ],
  manhole: drawVent,
};

const D = {
  ceiling: hex('#070a14'),
  wall: hex('#0c1122'),
  wallLow: hex('#121a31'),
  rackFrame: hex('#2b3456'),
  rackEdge: hex('#465280'),
  rackBody: hex('#0e1324'),
  rackMesh: hex('#161d33'),
  unit: hex('#1a2138'),
  slot: hex('#070a12'),
  tray: hex('#3a4468'),
  trayDark: hex('#232a45'),
  strip: hex('#e4faff'),
  lightCone: hex('#9fe8ff'),
  ledStrip: hex('#3ef0ff'),
  floorFront: hex('#1c2440'),
  floorFrontDark: hex('#131a2f'),
  hazard: hex('#ffc93c'),

  tile: hex('#192036'),
  tileLight: hex('#252e4a'),
  tileDark: hex('#121829'),
  seam: hex('#0a0e19'),
  ventHole: hex('#4fb8d8'),
  ventDeep: hex('#13293f'),
  trace: hex('#2ad4f0'),
  traceGlow: hex('#0f4f68'),
  traceHot: hex('#e6feff'),
  magenta: hex('#ff3fa4'),
  ring: hex('#3ef0ff'),
  ringMetal: hex('#232b44'),
  ringMetalLight: hex('#34406a'),
  fog: hex('#a8d8ff'),

  screen: hex('#04120b'),
  screenLine: hex('#071a10'),
  vision: hex('#3dff7a'),
  visionDim: hex('#1c8a45'),
  monitorFrame: hex('#1c2238'),
  rec: hex('#ff3f5a'),

  cooler: hex('#2b3550'),
  coolerLight: hex('#44527a'),
  coolerDark: hex('#1b2238'),
  fanDark: hex('#0b0f1c'),
  frost: hex('#dff6ff'),
};

const LEDS: [RGB, number][] = [
  [hex('#3dff7a'), 0.55],
  [hex('#ffb43c'), 0.2],
  [hex('#3ef0ff'), 0.17],
  [hex('#ff3f5a'), 0.08],
];
const CABLES = [hex('#2f6bff'), hex('#ffc93c'), hex('#ff4d5e'), hex('#3ddc84'), hex('#c04dff'), hex('#ff8a3d')];

/** The video wall in the middle of the back wall (art px). */
const WALL_X = 166;
const WALL_W = 148;
const WALL = { x: WALL_X, y: 11, w: WALL_W, h: 50 };
/** Ceiling strip lights (their centres). */
const LIGHTS = [60, 160, 320, 420];
/** Where the circuit traces meet: the ring under The Algorithm. */
const RING = { x: 240, y: 158, rx: 66, ry: 24 };

function pickLed(r: () => number): RGB {
  let x = r();
  for (const [c, p] of LEDS) {
    if (x < p) return c;
    x -= p;
  }
  return LEDS[0][0];
}

// ---------- The back wall ----------

function drawServerHall(p: PiazzaPainter): void {
  const { rect, set, blend } = p;
  const r = rng(71);
  // Wall, darker at the top
  for (let y = 0; y < FACADE_H; y++) rect(0, y, PIAZZA_W, 1, mix(D.ceiling, D.wallLow, y / FACADE_H));

  // Racks, left and right of the video wall (the coolers take the ends)
  for (const x0 of RACK_XS) drawRack(p, x0);
  drawCooler(p, 2, false);
  drawCooler(p, 442, true);
  drawVideoWall(p, r);

  // Ceiling: strip lights and the cold light they throw down the racks
  for (const lx of LIGHTS) {
    rect(lx - 18, 1, 36, 2, D.strip);
    for (let y = 3; y < 62; y++) {
      const half = 18 + (y - 3) * 0.6;
      const a = 40 * (1 - (y - 3) / 60);
      for (let x = Math.floor(lx - half); x <= lx + half; x++) blend(x, y, D.lightCone, a * (1 - Math.abs(x - lx) / half));
    }
  }
  // The cable tray (a ladder) across the ceiling
  rect(0, 5, PIAZZA_W, 1, D.tray);
  rect(0, 9, PIAZZA_W, 1, D.trayDark);
  for (let x = 0; x < PIAZZA_W; x += 5) rect(x, 5, 1, 5, D.trayDark);
  // Bundles of cables sagging from the tray
  let x = 0;
  let k = 0;
  while (x < PIAZZA_W) {
    const span = 34 + Math.floor(r() * 40);
    const strands = 2 + Math.floor(r() * 3);
    for (let s = 0; s < strands; s++) {
      const c = CABLES[(k + s * 2) % CABLES.length];
      const sag = 4 + s * 2 + r() * 4;
      for (let i = 0; i <= span; i++) {
        const t = i / span;
        const y = 10 + s + Math.sin(t * Math.PI) * sag;
        set(x + i, y, c);
        blend(x + i, y + 1, shade(c, 0.35), 200);
      }
    }
    x += span - 6;
    k++;
  }

  // The floor's front edge: a cyan LED strip along the foot of the racks, the raised floor's face
  for (let xx = 0; xx < PIAZZA_W; xx++) {
    set(xx, 61, D.ledStrip);
    blend(xx, 60, D.ledStrip, 110);
    blend(xx, 59, D.ledStrip, 50);
    for (let y = 62; y < FACADE_H; y++) set(xx, y, xx % 24 === 0 ? D.floorFrontDark : y < 64 ? D.floorFront : mix(D.floorFront, D.floorFrontDark, (y - 64) / 8));
    blend(xx, 62, D.ledStrip, 90);
  }
  // Hazard stripes in front of the video wall: keep out
  for (let xx = WALL.x; xx < WALL.x + WALL.w; xx++)
    for (let y = 68; y < FACADE_H; y++) set(xx, y, (xx + y) % 8 < 4 ? D.hazard : D.seam);
  // The monitors' green glow spilling onto the floor
  for (let y = FACADE_H; y < FACADE_H + 30; y++)
    for (let xx = WALL.x - 10; xx < WALL.x + WALL.w + 10; xx++) {
      const edge = Math.min(1, Math.min(xx - WALL.x + 10, WALL.x + WALL.w + 10 - xx) / 20);
      blend(xx, y, D.vision, 22 * (1 - (y - FACADE_H) / 30) * edge);
    }
}

/** Where the racks stand on the back wall (their left edges, art px). */
export const RACK_XS: number[] = [];
for (let x0 = 40; x0 + 28 <= WALL_X - 2; x0 += 31) RACK_XS.push(x0);
for (let x0 = WALL_X + WALL_W + 4; x0 + 28 <= 440; x0 += 31) RACK_XS.push(x0);
const RACK_TOP = 13;
const RACK_BOTTOM = 60;

interface RackUnit {
  y: number;
  /** A patch panel (coloured cables plugged in) instead of a server. */
  patch?: RGB[];
  leds: { x: number; c: RGB }[];
}

/** A rack's units, the same every time (its own seed): the background and the blinking LEDs agree. */
function rackUnits(x0: number): { status: RGB; units: RackUnit[] } {
  const r = rng(x0 * 31 + 5);
  const status = r() < 0.75 ? hex('#3ea8ff') : D.magenta;
  const units: RackUnit[] = [];
  for (let u = RACK_TOP + 5; u < RACK_BOTTOM - 3; u += 4) {
    if (r() < 0.14) {
      units.push({ y: u, patch: Array.from({ length: 11 }, () => CABLES[Math.floor(r() * CABLES.length)]), leds: [] });
      continue;
    }
    const n = 1 + Math.floor(r() * 3);
    units.push({ y: u, leds: Array.from({ length: n }, (_, i) => ({ x: x0 + 23 - i * 2, c: pickLed(r) })) });
  }
  return { status, units };
}

/** A server rack: frame, glass mesh door, 1U units with LEDs, now and then a colourful patch panel. */
function drawRack(p: PiazzaPainter, x0: number): void {
  const { rect, set, blend } = p;
  const top = RACK_TOP;
  const bottom = RACK_BOTTOM;
  const { status, units } = rackUnits(x0);
  rect(x0, top, 28, bottom - top, D.rackFrame);
  rect(x0 + 1, top + 1, 26, bottom - top - 2, D.rackBody);
  rect(x0, top, 28, 1, D.rackEdge);
  rect(x0 + 3, top + 2, 22, 1, status); // status bar on top
  for (const { y: u, patch, leds } of units) {
    rect(x0 + 2, u, 24, 1, D.slot);
    if (patch) {
      patch.forEach((c, i) => set(x0 + 3 + i * 2, u + 2, c));
      rect(x0 + 2, u + 1, 24, 1, D.unit);
      continue;
    }
    rect(x0 + 2, u + 1, 24, 3, D.unit);
    // Drive bays on the left, LEDs on the right
    for (let i = 0; i < 4; i++) rect(x0 + 3 + i * 3, u + 2, 2, 1, D.rackMesh);
    for (const { x, c } of leds) {
      set(x, u + 2, c);
      blend(x, u + 1, c, 70);
      blend(x, u + 3, c, 70);
    }
  }
  // The glass mesh door over it all: a faint dotted sheen, and a handle
  for (let y = top + 1; y < bottom - 1; y++)
    for (let x = x0 + 1; x < x0 + 27; x++) if ((x + y) % 3 === 0) blend(x, y, D.lightCone, 14);
  rect(x0 + 25, top + 18, 1, 8, D.rackEdge);
}

/** A cooling unit: a tall cabinet with a big round fan, frost on its edges, cold air rising. */
function drawCooler(p: PiazzaPainter, x0: number, flip: boolean): void {
  const { rect, set, blend } = p;
  const w = 36;
  const top = 12;
  const bottom = 61;
  rect(x0, top, w, bottom - top, D.cooler);
  rect(x0, top, w, 1, D.coolerLight);
  rect(flip ? x0 + w - 1 : x0, top, 1, bottom - top, D.coolerLight);
  rect(flip ? x0 : x0 + w - 1, top, 1, bottom - top, D.coolerDark);
  // The fan
  drawFan(set, x0 + w / 2, top + 17, 0);
  // A small display: a blue temperature readout
  rect(x0 + 8, top + 35, 20, 7, D.fanDark);
  for (let i = 0; i < 4; i++) rect(x0 + 10 + i * 4, top + 37, 3, 3, hex('#3ea8ff'));
  // Vents at the bottom
  for (let y = top + 45; y < bottom - 1; y += 2) rect(x0 + 4, y, w - 8, 1, D.coolerDark);
  // Frost along its top and edges, cold air rising
  const r = rng(x0 + 3);
  for (let x = x0; x < x0 + w; x++) if (r() < 0.6) set(x, top + (r() < 0.5 ? 0 : 1), D.frost);
  for (let y = top; y < bottom; y++) if (r() < 0.3) set(flip ? x0 + w - 1 : x0, y, D.frost);
  for (let i = 0; i < 40; i++) blend(x0 + w / 2 + (r() - 0.5) * 30, top - 1 - r() * 4, D.frost, 40);
}

/** The wall of surveillance monitors: six screens, each watching a city Luigi freed. */
function drawVideoWall(p: PiazzaPainter, r: () => number): void {
  const { rect, set, blend } = p;
  rect(WALL.x, WALL.y, WALL.w, WALL.h, D.monitorFrame);
  rect(WALL.x, WALL.y, WALL.w, 1, D.rackEdge);
  const cities = [drawRome, drawMilan, drawAmsterdam, drawParis, drawBerlin, drawWashington];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) {
      const sx = WALL.x + 3 + i * 48;
      const sy = WALL.y + 3 + j * 24;
      const w = 46;
      const h = 21;
      for (let y = 0; y < h; y++) rect(sx, sy + y, w, 1, y % 2 ? D.screenLine : D.screen);
      cities[j * 3 + i]((x, y, c) => set(sx + x, sy + y, c), w, h);
      // Timestamp dots, a REC light on some, a glare on the glass
      for (let k = 0; k < 7; k++) if (r() < 0.8) set(sx + 2 + k * 2, sy + 2, D.visionDim);
      if ((i + j) % 2 === 0) {
        set(sx + w - 4, sy + 2, D.rec);
        set(sx + w - 3, sy + 2, D.rec);
      }
      for (let k = 0; k < 8; k++) blend(sx + w - 12 + k, sy + 4 + k, hex('#ffffff'), 30);
    }
}

// City silhouettes in night vision, drawn on a 46 × 21 screen (bottom = street)
type Draw = (set: SetPixel, w: number, h: number) => void;
const V = D.vision;
const VD = D.visionDim;
const box = (set: SetPixel, x: number, y: number, w: number, h: number, c: RGB) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c);
};
const street = (set: SetPixel, w: number, h: number) => box(set, 0, h - 2, w, 1, VD);

const drawRome: Draw = (set, w, h) => {
  // The Colosseum: three tiers of arches
  box(set, 9, 8, 28, 11, VD);
  for (let t = 0; t < 3; t++)
    for (let a = 0; a < 7; a++) {
      box(set, 10 + a * 4, 9 + t * 3, 2, 2, D.screen);
      set(10 + a * 4, 9 + t * 3 + 2, V);
    }
  box(set, 9, 7, 24, 1, V);
  box(set, 33, 6, 4, 2, V); // the broken top at one end
  street(set, w, h);
};
const drawMilan: Draw = (set, w, h) => {
  // The cathedral: a wide front bristling with spires
  box(set, 8, 11, 30, 8, VD);
  for (let s = 0; s < 11; s++) {
    const tall = s === 5 ? 9 : 3 + ((s * 5) % 4);
    box(set, 9 + s * 3, 11 - tall, 1, tall, V);
  }
  for (let a = 0; a < 3; a++) box(set, 13 + a * 8, 14, 3, 5, D.screen);
  street(set, w, h);
};
const drawAmsterdam: Draw = (set, w, h) => {
  // Canal houses with stepped gables, the water in front
  for (let i = 0; i < 5; i++) {
    const x = 6 + i * 7;
    const tall = 9 + ((i * 3) % 4);
    box(set, x, h - 3 - tall, 6, tall, VD);
    box(set, x + 1, h - 4 - tall, 4, 1, V);
    box(set, x + 2, h - 5 - tall, 2, 1, V);
    for (let f = 0; f < 3; f++) box(set, x + 1, h - tall + f * 3, 1, 1, V), box(set, x + 4, h - tall + f * 3, 1, 1, V);
  }
  for (let x = 0; x < w; x += 3) set(x, h - 2, V);
};
const drawParis: Draw = (set, w, h) => {
  // The tower: a lattice narrowing to its spire, two platforms
  const cx = 23;
  for (let y = 2; y < h - 2; y++) {
    const t = (y - 2) / (h - 4);
    const half = Math.round(1 + t * t * 9);
    set(cx - half, y, V);
    set(cx + half, y, V);
    if (y % 2 === 0) for (let x = cx - half + 1; x < cx + half; x += 2) set(x, y, VD);
  }
  box(set, cx - 4, 10, 9, 1, V);
  box(set, cx - 7, 15, 15, 1, V);
  street(set, w, h);
};
const drawBerlin: Draw = (set, w, h) => {
  // The gate: six columns under a deep beam, the chariot on top; the TV tower behind
  box(set, 36, 2, 1, 16, VD);
  box(set, 35, 6, 3, 3, VD);
  box(set, 10, 9, 24, 3, V);
  box(set, 19, 6, 6, 3, V);
  for (let c = 0; c < 6; c++) box(set, 11 + c * 4, 12, 2, 7, VD);
  street(set, w, h);
};
const drawWashington: Draw = (set, w, h) => {
  // The white dome on its drum, the obelisk beside it
  for (let y = 0; y < 7; y++) {
    const half = Math.round(Math.sqrt(1 - (y / 7) ** 2) * 9);
    box(set, 18 - half, 11 - y, half * 2 + 1, 1, VD);
  }
  box(set, 18, 2, 1, 2, V);
  box(set, 9, 11, 19, 7, VD);
  for (let c = 0; c < 6; c++) box(set, 10 + c * 3, 12, 1, 6, V);
  box(set, 36, 3, 3, 15, VD);
  set(37, 2, V);
  street(set, w, h);
};

// ---------- The floor ----------

/** The circuit traces on the floor: polylines from the edges in to the ring. */
const TRACES: { pts: [number, number][]; hot?: boolean }[] = [
  { pts: [[0, 100], [60, 100], [90, 130], [174, 130], [186, 146]] },
  { pts: [[0, 190], [40, 190], [70, 160], [174, 160]] },
  { pts: [[30, 270], [30, 226], [76, 180], [172, 180], [190, 174]], hot: true },
  { pts: [[480, 100], [420, 100], [390, 130], [306, 130], [294, 146]] },
  { pts: [[480, 190], [440, 190], [410, 160], [306, 160]], hot: true },
  { pts: [[450, 270], [450, 226], [404, 180], [308, 180], [290, 174]] },
  { pts: [[200, 72], [200, 110], [214, 134]] },
  { pts: [[280, 72], [280, 110], [266, 134]] },
  { pts: [[130, 72], [130, 84], [150, 104], [150, 118]] },
  { pts: [[350, 72], [350, 84], [330, 104], [330, 118]] },
];

function drawFloor(p: PiazzaPainter): void {
  const { set, blend } = p;
  const vent = (ix: number, iy: number) => (ix * 7 + iy * 13) % 11 === 0;
  for (let y = FACADE_H; y < PIAZZA_H; y++)
    for (let x = 0; x < PIAZZA_W; x++) {
      const tx = x % 24;
      const ty = (y - FACADE_H) % 14;
      const ix = Math.floor(x / 24);
      const iy = Math.floor((y - FACADE_H) / 14);
      let c: RGB = D.tile;
      if (tx === 0 || ty === 0) c = D.seam;
      else if (ty === 1 || tx === 1) c = D.tileLight;
      else if (ty === 13 || tx === 23) c = D.tileDark;
      else if (vent(ix, iy)) c = tx % 3 === 1 && ty % 3 === 1 ? D.ventHole : D.ventDeep; // perforated: cold air comes up
      // Darker towards the front, like the room goes on
      c = mix(c, D.seam, ((y - FACADE_H) / (PIAZZA_H - FACADE_H)) * 0.25);
      set(x, y, c);
    }

  // The ring where the traces meet, under The Algorithm
  for (let y = RING.y - RING.ry - 2; y <= RING.y + RING.ry + 2; y++)
    for (let x = RING.x - RING.rx - 2; x <= RING.x + RING.rx + 2; x++) {
      const d = Math.hypot((x - RING.x) / RING.rx, (y - RING.y) / RING.ry);
      if (d > 1.04) continue;
      if (d > 0.96) set(x, y, D.ring);
      else if (d > 0.9) set(x, y, D.traceGlow);
      else if (d > 0.62) {
        const ang = Math.atan2((y - RING.y) * RING.rx / RING.ry, x - RING.x);
        const tick = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 24) % 2 === 0;
        set(x, y, tick ? D.ringMetalLight : D.ringMetal);
      } else if (d > 0.56) set(x, y, D.ring);
      else blend(x, y, D.trace, 18 + 30 * (1 - d / 0.56));
    }

  // The traces: a glowing line with a soft halo, solder pads at the corners
  for (const { pts, hot } of TRACES) {
    const col = hot ? D.magenta : D.trace;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = 0; k <= n; k++) {
        const x = Math.round(x0 + ((x1 - x0) * k) / n);
        const y = Math.round(y0 + ((y1 - y0) * k) / n);
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) blend(x + dx, y + dy, col, 60);
        set(x, y, col);
      }
    }
    for (const [x, y] of pts.slice(1)) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 5) set(x + dx, y + dy, D.traceGlow);
      set(x, y, D.traceHot);
      set(x + 1, y, col);
      set(x - 1, y, col);
      set(x, y - 1, col);
      set(x, y + 1, col);
    }
  }

  // Pools of cold light under the ceiling strips
  for (const lx of LIGHTS)
    for (let y = FACADE_H; y < FACADE_H + 60; y++)
      for (let x = lx - 70; x < lx + 70; x++) {
        const d = Math.hypot((x - lx) / 70, (y - FACADE_H - 12) / 34);
        if (d < 1) blend(x, y, D.lightCone, 26 * (1 - d));
      }
  // Fog low on the floor: thicker at the front, in drifting wisps
  const r = rng(17);
  for (let y = FACADE_H; y < PIAZZA_H; y++) {
    const a = Math.max(0, (y - 150) / 120) * 34;
    for (let x = 0; x < PIAZZA_W; x++) blend(x, y, D.fog, a);
  }
  for (let i = 0; i < 26; i++) {
    const wx = r() * PIAZZA_W;
    const wy = 110 + r() * 160;
    const rx = 30 + r() * 50;
    const ry = 3 + r() * 4;
    for (let y = Math.floor(wy - ry); y <= wy + ry; y++)
      for (let x = Math.floor(wx - rx); x <= wx + rx; x++) {
        const d = Math.hypot((x - wx) / rx, (y - wy) / ry);
        if (d < 1) blend(x, y, D.fog, 22 * (1 - d));
      }
  }
}

/** A floor vent (in the manholes' places): a square steel grate, cold blue light under the slats. */
function drawVent(set: SetPixel, cx: number, cy: number): void {
  const w = 26;
  const h = 14;
  const steel = hex('#4a5578');
  const steelDark = hex('#262e48');
  const cold = hex('#7fe3ff');
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      const slat = y % 3 === 0;
      set(cx - w / 2 + x, cy - h / 2 + y, edge ? (y === 0 ? steel : steelDark) : slat ? steel : mix(cold, steelDark, Math.abs(x - w / 2) / (w / 2)));
    }
}

/** A cooler's big round fan, its blades turned by `rot` (radians): a grille over dark blades. */
function drawFan(set: SetPixel, cx: number, cy: number, rot: number): void {
  for (let y = cy - 14; y <= cy + 14; y++)
    for (let x = cx - 14; x <= cx + 14; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > 13.5) continue;
      let c: RGB = D.fanDark;
      const a = Math.atan2(y - cy, x - cx) + rot;
      const blade = (((a + d / 9) % ((Math.PI * 2) / 5)) + (Math.PI * 2) / 5) % ((Math.PI * 2) / 5) < 0.55;
      if (d > 12) c = D.coolerLight;
      else if (d < 3) c = D.coolerLight;
      else if (blade) c = mix(D.coolerDark, D.coolerLight, 0.4);
      if (d <= 12 && Math.round(d) % 3 === 0) c = mix(c, D.coolerLight, 0.5); // the grille
      set(x, y, c);
    }
}

// ---------- Moving parts of the back wall (the level's backdrop) ----------

export const FAN_SIZE = 29;
export const FAN_FRAMES = 3;
/** Top-left of each cooler's fan (art px). */
export const FANS = [2, 442].map((x0) => ({ x: x0 + 18 - 14, y: 12 + 17 - 14 }));

/** The fan, turning: frame f of FAN_FRAMES (one blade's turn). */
export function generateFan(f: number): Uint8ClampedArray {
  const cv = canvas(FAN_SIZE, FAN_SIZE);
  drawFan(cv.set, 14, 14, (f / FAN_FRAMES) * ((Math.PI * 2) / 5));
  return cv.px;
}

export const SCREEN_W = 46;
export const SCREEN_H = 21;
export const MONITOR_FRAMES = 4;
/** Top-left of each monitor of the video wall (art px). */
export const SCREENS = [0, 1].flatMap((j) => [0, 1, 2].map((i) => ({ x: WALL.x + 3 + i * 48, y: WALL.y + 3 + j * 24 })));

/** Over one monitor: a bright band of static rolling down, the REC light blinking (every other frame). */
export function generateMonitorFlicker(f: number, rec: boolean): Uint8ClampedArray {
  const cv = canvas(SCREEN_W, SCREEN_H);
  const band = Math.round((f / MONITOR_FRAMES) * SCREEN_H);
  const r = rng(f * 13 + 3);
  for (let y = band; y < band + 3 && y < SCREEN_H; y++)
    for (let x = 0; x < SCREEN_W; x++) cv.set(x, y, r() < 0.5 ? D.vision : D.visionDim, y === band + 1 ? 90 : 45);
  for (let i = 0; i < 6; i++) cv.set(Math.floor(r() * SCREEN_W), Math.floor(r() * SCREEN_H), hex('#d8ffe4'), 160); // specks
  if (rec && f % 2 === 1) {
    // REC off this frame
    cv.set(SCREEN_W - 4, 2, D.screen);
    cv.set(SCREEN_W - 3, 2, D.screen);
  }
  return cv.px;
}

export const LEDS_AREA = { x: 40, y: RACK_TOP, w: 400, h: RACK_BOTTOM - RACK_TOP };
export const LED_FRAMES = 3;

/** Over the racks: some LEDs off, a few flashing bright, different ones each frame. */
export function generateLedBlink(f: number): Uint8ClampedArray {
  const cv = canvas(LEDS_AREA.w, LEDS_AREA.h);
  for (const x0 of RACK_XS)
    for (const { y, leds } of rackUnits(x0).units)
      for (const { x, c } of leds) {
        const h = ((x * 73856093) ^ (y * 19349663) ^ (f * 83492791)) >>> 0;
        const roll = (h % 100) / 100;
        const px = x - LEDS_AREA.x;
        const py = y + 2 - LEDS_AREA.y;
        if (roll < 0.3) cv.set(px, py, D.unit);
        else if (roll < 0.42) cv.set(px, py, mix(c, hex('#ffffff'), 0.6));
      }
  return cv.px;
}

export const RING_FRAMES = 4;
export const RING_BOX = { x: RING.x - RING.rx - 3, y: RING.y - RING.ry - 3, w: RING.rx * 2 + 6, h: RING.ry * 2 + 6 };

/** The ring under The Algorithm, pulsing: a bright glow on its rims, stronger then weaker. */
export function generateRingPulse(f: number): Uint8ClampedArray {
  const cv = canvas(RING_BOX.w, RING_BOX.h);
  const a = [0, 70, 130, 70][f % RING_FRAMES];
  if (!a) return cv.px;
  for (let y = 0; y < RING_BOX.h; y++)
    for (let x = 0; x < RING_BOX.w; x++) {
      const d = Math.hypot((x + RING_BOX.x - RING.x) / RING.rx, (y + RING_BOX.y - RING.y) / RING.ry);
      if ((d > 0.95 && d < 1.05) || (d > 0.55 && d < 0.6)) cv.set(x, y, D.traceHot, a);
    }
  return cv.px;
}

// ---------- Props: the server racks standing in the room ----------

export const RACK_W = 26;
export const RACK_H = 50;

/** A free-standing server rack in ¾ view: its top, its front full of blinking units, a dark side. */
export function generateServerRack(): Uint8ClampedArray {
  const cv = canvas(RACK_W, RACK_H);
  const r = rng(404);
  const fw = 21;
  // Top face
  for (let y = 0; y < 4; y++) for (let x = y; x < fw + y; x++) cv.set(x, y, y === 0 ? D.rackEdge : D.tray);
  // Side face (the right), darker
  for (let y = 1; y < RACK_H - 1; y++) for (let x = fw; x < Math.min(RACK_W, fw + 4); x++) if (y > x - fw) cv.set(x, y, D.rackBody);
  // Front
  cv.rect(0, 4, fw, RACK_H - 4, D.rackFrame);
  cv.rect(1, 5, fw - 2, RACK_H - 7, D.rackBody);
  for (let u = 7; u < RACK_H - 4; u += 4) {
    cv.rect(2, u, fw - 4, 1, D.slot);
    cv.rect(2, u + 1, fw - 4, 2, D.unit);
    for (let i = 0; i < 3; i++) cv.rect(3 + i * 3, u + 2, 2, 1, D.rackMesh);
    for (let i = 0; i < 2; i++) if (r() < 0.8) cv.set(fw - 4 - i * 2, u + 1, pickLed(r));
  }
  cv.rect(fw - 2, 20, 1, 8, D.rackEdge); // the handle
  cv.rect(0, RACK_H - 2, fw, 2, D.floorFrontDark); // its feet
  cv.outline();
  return cv.px;
}

export const FALLEN_W = 54;
export const FALLEN_H = 22;

/** The rack fallen on its side across the floor: a long box, its units now running across, LEDs still blinking. */
export function generateFallenRack(): Uint8ClampedArray {
  const cv = canvas(FALLEN_W, FALLEN_H);
  const r = rng(405);
  const top = 6;
  // The side it now shows on top
  for (let y = 0; y < top; y++) for (let x = top - y; x < FALLEN_W - 1 - y; x++) cv.set(x, y, y === 0 ? D.rackEdge : D.tray);
  // Its front, lying along the floor: the units run across
  cv.rect(0, top, FALLEN_W - top, FALLEN_H - top, D.rackFrame);
  cv.rect(1, top + 1, FALLEN_W - top - 2, FALLEN_H - top - 3, D.rackBody);
  for (let u = 3; u < FALLEN_W - top - 3; u += 4) {
    cv.rect(u, top + 2, 1, FALLEN_H - top - 5, D.slot);
    cv.rect(u + 1, top + 2, 2, FALLEN_H - top - 5, D.unit);
    if (r() < 0.7) cv.set(u + 2, top + 3, pickLed(r));
  }
  cv.outline();
  return cv.px;
}

// ---------- The Incognito pods: Luigi hides in them ----------

export const POD_W = 30;
export const POD_H = 40;

/**
 * An Incognito pod: a small privacy booth of dark steel and frosted glass, seen from the front,
 * its sliding door on the right side (flip the image for the left), on top a sign with a crossed-out
 * eye (no real browser's icon). Free: the door open, the sign cyan. Busy (Luigi inside): the door
 * shut, the glass fogged up with his red cap a blur behind it, the sign magenta, his shoes under the door.
 */
export function generateIncognitoPod(occupied: boolean): Uint8ClampedArray {
  const cv = canvas(POD_W, POD_H);
  const steel = hex('#3a4458');
  const steelLight = hex('#5b6a86');
  const steelDark = hex('#232a38');
  const side = hex('#2c3444');
  const glass = occupied ? hex('#b9c7e0') : hex('#5fa9c4');
  const glow = occupied ? hex('#ff4fb0') : hex('#3ef0ff');
  const base = POD_H - 1;
  const front = { x0: 2, x1: 21 };
  // A glowing base plate on the floor
  cv.ellipse(15, base - 1, 14, 2.2, steelDark);
  cv.rect(3, base - 1, 24, 1, mix(steelDark, glow, 0.5));
  // Front: steel frame, a tall frosted glass panel
  for (let y = 9; y < base - 2; y++)
    for (let x = front.x0; x <= front.x1; x++) {
      const k = (x - front.x0) / (front.x1 - front.x0);
      cv.set(x, y, k < 0.12 ? steelLight : k > 0.88 ? steelDark : steel);
    }
  for (let y = 12; y < base - 5; y++)
    for (let x = front.x0 + 3; x <= front.x1 - 3; x++) {
      const streak = (x + y) % 7 === 0; // a glint across the glass
      cv.set(x, y, streak ? mix(glass, hex('#ffffff'), 0.5) : mix(glass, steelDark, (y - 12) / 60));
    }
  if (occupied) {
    // Fogged glass: his cap and shoulders, blurred
    cv.ellipse(11.5, 17, 4, 2.5, mix(glass, hex('#e63946'), 0.55));
    cv.ellipse(11.5, 23, 5, 3, mix(glass, hex('#f1f1f1'), 0.6));
  }
  // Side face with the sliding door (the way in, on the right)
  for (let y = 10; y < base - 2; y++) for (let x = front.x1 + 1; x <= 28; x++) cv.set(x, y, side);
  if (occupied) {
    cv.rect(23, 13, 5, base - 15, hex('#4a5670')); // door shut
    cv.rect(23, 13, 1, base - 15, steelDark);
    cv.rect(24, base - 2, 2, 1, hex('#3b2a20')); // his shoes under the door
    cv.rect(26, base - 2, 2, 1, hex('#3b2a20'));
  } else {
    cv.rect(23, 13, 5, base - 15, hex('#0e1522')); // open: dark inside, a cyan strip light
    cv.rect(23, 13, 5, 1, glow);
    cv.rect(24, base - 9, 3, 1, steelLight); // a little seat
  }
  cv.rect(22, 11, 1, 2, glow); // the light by the door
  // Rounded roof, and the sign on top: an eye, crossed out
  cv.ellipse(15, 9, 14, 4, (x, y) => (y < 7 ? steelLight : x > 22 ? steelDark : steel));
  cv.rect(8, 0, 14, 7, hex('#0b0f1a'));
  cv.ellipse(15, 3.5, 4.5, 2, glow);
  cv.ellipse(15, 3.5, 2.5, 1.2, hex('#0b0f1a'));
  cv.set(15, 3, glow);
  for (let i = 0; i < 9; i++) cv.set(10 + i, 6 - Math.round(i * 0.6), hex('#ffffff')); // the slash
  cv.outline();
  return cv.px;
}
