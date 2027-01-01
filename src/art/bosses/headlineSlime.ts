import { line } from '../fatbike.ts';
import {
  canvas,
  hex,
  mix,
  rng,
  shade,
  type Canvas,
  type RGB,
} from '../pixels.ts';
import type { BossMood } from './common.ts';

/**
 * Washington's boss: The Headline Slime.
 *
 * A floating blob of acid-green goo with an exaggerated blond comb-over,
 * mismatched googly eyes and a huge shouting mouth.
 *
 * Its body contains scraps of melted newsprint and dripping ink.
 * Phones stuck in the goo form its armour.
 * Its right arm throws tiny fallen ballerina ragdolls.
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

/**
 * Draw a filled ellipse using only Canvas.set().
 * The pixel canvas used by this project does not expose an ellipse method.
 */
function drawEllipse(
    cv: Canvas,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    color: RGB | ((x: number, y: number) => RGB),
): void {
  const left = Math.floor(cx - rx);
  const right = Math.ceil(cx + rx);
  const top = Math.floor(cy - ry);
  const bottom = Math.ceil(cy + ry);
  const rx2 = Math.max(rx * rx, 0.0001);
  const ry2 = Math.max(ry * ry, 0.0001);

  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const dx = x - cx;
      const dy = y - cy;

      if ((dx * dx) / rx2 + (dy * dy) / ry2 <= 1) {
        cv.set(
            x,
            y,
            typeof color === 'function' ? color(x, y) : color,
        );
      }
    }
  }
}

/**
 * Exaggerated blond comb-over.
 */
function drawBlondWig(cv: Canvas, frame: number): void {
  const { set, rect } = cv;
  const ellipse = (
      x: number,
      y: number,
      rx: number,
      ry: number,
      color: RGB | ((x: number, y: number) => RGB),
  ) => drawEllipse(cv, x, y, rx, ry, color);

  const wob = frame ? 1 : 0;

  const hairDark = hex('#9b570d');
  const hairShadow = hex('#c77a16');
  const hairBase = hex('#e9a52d');
  const hairLight = hex('#ffd45a');
  const hairShine = hex('#fff0a0');

  // Main high bouffant.
  ellipse(CX - 2, 8 + wob, 17, 7, hairShadow);
  ellipse(CX - 3, 7 + wob, 15, 6, hairBase);
  ellipse(CX - 7, 5 + wob, 9, 4, hairLight);

  // Rear section.
  ellipse(CX - 13, 10 + wob, 7, 6, hairBase);
  ellipse(CX - 14, 8 + wob, 5, 3, hairLight);

  // Swept fringe.
  ellipse(CX + 8, 11 + wob, 14, 5, hairShadow);
  ellipse(CX + 10, 9 + wob, 13, 4, hairBase);
  ellipse(CX + 13, 8 + wob, 9, 3, hairLight);

  for (let k = 0; k < 12; k++) {
    const x = CX + 1 + k;
    const y = 12 + Math.sin(k / 11 * Math.PI) * 3 + wob;

    set(x, y, k < 5 ? hairLight : hairBase);
    set(x, y + 1, hairShadow);
  }

  line(cv, CX - 15, 7 + wob, CX - 5, 5 + wob, hairShine);
  line(cv, CX - 10, 10 + wob, CX + 1, 7 + wob, hairLight);
  line(cv, CX - 3, 11 + wob, CX + 9, 8 + wob, hairShine);
  line(cv, CX + 4, 13 + wob, CX + 17, 10 + wob, hairLight);

  // Side curls.
  ellipse(CX - 20, 15 + wob, 4, 5, hairBase);
  ellipse(CX - 20, 14 + wob, 2, 3, hairLight);

  ellipse(CX + 21, 15 + wob, 4, 5, hairShadow);
  ellipse(CX + 21, 13 + wob, 3, 3, hairBase);

  rect(CX - 18, 12 + wob, 2, 1, hairShine);
  rect(CX + 14, 12 + wob, 3, 1, hairShine);
  set(CX + 19, 17 + wob, hairLight);

  line(cv, CX - 18, 18 + wob, CX - 9, 17 + wob, hairDark);
  line(cv, CX - 9, 17 + wob, CX + 3, 18 + wob, hairDark);
  line(cv, CX + 3, 18 + wob, CX + 17, 16 + wob, hairDark);
}

/**
 * A small, formally dressed body emerging from beneath the slime.
 * The oversized head remains the focus; the neat suit makes the creature
 * look like a grotesque little political boss.
 */
function drawSuitBody(cv: Canvas, frame: number): void {
  const { set, rect } = cv;
  const ellipse = (
      x: number,
      y: number,
      rx: number,
      ry: number,
      color: RGB | ((x: number, y: number) => RGB),
  ) => drawEllipse(cv, x, y, rx, ry, color);

  const bob = frame ? 1 : 0;

  const suit = hex('#173b70');
  const suitLight = hex('#285895');
  const suitDark = hex('#102747');
  const shirt = hex('#f5f2e8');
  const shirtShade = hex('#c9d2dc');
  const tie = hex('#b51f32');
  const tieLight = hex('#ed4050');
  const gold = hex('#d5ad55');
  const trousers = hex('#14243b');
  const shoes = hex('#17151b');

  // Jacket shoulders and compact torso.
  rect(CX - 10, 53 + bob, 20, 5, suit);
  rect(CX - 8, 57 + bob, 16, 11, suit);
  rect(CX - 10, 65 + bob, 20, 4, suitDark);

  // Jacket shoulders catch a little light.
  line(cv, CX - 9, 54 + bob, CX - 4, 53 + bob, suitLight);
  line(cv, CX + 4, 53 + bob, CX + 9, 54 + bob, suitLight);
  rect(CX - 8, 57 + bob, 2, 8, suitLight);
  rect(CX + 7, 57 + bob, 2, 8, suitDark);

  // White shirt, visible as a narrow panel.
  rect(CX - 3, 54 + bob, 6, 12, shirt);
  rect(CX - 2, 55 + bob, 4, 9, shirtShade);

  // Collar and elegant red tie.
  set(CX - 3, 54 + bob, shirt);
  set(CX - 2, 55 + bob, shirt);
  set(CX + 2, 55 + bob, shirt);
  set(CX + 3, 54 + bob, shirt);
  set(CX, 56 + bob, tieLight);
  rect(CX - 1, 57 + bob, 3, 7, tie);
  set(CX, 57 + bob, tieLight);
  set(CX, 64 + bob, tie);

  // Angular lapels frame the shirt.
  line(cv, CX - 7, 55 + bob, CX - 3, 61 + bob, suitLight);
  line(cv, CX + 7, 55 + bob, CX + 3, 61 + bob, suitLight);

  // Tiny gold buttons.
  set(CX - 5, 61 + bob, gold);
  set(CX - 5, 65 + bob, gold);

  // Short jacket sleeves and little green goo hands.
  rect(CX - 13, 55 + bob, 4, 8, suit);
  rect(CX + 9, 55 + bob, 4, 8, suit);
  rect(CX - 14, 61 + bob, 2, 3, suitLight);
  rect(CX + 12, 61 + bob, 2, 3, suitDark);
  ellipse(CX - 13, 65 + bob, 2, 2, S.gooLight);
  ellipse(CX + 13, 65 + bob, 2, 2, S.goo);

  // Tiny tailored trousers, slightly separated.
  rect(CX - 7, 68 + bob, 6, 6, trousers);
  rect(CX + 1, 68 + bob, 6, 6, trousers);
  rect(CX - 6, 69 + bob, 2, 4, suitLight);

  // Polished black shoes.
  rect(CX - 8, 74 + bob, 7, 3, shoes);
  rect(CX + 1, 74 + bob, 8, 3, shoes);
  set(CX - 7, 74 + bob, suitLight);
  set(CX + 2, 74 + bob, suitLight);
}

export function generateSlime(
    mood: BossMood,
    frame: number,
): Uint8ClampedArray {
  const cv = canvas(SLIME_W, SLIME_H);
  const { set, rect } = cv;

  const ellipse = (
      x: number,
      y: number,
      rx: number,
      ry: number,
      color: RGB | ((x: number, y: number) => RGB),
  ) => drawEllipse(cv, x, y, rx, ry, color);

  const wob = frame ? 1 : 0;
  const rand = rng(11);

  // ---------- Ghostly tail ----------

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

  // ---------- Main blob ----------

  const RX = 29;
  const RY = 25 + wob;

  ellipse(CX, CY, RX, RY, (x, y) =>
      gooAt(x, y, CX, CY, RX, RY),
  );

  ellipse(CX - 13, CY - 19, 10, 7, (x, y) =>
      gooAt(x, y, CX, CY - 4, RX, RY),
  );

  ellipse(CX + 12, CY - 21 + wob, 9, 6, (x, y) =>
      gooAt(x, y, CX, CY - 4, RX, RY),
  );

  // ---------- Goo arms ----------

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

  // ---------- Small formal body beneath the slime ----------

  drawSuitBody(cv, frame);

  // ---------- Goo highlights and bubbles ----------

  for (let k = 0; k < 10; k++) {
    set(CX - 20 + k * 0.6, CY - 14 - k, S.gooShine);
  }

  ellipse(CX - 14, CY - 20, 2.2, 1.4, S.gooShine);

  for (let i = 0; i < 9; i++) {
    const x = CX - 22 + rand() * 44;
    const y = CY - 10 + rand() * 28;

    set(x, y, S.gooLight);
    set(x + 1, y - 1, S.gooShine);
  }

  // ---------- Embedded newsprint ----------

  const scraps: [number, number, number, number, number][] = [
    [CX - 25, CY + 4, 11, 8, 0.25],
    [CX + 15, CY + 8, 12, 8, -0.2],
    [CX - 4, CY - 24, 10, 6, 0.1],
    [CX + 18, CY - 12, 8, 7, 0.35],
  ];

  for (const [sx, sy, w, h, tilt] of scraps) {
    newsScrap(cv, sx, sy, w, h, tilt);
  }

  // ---------- Blond comb-over ----------

  drawBlondWig(cv, frame);

  // ---------- Ink dripping down ----------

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
    ellipse(ex, ey, r, r, (_x, y) =>
        y > ey + r * 0.5 ? S.eyeShade : S.eye,
    );

    if (mood === 'hurt') {
      for (let k = -3; k <= 3; k++) {
        set(ex + k, ey + k, S.pupil);
        set(ex + k, ey - k, S.pupil);
      }
    } else {
      const px =
          ex + (i === 0 ? 2 : -1) + (frame ? 1 : -1) * (i ? 1 : 0);

      const py = ey + (i === 0 ? 1 : -1);

      ellipse(px, py, r * 0.42, r * 0.42, S.pupil);
      set(px - 1, py - 1, S.eye);

      line(cv, ex - r + 1, ey + 1, ex - r + 3, ey + 2, S.vein);
      line(cv, ex + r - 1, ey + 2, ex + r - 3, ey + 1, S.vein);
    }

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

  // Top teeth.
  for (let x = CX - mw + 3; x <= CX + mw - 3; x += 3) {
    const tall = (x * 7) % 5 === 0 ? 3 : 2;

    rect(x, my + 1, 2, tall, S.tooth);
    set(x + 1, my + tall, S.toothShade);
  }

  // Bottom teeth.
  if (open > 5) {
    for (let x = CX - mw + 5; x <= CX + mw - 5; x += 4) {
      rect(x, my + open - 1, 2, 2, S.tooth);
      set(x, my + open - 1, S.toothShade);
    }
  }

  // Newspaper tongue.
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
 * A scrap of newsprint embedded in the slime.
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
          i === 0 ||
          j === 0 ||
          i === w - 1 ||
          j === h - 1;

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

  for (let y = 2; y < PHONE_H - 2; y++) {
    for (let x = 1; x < PHONE_W - 1; x++) {
      cv.set(
          x,
          y,
          mix(
              hex('#ffffff'),
              accent,
              y < 4 ? 0.9 : 0.08,
          ),
      );
    }
  }

  cv.rect(3, 0, 4, 1, hex('#3a3942'));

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

// ---------- Ballerina projectiles ----------

/**
 * Increased dimensions to make the ballerina silhouette readable.
 *
 * The projectile now has:
 * - A visible head and blonde ballet bun.
 * - Pink ballet leotard.
 * - A flared tutu.
 * - Extended arms.
 * - Two separate legs and ballet slippers.
 * - A red blood streak trailing behind her.
 *
 * The function name remains generatePost() for compatibility.
 */
export const POST_W = 20;
export const POST_H = 16;

export function generatePost(): Uint8ClampedArray {
  const cv = canvas(POST_W, POST_H);

  const outline = hex('#241522');

  const skin = hex('#e7c2a8');
  const skinLight = hex('#f5d9c4');
  const skinDark = hex('#b77e70');

  const hair = hex('#70402c');
  const hairLight = hex('#a56a42');

  const pinkDark = hex('#b93675');
  const pink = hex('#ed75ae');
  const pinkLight = hex('#ffb5d4');
  const tutu = hex('#ffd0e5');

  const shoe = hex('#7d315a');

  const bloodDark = hex('#570e20');
  const blood = hex('#a91532');
  const bloodLight = hex('#dc3048');

  // ---------- Blood streak trailing behind ----------

  // A short, tapered streak extending behind the flying body.
  // This is part of the sprite, so it travels with the projectile.
  cv.set(0, 7, bloodDark);
  cv.rect(1, 7, 2, 1, blood);
  cv.rect(3, 7, 2, 1, bloodLight);
  cv.rect(5, 7, 1, 1, blood);

  cv.set(1, 9, bloodDark);
  cv.rect(2, 9, 2, 1, blood);

  cv.set(3, 5, blood);
  cv.set(4, 5, bloodLight);

  cv.set(2, 11, bloodDark);
  cv.set(3, 11, blood);

  // ---------- Head and ballet bun ----------

  // Hair bun.
  drawEllipse(cv, 8, 1, 2, 2, hair);
  cv.set(8, 0, hairLight);

  // Head.
  drawEllipse(cv, 9, 3, 2, 2, skin);
  cv.set(9, 2, skinLight);
  cv.set(10, 3, skinLight);
  cv.set(8, 4, skinDark);

  // Hairline.
  cv.set(7, 2, hair);
  cv.set(8, 2, hair);

  // ---------- Neck ----------

  cv.rect(9, 5, 1, 1, skin);

  // ---------- Arms extended in a limp ballet pose ----------

  // Left arm.
  cv.rect(6, 6, 2, 1, skin);
  cv.set(5, 5, skin);
  cv.set(4, 5, skin);
  cv.set(3, 4, skinLight);
  cv.set(2, 4, skin);

  // Right arm.
  cv.rect(11, 6, 2, 1, skin);
  cv.set(13, 5, skin);
  cv.set(14, 4, skin);
  cv.set(15, 4, skinLight);

  // ---------- Ballet leotard ----------

  cv.rect(8, 6, 4, 3, pinkDark);
  cv.rect(9, 6, 2, 2, pink);
  cv.set(9, 6, pinkLight);
  cv.set(10, 7, pinkLight);

  // ---------- Clearly flared tutu ----------

  // Wide skirt shape.
  cv.set(7, 8, tutu);
  cv.rect(8, 8, 5, 1, pinkLight);
  cv.rect(6, 9, 9, 1, tutu);
  cv.rect(7, 10, 7, 1, pink);

  // Individual pleats.
  cv.set(7, 9, pinkLight);
  cv.set(9, 9, hex('#fff0f6'));
  cv.set(11, 9, pinkLight);
  cv.set(13, 9, hex('#fff0f6'));

  cv.set(8, 10, pinkDark);
  cv.set(11, 10, pinkDark);
  cv.set(13, 10, pinkDark);

  // ---------- Legs in a limp, separated pose ----------

  // Left leg, extended diagonally.
  cv.set(8, 11, skin);
  cv.set(7, 12, skin);
  cv.set(6, 13, skin);
  cv.set(5, 14, skinLight);

  // Right leg.
  cv.set(13, 11, skin);
  cv.set(14, 12, skin);
  cv.set(15, 13, skin);
  cv.set(16, 14, skinLight);

  // Ballet slippers.
  cv.set(4, 14, shoe);
  cv.set(5, 15, shoe);
  cv.set(16, 14, shoe);
  cv.set(17, 15, shoe);

  // Slipper ribbons.
  cv.set(6, 12, pinkDark);
  cv.set(14, 12, pinkDark);

  // ---------- Blood stains on costume ----------

  cv.set(10, 7, blood);
  cv.set(11, 8, bloodLight);
  cv.set(9, 9, bloodDark);

  // A few small droplets around the body.
  cv.set(5, 6, blood);
  cv.set(15, 7, bloodLight);
  cv.set(17, 9, blood);
  cv.set(12, 13, bloodDark);

  // ---------- Dark silhouette outline ----------

  cv.outline(outline);

  return cv.px;
}
