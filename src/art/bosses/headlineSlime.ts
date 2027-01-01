import { line } from '../fatbike.ts';
import { canvas, hex, mix, rng, shade, type Canvas, type RGB } from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Washington's boss: The Headline Slime.
 * A floating blob of acid-green goo with melted headlines,
 * angry googly eyes, a huge shouting mouth and an oversized
 * ridiculous blond wig.
 */

export const SLIME_W = 76;
export const SLIME_H = 80;
const CX = 38;
const CY = 32;

export const SLIME_MOUTH = { x: CX, y: 40 };
export const SLIME_HAND = { x: CX + 33, y: 22 };

const S = {
  goo: hex('#a8d13a'),
  gooLight: hex('#d6f27a'),
  gooShine: hex('#f4ffc9'),
  gooDark: hex('#6f9a22'),
  gooDeep: hex('#476b16'),
  ink: hex('#2b2340'),
  inkLight: hex('#4d3f6e'),
  paper: hex('#ebe6d6'),
  paperDark: hex('#c9c2ab'),
  print: hex('#55525a'),
  headline: hex('#222026'),
  eye: hex('#ffffff'),
  eyeShade: hex('#d7dfe8'),
  pupil: hex('#18161c'),
  vein: hex('#e0485b'),
  mouth: hex('#3a0f1f'),
  gum: hex('#c8456a'),
  tooth: hex('#fbf7e3'),
  toothShade: hex('#d9d2b5'),
  red: hex('#e63946'),
};

function gooAt(
    x: number,
    y: number,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
): RGB {
  const nx = (x - cx) / rx;
  const ny = (y - cy) / ry;
  const d = Math.hypot(nx, ny);
  const light = -nx * 0.45 - ny * 0.6;

  if (d > 0.9 && light < 0.1) return S.gooDeep;
  if (light > 0.55 && d > 0.5) return S.gooLight;
  if (light < -0.35) return S.gooDark;

  return S.goo;
}

export function generateSlime(
    mood: BossMood,
    frame: number,
): Uint8ClampedArray {
  const cv = canvas(SLIME_W, SLIME_H);
  const { set, rect, ellipse } = cv;
  const wob = frame ? 1 : 0;
  const rand = rng(11);

  // ---------- The ghostly tail ----------
  for (let y = CY + 18; y < SLIME_H - 2; y++) {
    const t = (y - CY - 18) / (SLIME_H - 2 - CY - 18);
    const half = (1 - t) ** 1.3 * 20 + 1;
    const mid =
        CX + Math.sin(t * Math.PI * 1.4 + wob * 0.8) * 7 * t - t * 4;

    for (let x = Math.floor(mid - half); x <= mid + half; x++) {
      set(
          x,
          y,
          x < mid - half * 0.4
              ? S.goo
              : x > mid + half * 0.5
                  ? S.gooDeep
                  : S.gooDark,
      );
    }
  }

  // ---------- The blob ----------
  const RX = 29;
  const RY = 25 + wob;

  ellipse(CX, CY, RX, RY, (x, y) => gooAt(x, y, CX, CY, RX, RY));

  ellipse(CX - 13, CY - 19, 10, 7,
      (x, y) => gooAt(x, y, CX, CY - 4, RX, RY));

  ellipse(CX + 12, CY - 21 + wob, 9, 6,
      (x, y) => gooAt(x, y, CX, CY - 4, RX, RY));

  // ---------- Stubby goo arms ----------
  for (const side of [-1, 1]) {
    const up = side > 0 ? 10 + wob * 2 : 4 - wob;

    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const x = CX + side * (24 + t * 10);
      const y = CY - 2 - t * up;

      ellipse(
          x,
          y,
          4.6 - t * 1.2,
          4.2 - t * 1.2,
          side < 0 ? S.gooLight : S.goo,
      );
    }

    ellipse(
        CX + side * 34,
        CY - 2 - up,
        4,
        3.4,
        side < 0 ? S.gooLight : S.gooDark,
    );
  }

  // ---------- Blond pixel-art wig ----------
  const hair = {
    shadow: hex('#99601f'),
    dark: hex('#c18432'),
    gold: hex('#e8b94f'),
    light: hex('#ffdc78'),
    shine: hex('#fff0ad'),
  };

  // Rounded hair cap
  const wigRows: [number, number, RGB][] = [
    [24, 52, hair.dark],
    [19, 57, hair.gold],
    [16, 60, hair.gold],
    [14, 62, hair.light],
    [13, 63, hair.gold],
    [12, 64, hair.gold],
    [13, 63, hair.dark],
  ];

  for (let y = 0; y < wigRows.length; y++) {
    const [left, right, color] = wigRows[y];
    rect(left, 5 + y * 2, right - left, 2, color);
  }

  // Golden highlights
  rect(23, 8, 12, 2, hair.shine);
  rect(19, 12, 8, 2, hair.light);
  rect(36, 10, 10, 2, hair.light);

  // Swept fringe
  rect(17, 17, 12, 3, hair.gold);
  rect(27, 18, 12, 3, hair.light);
  rect(37, 17, 11, 3, hair.gold);
  rect(46, 15, 9, 3, hair.dark);

  // Side curls
  rect(12, 14, 5, 10, hair.gold);
  rect(13, 22, 4, 5, hair.light);
  rect(59, 13, 5, 11, hair.gold);
  rect(60, 22, 4, 5, hair.light);

  // Dark outlines and individual hair strands
  rect(15, 11, 3, 10, hair.shadow);
  rect(58, 10, 3, 10, hair.shadow);
  rect(20, 6, 4, 2, hair.light);
  rect(34, 5, 5, 2, hair.shine);
  rect(49, 7, 5, 2, hair.light);

  // ---------- Shine ----------
  for (let k = 0; k < 10; k++) {
    set(CX - 20 + k * 0.6, CY - 14 - k, S.gooShine);
  }

  ellipse(CX - 14, CY - 20, 2.2, 1.4, S.gooShine);

  // ---------- Bubbles ----------
  for (let i = 0; i < 9; i++) {
    const x = CX - 22 + rand() * 44;
    const y = CY - 10 + rand() * 28;

    set(x, y, S.gooLight);
    set(x + 1, y - 1, S.gooShine);
  }

  // ---------- Newspaper scraps ----------
  const scraps: [number, number, number, number, number][] = [
    [CX - 25, CY + 4, 11, 8, 0.25],
    [CX + 15, CY + 8, 12, 8, -0.2],
    [CX - 4, CY - 24, 10, 6, 0.1],
    [CX + 18, CY - 12, 8, 7, 0.35],
  ];

  for (const [sx, sy, w, h, tilt] of scraps) {
    newsScrap(cv, sx, sy, w, h, tilt);
  }

  // ---------- Ink dripping ----------
  for (const [dx, len] of [
    [-22, 7],
    [-9, 11],
    [6, 6],
    [19, 9],
    [26, 5],
  ] as const) {
    const x0 = CX + dx;
    let y0 = CY + 18;

    while (cv.get(x0, y0 + 1) && y0 < SLIME_H - 4) {
      y0++;
    }

    const l = len + (frame ? 2 : 0);

    for (let k = 0; k < l; k++) {
      rect(
          x0,
          y0 - 3 + k,
          2,
          1,
          k < 3 ? S.inkLight : S.ink,
      );
    }

    ellipse(x0 + 0.5, y0 - 2 + l, 2, 2.4, S.ink);
    set(x0, y0 - 3 + l, S.inkLight);
  }

  // ---------- Eyes ----------
  const angry = mood !== 'hurt';

  const eyes: [number, number, number][] = [
    [CX - 11, CY - 9, 7.5],
    [CX + 10, CY - 11, 6],
  ];

  eyes.forEach(([ex, ey, r], i) => {
    ellipse(
        ex,
        ey,
        r,
        r,
        (_x, y) => (y > ey + r * 0.5 ? S.eyeShade : S.eye),
    );

    if (mood === 'hurt') {
      // Dizzy eyes
      for (let k = -3; k <= 3; k++) {
        set(ex + k, ey + k, S.pupil);
        set(ex + k, ey - k, S.pupil);
      }
    } else {
      const px = ex + (i === 0 ? 2 : -1) +
          (frame ? 1 : -1) * (i ? 1 : 0);

      const py = ey + (i === 0 ? 1 : -1);

      ellipse(px, py, r * 0.42, r * 0.42, S.pupil);
      set(px - 1, py - 1, S.eye);

      line(cv, ex - r + 1, ey + 1, ex - r + 3, ey + 2, S.vein);
      line(cv, ex + r - 1, ey + 2, ex + r - 3, ey + 1, S.vein);
    }

    // Goo eyebrows
    for (let k = -r - 1; k <= r + 1; k++) {
      const inward = i === 0 ? k : -k;
      const slope = angry ? inward * 0.35 : -inward * 0.25;
      const y = ey - r - 1 + slope;

      set(ex + k, y, S.gooDeep);
      set(ex + k, y - 1, S.gooDark);
    }
  });

  // ---------- Mouth ----------
  const open = mood === 'shout' ? 11 : mood === 'hurt' ? 7 : 4 + wob;
  const mw = mood === 'shout' ? 17 : 14;
  const my = SLIME_MOUTH.y - 2;

  ellipse(CX, my + open / 2, mw + 1.5, open / 2 + 2, S.gooDeep);

  ellipse(
      CX,
      my + open / 2,
      mw,
      open / 2 + 0.6,
      (_x, y) => (y < my + 2 ? S.gum : S.mouth),
  );

  // Teeth
  for (let x = CX - mw + 3; x <= CX + mw - 3; x += 3) {
    const tall = (x * 7) % 5 === 0 ? 3 : 2;

    rect(x, my + 1, 2, tall, S.tooth);
    set(x + 1, my + tall, S.toothShade);
  }

  if (open > 5) {
    for (let x = CX - mw + 5; x <= CX + mw - 5; x += 4) {
      rect(x, my + open - 1, 2, 2, S.tooth);
      set(x, my + open - 1, S.toothShade);
    }
  }

  // Rolled-up newspaper tongue
  if (mood === 'shout') {
    for (let k = 0; k < 14; k++) {
      const x = CX - 4 + k * 0.9;
      const y = my + open - 3 + k * 0.55;

      for (let j = -2; j <= 2; j++) {
        set(
            x,
            y + j,
            j === -2
                ? S.paper
                : j === 2
                    ? S.paperDark
                    : (k + j) % 3
                        ? S.paper
                        : S.print,
        );
      }
    }

    ellipse(CX + 9, my + open + 5, 2.4, 2.6, S.paperDark);
    set(CX + 9, my + open + 5, S.print);

    // Spit
    for (const [x, y] of [
      [CX - mw - 3, my + 2],
      [CX + mw + 3, my],
      [CX - mw - 5, my - 2],
      [CX + mw + 5, my + 4],
    ] as const) {
      set(x, y, S.gooShine);
    }
  }

  if (mood === 'hurt') {
    // Wobbly grimace
    for (let x = CX - mw + 2; x <= CX + mw - 2; x++) {
      set(
          x,
          my + open / 2 + ((x >> 1) % 2),
          S.toothShade,
      );
    }
  }

  cv.outline(shade(S.gooDeep, 0.35));

  return cv.px;
}

/**
 * Newspaper scrap stuck in the goo.
 */
function newsScrap(
    cv: Canvas,
    x0: number,
    y0: number,
    w: number,
    h: number,
    tilt: number,
): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = x0 + i + j * tilt;
      const y = y0 + j - i * tilt * 0.4;

      const edge =
          i === 0 || j === 0 || i === w - 1 || j === h - 1;

      if (edge && (i * 3 + j * 5) % 4 === 0) continue;

      let c = j === h - 1 || i === w - 1
          ? S.paperDark
          : S.paper;

      if (j === 1 && i > 0 && i < w - 2) {
        c = S.headline;
      } else if (
          j >= 3 &&
          j < h - 1 &&
          i > 0 &&
          i < w - 1 &&
          j % 2 === 1 &&
          i !== Math.floor(w / 2)
      ) {
        c = S.print;
      }

      cv.set(x, y, c);
    }
  }
}

// ---------- Phone armour ----------

export const PHONE_W = 10;
export const PHONE_H = 15;

const PHONE_ACCENTS = [
  '#e63946',
  '#3a86ff',
  '#ffbe0b',
  '#ff006e',
].map(hex);

export const PHONE_VARIANTS = PHONE_ACCENTS.length;

export function generatePhoneArmor(v: number): Uint8ClampedArray {
  const cv = canvas(PHONE_W, PHONE_H);
  const accent = PHONE_ACCENTS[v % PHONE_VARIANTS];
  const frame = hex('#1e1d24');

  cv.rect(0, 0, PHONE_W, PHONE_H, frame);

  // Screen
  for (let y = 2; y < PHONE_H - 2; y++) {
    for (let x = 1; x < PHONE_W - 1; x++) {
      cv.set(
          x,
          y,
          mix(hex('#ffffff'), accent, y < 4 ? 0.9 : 0.08),
      );
    }
  }

  cv.rect(3, 0, 4, 1, hex('#3a3942'));

  // Social media post
  cv.rect(2, 5, 2, 2, hex('#8a8794'));
  cv.rect(5, 5, 3, 1, hex('#3b3945'));
  cv.rect(2, 8, 6, 1, hex('#6c6975'));
  cv.rect(2, 10, 5, 1, hex('#6c6975'));

  cv.set(7, 10, S.red);
  cv.set(7, 11, hex('#ffffff'));
  cv.set(7, 12, S.red);

  cv.rect(4, PHONE_H - 1, 2, 1, hex('#5a5966'));

  cv.outline(hex('#0d0c10'));

  return cv.px;
}

// ---------- Angry social media posts ----------

export const POST_W = 15;
export const POST_H = 11;

export function generatePost(): Uint8ClampedArray {
  const cv = canvas(POST_W, POST_H);
  const white = hex('#ffffff');
  const shadeC = hex('#d9dde6');

  // Rounded card
  for (let y = 0; y < POST_H - 2; y++) {
    for (let x = 0; x < POST_W; x++) {
      const corner =
          (x === 0 || x === POST_W - 1) &&
          (y === 0 || y === POST_H - 3);

      if (!corner) {
        cv.set(x, y, y === POST_H - 3 ? shadeC : white);
      }
    }
  }

  cv.rect(2, POST_H - 2, 2, 1, white);
  cv.set(1, POST_H - 1, white);

  // Avatar and name
  cv.ellipse(2.5, 2.5, 1.6, 1.6, hex('#8a8794'));
  cv.rect(5, 1, 6, 1, hex('#1e1d24'));
  cv.rect(5, 3, 4, 1, hex('#a4a1ad'));

  // Shouting text
  cv.rect(1, 5, 10, 1, hex('#3b3945'));
  cv.rect(1, 7, 8, 1, hex('#3b3945'));

  // Exclamation marks
  for (const x of [11, 13]) {
    cv.rect(x, 4, 1, 3, S.red);
    cv.set(x, 8, S.red);
  }

  cv.outline(hex('#1b1b22'));

  return cv.px;
}
