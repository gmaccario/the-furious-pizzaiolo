import Phaser from 'phaser';
import {
  BODY_H,
  BODY_W,
  generateGolemBody,
  generateGolemHead,
  generateTentacleSegment,
  HEAD_H,
  HEAD_W,
  TENTACLE_RADII,
  type HeadState,
} from './golemHead';
import {
  CORE_SIZE,
  FLYER_H,
  FLYER_W,
  generateCore,
  generateFlyer,
  generatePoster,
  POSTER_H,
  POSTER_VARIANTS,
  POSTER_W,
} from './bossProps';
import { generatePiazza, PIAZZA_H, PIAZZA_W, toGrey } from './piazza';
import { CHILI, GARLIC, MOKA, POWERUP_PALETTE } from './powerups';
import {
  BALLOON_COLOURS,
  BALLOON_H,
  BALLOON_W,
  CLOWN_H,
  CLOWN_W,
  GADGET_PALETTE,
  generateBalloon,
  generateClown,
  generateFlowerPot,
  POT_H,
  POT_VARIANTS,
  POT_W,
  generateMonument,
  GLOVE,
  MONUMENT_H,
  MONUMENT_W,
  PIE,
  PIE_PALETTE,
  SPRING,
  type ClownState,
} from './milan';
import { NONNA_FRAMES, NONNA_PALETTE, SLIPPER } from './nonna';
import {
  CAFE_TABLE,
  FOUNTAIN_H,
  FOUNTAIN_W,
  generateFountain,
  gridToBuffer,
  PROP_PALETTE,
  AUTO_BLU,
  CAR_COLOURS,
  carGrid,
  SCOOTER,
  SCOOTER_COLOURS,
  scooterGrid,
} from './props';
import {
  BLACKSHIRT,
  BUBBLE,
  characterFrame,
  COP_BLACK,
  COP_BLUE,
  HEART,
  HOODIE,
  LUIGI,
  PALETTE,
  PIGEON,
  PIZZA,
  TATTOO,
  type Facing,
} from './sprites';

/** Every art pixel becomes ART_SCALE x ART_SCALE screen pixels (480x270 logical on a 960x540 screen). */
export const ART_SCALE = 2;

const FACINGS: Facing[] = ['down', 'up', 'side'];

/** Draw a text grid into a new texture. */
function gridTexture(scene: Phaser.Scene, key: string, rows: string[]): void {
  const w = rows[0].length * ART_SCALE;
  const h = rows.length * ART_SCALE;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      ctx.fillStyle = PALETTE[ch];
      ctx.fillRect(x * ART_SCALE, y * ART_SCALE, ART_SCALE, ART_SCALE);
    }),
  );
  tex.refresh();
}

/** Put a logical-resolution RGBA buffer into a texture, scaled up with hard pixels. */
function bufferTexture(scene: Phaser.Scene, key: string, data: Uint8ClampedArray, w: number, h: number): void {
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  small.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data), w, h), 0, 0);

  const tex = scene.textures.createCanvas(key, w * ART_SCALE, h * ART_SCALE)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, w * ART_SCALE, h * ART_SCALE);
  tex.refresh();
}

/** Create all textures + animations. Call once from BootScene. */
export function registerArt(scene: Phaser.Scene): void {
  const characters = [['luigi', LUIGI], ['hoodie', HOODIE], ['blackshirt', BLACKSHIRT], ['tattoo', TATTOO], ['cop-blue', COP_BLUE], ['cop-black', COP_BLACK]] as const;
  for (const [name, art] of characters) {
    for (const facing of FACINGS) {
      for (const frame of [0, 1, 2] as const) {
        gridTexture(scene, `${name}-${facing}-${frame}`, characterFrame(art, facing, frame));
      }
      scene.anims.create({
        key: `${name}-walk-${facing}`,
        frames: [1, 0, 2, 0].map((f) => ({ key: `${name}-${facing}-${f}` })),
        frameRate: 8,
        repeat: -1,
      });
    }
  }

  gridTexture(scene, 'pigeon', PIGEON[0]);
  gridTexture(scene, 'pigeon-1', PIGEON[1]);
  scene.anims.create({
    key: 'pigeon-fly',
    frames: [{ key: 'pigeon' }, { key: 'pigeon-1' }],
    frameRate: 10,
    repeat: -1,
  });

  // Nonna (special attack): two running frames + her slipper
  NONNA_FRAMES.forEach((f, i) =>
    bufferTexture(scene, `nonna-${i}`, gridToBuffer(f, NONNA_PALETTE), f[0].length, f.length),
  );
  bufferTexture(scene, 'nonna-slipper', gridToBuffer(SLIPPER, NONNA_PALETTE), SLIPPER[0].length, SLIPPER.length);
  scene.anims.create({
    key: 'nonna-run',
    frames: [{ key: 'nonna-0' }, { key: 'nonna-1' }],
    frameRate: 12,
    repeat: -1,
  });

  gridTexture(scene, 'pizza', PIZZA);
  gridTexture(scene, 'heart', HEART);
  gridTexture(scene, 'bubble', BUBBLE);

  // Boss head: every expression x crack level ('golem-shout-2', ...)
  for (const state of ['idle', 'shout', 'hurt'] as HeadState[]) {
    for (let cracks = 0; cracks <= 3; cracks++) {
      bufferTexture(scene, `golem-${state}-${cracks}`, generateGolemHead(state, cracks), HEAD_W, HEAD_H);
    }
  }

  bufferTexture(scene, 'golem-body', generateGolemBody(), BODY_W, BODY_H);
  for (const r of new Set(TENTACLE_RADII)) {
    const { px, size } = generateTentacleSegment(r);
    bufferTexture(scene, `tentacle-${r}`, px, size, size);
  }

  // Power-ups (the chili and garlic are also projectiles)
  for (const [key, grid] of [['pu-moka', MOKA], ['pu-chili', CHILI], ['pu-garlic', GARLIC]] as const) {
    bufferTexture(scene, key, gridToBuffer(grid, POWERUP_PALETTE), grid[0].length, grid.length);
  }

  // Lady Bufala's posters, leaflets and weak spot
  for (let v = 0; v < POSTER_VARIANTS; v++) bufferTexture(scene, `poster-${v}`, generatePoster(v), POSTER_W, POSTER_H);
  bufferTexture(scene, 'flyer', generateFlyer(), FLYER_W, FLYER_H);
  bufferTexture(scene, 'core', generateCore(), CORE_SIZE, CORE_SIZE);

  // Il Buffone (Milan boss): faces × tail frames, balloons, pies, spring glove
  for (const state of ['idle', 'shout', 'hurt'] as ClownState[])
    for (const f of [0, 1]) bufferTexture(scene, `clown-${state}-${f}`, generateClown(state, f), CLOWN_W, CLOWN_H);
  for (let v = 0; v < BALLOON_COLOURS.length; v++) bufferTexture(scene, `balloon-${v}`, generateBalloon(v), BALLOON_W, BALLOON_H);
  for (const [key, grid, pal] of [['pie', PIE, PIE_PALETTE], ['spring', SPRING, GADGET_PALETTE], ['glove', GLOVE, GADGET_PALETTE]] as const) {
    bufferTexture(scene, key, gridToBuffer(grid, pal), grid[0].length, grid.length);
  }

  // City squares: 'piazza' is Rome, 'piazza-milan' is Milan
  for (const [key, px] of [['piazza', generatePiazza(7, 'rome')], ['piazza-milan', generatePiazza(7, 'milan')]] as const) {
    bufferTexture(scene, key, px, PIAZZA_W, PIAZZA_H);
    bufferTexture(scene, `${key}-grey`, toGrey(px), PIAZZA_W, PIAZZA_H);
  }

  // Piazza props, each in colour + grey (for "colour comes back")
  const props: [string, Uint8ClampedArray, number, number][] = [
    ['fountain-0', generateFountain(0), FOUNTAIN_W, FOUNTAIN_H],
    ['fountain-1', generateFountain(1), FOUNTAIN_W, FOUNTAIN_H],
    ...Object.keys(SCOOTER_COLOURS).map(
      (c) =>
        [`scooter-${c}`, gridToBuffer(scooterGrid(c), PROP_PALETTE), SCOOTER[0].length, SCOOTER.length] as [
          string,
          Uint8ClampedArray,
          number,
          number,
        ],
    ),
    ['monument', generateMonument(), MONUMENT_W, MONUMENT_H],
    ...Array.from(
      { length: POT_VARIANTS },
      (_, v) => [`pot-${v}`, generateFlowerPot(v), POT_W, POT_H] as [string, Uint8ClampedArray, number, number],
    ),
    ['cafe-table', gridToBuffer(CAFE_TABLE, PROP_PALETTE), CAFE_TABLE[0].length, CAFE_TABLE.length],
  ];
  for (const c of Object.keys(CAR_COLOURS)) {
    const [w, h] = [AUTO_BLU[0].length, AUTO_BLU.length];
    props.push([`car-${c}`, gridToBuffer(carGrid(c), PROP_PALETTE), w, h]);
    props.push([`car-${c}-ride`, gridToBuffer(carGrid(c, true), PROP_PALETTE), w, h]);
  }
  for (const [key, px, w, h] of props) {
    bufferTexture(scene, key, px, w, h);
    bufferTexture(scene, `${key}-grey`, toGrey(px), w, h);
  }
}

/** Facing from an angle (radians): which sprite row to use, and whether to mirror it. */
export function facingFromAngle(angle: number): { facing: Facing; flip: boolean } {
  const deg = Phaser.Math.RadToDeg(Phaser.Math.Angle.Wrap(angle));
  if (deg > 45 && deg < 135) return { facing: 'down', flip: false };
  if (deg < -45 && deg > -135) return { facing: 'up', flip: false };
  return { facing: 'side', flip: Math.abs(deg) >= 90 };
}

/** Walk animation while moving, idle frame when still. */
export function animateCharacter(
  sprite: Phaser.GameObjects.Sprite,
  name: string, // 'luigi' or an EnemyLook
  angle: number,
  moving: boolean,
): void {
  const { facing, flip } = facingFromAngle(angle);
  sprite.setFlipX(flip);
  if (moving) {
    sprite.anims.play(`${name}-walk-${facing}`, true);
  } else {
    sprite.anims.stop();
    sprite.setTexture(`${name}-${facing}-0`);
  }
}
