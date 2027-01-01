import { canvas, hex, mix, outlineBuffer, rng, type Canvas, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * The datacenter's boss: The Algorithm (IT: L'Algoritmo). MOCKUP, look pending approval.
 *
 * A giant geometric eye floating at the centre of a glowing neural network: a gunmetal hexagon
 * with a cyan-lit rim and circuit traces, an almond eye whose iris is a dial of data rings around
 * a square camera-aperture pupil. Around it, the network's nodes and links pulse with signals;
 * under it, a bundle of unplugged cables sways like a tail.
 *
 * - idle: the iris scans left and right, the network pulses cyan.
 * - shout: the network turns red, the iris locks on (red dial, narrow pupil).
 * - hurt: glitched (rows torn sideways, the pupil an X, links flickering out).
 * - 'rebooting': the eye goes dark, a loading ring turns around the white-hot core (the weak spot).
 *
 * Armour: firewall shards (burning bricks) orbiting the eye. Volleys: strings of binary code.
 */

export const ALGO_W = 96;
export const ALGO_H = 86;

const CX = 48;
const CY = 36;

/** The eye's centre: where the core (the weak spot) shows while it reboots, and where its code is fired from. */
export const ALGO_EYE = { x: CX, y: CY };

/** Watching (the eye open) or rebooting (the core exposed). */
export type AlgoState = 'watching' | 'rebooting';

const A = {
  shell: hex('#1f2744'),
  shellLight: hex('#34406c'),
  shellDark: hex('#141a30'),
  rim: hex('#5fd8ff'),
  rimDark: hex('#2a6f99'),
  trace: hex('#1f6a8a'),
  traceLit: hex('#3ef0ff'),

  socket: hex('#070b16'),
  sclera: hex('#e6fbff'),
  scleraEdge: hex('#8fd3e8'),

  cyan: hex('#3ef0ff'),
  cyanSoft: hex('#1aa6c4'),
  cyanDeep: hex('#0c5470'),
  magenta: hex('#ff3fa4'),
  red: hex('#ff2d55'),
  redDeep: hex('#7a0f2a'),
  pupil: hex('#05060a'),
  white: hex('#ffffff'),

  link: hex('#2ad4f0'),
  linkDim: hex('#15607a'),
  linkOff: hex('#2b3350'),
  node: hex('#b8fbff'),
  nodeRing: hex('#1b87a8'),

  cable: hex('#161b2e'),
  cableLight: hex('#2f3a60'),
  plug: hex('#8c93a8'),
  plugDark: hex('#555c70'),

  core: hex('#fffbe0'),
  coreGlow: hex('#ffd166'),
};

// ---------- Small helpers ----------

/** Paint with alpha over what is already there. */
function blend(cv: Canvas, x: number, y: number, c: RGB, a: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= cv.w || y >= cv.h) return;
  const o = (y * cv.w + x) * 4;
  const old = cv.px[o + 3] / 255;
  const na = a / 255;
  const out = na + old * (1 - na);
  if (out <= 0) return;
  const prev: RGB = [cv.px[o], cv.px[o + 1], cv.px[o + 2]];
  const col = mix(prev, c, old > 0 ? na / out : 1);
  cv.set(x, y, col, Math.round(out * 255));
}

function segment(cv: Canvas, x0: number, y0: number, x1: number, y1: number, c: RGB, a = 255): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) blend(cv, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, a);
}

/** Inside the hexagon (pointy to the left and right). */
function inHex(x: number, y: number, rx = 26, ry = 22): boolean {
  const dx = Math.abs(x - CX);
  const dy = Math.abs(y - CY);
  return dy <= ry && dx <= rx - (dy / ry) * (rx / 2);
}

/** Inside the almond of the eye. */
function inAlmond(x: number, y: number, rx = 19, ry = 12): boolean {
  const nx = (x - CX) / rx;
  if (Math.abs(nx) > 1) return false;
  return Math.abs(y - CY) <= ry * (1 - nx * nx);
}

// ---------- The neural network behind it ----------

const NODES: [number, number][] = [
  [6, 10], [3, 34], [8, 58], // left layer
  [90, 10], [93, 34], [88, 58], // right layer
  [30, 3], [66, 3], // over it
  [16, 76], [80, 76], // under it
];
/** Links: node → node, or node → a point on the hexagon's rim. */
const HEX_PORTS: [number, number][] = [
  [CX - 26, CY], [CX + 26, CY], [CX - 13, CY - 22], [CX + 13, CY - 22], [CX - 13, CY + 22], [CX + 13, CY + 22],
  [CX - 20, CY - 11], [CX + 20, CY - 11], [CX - 20, CY + 11], [CX + 20, CY + 11],
];
const LINKS: [[number, number], [number, number]][] = [
  [NODES[0], HEX_PORTS[6]], [NODES[1], HEX_PORTS[0]], [NODES[2], HEX_PORTS[8]],
  [NODES[0], HEX_PORTS[0]], [NODES[2], HEX_PORTS[0]], [NODES[1], HEX_PORTS[6]],
  [NODES[3], HEX_PORTS[7]], [NODES[4], HEX_PORTS[1]], [NODES[5], HEX_PORTS[9]],
  [NODES[3], HEX_PORTS[1]], [NODES[5], HEX_PORTS[1]], [NODES[4], HEX_PORTS[7]],
  [NODES[6], HEX_PORTS[2]], [NODES[7], HEX_PORTS[3]], [NODES[6], HEX_PORTS[3]], [NODES[7], HEX_PORTS[2]],
  [NODES[0], NODES[6]], [NODES[3], NODES[7]], [NODES[0], NODES[1]], [NODES[1], NODES[2]],
  [NODES[3], NODES[4]], [NODES[4], NODES[5]],
  [NODES[8], HEX_PORTS[4]], [NODES[9], HEX_PORTS[5]], [NODES[2], NODES[8]], [NODES[5], NODES[9]],
];

function drawNetwork(cv: Canvas, mood: BossMood, frame: number, state: AlgoState): void {
  const r = rng(11 + frame);
  const off = state === 'rebooting';
  LINKS.forEach(([[x0, y0], [x1, y1]], i) => {
    if (mood === 'hurt' && r() < 0.35) return; // links flicker out
    const lit = (i + frame) % 2 === 0;
    const c = off ? A.linkOff : mood === 'shout' ? (lit ? A.red : A.redDeep) : lit ? A.link : A.linkDim;
    segment(cv, x0, y0, x1, y1, c, off ? 160 : lit ? 230 : 170);
    // A signal travelling along the lit links, towards the eye
    if (!off && lit) {
      const t = frame ? 0.65 : 0.3;
      const sx = x0 + (x1 - x0) * t;
      const sy = y0 + (y1 - y0) * t;
      const sc = mood === 'shout' ? A.magenta : A.white;
      blend(cv, sx, sy, sc, 255);
      blend(cv, sx + 1, sy, sc, 150);
      blend(cv, sx, sy + 1, sc, 150);
    }
  });
  for (const [nx, ny] of NODES) {
    const ring = off ? A.linkOff : mood === 'shout' ? A.redDeep : A.nodeRing;
    const core = off ? A.shellLight : mood === 'shout' ? A.red : A.node;
    for (let y = -3; y <= 3; y++)
      for (let x = -3; x <= 3; x++) {
        const d = Math.hypot(x, y);
        if (d <= 3.4) blend(cv, nx + x, ny + y, A.shellDark, 255);
        if (d <= 2.6) blend(cv, nx + x, ny + y, ring, 255);
        if (d <= 1.5) blend(cv, nx + x, ny + y, core, 255);
      }
    if (!off) blend(cv, nx - 1, ny - 1, A.white, 220);
  }
}

// ---------- The body: hexagon, eye, cables ----------

function drawCables(cv: Canvas, frame: number): void {
  const roots = [CX - 10, CX - 3, CX + 4, CX + 11];
  roots.forEach((rx, i) => {
    const len = 22 + ((i * 7) % 9);
    const top = CY + 20;
    for (let k = 0; k < len; k++) {
      const y = top + k;
      const sway = Math.sin(k / 6 + frame * Math.PI + i) * (k / len) * 3;
      const x = rx + sway;
      cv.set(x, y, A.cable);
      cv.set(x + 1, y, A.cable);
      cv.set(x - 1, y, A.cableLight);
    }
    // The plug at the end, its pins glinting
    const ex = rx + Math.sin(len / 6 + frame * Math.PI + i) * 3;
    const ey = top + len;
    cv.rect(ex - 2, ey, 5, 3, A.plug);
    cv.rect(ex - 2, ey + 2, 5, 1, A.plugDark);
    cv.set(ex - 1, ey + 3, A.rim);
    cv.set(ex + 1, ey + 3, A.rim);
  });
}

function drawShell(cv: Canvas, mood: BossMood, state: AlgoState): void {
  const off = state === 'rebooting';
  for (let y = CY - 23; y <= CY + 23; y++)
    for (let x = CX - 27; x <= CX + 27; x++) {
      if (!inHex(x, y)) continue;
      const edge = !inHex(x, y, 24, 20);
      const light = -(x - CX) * 0.5 - (y - CY) * 0.8;
      let c: RGB = light > 6 ? A.shellLight : light < -8 ? A.shellDark : A.shell;
      if (edge) c = off ? A.rimDark : mood === 'shout' ? (light > 0 ? A.red : A.redDeep) : light > -4 ? A.rim : A.rimDark;
      cv.set(x, y, c);
    }
  // Circuit traces on the plates, each ending in a dot
  const traces: [number, number, number, number][] = [
    [CX - 20, CY - 15, CX - 10, CY - 15], [CX - 10, CY - 15, CX - 7, CY - 18],
    [CX + 9, CY - 17, CX + 18, CY - 17], [CX + 18, CY - 17, CX + 20, CY - 14],
    [CX - 21, CY + 14, CX - 11, CY + 14], [CX + 11, CY + 15, CX + 19, CY + 15],
    [CX - 3, CY - 19, CX + 3, CY - 19], [CX - 4, CY + 18, CX + 4, CY + 18],
  ];
  const tc = off ? A.linkOff : mood === 'shout' ? A.redDeep : A.trace;
  for (const [x0, y0, x1, y1] of traces) {
    segment(cv, x0, y0, x1, y1, tc);
    cv.set(x1, y1, off ? A.linkOff : mood === 'shout' ? A.red : A.traceLit);
  }
  // Bolts at the six corners of the inner plate
  for (const [bx, by] of [[CX - 22, CY], [CX + 22, CY], [CX - 11, CY - 18], [CX + 11, CY - 18], [CX - 11, CY + 18], [CX + 11, CY + 18]])
    cv.set(bx, by, A.plug);
}

function drawEye(cv: Canvas, mood: BossMood, frame: number): void {
  const ix = CX + (mood === 'idle' ? (frame ? 4 : -4) : 0);
  const iy = CY;
  const r = rng(5 + frame);
  const tear = mood === 'hurt' ? [...Array(30)].map(() => (r() < 0.3 ? Math.round((r() - 0.5) * 8) : 0)) : [];
  for (let y = CY - 13; y <= CY + 13; y++) {
    const shift = tear[y - (CY - 13)] ?? 0;
    for (let x = CX - 20; x <= CX + 20; x++) {
      if (!inAlmond(x, y, 20, 13)) continue;
      if (!inAlmond(x, y)) {
        cv.set(x, y, A.socket);
        continue;
      }
      const sx = x - shift; // torn rows when hurt
      const dx = sx - ix;
      const dy = y - iy;
      const d = Math.hypot(dx, dy);
      const edgeT = Math.min(1, Math.hypot((sx - CX) / 19, (y - CY) / 12));
      let c: RGB = mix(A.sclera, A.scleraEdge, edgeT * edgeT);
      if (mood === 'shout') c = mix(c, A.red, 0.25);
      if (mood === 'hurt') c = mix(c, A.magenta, 0.2);
      const tint = mood === 'idle' ? A.cyan : mood === 'shout' ? A.red : A.magenta;
      const deep = mood === 'idle' ? A.cyanDeep : A.redDeep;
      if (d <= 10.5) {
        const ang = Math.atan2(dy, dx);
        const tick = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 16) % 2 === 0;
        if (d > 8.6) c = tick ? tint : deep; // the outer dial
        else if (d > 7.6) c = A.socket;
        else if (d > 5.6) c = mix(tint, deep, (d - 5.6) / 2.2); // the iris
        else if (d > 4.6) c = A.magenta; // a thin hot ring
        else c = deep;
        // The pupil: a square aperture (a slit when it locks on)
        const pw = mood === 'shout' ? 1 : 2.5;
        const ph = mood === 'shout' ? 3.5 : 2.5;
        if (mood === 'hurt') {
          if (Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.8 && d < 4.5) c = A.pupil;
        } else if (Math.abs(dx) <= pw && Math.abs(dy) <= ph) c = A.pupil;
      }
      cv.set(x, y, c);
    }
  }
  if (mood !== 'hurt') {
    cv.set(ix - 4, iy - 4, A.white);
    cv.set(ix - 3, iy - 4, A.white);
    cv.set(ix - 4, iy - 3, A.white);
  }
  // Scanlines over the eye when it locks on
  if (mood === 'shout')
    for (let y = CY - 12; y <= CY + 12; y += 2)
      for (let x = CX - 19; x <= CX + 19; x++) if (inAlmond(x, y)) blend(cv, x, y, A.redDeep, 70);
}

/** Rebooting: the eye dark, a white-hot core and a loading ring of dots turning around it. */
function drawReboot(cv: Canvas, frame: number): void {
  for (let y = CY - 13; y <= CY + 13; y++)
    for (let x = CX - 20; x <= CX + 20; x++) {
      if (!inAlmond(x, y, 20, 13)) continue;
      const d = Math.hypot(x - CX, y - CY);
      let c: RGB = A.socket;
      if (d <= 7) c = mix(A.coreGlow, A.socket, (d - 3) / 4);
      if (d <= 3) c = A.core;
      cv.set(x, y, c);
    }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const x = CX + Math.cos(a) * 10;
    const y = CY + Math.sin(a) * 9;
    const lit = (i - frame * 4 + 8) % 8;
    const c = lit === 0 ? A.white : lit < 3 ? A.cyan : A.cyanDeep;
    cv.set(x, y, c);
    cv.set(x + 1, y, c);
  }
}

/** The Algorithm: expression × animation frame (0/1), watching or rebooting. */
export function generateAlgorithm(mood: BossMood, frame: number, state: AlgoState = 'watching'): Uint8ClampedArray {
  const net = canvas(ALGO_W, ALGO_H);
  drawNetwork(net, mood, frame, state);

  const body = canvas(ALGO_W, ALGO_H);
  drawCables(body, frame);
  drawShell(body, mood, state);
  if (state === 'rebooting') drawReboot(body, frame);
  else drawEye(body, mood, frame);
  body.outline();

  // The body over the network
  for (let y = 0; y < ALGO_H; y++)
    for (let x = 0; x < ALGO_W; x++) {
      const o = (y * ALGO_W + x) * 4;
      if (body.px[o + 3]) blend(net, x, y, [body.px[o], body.px[o + 1], body.px[o + 2]], body.px[o + 3]);
    }
  return net.px;
}

// ---------- Armour: firewall shards ----------

export const SHARD_W = 16;
export const SHARD_H = 19;
export const SHARD_VARIANTS = 3;

const F = {
  brick: hex('#d9482a'),
  brickLight: hex('#f26b3a'),
  brickDark: hex('#9e2f1c'),
  mortar: hex('#3a1210'),
  flame: hex('#ff9f1c'),
  flameHot: hex('#ffe066'),
  flameTip: hex('#fff6c8'),
};

/** A shard of firewall: a broken chunk of brick wall, jagged at the edges, burning on top. */
export function generateFirewallShard(v: number): Uint8ClampedArray {
  const cv = canvas(SHARD_W, SHARD_H);
  const shapes: [number, number][][] = [
    [[2, 6], [9, 5], [14, 7], [15, 13], [11, 18], [4, 17], [1, 12]],
    [[1, 5], [7, 6], [15, 5], [14, 12], [15, 17], [6, 18], [2, 14]],
    [[3, 5], [12, 6], [15, 10], [12, 18], [5, 16], [1, 17], [2, 10]],
  ];
  const poly = shapes[v % shapes.length];
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  for (let y = 0; y < SHARD_H; y++)
    for (let x = 0; x < SHARD_W; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue;
      // Bricks 6 × 3 with 1 px of mortar, every other course offset by half a brick
      const course = Math.floor((y + v) / 4);
      const bx = (x + (course % 2) * 3) % 6;
      const by = (y + v) % 4;
      const mortar = by === 3 || bx === 5;
      let c: RGB = by === 0 ? F.brickLight : by === 2 ? F.brickDark : F.brick;
      if (mortar) c = F.mortar;
      // Glowing hotter towards the burning top
      if (!mortar && y < 9) c = mix(c, F.flame, (9 - y) / 14);
      cv.set(x, y, c);
    }
  // Flames licking up from the top edge
  for (let x = 0; x < SHARD_W; x++) {
    let top = -1;
    for (let y = 0; y < SHARD_H; y++)
      if (cv.get(x, y)) {
        top = y;
        break;
      }
    if (top < 0) continue;
    const h = 2 + ((x * 5 + v * 3) % 4);
    for (let k = 1; k <= h && top - k >= 0; k++) cv.set(x, top - k, k === h ? F.flameTip : k > h / 2 ? F.flameHot : F.flame);
  }
  cv.outline();
  return cv.px;
}

// ---------- Its volley: strings of binary code; its aim: a predicting reticle ----------

/** 3 × 5 glyphs for its code. */
const GLYPHS: Record<'0' | '1', string[]> = {
  '0': ['.#.', '#.#', '#.#', '#.#', '.#.'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
};
/** Digits in one string of code: one 7-bit ASCII character. */
export const CODE_DIGITS = 7;
/** Every capital letter and the "!" its words use. */
export const CODE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!';
export const CODE_W = 5;
export const CODE_H = CODE_DIGITS * 6 + 1;

const CODE = {
  green: hex('#39ff6a'),
  yellow: hex('#ffe14a'),
  red: hex('#ff2d55'),
  hot: hex('#ffd6de'),
};

/**
 * What its volleys spell: one letter per string, left to right, a word as long as the volley
 * (3, 5 or 7 strings by phase). Internet words Italian uses too, so they read in both languages.
 * Now and then a 5-string volley spells LUIGI instead: it knows his name (the last shot of the
 * ending is "HELLO, LUIGI.").
 */
export const CODE_WORDS: Record<3 | 5 | 7, string[]> = {
  3: ['BOT', 'BAN', 'ADS', 'YOU'],
  5: ['CLICK', 'SHARE', 'TROLL', 'HATER', 'TREND', 'VIRAL', 'LIKES'],
  7: ['OUTRAGE', 'CONTENT', 'FOLLOW!', 'SCROLL!', 'HATERS!'],
};
export const CODE_EASTER_EGG = 'LUIGI';

/** A character as its 7 bits, most significant first: 'B' → '1000010'. */
export const toBits = (ch: string): string => ch.charCodeAt(0).toString(2).padStart(CODE_DIGITS, '0');

/**
 * Its volley: a string of binary code, one real letter in 7-bit ASCII, read from the tail down to
 * the head (most significant bit first). Green at the tail, through yellow to red at the head,
 * the leading digit white-hot, a soft glow around every digit. It always flies upright, like
 * falling code (the boss floats above Luigi, so the head leads). `frame` makes the digits shimmer
 * (every other one a little dimmer, taking turns) without ever changing them, so the word stays.
 */
export function generateCodeString(ch: string, frame = 0): Uint8ClampedArray {
  const cv = canvas(CODE_W, CODE_H);
  const bits = toBits(ch);
  for (let i = 0; i < CODE_DIGITS; i++) {
    const t = i / (CODE_DIGITS - 1); // 0 tail … 1 head
    const head = i === CODE_DIGITS - 1;
    const glyph = GLYPHS[bits[i] as '0' | '1'];
    const c = head ? CODE.hot : t < 0.5 ? mix(CODE.green, CODE.yellow, t * 2) : mix(CODE.yellow, CODE.red, t * 2 - 1);
    const dim = !head && (i + frame) % 2 === 1;
    const a = Math.round((190 + 65 * t) * (dim ? 0.75 : 1));
    const top = 1 + i * 6;
    glyph.forEach((row, gy) =>
      [...row].forEach((g, gx) => {
        if (g !== '#') return;
        const x = 1 + gx;
        const y = top + gy;
        // The glow first (only on empty pixels), then the digit
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (!cv.get(x + dx, y + dy)) blend(cv, x + dx, y + dy, head ? CODE.red : c, Math.round(a * 0.3));
        cv.set(x, y, c, a);
      }),
    );
  }
  return cv.px;
}

/** The letter that pops out when a pizza swats a string: 3 × 5 pixel capitals, in code green. */
const LETTERS: Record<string, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'], N: ['#.#', '###', '###', '###', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'], Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#.#', '#.#', '###', '###', '#.#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'], '!': ['.#.', '.#.', '.#.', '...', '.#.'],
};
export const LETTER_W = 5;
export const LETTER_H = 7;

export function generateCodeLetter(ch: string): Uint8ClampedArray {
  const cv = canvas(LETTER_W, LETTER_H);
  (LETTERS[ch] ?? LETTERS['!']).forEach((row, y) => [...row].forEach((g, x) => g === '#' && cv.set(1 + x, 1 + y, CODE.green)));
  cv.outline(hex('#0b3d1c'));
  return cv.px;
}

export const RETICLE_SIZE = 19;

/** Where it predicts Luigi will be: a red crosshair on the floor (it learns how he moves). */
export function generateReticle(): Uint8ClampedArray {
  const cv = canvas(RETICLE_SIZE, RETICLE_SIZE);
  const c = 9;
  for (let y = 0; y < RETICLE_SIZE; y++)
    for (let x = 0; x < RETICLE_SIZE; x++) {
      const d = Math.hypot(x - c, y - c);
      if (Math.abs(d - 7.5) < 0.6 && Math.abs(x - c) > 2 && Math.abs(y - c) > 2) cv.set(x, y, A.red, 230);
      if (Math.abs(d - 3) < 0.5) cv.set(x, y, A.red, 200);
    }
  for (const k of [0, 1, 2, 16, 17, 18]) {
    cv.set(k, c, A.red);
    cv.set(c, k, A.red);
  }
  cv.set(c, c, A.white);
  return cv.px;
}

// ---------- Holograms: earlier bosses replayed ----------

/**
 * Any picture as a glitchy cyan hologram: brightness kept, colour gone, every other row faint
 * (scanlines), a few rows torn sideways. The Algorithm projects its old bosses like this when it
 * replays their signature attacks.
 */
export function hologram(src: Uint8ClampedArray, w: number, h: number, seed = 1): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const r = rng(seed);
  const shifts = [...Array(h)].map(() => (r() < 0.12 ? Math.round((r() - 0.5) * 6) : 0));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = x - shifts[y];
      if (sx < 0 || sx >= w) continue;
      const s = (y * w + sx) * 4;
      if (!src[s + 3]) continue;
      const l = (0.299 * src[s] + 0.587 * src[s + 1] + 0.114 * src[s + 2]) / 255;
      const c = mix(A.cyanDeep, A.sclera, l);
      const o = (y * w + x) * 4;
      out[o] = c[0];
      out[o + 1] = c[1];
      out[o + 2] = c[2];
      out[o + 3] = y % 2 ? 110 : 210;
    }
  outlineBuffer(out, w, h, A.cyanSoft);
  return out;
}
