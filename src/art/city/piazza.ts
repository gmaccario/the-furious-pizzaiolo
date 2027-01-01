import { canvas, hex, rng, type FillRect, type RGB, type SetPixel } from '../pixels.ts';

/**
 * The city square every level is played on, as one big background picture: the city's skyline
 * at the top, a travertine sidewalk, the pavement, the city's manhole covers and its name
 * inlaid in stone. Each city (rome.ts, milan.ts) provides its skyline and pavement.
 * Rendered at art resolution (480×270) and scaled up in-game.
 */

export const PIAZZA_W = 480;
export const PIAZZA_H = 270;
/** Art pixels covered by the skyline + sidewalk: characters walk below this. */
export const FACADE_H = 72;
/** Bottom of the skyline (top of the sidewalk). */
export const SKYLINE_BOTTOM = FACADE_H - 9;

/**
 * The lane along the bottom of the square where something crosses now and then
 * (Rome: a motorcade of auto blu; Milan: the tram). Art px, top and bottom edges.
 */
export const CROSSING_LANE = { top: 243, bottom: 265 };

/** Tools a city gets to draw its part of the square. */
export interface PiazzaPainter {
  set: SetPixel;
  rect: FillRect;
  rand: () => number;
  pick: <T>(list: T[]) => T;
  /** Paint over what is there with some transparency (glows, light, fog): alpha 0..255. */
  blend: (x: number, y: number, c: RGB, alpha: number) => void;
}

/** Colours of the pavement word (default: travertine, like a stone inlay). */
export interface InlayStyle {
  light: RGB;
  mid: RGB;
  dark: RGB;
  mortar: RGB;
}

export interface CityArt {
  /** Fills the walkable area (y ≥ FACADE_H) with the city's paving. */
  pavement(p: PiazzaPainter): void;
  /** Draws the backdrop above the sidewalk (y < SKYLINE_BOTTOM). */
  skyline(p: PiazzaPainter): void;
  /** Word inlaid in the pavement below the central monument. */
  inlay: string;
  /** Centres of the cast-iron manhole covers (art px); empty for none. */
  manholes: [x: number, y: number][];
  /** Draws something else in the manholes' places (Washington's gold medallions). */
  manhole?: (set: SetPixel, cx: number, cy: number) => void;
  /** The pavement word in other colours than travertine (the datacenter's glows). */
  inlayStyle?: InlayStyle;
}

/** Shared stone colours. */
export const STONE = {
  cornice: hex('#efe3cf'),
  travertine: hex('#ddd3c0'),
  travertineDark: hex('#bfb39c'),
  curb: hex('#9c917e'),
  mortar: hex('#3d3935'),
};

/** Returns RGBA pixels (PIAZZA_W × PIAZZA_H). Same seed → same picture. */
export function generatePiazza(city: CityArt, seed = 7): Uint8ClampedArray {
  const cv = canvas(PIAZZA_W, PIAZZA_H);
  const rand = rng(seed);
  const p: PiazzaPainter = {
    set: cv.set,
    rect: cv.rect,
    rand,
    pick: (list) => list[Math.floor(rand() * list.length)],
    blend: (x, y, c, alpha) => {
      x = Math.round(x);
      y = Math.round(y);
      if (x < 0 || y < 0 || x >= PIAZZA_W || y >= PIAZZA_H) return;
      const o = (y * PIAZZA_W + x) * 4;
      const t = alpha / 255;
      cv.set(x, y, [0, 1, 2].map((i) => cv.px[o + i] + (c[i] - cv.px[o + i]) * t) as RGB);
    },
  };

  city.pavement(p);

  // Cast-iron manhole covers (ground decoration only)
  for (const [x, y] of city.manholes) (city.manhole ?? drawManhole)(cv.set, x, y);

  drawInlay(cv.set, cv.rect, city.inlay, PIAZZA_W / 2, 213, city.inlayStyle); // clear of the crossing lane below

  // Sidewalk
  cv.rect(0, FACADE_H - 9, PIAZZA_W, 7, STONE.travertine);
  for (let x = 0; x < PIAZZA_W; x += 16) cv.rect(x, FACADE_H - 9, 1, 7, STONE.travertineDark);
  cv.rect(0, FACADE_H - 2, PIAZZA_W, 2, STONE.curb);

  city.skyline(p);
  return cv.px;
}

/**
 * Round cast-iron manhole cover seen in ¾ view (an ellipse): dark rim, a ring of studs,
 * a cross-hatched middle with an inner ring, and a few rust spots.
 */
function drawManhole(set: SetPixel, cx: number, cy: number): void {
  const rx = 13;
  const ry = 8;
  const iron = hex('#55555e');
  const ironLight = hex('#7a7a85');
  const ironDark = hex('#34343b');
  const rust = hex('#7a5a44');
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) {
    for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d > 1.08) continue;
      let c: RGB;
      if (d > 0.92) c = ironDark; // gap between cover and frame
      else if (d > 0.78) c = y < cy ? ironLight : iron; // raised rim, lit from above
      else if (d > 0.68) c = (Math.round(Math.atan2((y - cy) * rx / ry, x - cx) * 3) % 2 === 0) ? ironLight : ironDark; // studs
      else if (d > 0.3 && d < 0.4) c = ironLight; // inner ring
      else c = (x + y) % 3 === 0 || (x - y) % 3 === 0 ? ironDark : iron; // cross-hatch
      if ((x * 7 + y * 13) % 17 === 0 && d < 0.9) c = rust;
      set(x, y, c);
    }
  }
}

/**
 * 5×7 letters for the inlays (SPQR, UÈ FIGA, GODVERDOMME, OH LÀ LÀ, PUTAIN, SCHNAUZE!, HOLY MOLY!, SUDO HATE). A letter with 8 rows has an accent:
 * its first row is set just above the line.
 */
const LETTERS: Record<string, string[]> = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#..##', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  È: ['.##..', '#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  À: ['.##..', '.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  ',': ['.....', '.....', '.....', '.....', '.....', '..##.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};

/**
 * A word (SPQR, UÈ FIGA…) set into the pavement in travertine blocks, inside a travertine frame.
 * (cx, cy) is the centre of the plaque in logical pixels.
 */
function drawInlay(set: SetPixel, rect: FillRect, word: string, cx: number, cy: number, style?: InlayStyle): void {
  const BLOCK = word.length > 12 ? 3 : word.length > 4 ? 4 : 5; // logical px per letter pixel (smaller for long words)
  const GAP = 2; // letter pixels between letters
  const textW = (word.length * 5 + (word.length - 1) * GAP) * BLOCK;
  const textH = 7 * BLOCK;
  const x0 = Math.round(cx - textW / 2);
  const y0 = Math.round(cy - textH / 2);
  const stone = style?.mid ?? STONE.travertine;
  const stoneDark = style?.dark ?? STONE.travertineDark;
  const stoneLight = style?.light ?? STONE.cornice;
  const mortar = style?.mortar ?? STONE.mortar;

  // Frame: a travertine border (cobbles stay visible inside)
  const pad = 8;
  const accent = [...word].some((ch) => LETTERS[ch].length > 7) ? BLOCK + 2 : 0; // room for È's accent
  const fx = x0 - pad;
  const fy = y0 - pad - accent;
  const fw = textW + pad * 2;
  const fh = textH + pad * 2 + accent;
  const border = (x: number, y: number, w: number, h: number, c: RGB) => {
    rect(x - 1, y - 1, w + 2, h + 2, mortar);
    rect(x, y, w, h, c);
  };
  border(fx, fy, fw, 3, stone);
  border(fx, fy + fh - 3, fw, 3, stoneDark);
  border(fx, fy, 3, fh, stone);
  border(fx + fw - 3, fy, 3, fh, stoneDark);
  rect(fx, fy, fw, 3, stone); // re-draw corners over the joints
  rect(fx, fy, 3, fh, stone);

  // Letters: solid travertine with a mortar outline and a lit top edge
  const mask = new Set<string>();
  [...word].forEach((ch, i) => {
    const lx = x0 + i * (5 + GAP) * BLOCK;
    const rows = LETTERS[ch];
    const extra = rows.length - 7; // accent rows, drawn above the line with a small gap
    rows.forEach((row, ri) => {
      const top = ri < extra ? y0 - (extra - ri) * BLOCK - 2 : y0 + (ri - extra) * BLOCK;
      [...row].forEach((px, rx) => {
        if (px !== '#') return;
        for (let y = 0; y < BLOCK; y++)
          for (let x = 0; x < BLOCK; x++) mask.add(`${lx + rx * BLOCK + x},${top + y}`);
      });
    });
  });
  const inLetter = (x: number, y: number) => mask.has(`${x},${y}`);
  for (let y = y0 - 1 - accent; y <= y0 + textH; y++) {
    for (let x = x0 - 1; x <= x0 + textW; x++) {
      if (inLetter(x, y)) {
        const lit = !inLetter(x, y - 1);
        const shaded = !inLetter(x, y + 1) || !inLetter(x + 1, y);
        set(x, y, lit ? stoneLight : shaded ? stoneDark : stone);
      } else if (inLetter(x + 1, y) || inLetter(x - 1, y) || inLetter(x, y + 1) || inLetter(x, y - 1)) {
        set(x, y, mortar);
      }
    }
  }
}
