/**
 * Small pixel-drawing toolkit shared by all the procedural art.
 * Everything works on plain RGBA buffers (no Phaser, no DOM), so the art can also be rendered
 * to PNG by the preview tool in Node (tools/preview-art.mts).
 */

export type RGB = [number, number, number];
export type SetPixel = (x: number, y: number, c: RGB) => void;
export type FillRect = (x: number, y: number, w: number, h: number, c: RGB) => void;

/** '#rrggbb' → [r, g, b]. */
export const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Blend from a to b (t = 0..1). */
export const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
/** Darker (f < 1) or lighter (f > 1). */
export const shade = ([r, g, b]: RGB, f: number): RGB => [r * f, g * f, b * f];

/** The dark outline colour used around every sprite. */
export const OUTLINE = hex('#1b1b1f');

/** Small deterministic random generator: the same seed always draws the same picture. */
export function rng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A w × h RGBA buffer with drawing helpers. Coordinates are rounded; off-canvas pixels are ignored. */
export interface Canvas {
  readonly px: Uint8ClampedArray;
  readonly w: number;
  readonly h: number;
  set(x: number, y: number, c: RGB, alpha?: number): void;
  /** Alpha at (x, y); 0 outside the canvas. */
  get(x: number, y: number): number;
  rect: FillRect;
  /** Filled ellipse; `c` can be a function to colour each pixel (return null to skip it). */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB | ((x: number, y: number) => RGB | null)): void;
  /** Outline every transparent pixel that touches an opaque one. */
  outline(color?: RGB): void;
}

export function canvas(w: number, h: number): Canvas {
  const px = new Uint8ClampedArray(w * h * 4);
  const set = (x: number, y: number, c: RGB, alpha = 255) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const o = (y * w + x) * 4;
    px[o] = c[0];
    px[o + 1] = c[1];
    px[o + 2] = c[2];
    px[o + 3] = alpha;
  };
  return {
    px,
    w,
    h,
    set,
    get: (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(y * w + x) * 4 + 3]),
    rect(x, y, rw, rh, c) {
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, c);
    },
    ellipse(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
          if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) {
            const col = typeof c === 'function' ? c(x, y) : c;
            if (col) set(x, y, col);
          }
    },
    outline(color = OUTLINE) {
      outlineBuffer(px, w, h, color);
    },
  };
}

/** Outline every transparent pixel of a raw RGBA buffer that touches an opaque one. */
export function outlineBuffer(px: Uint8ClampedArray, w: number, h: number, color: RGB = OUTLINE): void {
  const opaque = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 0;
  const edges: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!opaque(x, y) && (opaque(x + 1, y) || opaque(x - 1, y) || opaque(x, y + 1) || opaque(x, y - 1)))
        edges.push((y * w + x) * 4);
  for (const o of edges) {
    px[o] = color[0];
    px[o + 1] = color[1];
    px[o + 2] = color[2];
    px[o + 3] = 255;
  }
}

/** Text grid (one character per pixel, '.' = transparent) → RGBA buffer. */
export function gridToBuffer(rows: string[], palette: Record<string, string>): Uint8ClampedArray {
  const W = rows[0].length;
  const out = new Uint8ClampedArray(W * rows.length * 4);
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const [r, g, b] = hex(palette[ch]);
      const o = (y * W + x) * 4;
      out[o] = r;
      out[o + 1] = g;
      out[o + 2] = b;
      out[o + 3] = 255;
    }),
  );
  return out;
}

/** Swap grid characters (e.g. to recolour a scooter). */
export const recolorGrid = (rows: string[], map: Record<string, string>): string[] =>
  rows.map((r) => [...r].map((ch) => map[ch] ?? ch).join(''));

/** Desaturated, slightly darker copy: how a city looks while the racists control it. */
export function toGrey(src: Uint8ClampedArray, amount = 1): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  for (let i = 0; i < src.length; i += 4) {
    const l = 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
    const grey = l * 0.85 + 10; // a bit darker & flatter: gloomier
    for (let c = 0; c < 3; c++) out[i + c] = src[i + c] + (grey - src[i + c]) * amount;
    out[i + 3] = src[i + 3];
  }
  return out;
}
