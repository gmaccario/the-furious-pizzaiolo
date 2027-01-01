import { canvas, hex, mix, rng, shade, type RGB } from './pixels.ts';

/**
 * Backdrops for the story snapshots Luigi sends home (see StoryScene): the Calabrian coast he
 * leaves, the pizzeria in Rome, an election poster board. The game's own sprites and city art
 * are placed on top of them in the snapshot.
 */

export const SNAP_W = 300;
export const SNAP_H = 150;

/** Vertical colour ramp. */
function sky(set: (x: number, y: number, c: RGB) => void, top: RGB, bottom: RGB, h: number): void {
  for (let y = 0; y < h; y++) for (let x = 0; x < SNAP_W; x++) set(x, y, mix(top, bottom, y / h));
}

/** The Calabrian coast: sun, mountains, the sea, a white village, a lemon tree, a little train. */
export function generateCalabria(): Uint8ClampedArray {
  const cv = canvas(SNAP_W, SNAP_H);
  const { rect, set, ellipse } = cv;
  const rand = rng(11);
  sky(set, hex('#6fb7e8'), hex('#d8eef7'), 64);
  ellipse(250, 20, 11, 11, hex('#ffe27a')); // sun
  ellipse(250, 20, 8, 8, hex('#fff4c2'));
  // Mountains (Aspromonte) behind the sea
  for (let x = 0; x < SNAP_W; x++) {
    const top = 46 + Math.round(Math.sin(x / 23) * 6 + Math.sin(x / 9) * 2);
    for (let y = top; y < 66; y++) set(x, y, y < top + 2 ? hex('#8ea8b8') : hex('#7690a3'));
  }
  // The sea, with sparkles
  rect(0, 64, SNAP_W, 34, hex('#1f6fa8'));
  rect(0, 64, SNAP_W, 3, hex('#4b95c6'));
  for (let i = 0; i < 40; i++) rect(Math.floor(rand() * SNAP_W), 67 + Math.floor(rand() * 28), 3, 1, hex('#9fd3f0'));
  // The shore: sand, then olive-green land
  rect(0, 96, SNAP_W, 6, hex('#e9d6a4'));
  for (let y = 102; y < SNAP_H; y++) rect(0, y, SNAP_W, 1, mix(hex('#8aa04a'), hex('#6c8636'), (y - 102) / 48));
  // White village on the hill (left)
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 9 + (i % 2) * 3;
    const y = 86 + (i % 3) * 5;
    rect(x, y, 8, 7, hex('#f5f1e6'));
    rect(x, y - 2, 8, 2, hex('#c8643c')); // roof
    rect(x + 3, y + 3, 2, 2, hex('#4a5560')); // window
  }
  // The railway along the coast, and a little red-and-white regional train
  rect(0, 117, SNAP_W, 1, hex('#5b5048'));
  rect(0, 119, SNAP_W, 1, hex('#5b5048'));
  for (let x = 0; x < SNAP_W; x += 4) rect(x, 118, 2, 1, hex('#8a7a66'));
  const tx = 190;
  rect(tx, 104, 76, 12, hex('#d62828'));
  rect(tx, 104, 76, 2, hex('#f25c5c'));
  rect(tx, 111, 76, 2, hex('#f5f1e6'));
  for (let x = tx + 4; x < tx + 72; x += 9) rect(x, 106, 6, 4, hex('#3d4650'));
  rect(tx + 74, 105, 3, 9, hex('#a01818')); // nose
  for (const wx of [tx + 8, tx + 22, tx + 52, tx + 66]) rect(wx, 116, 3, 2, hex('#2b2c31'));
  // Lemon tree (right foreground)
  rect(150, 112, 3, 22, hex('#6b4a2e'));
  ellipse(151, 106, 14, 10, (x, y) => ((x * 5 + y * 3) % 7 === 0 ? hex('#4f8a3a') : hex('#2f6b2e')));
  for (const [lx, ly] of [[143, 104], [151, 99], [158, 107], [147, 111], [156, 101]]) {
    set(lx, ly, hex('#ffe03a'));
    set(lx + 1, ly, hex('#ffe03a'));
  }
  cv.outline();
  return cv.px;
}

/** A Roman pizzeria at dusk: striped awning, glowing wood-fired oven behind the window, sign board. */
export function generatePizzeria(): Uint8ClampedArray {
  const cv = canvas(SNAP_W, SNAP_H);
  const { rect, set, ellipse } = cv;
  const rand = rng(5);
  // Ochre plaster wall with worn patches
  rect(0, 0, SNAP_W, SNAP_H, hex('#d99a55'));
  for (let i = 0; i < 60; i++) rect(Math.floor(rand() * SNAP_W), Math.floor(rand() * 120), 4, 2, hex('#c98846'));
  // Sign board (the name is written on it in the snapshot)
  rect(70, 8, 160, 20, hex('#1e4d2b'));
  rect(70, 8, 160, 1, hex('#3d7a4f'));
  rect(70, 27, 160, 1, hex('#12301b'));
  // Awning: green-white-red stripes with a scalloped edge
  const stripes = ['#2a9d8f', '#f6f3ea', '#d62828'].map(hex);
  for (let x = 40; x < 260; x++) {
    const c = stripes[Math.floor((x - 40) / 8) % 3];
    rect(x, 34, 1, 12, shade(c, 0.92));
    rect(x, 34, 1, 3, c);
    if ((x - 40) % 8 < 6) set(x, 46, c); // scallops
  }
  // Shop window: warm interior with the oven
  rect(52, 50, 140, 68, hex('#3b2416'));
  rect(56, 54, 132, 60, hex('#f2a541'));
  for (let y = 54; y < 114; y++) rect(56, y, 132, 1, mix(hex('#ffcf7a'), hex('#e07a2a'), (y - 54) / 60));
  ellipse(122, 96, 30, 20, (_x, y) => (y < 90 ? hex('#c9b39a') : hex('#a8917a'))); // oven dome
  ellipse(122, 104, 12, 8, hex('#2a1a12')); // mouth
  ellipse(122, 106, 9, 5, (x) => ((x % 3) ? hex('#ff6b1a') : hex('#ffd23f'))); // fire
  rect(56, 112, 132, 2, hex('#6b4a2e')); // counter
  for (const [px, py] of [[70, 106], [92, 104], [160, 105]]) ellipse(px, py, 7, 3, hex('#f4d35e')); // pizzas on the counter
  rect(122, 54, 2, 60, hex('#3b2416')); // window bar
  // Door
  rect(206, 50, 34, 82, hex('#5a3a22'));
  rect(210, 56, 26, 30, hex('#f2a541'));
  set(234, 96, hex('#ffd166'));
  // Pavement: sampietrini
  for (let y = 132; y < SNAP_H; y += 5)
    for (let x = (y / 5) % 2 ? 0 : 3; x < SNAP_W; x += 6) rect(x, y, 5, 4, (x + y) % 3 ? hex('#6e655b') : hex('#7d7368'));
  // Potted basil by the door
  rect(248, 120, 12, 12, hex('#c8643c'));
  ellipse(254, 116, 8, 6, hex('#3f7d3a'));
  cv.outline();
  return cv.px;
}

/**
 * Election time: the green metal poster boards you find on every Italian street before a vote
 * (the posters themselves are added in the snapshot), on a grey wall.
 */
export function generatePosterBoard(): Uint8ClampedArray {
  const cv = canvas(SNAP_W, SNAP_H);
  const { rect } = cv;
  const rand = rng(3);
  rect(0, 0, SNAP_W, SNAP_H, hex('#a9a39a'));
  for (let i = 0; i < 80; i++) rect(Math.floor(rand() * SNAP_W), Math.floor(rand() * 120), 5, 2, hex('#9a948b'));
  // Pavement
  rect(0, 126, SNAP_W, 24, hex('#6e655b'));
  rect(0, 126, SNAP_W, 2, hex('#8a8076'));
  // Two green boards on legs, three numbered frames each
  const green = hex('#2f6b3f');
  for (const bx of [30, 160]) {
    rect(bx, 14, 110, 92, green);
    rect(bx, 14, 110, 2, hex('#4f9a5f'));
    for (let k = 0; k < 3; k++) {
      const fx = bx + 4 + k * 35;
      rect(fx, 22, 32, 80, hex('#e9e2d2')); // frame (the poster goes on it)
      rect(fx, 22, 32, 1, hex('#ffffff'));
      rect(fx + 12, 16, 8, 5, hex('#f4efe2')); // number plate
    }
    for (const lx of [bx + 8, bx + 98]) rect(lx, 106, 4, 22, green); // legs
  }
  cv.outline();
  return cv.px;
}

/** Where the screen is on the monitor room's photo (art px): the ending's last words glow there. */
export const MONITOR_SCREEN = { x: 104, y: 28, w: 92, h: 60 };

/**
 * The ending's last shot: a dark room somewhere, a few server lights far off, an old monitor on a
 * desk, its screen black but for a faint green glow at the edges (StoryScene writes on it).
 */
export function generateMonitorRoom(): Uint8ClampedArray {
  const cv = canvas(SNAP_W, SNAP_H);
  const { rect, set } = cv;
  const rand = rng(23);
  for (let y = 0; y < SNAP_H; y++) rect(0, y, SNAP_W, 1, mix(hex('#04060c'), hex('#0c1120'), y / SNAP_H));
  // Racks far off in the dark, a few LEDs still on
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * SNAP_W);
    const y = 10 + Math.floor(rand() * 90);
    if (x > 90 && x < 210 && y < 100) continue;
    set(x, y, [hex('#1e6b3c'), hex('#1a4f6b'), hex('#6b1e2a')][i % 3]);
  }
  // The desk
  rect(0, 112, SNAP_W, 38, hex('#1a1410'));
  rect(0, 112, SNAP_W, 2, hex('#3a2c20'));
  // The monitor: a deep old casing, its stand, the screen
  const { x: sx, y: sy, w: sw, h: sh } = MONITOR_SCREEN;
  rect(sx - 10, sy - 9, sw + 20, sh + 20, hex('#262a33'));
  rect(sx - 10, sy - 9, sw + 20, 2, hex('#3b414e'));
  rect(sx - 10, sy - 9, 2, sh + 20, hex('#3b414e'));
  rect(sx - 6, sy - 5, sw + 12, sh + 10, hex('#15181f'));
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < sw; x++) {
      const edge = Math.min(x, y, sw - 1 - x, sh - 1 - y);
      set(sx + x, sy + y, mix(hex('#0b2a17'), hex('#020503'), Math.min(1, edge / 10)));
    }
  rect(sx + sw / 2 - 12, sy + sh + 11, 24, 6, hex('#262a33')); // the stand
  rect(sx + sw / 2 - 20, sy + sh + 17, 40, 3, hex('#1f232b'));
  set(sx + sw + 4, sy + sh + 6, hex('#3dff7a')); // its power light, on
  // The keyboard in front
  rect(96, 124, 108, 12, hex('#2a2e37'));
  for (let r = 0; r < 3; r++) for (let k = 0; k < 17; k++) rect(99 + k * 6, 126 + r * 3, 5, 2, hex('#3a3f4a'));
  return cv.px;
}

export const PIN_W = 11;
export const PIN_H = 14;

/** A map pin, green with a white tick: a place set free (the ending's map). */
export function generateFreePin(): Uint8ClampedArray {
  const cv = canvas(PIN_W, PIN_H);
  cv.ellipse(5, 5, 4, 4, hex('#2d6a4f'));
  for (let y = 9; y < 12; y++) for (let x = 5 - (11 - y); x <= 5 + (11 - y); x++) cv.set(x, y, hex('#2d6a4f'));
  for (const [x, y] of [[3, 5], [4, 6], [5, 5], [6, 4], [7, 3]]) cv.set(x, y, hex('#ffffff'));
  cv.outline(hex('#ffffff'));
  return cv.px;
}
