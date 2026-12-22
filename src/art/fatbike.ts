import { canvas, hex, type Canvas, type RGB } from './pixels.ts';

/**
 * Amsterdam's own racists: far-right street thugs on fatbikes, in black balaclavas and
 * black-and-white jackets (no symbols), and the fireworks they throw. Side view, facing right.
 */

export const FATBIKE_W = 36;
export const FATBIKE_H = 31;
export const FATBIKE_FRAMES = 2;

const C = {
  tyre: hex('#1b1b1f'),
  tread: hex('#3d3d44'),
  rim: hex('#8a8f98'),
  frame: hex('#2b2c31'),
  frameLight: hex('#4a4c55'),
  battery: hex('#5c6370'),
  neon: hex('#9ef01a'),
  jacket: hex('#1e1f23'),
  stripe: hex('#f1ede4'),
  trousers: hex('#3a3c44'),
  shoe: hex('#f1ede4'),
  mask: hex('#16161a'),
  maskLight: hex('#2e2e36'),
  skin: hex('#c9b8a8'),
  eye: hex('#1b1b1f'),
  hand: hex('#1e1f23'),
};

/** Thick line from (x0, y0) to (x1, y1). */
export function line(cv: Canvas, x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    for (let dy = 0; dy < t; dy++) for (let dx = 0; dx < t; dx++) cv.set(x + dx - (t - 1) / 2, y + dy - (t - 1) / 2, c);
  }
}

/** A wheel: tyre ring (fat or thin), rim, hub; `tread` shifts the tyre pattern (rolling). */
export function wheel(cv: Canvas, cx: number, cy: number, r: number, thick: number, tread: number, rim: RGB = C.rim): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r) continue;
      if (d > r - thick) {
        const a = Math.atan2(y - cy, x - cx);
        cv.set(x, y, Math.round((a / Math.PI) * 6 + tread) % 2 === 0 && d > r - 1 ? C.tread : C.tyre);
      } else if (d > r - thick - 0.9) cv.set(x, y, rim);
      else if (d < 1.2) cv.set(x, y, rim);
    }
}

/** The fatbike thug riding (or just the bike, once he's knocked off): fat tyres, battery, balaclava. */
export function generateFatbike(frame: number, rider = true): Uint8ClampedArray {
  const cv = canvas(FATBIKE_W, FATBIKE_H);
  const rear = { x: 8, y: 23 };
  const front = { x: 27, y: 23 };
  wheel(cv, rear.x, rear.y, 7, 3, frame);
  wheel(cv, front.x, front.y, 7, 3, frame);

  // Frame: chain stay, seat tube, down tube with the battery, fork, handlebar
  line(cv, rear.x, rear.y, 17, 22, C.frame, 2);
  line(cv, rear.x, rear.y, 12, 14, C.frame, 2);
  line(cv, 12, 14, 17, 22, C.frame, 2);
  line(cv, 17, 22, 25, 12, C.frame, 2);
  line(cv, 25, 12, front.x, front.y, C.frameLight, 2);
  line(cv, 18, 19, 23, 14, C.battery, 3); // battery
  line(cv, 19, 19, 23, 15, C.neon, 1);
  line(cv, 24, 9, 27, 9, C.frame, 1); // handlebar
  cv.rect(9, 12, 6, 2, C.frame); // long seat

  if (!rider) {
    cv.outline();
    return cv.px;
  }
  // Rider: legs on the pedals (they turn with the frame), hunched back, arms forward
  const pedal = frame === 0 ? [{ x: 20, y: 24 }, { x: 15, y: 20 }] : [{ x: 15, y: 24 }, { x: 20, y: 20 }];
  for (const p of pedal) {
    line(cv, 12, 11, 17, 15, C.trousers, 2); // thigh
    line(cv, 17, 15, p.x, p.y, C.trousers, 2); // shin
    cv.rect(p.x - 1, p.y, 4, 2, C.shoe);
  }
  // Jacket: black with a white stripe along the back and the sleeve
  for (let k = 0; k < 4; k++) line(cv, 10 + k, 11, 16 + k, 4, C.jacket, 1);
  line(cv, 11, 9, 16, 4, C.stripe, 1);
  line(cv, 17, 6, 24, 9, C.jacket, 2); // arm
  line(cv, 18, 5, 23, 8, C.stripe, 1);
  cv.rect(24, 8, 2, 2, C.hand);
  // Head in a balaclava: black, an eye slit looking ahead
  cv.ellipse(20, 3, 3.5, 3.2, C.mask);
  cv.set(18, 1, C.maskLight);
  cv.rect(21, 2, 3, 2, C.skin);
  cv.set(23, 2, C.eye);
  cv.outline();
  return cv.px;
}

// ---------- Fireworks ----------

export const ROCKET_W = 5;
export const ROCKET_H = 12;
export const BANGER_W = 5;
export const BANGER_H = 8;

/** A stick rocket: red-and-white cone, gold body, wooden stick. Points up. */
export function generateRocket(): Uint8ClampedArray {
  const cv = canvas(ROCKET_W, ROCKET_H);
  cv.set(2, 0, hex('#e63946'));
  cv.rect(1, 1, 3, 1, hex('#e63946'));
  cv.rect(1, 2, 3, 4, hex('#ffd166'));
  cv.rect(1, 3, 3, 1, hex('#f1ede4'));
  cv.rect(2, 6, 1, 6, hex('#a87a4f'));
  cv.outline();
  return cv.px;
}

/** A banger: a fat red cylinder with a fuse on top. */
export function generateBanger(): Uint8ClampedArray {
  const cv = canvas(BANGER_W, BANGER_H);
  cv.rect(1, 2, 3, 6, hex('#d62828'));
  cv.rect(1, 2, 1, 6, hex('#f25c5c'));
  cv.rect(1, 4, 3, 1, hex('#ffd166'));
  cv.set(2, 1, hex('#c9b48a'));
  cv.set(3, 0, hex('#c9b48a'));
  cv.outline();
  return cv.px;
}
