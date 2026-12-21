/**
 * Lady Bufala's pieces: the campaign posters glued in her hair, the leaflets she spits, and the
 * glowing weak spot in her throat. Pure pixel buffers (no Phaser) so they can be previewed.
 * Sizes are in art pixels (shown at ART_SCALE): they match the old placeholders' hitboxes.
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

const C = {
  outline: hex('#1b1b1f'),
  paper: hex('#f4ecd8'),
  paperShade: hex('#d9ccae'),
  paperDeep: hex('#b8a988'),
  ink: hex('#5a5a66'),
  tape: hex('#e9dfa8'),
  red: hex('#d62839'),
  blue: hex('#2b59c3'),
  gold: hex('#e0a526'),
  lip: hex('#c9184a'),
  white: hex('#ffffff'),
};

interface Canvas {
  px: Uint8ClampedArray;
  w: number;
  h: number;
  set(x: number, y: number, c: RGB, a?: number): void;
  get(x: number, y: number): number;
}

function canvas(w: number, h: number): Canvas {
  const px = new Uint8ClampedArray(w * h * 4);
  return {
    px,
    w,
    h,
    set(x, y, c, a = 255) {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const o = (y * w + x) * 4;
      px[o] = c[0];
      px[o + 1] = c[1];
      px[o + 2] = c[2];
      px[o + 3] = a;
    },
    get(x, y) {
      return x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3];
    },
  };
}

/** Dark outline around every opaque pixel. */
function outline(cv: Canvas): void {
  const edges: [number, number][] = [];
  for (let y = 0; y < cv.h; y++)
    for (let x = 0; x < cv.w; x++)
      if (!cv.get(x, y) && (cv.get(x + 1, y) || cv.get(x - 1, y) || cv.get(x, y + 1) || cv.get(x, y - 1)))
        edges.push([x, y]);
  for (const [x, y] of edges) cv.set(x, y, C.outline);
}

// ---------------- Posters ----------------

export const POSTER_W = 11;
export const POSTER_H = 14;
export const POSTER_VARIANTS = 3;

/**
 * Campaign poster with a torn bottom edge and tape on the top corners.
 * 0: red band + big "!"   1: blue band + her lipstick smile   2: gold band + star and slogan lines
 */
export function generatePoster(variant: number): Uint8ClampedArray {
  const cv = canvas(POSTER_W, POSTER_H);
  const torn = [13, 13, 12, 13, 13, 13, 12, 12, 13, 13, 13]; // last paper row per column
  // Paper (inside a 1px border left for the outline)
  for (let x = 1; x < POSTER_W - 1; x++) {
    for (let y = 1; y <= torn[x] - 1; y++) {
      cv.set(x, y, x === POSTER_W - 2 || y === torn[x] - 1 ? C.paperShade : C.paper);
    }
  }
  const band = [C.red, C.blue, C.gold][variant % 3];
  for (let x = 1; x < POSTER_W - 1; x++) for (let y = 1; y <= 3; y++) cv.set(x, y, band);
  // Unreadable headline in the band
  for (const x of [3, 4, 6, 7]) cv.set(x, 2, C.white);

  if (variant % 3 === 0) {
    // Big exclamation mark
    for (let y = 5; y <= 8; y++) {
      cv.set(4, y, C.red);
      cv.set(5, y, C.red);
    }
    cv.set(4, 10, C.red);
    cv.set(5, 10, C.red);
    cv.set(7, 6, C.ink);
    cv.set(7, 8, C.ink); // small print
  } else if (variant % 3 === 1) {
    // Her lipstick smile: a "trust me" grin
    for (const [x, y] of [[2, 6], [3, 7], [4, 8], [5, 8], [6, 8], [7, 7], [8, 6]]) cv.set(x, y, C.lip);
    for (const [x, y] of [[4, 7], [5, 7], [6, 7]]) cv.set(x, y, C.white);
    for (const x of [2, 3, 4, 6, 7]) cv.set(x, 10, C.ink);
  } else {
    // Star + slogan lines
    const star = ['....#....', '...###...', '#########', '.#######.', '..##.##..', '.##...##.'];
    star.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && cv.set(x + 1, y + 4, C.gold)));
    for (const x of [2, 3, 4, 5, 6, 7, 8]) cv.set(x, 10, C.ink);
  }
  // A wrinkle
  cv.set(8, 5, C.paperShade);
  cv.set(8, 9, C.paperShade);
  outline(cv);
  // Tape over the top corners (on top of the outline)
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [9, 0], [10, 0], [9, 1], [10, 1]]) cv.set(x, y, C.tape, 230);
  return cv.px;
}

// ---------------- Flyers ----------------

export const FLYER_W = 7;
export const FLYER_H = 7;

/** A small leaflet with a dog-eared corner (it spins and flips in flight). */
export function generateFlyer(): Uint8ClampedArray {
  const cv = canvas(FLYER_W, FLYER_H);
  for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) cv.set(x, y, C.paper);
  for (let x = 1; x < 6; x++) cv.set(x, 1, C.red);
  cv.set(2, 3, C.ink);
  cv.set(3, 3, C.ink);
  cv.set(4, 3, C.ink);
  cv.set(2, 4, C.ink);
  cv.set(3, 4, C.ink);
  cv.set(5, 5, C.paperDeep); // folded corner
  cv.set(4, 5, C.paperShade);
  cv.set(5, 4, C.paperShade);
  outline(cv);
  return cv.px;
}

// ---------------- Weak spot ----------------

export const CORE_SIZE = 14;

/** Pulsing glow in her throat: hot white centre, gold and orange rings, short rays, soft halo. */
export function generateCore(): Uint8ClampedArray {
  const cv = canvas(CORE_SIZE, CORE_SIZE);
  const c = (CORE_SIZE - 1) / 2;
  const rings: [number, RGB, number][] = [
    [6.6, hex('#ff006e'), 110], // soft halo
    [5.2, hex('#ff5d3a'), 230],
    [4.0, hex('#ff9f1c'), 255],
    [2.8, hex('#ffd166'), 255],
    [1.6, hex('#fffbe0'), 255],
  ];
  for (const [r, col, a] of rings) {
    for (let y = 0; y < CORE_SIZE; y++)
      for (let x = 0; x < CORE_SIZE; x++) if ((x - c) ** 2 + (y - c) ** 2 <= r * r) cv.set(x, y, col, a);
  }
  // Rays: 4 straight + 4 diagonal sparks poking out of the halo
  const ray = hex('#ffd166');
  for (const [x, y] of [[6, 0], [7, 0], [6, 13], [7, 13], [0, 6], [0, 7], [13, 6], [13, 7], [1, 1], [12, 1], [1, 12], [12, 12]])
    cv.set(x, y, ray, 220);
  // Sparkle highlight
  cv.set(5, 5, C.white);
  return cv.px;
}
