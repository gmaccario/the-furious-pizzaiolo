import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type RGB, type SetPixel } from '../pixels.ts';
import { PIAZZA_H, PIAZZA_W, SKYLINE_BOTTOM, type CityArt, type PiazzaPainter } from './piazza.ts';

/**
 * Washington (level 6): a grand avenue at dusk in the media city. On the skyline, glass
 * skyscrapers covered in giant screens (all shouting static and red alerts, no words, no
 * logos), a white domed building on its podium in the middle, and a row of stately stone
 * buildings with columns at street level. The avenue is paved in big pale granite slabs laid in
 * a diamond pattern, with red-brick strips along the sides; HOLY MOLY! is inlaid in stone. In
 * the square: the white obelisk, the rally stage with its speaker stacks, a taco truck, TV news
 * vans and cherry trees in blossom. No flags, no seals, no symbols.
 */

export const WASHINGTON_ART: CityArt = {
  pavement: drawAvenue,
  skyline: drawWashingtonSkyline,
  inlay: 'HOLY MOLY!',
  manholes: [
    [184, 176],
    [420, 236],
  ],
  manhole: drawMedallion,
};

/**
 * In place of the manholes: a round medallion set in the paving, seen in ¾ view: a worn stone
 * rim, a thin gold ring, black stone inside with a gold triangle and an eye inlaid. No real
 * organisation's emblem.
 */
function drawMedallion(set: SetPixel, cx: number, cy: number): void {
  const rx = 15;
  const ry = 10;
  const stone = hex('#a9a69c');
  const stoneDark = hex('#7c796f');
  const black = hex('#1f2026');
  const blackLight = hex('#2e3039');
  const gold = hex('#d4a843');
  const goldLight = hex('#f4d67e');
  const goldDark = hex('#8f6c22');
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
    for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d > 1.08) continue;
      let c: RGB;
      if (d > 0.92) c = stoneDark;
      else if (d > 0.8) c = y < cy ? stone : stoneDark; // the stone rim
      else if (d > 0.72) c = y < cy ? goldLight : gold; // the gold ring
      else c = (x * 5 + y * 11) % 13 === 0 ? blackLight : black; // black stone with a few veins
      set(x, y, c);
    }
  // A gold triangle (outline only, easy to read) with the eye inside, rays out of its corners
  const top = cy - 6;
  const base = cy + 5;
  for (let y = top; y <= base; y++) {
    const half = Math.round(((y - top) / (base - top)) * 9);
    if (y === base) for (let x = cx - half; x <= cx + half; x++) set(x, y, x > cx ? gold : goldLight);
    else {
      set(cx - half, y, goldLight);
      set(cx + half, y, gold);
      if (half > 1) set(cx + half - 1, y, goldDark);
    }
  }
  // The eye: a gold almond, a green iris with a dark pupil
  for (let x = cx - 3; x <= cx + 3; x++) {
    set(x, cy - 1 - (Math.abs(x - cx) < 2 ? 1 : 0), goldLight);
    set(x, cy + 2 - (Math.abs(x - cx) < 2 ? 0 : 1), gold);
  }
  set(cx - 4, cy, goldLight);
  set(cx + 4, cy, gold);
  for (let x = cx - 3; x <= cx + 3; x++) for (let y = cy - 1; y <= cy + 1; y++) if (Math.abs(x - cx) + Math.abs(y - cy) * 2 < 4) set(x, y, hex('#f6f1dc'));
  set(cx - 1, cy, hex('#5fd12e'));
  set(cx + 1, cy, hex('#5fd12e'));
  set(cx, cy - 1, hex('#5fd12e'));
  set(cx, cy + 1, hex('#5fd12e'));
  set(cx, cy, hex('#111111'));
}

const W = {
  skyTop: hex('#2b2d5c'),
  skyMid: hex('#7a4f8f'),
  skyLow: hex('#f29e6d'),
  star: hex('#e8e6ff'),
  glass: ['#35507a', '#2e4468', '#405e8c', '#283a5a'].map(hex),
  glassLight: hex('#6f93c4'),
  windowLit: hex('#ffe3a3'),
  screenFrame: hex('#15161c'),
  screens: ['#e63946', '#3a86ff', '#ffbe0b', '#ff006e', '#06d6a0'].map(hex),
  marble: hex('#eeeae0'),
  marbleLight: hex('#fbf9f3'),
  marbleShade: hex('#c9c3b4'),
  marbleDark: hex('#a59f90'),
  stone: ['#d9cfbd', '#cfc3ad', '#e2d9c8'].map(hex),
  stoneDark: hex('#a89c86'),
  window: hex('#3c3f52'),
  slab: ['#d6d2c8', '#cfcbc0', '#dcd8ce', '#c9c4b9'].map(hex),
  slabJoint: hex('#9d988c'),
  diamond: hex('#b7b1a3'),
  brick: ['#a4483a', '#954034', '#b0513f'].map(hex),
  brickMortar: hex('#6e3a30'),
  tree: hex('#3f6b3a'),
  treeDark: hex('#2c4f2a'),
};

/** Small stable hash → 0..1 (same input, same value). */
function hash(a: number, b: number, c = 0): number {
  const r = rng(a * 73856093 ^ b * 19349663 ^ c * 83492791);
  return r();
}

// ---------------------------------------------------------------- Pavement

/** Pale granite slabs with a diamond pattern down the middle, red-brick strips on both sides. */
function drawAvenue({ set }: PiazzaPainter): void {
  const top = SKYLINE_BOTTOM + 9;
  const BRICK = 46; // width of the brick strips at the sides
  for (let y = top; y < PIAZZA_H; y++) {
    for (let x = 0; x < PIAZZA_W; x++) {
      const yy = y - top;
      if (x < BRICK || x >= PIAZZA_W - BRICK) {
        // Red bricks in a herringbone-ish running bond (6 × 3), dark mortar
        const row = Math.floor(yy / 3);
        const sx = x + (row % 2) * 3;
        const c = yy % 3 === 2 || sx % 6 === 5 ? W.brickMortar : W.brick[Math.floor(hash(Math.floor(sx / 6), row) * W.brick.length)];
        set(x, y, c);
        continue;
      }
      if (x === BRICK || x === PIAZZA_W - BRICK - 1) {
        set(x, y, W.stoneDark); // granite curb between bricks and slabs
        continue;
      }
      // Big granite slabs 32 × 20
      const row = Math.floor(yy / 20);
      const col = Math.floor((x - BRICK) / 32);
      const fx = (x - BRICK) % 32;
      const fy = yy % 20;
      let c = W.slab[Math.floor(hash(col, row, 3) * W.slab.length)];
      if (fx === 0 || fy === 0) c = W.slabJoint;
      else if (fy === 1) c = shade(c, 1.05);
      else if (hash(x, y, 9) < 0.06) c = shade(c, 0.92);
      // A diamond inlaid in each slab of the middle band: darker granite lines
      const mid = Math.abs(x - PIAZZA_W / 2) < 112;
      if (mid && fx > 0 && fy > 0 && Math.abs(Math.abs(fx - 16) / 16 + Math.abs(fy - 10) / 10 - 0.8) < 0.07) c = W.diamond;
      set(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- Skyline

function drawWashingtonSkyline(p: PiazzaPainter): void {
  const { set, rect, rand } = p;
  const bottom = SKYLINE_BOTTOM;
  // Dusk: deep blue at the top, lavender, a warm pink glow low down; a few stars
  for (let y = 0; y < bottom; y++) {
    const t = y / bottom;
    const c = t < 0.5 ? mix(W.skyTop, hex('#6f6a9e'), t / 0.5) : mix(hex('#6f6a9e'), hex('#e8a9a0'), (t - 0.5) / 0.5);
    for (let x = 0; x < PIAZZA_W; x++) set(x, y, c);
  }
  for (let i = 0; i < 24; i++) set(rand() * PIAZZA_W, rand() * 12, W.star);

  // The dome of the Capitol, far off on the right, pale in the haze
  drawDome(p, 400, bottom - 16, 0.55);

  // Downtown: dark glass towers full of warm lit windows (some with a giant screen)
  const towers: [x: number, w: number, top: number, screen: boolean][] = [
    [0, 26, 12, false], [22, 30, 3, true], [50, 22, 14, false], [70, 34, 0, false], [102, 24, 10, true],
    [322, 30, 8, false], [350, 26, 16, true], [372, 36, 2, false], [406, 28, 11, false], [432, 24, 4, true], [454, 26, 13, false],
  ];
  towers.forEach(([x0, w, top, screen], i) => {
    const glass = W.glass[i % W.glass.length];
    for (let y = top; y < bottom; y++)
      for (let x = x0; x < x0 + w; x++) {
        let c = x === x0 ? W.glassLight : x === x0 + w - 1 ? shade(glass, 0.75) : glass;
        // Rows of windows, most of them lit warm at this hour
        if ((x - x0) % 3 !== 0 && (y - top) % 3 !== 0) c = hash(Math.floor((x - x0) / 3), Math.floor((y - top) / 3), i) < 0.62 ? W.windowLit : shade(glass, 1.2);
        set(x, y, c);
      }
    rect(x0, top, w, 1, shade(glass, 1.4)); // the lit roof edge
    set(x0 + Math.floor(w / 2), top - 1, hex('#ff4d4d')); // aviation light
    if (screen) drawScreen(p, x0 + 3, top + 4, w - 6, 14, i);
  });

  // A row of pink-brick mid-rises in front of the towers, windows lit
  const brick = hex('#c9837d');
  for (const [x0, w, h] of [[0, 60, 26], [60, 64, 22], [316, 70, 24], [386, 94, 27]] as const) {
    const top = bottom - h;
    for (let y = top; y < bottom; y++)
      for (let x = x0; x < x0 + w; x++) {
        let c = y === top ? shade(brick, 1.2) : brick;
        if ((x - x0) % 4 > 1 && (y - top) % 4 > 1 && y < bottom - 6) c = hash(x, y, 4) < 0.7 ? W.windowLit : shade(brick, 0.7);
        set(x, y, c);
      }
  }

  // The White House in the middle, on its lawn
  drawWhiteHouse(p, PIAZZA_W / 2, bottom);

  // Cherry trees in blossom along the front, lit warm from below
  for (const x of [14, 46, 84, 118, 362, 396, 430, 466]) drawSkylineTree(p, x, bottom);
}

/**
 * The White House from the south lawn: the long white façade with its balustrade and chimneys, the
 * rounded portico of tall columns in the middle with a balcony, windows lit warm, then the lawn,
 * a dark hedge and a bed of red flowers. No flag on the roof.
 */
function drawWhiteHouse({ set, rect }: PiazzaPainter, cx: number, bottom: number): void {
  const white = hex('#f4f2ea');
  const shadeW = hex('#d4d0c2');
  const dark = hex('#b3ae9e');
  const lit = hex('#ffd98a');
  const x0 = cx - 66;
  const x1 = cx + 66;
  const top = bottom - 34;
  // Roof and chimneys behind the balustrade
  rect(x0 + 8, top - 4, x1 - x0 - 16, 4, hex('#8d96a3'));
  for (const dx of [-54, -30, 30, 54]) {
    rect(cx + dx - 2, top - 8, 4, 6, white);
    rect(cx + dx + 1, top - 8, 1, 6, shadeW);
  }
  // The façade: two floors of tall windows
  rect(x0, top, x1 - x0, 24, white);
  rect(x1 - 3, top, 3, 24, shadeW);
  rect(x0, top, x1 - x0, 2, hex('#ffffff'));
  for (let x = x0 + 2; x < x1 - 2; x += 3) set(x, top + 1, dark); // balustrade
  for (let x = x0 + 5; x < x1 - 4; x += 8) {
    if (Math.abs(x + 1 - cx) < 22) continue; // the portico
    for (const wy of [top + 4, top + 13]) {
      rect(x, wy, 3, 6, hex('#5a6270'));
      rect(x, wy + 1, 3, 4, hash(x, wy, 2) < 0.7 ? lit : hex('#7d8798'));
      rect(x - 1, wy - 1, 5, 1, shadeW); // the window heads
    }
  }
  // The rounded south portico: a half-round colonnade, balcony, balustrade on top
  const pr = 20;
  rect(cx - pr - 1, top - 3, pr * 2 + 3, 3, white);
  for (let x = cx - pr; x <= cx + pr; x += 3) set(x, top - 2, dark);
  rect(cx - pr, top, pr * 2 + 1, 24, shadeW); // in the shade of the columns
  for (let x = cx - pr + 3; x < cx + pr - 2; x += 4) rect(x, top + 3, 2, 6, lit); // lit windows behind
  rect(cx - pr, top + 11, pr * 2 + 1, 1, dark); // the balcony
  for (let i = -3; i <= 3; i++) {
    const x = cx + Math.round(Math.sin((i / 3.4) * (Math.PI / 2)) * pr); // columns closer together at the curve's edges
    rect(x - 1, top + 1, 3, 23, white);
    for (let y = top + 1; y < top + 24; y++) set(x + 1, y, shadeW);
  }
  // Lawn, hedge and a bed of red flowers, up to the sidewalk
  rect(x0 - 20, bottom - 10, x1 - x0 + 40, 10, hex('#4f8a3a'));
  rect(x0 - 20, bottom - 10, x1 - x0 + 40, 3, hex('#2f5a2a')); // hedge
  for (let x = x0 - 20; x < x1 + 20; x++) {
    set(x, bottom - 6, (x * 7) % 5 ? hex('#d62828') : hex('#ff5a3a'));
    set(x, bottom - 5, (x * 3) % 4 ? hex('#c22020') : hex('#ff7b5a'));
    set(x, bottom - 4, hex('#b8c2b0'));
  }
  // A fountain in the lawn
  rect(cx - 1, bottom - 3, 3, 2, hex('#cfe8f0'));
}

/** A giant screen on a tower: a dark frame, glowing static, a red alert bar. No words, no logos. */
function drawScreen({ set, rect }: PiazzaPainter, x0: number, y0: number, w: number, h: number, seed: number): void {
  if (w < 8 || h < 6) return;
  rect(x0 - 1, y0 - 1, w + 2, h + 2, W.screenFrame);
  const base = W.screens[seed % W.screens.length];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const n = hash(x0 + x, y0 + y, seed);
      set(x0 + x, y0 + y, n < 0.35 ? shade(base, 0.6) : n < 0.8 ? base : mix(base, hex('#ffffff'), 0.5));
    }
  // The "alert" bar along the bottom and a big exclamation mark
  rect(x0, y0 + h - 3, w, 3, hex('#e63946'));
  for (let x = x0 + 1; x < x0 + w - 1; x += 3) set(x, y0 + h - 2, hex('#ffe3e3'));
  const cx = x0 + Math.floor(w / 2);
  rect(cx, y0 + 2, 2, Math.max(2, h - 9), hex('#ffffff'));
  rect(cx, y0 + h - 6, 2, 2, hex('#ffffff'));
}

/** The white domed building: a long podium, two wings with columns, the drum, the dome, a lantern. */
function drawDome(p: PiazzaPainter, cx: number, bottom: number, haze = 1): void {
  const sky = hex('#9b8fb8');
  const hz = (c: RGB): RGB => mix(sky, c, haze);
  const set = (x: number, y: number, c: RGB) => p.set(x, y, hz(c));
  const rect = (x: number, y: number, w: number, h: number, c: RGB) => p.rect(x, y, w, h, hz(c));
  const marble = (x: number) => (x < cx - 2 ? W.marbleLight : x > cx + 30 ? W.marbleShade : W.marble);
  // Wings
  rect(cx - 74, bottom - 18, 148, 18, W.marble);
  rect(cx - 74, bottom - 18, 148, 2, W.marbleLight);
  rect(cx - 74, bottom - 16, 148, 1, W.marbleDark);
  for (let x = cx - 70; x < cx + 72; x += 5) {
    rect(x, bottom - 14, 2, 12, W.marbleLight);
    rect(x + 2, bottom - 14, 1, 12, W.marbleShade);
  }
  rect(cx - 74, bottom - 2, 148, 2, W.marbleShade); // the steps
  // Central portico with a pediment
  for (let y = 0; y < 8; y++) {
    const half = 26 - y * 3;
    rect(cx - half, bottom - 26 + y, half * 2, 1, y === 0 ? W.marbleShade : W.marble);
  }
  // Drum with columns
  rect(cx - 22, bottom - 36, 44, 12, W.marble);
  for (let x = cx - 20; x < cx + 21; x += 4) rect(x, bottom - 35, 1, 10, W.marbleShade);
  rect(cx - 24, bottom - 37, 48, 2, W.marbleLight);
  // The dome: a half ellipse, lit from the left, ribbed
  const domeTop = bottom - 37;
  for (let y = domeTop - 20; y <= domeTop; y++)
    for (let x = cx - 20; x <= cx + 20; x++) {
      if (((x - cx) / 20) ** 2 + ((y - domeTop) / 20) ** 2 > 1) continue;
      let c = marble(x + 18);
      if ((x - cx) % 5 === 0) c = W.marbleShade; // ribs
      if (x > cx + 10) c = shade(c, 0.9);
      set(x, y, c);
    }
  // Lantern and a small spire (no statue, no flag)
  rect(cx - 3, domeTop - 25, 6, 6, W.marble);
  rect(cx - 3, domeTop - 25, 1, 6, W.marbleLight);
  rect(cx - 1, domeTop - 30, 2, 5, W.marbleShade);
  set(cx, domeTop - 31, W.marbleLight);
}

function drawSkylineTree({ set }: PiazzaPainter, cx: number, bottom: number): void {
  const pink = hex('#f7b6cc');
  const pinkDark = hex('#e58aaa');
  for (let y = bottom - 14; y < bottom - 3; y++)
    for (let x = cx - 7; x <= cx + 7; x++) {
      if (((x - cx) / 7) ** 2 + ((y - bottom + 9) / 6) ** 2 > 1) continue;
      set(x, y, hash(x, y, 5) < 0.35 ? pinkDark : pink);
    }
  for (let y = bottom - 4; y < bottom; y++) set(cx, y, hex('#5a3d2b'));
}

// ---------------------------------------------------------------- Props

export const OBELISK_W = 30;
export const OBELISK_H = 132;

/** The white obelisk: a stepped plinth, a tall tapering marble shaft, a pointed tip, red lights. */
export function generateObelisk(): Uint8ClampedArray {
  const cv = canvas(OBELISK_W, OBELISK_H);
  const { set, rect } = cv;
  const cx = OBELISK_W / 2;
  // Plinth: two steps
  rect(0, OBELISK_H - 5, OBELISK_W, 5, W.marbleShade);
  rect(0, OBELISK_H - 5, OBELISK_W, 1, W.marbleLight);
  rect(3, OBELISK_H - 9, OBELISK_W - 6, 4, W.marble);
  rect(3, OBELISK_H - 9, OBELISK_W - 6, 1, W.marbleLight);
  // Shaft: 16 px wide at the foot, 10 at the top
  const shaftTop = 14;
  const shaftBottom = OBELISK_H - 9;
  for (let y = shaftTop; y < shaftBottom; y++) {
    const t = (y - shaftTop) / (shaftBottom - shaftTop);
    const half = 5 + t * 3;
    const lower = y > shaftBottom - 42; // the lower stones are a shade warmer
    for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) {
      let c = x < cx - half + 2 ? W.marbleLight : x >= cx + half - 3 ? W.marbleShade : W.marble;
      if (lower) c = mix(c, hex('#e6dcc6'), 0.5);
      if ((y - shaftTop) % 9 === 0) c = shade(c, 0.95); // the courses of stone
      set(x, y, c);
    }
  }
  // The pointed tip
  for (let y = 4; y < shaftTop; y++) {
    const half = ((y - 4) / (shaftTop - 4)) * 5;
    for (let x = Math.round(cx - half); x < Math.round(cx + half) || x === Math.round(cx - half); x++) set(x, y, x < cx ? W.marbleLight : W.marbleShade);
  }
  // Little red warning lights near the top, and two small windows
  for (const x of [cx - 5, cx + 4]) set(x, shaftTop + 3, hex('#ff3b3b'));
  rect(cx - 3, shaftTop + 6, 2, 2, W.window);
  rect(cx + 1, shaftTop + 6, 2, 2, W.window);
  cv.outline();
  return cv.px;
}

export const STAGE_W = 118;
export const STAGE_H = 60;

/**
 * The rally stage, built to read at a glance: a lighting truss across the top with four stage
 * lamps, a big LED screen showing a giant cartoon shouting mouth (red lips, white teeth, a pink
 * tongue) with sound waves on both sides (frames: 0 shut, 1 talking, 2 shouting), a wooden podium with two gooseneck microphones, a
 * wooden deck, a dark skirt with bunting in plain colours along its edge, steps on the left.
 * No flags, no slogans, no symbols.
 */
export const STAGE_FRAMES = 3;

export function generateStage(frame = 1): Uint8ClampedArray {
  const cv = canvas(STAGE_W, STAGE_H);
  const { set, rect, ellipse } = cv;
  const mx = STAGE_W / 2;
  const steel = hex('#6b7080');
  const steelLight = hex('#a3a9b8');

  // Truss legs either side of the screen, and the truss bar across the top
  for (const x of [8, STAGE_W - 11]) {
    rect(x, 4, 3, 36, steel);
    rect(x, 4, 1, 36, steelLight);
    for (let y = 6; y < 38; y += 5) line(cv, x, y, x + 2, y + 4, steelLight);
  }
  rect(8, 3, STAGE_W - 16, 3, steel);
  rect(8, 3, STAGE_W - 16, 1, steelLight);
  for (let x = 10; x < STAGE_W - 10; x += 5) line(cv, x, 4, x + 3, 5, steelLight);
  // Four stage lamps hanging from the truss, lenses lit
  for (const x of [20, 42, 74, 96]) {
    rect(x - 2, 6, 5, 4, hex('#2b2d35'));
    rect(x - 1, 9, 3, 1, hex('#ffe27a'));
    set(x, 10, hex('#fff6c4'));
  }

  // The LED screen: a dark frame, deep blue with scanlines
  const sx0 = 14;
  const sx1 = STAGE_W - 14;
  const sy0 = 11;
  const sy1 = 37;
  rect(sx0 - 2, sy0 - 2, sx1 - sx0 + 4, sy1 - sy0 + 4, W.screenFrame);
  for (let y = sy0; y < sy1; y++)
    for (let x = sx0; x < sx1; x++) set(x, y, y % 2 ? hex('#1d3566') : hex('#24427d'));
  // A giant shouting mouth: thick red lips, white teeth top and bottom, a dark throat, a tongue.
  // Frame 0: shut (the rally is silent); 1: talking; 2: shouting wide, shaken a pixel sideways.
  const my = 21;
  const cx = mx + (frame === 2 ? 1 : 0);
  if (frame === 0) {
    ellipse(mx, my, 18, 4, hex('#d62839')); // pressed lips
    rect(mx - 14, my, 29, 1, hex('#3a0c16')); // the line between them
    ellipse(mx, my - 2, 15, 1.2, hex('#ef5a6a'));
  } else {
    const open = frame === 2 ? 1.25 : 1;
    ellipse(cx, my, 20, 8.5 * open, hex('#d62839')); // lips
    ellipse(cx, my - 4 * open, 18, 2, hex('#ef5a6a')); // the lit upper lip
    ellipse(cx, my + 0.5, 15, 5.5 * open, hex('#3a0c16')); // the open mouth
    const lower = Math.round(4 * open);
    for (let x = cx - 12; x <= cx + 12; x += 4) rect(x, my - 5 - (frame === 2 ? 1 : 0), 3, 3, hex('#fbf7e3')); // top teeth
    for (let x = cx - 9; x <= cx + 9; x += 4) rect(x, my + lower, 3, 2, hex('#fbf7e3')); // bottom teeth
    ellipse(cx + 2, my + lower - 1, 6, 1.8, hex('#ff8fa3')); // the tongue
    // Sound waves on both sides of the mouth: more of them when it shouts
    const wave = hex('#ffd166');
    for (const side of [-1, 1])
      for (let k = 0; k < (frame === 2 ? 3 : 2); k++) {
        const r = 4 + k * 3;
        for (let a = -0.9; a <= 0.9; a += 0.12) set(cx + side * (24 + Math.cos(a) * r - 4), my + Math.sin(a) * r * 1.3, wave);
      }
  }

  // The deck: warm wood planks with a bright edge
  const deck = hex('#8a6240');
  rect(0, 38, STAGE_W, 5, deck);
  rect(0, 38, STAGE_W, 1, shade(deck, 1.35));
  for (let x = 6; x < STAGE_W; x += 12) rect(x, 39, 1, 4, shade(deck, 0.8));
  // The skirt: dark cloth with folds, bunting along its top edge
  const cloth = hex('#252a40');
  rect(0, 43, STAGE_W, STAGE_H - 43, cloth);
  for (let x = 3; x < STAGE_W; x += 6) rect(x, 48, 1, STAGE_H - 49, shade(cloth, 0.7));
  const bunting = ['#ffd166', '#2a9d8f', '#ff9f1c', '#8ecae6'].map(hex);
  rect(0, 43, STAGE_W, 1, hex('#d9d2bd'));
  for (let i = 0; i < 20; i++) {
    const x = 1 + i * 6;
    const c = bunting[i % bunting.length];
    rect(x, 44, 5, 1, c);
    rect(x + 1, 45, 3, 1, c);
    set(x + 2, 46, c);
  }
  // Steps on the left
  for (let st = 0; st < 3; st++) {
    rect(-1 + st * 4, 47 + st * 4, 11, 4, st % 2 ? shade(deck, 0.85) : deck);
    rect(-1 + st * 4, 47 + st * 4, 11, 1, shade(deck, 1.3));
  }

  // The podium: a wooden lectern wider at the top, a lit top slab, a blank plaque
  for (let y = 31; y < 39; y++) {
    const half = 7 - Math.round((y - 31) / 4);
    for (let x = mx - half; x <= mx + half; x++) set(x, y, x < mx - half + 2 ? hex('#8a5a3a') : x > mx + half - 2 ? hex('#4a2e1c') : hex('#6b4329'));
  }
  rect(mx - 8, 30, 17, 2, hex('#a8754d'));
  rect(mx - 3, 33, 7, 3, hex('#d9b77a')); // the plaque (blank)
  // Two gooseneck microphones bending towards the speaker's spot
  for (const side of [-1, 1]) {
    line(cv, mx + side * 3, 30, mx + side * 5, 28, hex('#2b2b30'));
    line(cv, mx + side * 5, 28, mx + side * 4, 26, hex('#2b2b30'));
    ellipse(mx + side * 4, 25.5, 1.4, 1.4, hex('#15151a'));
  }

  cv.outline();
  return cv.px;
}

export const RALLY_SPEAKER_W = 20;
export const RALLY_SPEAKER_H = 32;
/** Frames: 0, 1 (pumping: the cones push out), 2 = knocked out (cracked, tilted, smoking). */
export const RALLY_SPEAKER_FRAMES = 3;

/** A rally speaker stack: two black cabinets with big cones, a red power light. */
export function generateRallySpeaker(frame: number): Uint8ClampedArray {
  const cv = canvas(RALLY_SPEAKER_W, RALLY_SPEAKER_H);
  const { set, rect, ellipse } = cv;
  const box = hex('#24242a');
  const edge = hex('#3e3e48');
  const broken = frame === 2;
  for (const [y, r] of [[2, 6], [17, 6]] as const) {
    rect(1, y, RALLY_SPEAKER_W - 2, 14, box);
    rect(1, y, RALLY_SPEAKER_W - 2, 1, edge);
    const push = frame === 1 ? 0.8 : 0;
    ellipse(10, y + 7, r + push, r + push, hex('#4a4a55'));
    ellipse(10, y + 7, r - 2 + push, r - 2 + push, hex('#2e2e36'));
    ellipse(10, y + 7, 1.6, 1.6, broken ? hex('#2e2e36') : hex('#8a8a96'));
    if (broken) {
      // Torn cones: cracks across them
      line(cv, 5, y + 3, 14, y + 11, hex('#15151a'));
      line(cv, 13, y + 2, 7, y + 12, hex('#15151a'));
    }
  }
  rect(3, RALLY_SPEAKER_H - 2, RALLY_SPEAKER_W - 6, 2, hex('#15151a')); // feet
  set(16, 4, broken ? hex('#3a3a3a') : hex('#ff3030')); // power light
  cv.outline();
  return cv.px;
}

export const TACO_TRUCK_W = 70;
export const TACO_TRUCK_H = 44;
export const TACO_TRUCK_FRAMES = 2;

/**
 * Rosa's taco truck: a teal-and-white food truck with an open serving hatch, a striped awning,
 * a string of little chilli lights (blinking with the frame) and a painted taco on the side.
 */
export function generateTacoTruck(frame: number): Uint8ClampedArray {
  const cv = canvas(TACO_TRUCK_W, TACO_TRUCK_H);
  const { set, rect, ellipse } = cv;
  const teal = hex('#2a9d8f');
  const white = hex('#f4f1e8');
  // Body
  rect(2, 10, 56, 26, white);
  rect(2, 28, 56, 8, teal);
  rect(2, 10, 56, 1, hex('#ffffff'));
  // Cab on the right
  rect(56, 16, 12, 20, teal);
  rect(58, 18, 8, 7, hex('#9fd3e6'));
  rect(58, 18, 2, 7, hex('#d8f1fa'));
  // Serving hatch with the cook's warm light and the awning above it
  rect(10, 14, 32, 12, hex('#ffb347'));
  rect(10, 24, 32, 2, hex('#8a5a2b')); // counter
  for (let x = 8; x < 44; x++) {
    const c = Math.floor(x / 3) % 2 ? hex('#e76f51') : hex('#ffd166');
    rect(x, 8, 1, 5, c);
    if (x % 3 === 0) set(x, 13, c);
  }
  // Tacos on the counter
  for (const x of [15, 24, 33]) {
    ellipse(x, 23, 3, 1.6, hex('#f2c14e'));
    rect(x - 2, 22, 4, 1, hex('#6a994e'));
    set(x, 22, hex('#e63946'));
  }
  // A painted taco on the side, below the hatch
  ellipse(48, 21, 5, 3, hex('#f2c14e'));
  rect(44, 19, 8, 1, hex('#6a994e'));
  set(47, 19, hex('#e63946'));
  set(50, 19, hex('#e63946'));
  // Chilli lights along the roof
  for (let i = 0; i < 9; i++) {
    const x = 5 + i * 6;
    const on = (i + frame) % 2 === 0;
    rect(x, 5 + (i % 2), 2, 3, on ? hex('#ff3b30') : hex('#8f1b1b'));
    set(x, 4 + (i % 2), hex('#2f6b2f'));
  }
  line(cv, 2, 5, 58, 5, hex('#3a3a40'));
  // Wheels
  for (const x of [14, 50]) {
    ellipse(x, 37, 5, 5, hex('#1e1e22'));
    ellipse(x, 37, 2, 2, hex('#a0a0a8'));
  }
  cv.outline();
  return cv.px;
}

export const NEWS_VAN_W = 56;
export const NEWS_VAN_H = 40;

/** A TV news van: white, a coloured stripe (no logo), a satellite dish and a mast on the roof. */
export function generateNewsVan(stripe: number): Uint8ClampedArray {
  const cv = canvas(NEWS_VAN_W, NEWS_VAN_H);
  const { set, rect, ellipse } = cv;
  const white = hex('#eceef2');
  const col = [hex('#3a86ff'), hex('#e63946')][stripe % 2];
  rect(2, 14, 50, 20, white);
  rect(2, 14, 50, 1, hex('#ffffff'));
  rect(40, 16, 12, 8, hex('#9fb8d6')); // windscreen
  rect(40, 16, 3, 8, hex('#d2e2f2'));
  rect(2, 26, 50, 3, col);
  rect(4, 18, 30, 5, shade(white, 0.92)); // side panel (blank)
  // Roof: the dish on its stand and the folded mast
  rect(12, 10, 4, 4, hex('#8a8f9c'));
  ellipse(14, 6, 7, 4, hex('#d9dde6'));
  ellipse(14, 6, 5, 2.6, hex('#b9bfcc'));
  line(cv, 14, 6, 20, 2, hex('#6b7080'));
  rect(26, 11, 14, 2, hex('#6b7080'));
  set(39, 10, hex('#ff3b30'));
  for (const x of [12, 44]) {
    ellipse(x, 35, 5, 5, hex('#1e1e22'));
    ellipse(x, 35, 2, 2, hex('#a0a0a8'));
  }
  cv.outline();
  return cv.px;
}

/** An unmarked black van: glossy black all over, tinted windows, two whip antennas, black rims. No letters, no logo. */
export function generateBlackVan(): Uint8ClampedArray {
  const cv = canvas(NEWS_VAN_W, NEWS_VAN_H);
  const { rect, ellipse } = cv;
  const body = hex('#15161a');
  rect(2, 14, 50, 20, body);
  rect(2, 14, 50, 1, hex('#3a3d47')); // the glossy roof edge
  rect(2, 24, 50, 1, hex('#2a2c33')); // a crease along the side
  rect(40, 16, 12, 8, hex('#1f2633')); // the tinted windscreen
  rect(41, 17, 2, 3, hex('#4a5568')); // a glint on the glass
  rect(4, 16, 30, 7, hex('#1b1f28')); // tinted side windows
  rect(5, 17, 2, 2, hex('#3b4556'));
  rect(20, 16, 1, 7, body); // the pillar between them
  rect(2, 31, 50, 1, hex('#0b0b0d')); // the sill
  rect(50, 28, 2, 2, hex('#ffd166')); // a headlight
  // Two whip antennas and a small roof box
  line(cv, 10, 14, 8, 3, hex('#4a4d57'));
  line(cv, 30, 14, 32, 4, hex('#4a4d57'));
  rect(16, 12, 10, 2, hex('#2a2c33'));
  for (const x of [12, 44]) {
    ellipse(x, 35, 5, 5, hex('#0e0e10'));
    ellipse(x, 35, 2, 2, hex('#2a2c33'));
  }
  cv.outline(hex('#000000'));
  return cv.px;
}

export const CHERRY_W = 40;
export const CHERRY_H = 48;

/** A cherry tree in full blossom: a dark twisting trunk, clouds of pink flowers, petals falling. */
export function generateCherryTree(): Uint8ClampedArray {
  const cv = canvas(CHERRY_W, CHERRY_H);
  const { set, rect } = cv;
  const rand = rng(31);
  const bark = hex('#4a3226');
  rect(18, 24, 4, 24, bark);
  line(cv, 20, 30, 10, 18, bark, 2);
  line(cv, 20, 28, 30, 16, bark, 2);
  const pinks: RGB[] = ['#f7b6cc', '#f4a3bf', '#fbd3e0', '#e58aaa'].map(hex);
  for (const [cx, cy, r] of [[12, 16, 10], [28, 14, 11], [20, 8, 10], [20, 20, 9]] as const)
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r || rand() < 0.08) continue;
        const lit = x + y < cx + cy - 3;
        set(x, y, lit ? pinks[2] : pinks[Math.floor(rand() * 2)]);
        if (rand() < 0.05) set(x, y, pinks[3]);
      }
  // A few petals on the ground
  for (let i = 0; i < 6; i++) set(8 + rand() * 24, 44 + rand() * 3, pinks[2]);
  cv.outline();
  return cv.px;
}

// ---------------------------------------------------------------- The floating eye

export const EYE_W = 32;
export const EYE_H = 30;
export const EYE_FRAMES = 4;

/**
 * The all-seeing eye floating over the skyline (an animated backdrop): a gold triangle with a dark
 * inside, a white eye with a glowing green iris, rays of gold light around it. The frames bob it
 * up and down and pulse the rays. No real organisation's emblem, no text.
 */
export function generateProvidenceEye(frame: number): Uint8ClampedArray {
  const cv = canvas(EYE_W, EYE_H);
  const { set, rect, ellipse } = cv;
  const bob = [0, 1, 2, 1][frame % 4];
  const cx = EYE_W / 2;
  const top = 3 + bob;
  const base = top + 17;
  const gold = hex('#e0b64a');
  const goldLight = hex('#fff0a8');
  const goldDark = hex('#9a7422');
  // Rays of light: long and short in turn, pulsing with the frame
  const long = frame % 2 === 0;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = (i % 2 === 0) === long ? 15 : 12;
    for (let r = 10; r < len; r++) set(cx + Math.cos(a) * r, top + 11 + Math.sin(a) * r, goldLight, 150 + (len - r) * 8);
  }
  // Soft glow behind the triangle
  ellipse(cx, top + 11, 9, 8, (x, y) => (((x + y) & 1) === 0 ? hex('#fff6c8') : null));
  // The triangle: gold edges, a dark inside
  for (let y = top; y <= base; y++) {
    const half = ((y - top) / (base - top)) * 10;
    for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
      const edge = x <= cx - half + 1.2 || x >= cx + half - 1.2 || y >= base - 1;
      set(x, y, edge ? (x > cx ? goldDark : y === top ? goldLight : gold) : hex('#1e1b26'));
    }
  }
  // The eye: a white almond, a green iris glowing, a black pupil, a glint
  const ey = top + 12;
  ellipse(cx, ey, 5.5, 2.4, hex('#f6f1dc'));
  ellipse(cx, ey, 2.2, 2.2, frame % 2 ? hex('#8cff4a') : hex('#5fd12e'));
  ellipse(cx, ey, 1.1, 1.4, hex('#111111'));
  set(cx - 1, ey - 1, hex('#ffffff'));
  rect(cx - 5, ey - 3, 11, 1, gold); // the upper lid line
  cv.outline(hex('#2a1f10'));
  return cv.px;
}

// ---------------------------------------------------------------- The speakers' sound

export const SOUND_RING_SIZE = 24;

/** One ring of sound going out from a speaker: a dashed golden circle (the game grows and fades it). */
export function generateSoundRing(): Uint8ClampedArray {
  const cv = canvas(SOUND_RING_SIZE, SOUND_RING_SIZE);
  const c = SOUND_RING_SIZE / 2;
  for (let a = 0; a < Math.PI * 2; a += 0.05) {
    if (Math.floor(a / (Math.PI / 8)) % 2) continue; // dashes
    cv.set(c + Math.cos(a) * 10.5, c + Math.sin(a) * 10.5, hex('#ffd166'));
    cv.set(c + Math.cos(a) * 9.5, c + Math.sin(a) * 9.5, hex('#fff3c4'));
  }
  return cv.px;
}

// ---------------------------------------------------------------- UFOs

export const UFO_W = 22;
export const UFO_H = 12;
export const UFO_FRAMES = 3;
export const UFO_VARIANTS = 2;

/**
 * A little flying saucer over the skyline (an animated backdrop that drifts): a silver disc, a
 * glass dome with a green glow inside, a row of rim lights that chase round (frames), a soft
 * beam under it on variant 1.
 */
export function generateUfo(variant: number, frame: number): Uint8ClampedArray {
  const cv = canvas(UFO_W, UFO_H);
  const { set, ellipse } = cv;
  const cx = UFO_W / 2;
  // The glow under the saucer
  if (variant === 1) for (let y = 8; y < UFO_H; y++) for (let x = cx - 3 - (y - 8); x <= cx + 3 + (y - 8); x++) set(x, y, hex('#c8ff9a'), 70 + (UFO_H - y) * 15);
  // The glass dome, a green glow inside
  ellipse(cx, 4.5, 4.5, 3.5, (x, y) => (y < 2.5 && x < cx ? hex('#e9fff2') : hex('#8fe3c0')));
  ellipse(cx, 5, 1.6, 1.4, hex('#5fd12e'));
  // The disc: silver, lit on top, dark underneath
  ellipse(cx, 7, 10.5, 2.6, (_x, y) => (y < 6.5 ? hex('#e2e6ee') : y < 8 ? hex('#a7adbb') : hex('#6b7080')));
  // Rim lights chasing round
  const colours = variant ? ['#ffd166', '#ff6b6b', '#8ecae6'] : ['#ff6b6b', '#ffd166', '#80ed99'];
  for (let i = 0; i < 5; i++) set(cx - 8 + i * 4, 7, hex(colours[(i + frame) % 3]));
  cv.outline(hex('#2a2d38'));
  return cv.px;
}
