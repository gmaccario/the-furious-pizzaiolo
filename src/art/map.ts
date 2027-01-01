import { canvas, hex, mix, rng } from './pixels.ts';
import type { LevelId } from '../levels/types.ts';

/**
 * The title screen's map (old-paper style, no borders): Europe, and on its western side, past a
 * break in the ocean, a panel with the east coast of the United States (for Washington). The sea,
 * the land, a few mountains, a frame. The cities and Luigi's route are drawn on top by the
 * MenuScene with mapPoint(), so they follow the levels.
 */

/** Width of the US panel on the left (art px); Europe fills the rest. */
const US_W = 56;
const EUROPE_W = 210;
export const MAP_W = US_W + EUROPE_W;
export const MAP_H = 170;

// Europe
const LON0 = -11;
const LAT0 = 56.5;
const K = EUROPE_W / 32; // px per degree of longitude
const KY = K * 1.3; // px per degree of latitude (roughly right for these latitudes)
// The US east coast, at a smaller scale: from Maine down to Florida
const US_LON0 = -83;
const US_LAT0 = 50;
const US_K = US_W / 12;
const US_KY = US_K * 1.25;
/** West of this longitude, a place is in the US panel. */
const US_LON_MAX = -40;

/** Longitude / latitude → map pixel (the Americas go in the US panel). */
export function mapPoint(lon: number, lat: number): { x: number; y: number } {
  if (lon < US_LON_MAX) return { x: (lon - US_LON0) * US_K, y: (US_LAT0 - lat) * US_KY };
  return { x: US_W + (lon - LON0) * K, y: (LAT0 - lat) * KY };
}

/** Map pixel → longitude / latitude (the centre of the pixel), in whichever panel it is. */
function lonLatAt(x: number, y: number): [number, number] {
  if (x < US_W) return [US_LON0 + (x + 0.5) / US_K, US_LAT0 - (y + 0.5) / US_KY];
  return [LON0 + (x - US_W + 0.5) / K, LAT0 - (y + 0.5) / KY];
}

/** Where Luigi comes from, and the cities of the game. */
export const MAP_PLACES: Record<LevelId | 'home', [number, number]> = {
  home: [16.3, 39.1], // a village in Calabria
  rome: [12.5, 41.9],
  milan: [9.19, 45.46],
  amsterdam: [4.9, 52.37],
  paris: [2.35, 48.86],
  berlin: [13.4, 52.52],
  washington: [-77.04, 38.9], // across the ocean, in the US panel
  // A secret: the North Pole is far off the top of the map, so its pin sits on the map's top
  // edge, due north (above Denmark)
  datacenter: [10, 55.8],
};

type Poly = [number, number][];

/** Rough coastlines, [lon, lat]. */
const LAND: Poly[] = [
  // Mainland: Iberia, France, the Low Countries, Germany, the Alps, the Balkans (cut by the edges)
  [
    [-9, 37], [-6, 36.2], [-2, 36.7], [0, 38.7], [0.2, 40.5], [3.2, 42], [3, 43.3], [4.5, 43.4], [6, 43.1],
    [7.5, 43.8], [8.8, 44.4], [10, 44.2], [12.3, 45.3], [13.7, 45.6], [14.5, 45.2], [15, 44], [17, 43],
    [19, 41.8], [19.5, 40], [21, 39.5], [21, 57], [12.7, 57], [12.6, 55.6], [11, 54.1], [10, 54.5],
    [10.5, 57], [8.1, 57], [8.1, 55.5], [8.6, 54], [7, 53.5], [6, 53.4], [4.8, 53], [4.4, 52.2],
    [3.5, 51.4], [2.5, 51.1], [1.6, 50.9], [1.6, 50.1], [0.2, 49.6], [-1.3, 49.6], [-1.6, 48.6],
    [-4.7, 48.4], [-2.2, 47.2], [-1.2, 46], [-1.5, 43.4], [-4, 43.4], [-8, 43.7], [-9.3, 43],
    [-8.8, 42], [-8.8, 40], [-9.5, 38.8], [-8.8, 38],
  ],
  // Italy, the boot
  [
    [7, 44], [8.8, 44.4], [10.2, 43.9], [10.5, 43], [11.1, 42.4], [12.4, 41.7], [13.5, 41.2],
    [14.3, 40.8], [15, 40.2], [15.6, 40], [15.8, 39], [16.1, 38.1], [15.65, 37.95], [16.6, 38.4],
    [17.1, 39], [17.2, 39.4], [16.5, 39.7], [16.9, 40.4], [17.8, 40.3], [18.5, 40.1], [18.4, 40.6],
    [17, 41.1], [16, 41.5], [16.2, 41.9], [14.5, 42.2], [13.6, 43.5], [12.4, 44.2], [12.3, 45.3],
    [13.7, 45.6], [13.7, 46.6], [7, 46.3],
  ],
  // Sicily, Sardinia, Corsica
  [[12.4, 37.8], [13.3, 38.2], [15.6, 38.3], [15.1, 37.4], [15.2, 36.7], [14.3, 37], [12.6, 37.6]],
  [[8.4, 41.1], [9.5, 41.2], [9.8, 40.5], [9.6, 39.1], [8.5, 38.9], [8.4, 40]],
  [[9.4, 43], [9.6, 42.6], [9.4, 41.4], [8.6, 41.9]],
  // Great Britain, Ireland
  [
    [-5.7, 50], [1.4, 51.2], [1.7, 52.7], [0.3, 53.5], [-0.2, 54.5], [-1.6, 55.6], [-2.2, 57],
    [-5.5, 57], [-4.8, 54.8], [-3, 54], [-3, 53.4], [-4.6, 53.3], [-4.2, 52.2], [-5.3, 51.8], [-3.2, 51.4],
  ],
  [[-6, 52.2], [-6, 53.9], [-5.6, 54.6], [-6, 55.3], [-8, 55.2], [-8.6, 54.2], [-10, 53.5], [-10, 51.6], [-8, 51.6]],
  // The east coast of the United States (and a bit of Canada at the top), for the US panel
  [
    [-84, 51], [-66, 51], [-67, 45], [-70.2, 43.6], [-70.6, 42.6], [-70, 41.7], [-71.5, 41.4],
    [-73.7, 40.6], [-74, 40.5], [-74, 39.6], [-74.9, 38.9], [-75.5, 38.5], [-75.1, 38.3],
    [-75.9, 37.2], [-76.3, 38.4], [-76.5, 39.2], [-76.1, 37], [-75.7, 35.9], [-75.5, 35.2],
    [-76.5, 34.7], [-77.9, 33.9], [-79.2, 33.2], [-80.9, 32], [-81.4, 30.7], [-81.2, 29.5],
    [-80.6, 28.4], [-80.1, 26.7], [-80.4, 25.2], [-81.1, 25.1], [-81.8, 26.1], [-82.7, 27.5],
    [-83, 29], [-84, 30],
  ],
  // North Africa, at the bottom edge
  [[-11, 34], [-6, 35.9], [-2, 35.1], [3, 36.8], [9.8, 37.3], [11.1, 37], [11, 34]],
];

/** Mountains: [lon, lat, size]. */
const MOUNTAINS: [number, number, number][] = [
  [7, 45.9, 3], [8.6, 46.4, 3], [10.3, 46.5, 3], [12, 46.6, 2], [13.3, 46.4, 2], // the Alps
  [11.5, 43.6, 2], [13.3, 42.3, 2], [15.6, 40.8, 2], [16.2, 39.3, 2], // the Apennines, the Sila
  [0.5, 42.7, 2], [-0.8, 42.8, 2], // the Pyrenees
  [-3.5, 40.6, 1], [-4.5, 37.3, 1], // Spain
  [3, 45, 1], // Massif Central
  [-79.5, 38.2, 2], [-81, 36.5, 2], [-77.5, 40.5, 1], // the Appalachians
];

function inside(poly: Poly, lon: number, lat: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const C = {
  sea: hex('#5b8fa8'),
  seaDark: hex('#4a7b94'),
  shore: hex('#8fbccc'),
  land: hex('#ead9a8'),
  landDark: hex('#d9c38a'),
  coast: hex('#a8844f'),
  mountain: hex('#9b7a4c'),
  snow: hex('#fbf7ea'),
  frame: hex('#6b4423'),
  frameLight: hex('#a0703f'),
};

export function generateMap(): Uint8ClampedArray {
  const cv = canvas(MAP_W, MAP_H);
  const r = rng(7);
  const land: boolean[] = [];
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      const [lon, lat] = lonLatAt(x, y);
      land[y * MAP_W + x] = LAND.some((p) => inside(p, lon, lat));
    }
  const isLand = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && land[y * MAP_W + x];
  const nearLand = (x: number, y: number, d: number) => {
    for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (isLand(x + dx, y + dy)) return true;
    return false;
  };

  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      if (isLand(x, y)) {
        const coast = !isLand(x + 1, y) || !isLand(x - 1, y) || !isLand(x, y + 1) || !isLand(x, y - 1);
        cv.set(x, y, coast ? C.coast : r() < 0.12 ? C.landDark : C.land);
      } else if (nearLand(x, y, 1)) cv.set(x, y, C.shore);
      else {
        const wave = (x + y * 3) % 11 === 0 && y % 4 === 0;
        cv.set(x, y, wave ? C.shore : r() < 0.1 ? C.seaDark : C.sea);
      }
    }

  for (const [lon, lat, size] of MOUNTAINS) {
    const { x, y } = mapPoint(lon, lat);
    for (let k = 0; k <= size; k++) {
      const yy = Math.round(y) - size + k;
      for (let dx = -k; dx <= k; dx++) cv.set(Math.round(x) + dx, yy, k === 0 && size > 1 ? C.snow : C.mountain);
    }
  }

  // The break between the US panel and Europe: a wooden bar with wavy "ocean" ticks either side
  for (let y = 0; y < MAP_H; y++) {
    cv.set(US_W - 1, y, C.frame);
    cv.set(US_W, y, C.frameLight);
    cv.set(US_W + 1, y, C.frame);
    if (y % 6 === 0) {
      cv.set(US_W - 3, y, C.shore);
      cv.set(US_W + 3, y + 3, C.shore);
    }
  }

  // Old paper vignette and a wooden frame
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      const e = Math.min(x, y, MAP_W - 1 - x, MAP_H - 1 - y);
      if (e < 3) cv.set(x, y, e === 1 ? C.frameLight : C.frame);
      else if (e < 7) {
        const i = (y * MAP_W + x) * 4;
        const c = mix([cv.px[i], cv.px[i + 1], cv.px[i + 2]], C.frame, (7 - e) * 0.06);
        cv.set(x, y, c);
      }
    }
  return cv.px;
}
