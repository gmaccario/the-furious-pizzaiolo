import { canvas, hex, type RGB } from '../pixels.ts';

/** Expressions every final boss has. */
export const BOSS_MOODS = ['idle', 'shout', 'hurt'] as const;
export type BossMood = (typeof BOSS_MOODS)[number];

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
  cv.set(5, 5, hex('#ffffff'));
  return cv.px;
}
