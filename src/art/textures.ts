import Phaser from 'phaser';
import { ART_SCALE } from '../config';
import { generateMap, MAP_H, MAP_W } from './map';
import * as algo from './bosses/algorithm';
import * as dc from './city/datacenter';
import { CREW_LOOKS, CREW_PALETTE, crewLook, droneFrame } from './crew';
import {
  AMSTERDAM_ART,
  CYCLIST_H,
  CYCLIST_VARIANTS,
  CYCLIST_W,
  generateCyclist,
  generateWindmill,
  WINDMILL_FRAMES,
  WINDMILL_H,
  WINDMILL_W,
  generateUrinal,
  URINAL_H,
  URINAL_W,
  BOAT_SIZE,
  generateBoat,
  generateSwimmer,
  SWIMMER_H,
  SWIMMER_W,
  type BoatKind,
} from './city/amsterdam';
import {
  BLOOD_H,
  BLOOD_VARIANTS,
  BLOOD_W,
  generateBloodStain,
  DEVIL_H,
  DEVIL_W,
  FIREBALL_SIZE,
  generateDevil,
  generateFireball,
  generateWing,
  WING_H,
  WING_PIECES,
  WING_W,
} from './bosses/polderDevil';
import {
  BANGER_H,
  BANGER_W,
  FATBIKE_FRAMES,
  FATBIKE_H,
  FATBIKE_W,
  generateBanger,
  generateFatbike,
  generateRocket,
  ROCKET_H,
  ROCKET_W,
} from './fatbike';
import { BOSS_MOODS, CORE_SIZE, generateCore } from './bosses/common';
import {
  BALLOON_COLOURS,
  BALLOON_H,
  BALLOON_W,
  BUFFONE_H,
  BUFFONE_W,
  generateBalloon,
  generateBuffone,
  PIE,
  PIE_PALETTE,
} from './bosses/ilBuffone';
import {
  BODY_H,
  BODY_W,
  FLYER_H,
  FLYER_W,
  generateBufalaBody,
  generateBufalaHead,
  generateMicrophone,
  MIC_H,
  MIC_W,
  generateFlyer,
  generatePoster,
  generateTentacleSegment,
  HEAD_H,
  HEAD_W,
  POSTER_H,
  POSTER_VARIANTS,
  POSTER_W,
  TENTACLE_RADII,
} from './bosses/ladyBufala';
import {
  generateMetroEntrance,
  generateMonument,
  generateTram,
  generateVedovella,
  METRO_H,
  METRO_W,
  MILAN_ART,
  MONUMENT_H,
  MONUMENT_W,
  TRAM_H,
  TRAM_W,
  VEDOVELLA_FRAMES,
  VEDOVELLA_H,
  VEDOVELLA_W,
} from './city/milan';
import {
  BARRICADE_FRAMES,
  BARRICADE_H,
  BARRICADE_W,
  BISTRO_H,
  BISTRO_W,
  CAROUSEL_FRAMES,
  CAROUSEL_H,
  CAROUSEL_W,
  GAS_CAN,
  generateBarricade,
  generateBistroTable,
  generateCarousel,
  generateMetro,
  generateNotreDameFlames,
  generateMorrisColumn,
  generateSanisette,
  METRO_TRAIN_H,
  METRO_TRAIN_W,
  NOTRE_DAME_FLAME_FRAMES,
  NOTRE_DAME_FLAMES,
  MORRIS_H,
  MORRIS_W,
  PARIS_ART,
  SANISETTE_H,
  SANISETTE_W,
} from './city/paris';
import {
  generateUranium,
  URANIUM_H,
  URANIUM_W,
  generateGoldCoin,
  generateRancid,
  generateMicArmor,
  RANCID_H,
  RANCID_W,
  PRESS_MIC_H,
  PRESS_MIC_VARIANTS,
  PRESS_MIC_W,
  COIN_SIZE,
} from './bosses/misterRancid';
import {
  BERLIN_ART,
  DOENER_FRAMES,
  DOENER_H,
  DOENER_W,
  GATE_H,
  GATE_W,
  generateDoener,
  generateSpeaker,
  generateBrandenburgGate,
  generateUBahn,
  generateUBahnTrain,
  generateWallSegment,
  SPEAKER_FRAMES,
  SPEAKER_H,
  SPEAKER_W,
  UBAHN_H,
  UBAHN_TRAIN_H,
  UBAHN_TRAIN_W,
  UBAHN_W,
  WALL_H,
  WALL_VARIANTS,
  WALL_W,
} from './city/berlin';
import {
  BRUSH_H,
  BRUSH_W,
  BUCKET_H,
  BUCKET_W,
  generateBrush,
  generateMaler,
  generatePaintBucket,
  generateSlab,
  MALER_H,
  MALER_W,
  SLAB_H,
  SLAB_W,
} from './bosses/derMaler';
import {
  CHERRY_H,
  CHERRY_W,
  EYE_FRAMES,
  EYE_H,
  EYE_W,
  generateCherryTree,
  generateProvidenceEye,
  generateUfo,
  UFO_FRAMES,
  UFO_H,
  UFO_VARIANTS,
  UFO_W,
  generateNewsVan,
  generateBlackVan,
  generateObelisk,
  generateRallySpeaker,
  generateSoundRing,
  generateStage,
  generateTacoTruck,
  NEWS_VAN_H,
  NEWS_VAN_W,
  OBELISK_H,
  OBELISK_W,
  RALLY_SPEAKER_FRAMES,
  RALLY_SPEAKER_H,
  RALLY_SPEAKER_W,
  STAGE_FRAMES,
  STAGE_H,
  SOUND_RING_SIZE,
  STAGE_W,
  TACO_TRUCK_FRAMES,
  TACO_TRUCK_H,
  TACO_TRUCK_W,
  WASHINGTON_ART,
} from './city/washington';
import {
  generatePhoneArmor,
  generatePost,
  generateSlime,
  PHONE_H,
  PHONE_VARIANTS,
  PHONE_W,
  POST_H,
  POST_W,
  SLIME_H,
  SLIME_W,
} from './bosses/headlineSlime';
import { generatePiazza, PIAZZA_H, PIAZZA_W, type CityArt } from './city/piazza';
import { FOUNTAIN_H, FOUNTAIN_W, generateFountain, ROME_ART } from './city/rome';
import { NONNA_FRAMES, NONNA_PALETTE, SLIPPER } from './nonna';
import { gridToBuffer, toGrey } from './pixels';
import { CHILI, GARLIC, MOKA, POWERUP_PALETTE } from './powerups';
import { AUTO_BLU, CAFE_TABLE, CAR_COLOURS, carGrid, PROP_PALETTE, SCOOTER, SCOOTER_COLOURS, scooterGrid } from './props';
import {
  BLACKSHIRT,
  BALACLAVA,
  CUGINO,
  IMP,
  GREENSHIRT,
  BERET,
  SHIELDCOP,
  CASSEUR,
  REVOLUTIONARY,
  BOMBER,
  MEGAPHONE,
  MILITIA_NAVY,
  MILITIA_BLACK,
  CAPSHOUTER_BLUE,
  CAPSHOUTER_GREEN,
  HEAVY,
  MILITIA_CAMO,
  HEAVY_CAMO,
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
import { generateCalabria, generateFreePin, generateMonitorRoom, generatePizzeria, generatePosterBoard, PIN_H, PIN_W, SNAP_H, SNAP_W } from './story';

/**
 * Turns all the art data of src/art into Phaser textures and animations. Called once, by BootScene.
 *
 * Texture names used by the game:
 *   characters  luigi-down-0, hoodie-side-2, ...   (+ animations luigi-walk-down, ...)
 *   cities      piazza-rome, piazza-milan, piazza-amsterdam, piazza-paris, piazza-berlin, piazza-washington, piazza-datacenter   (+ "-grey" versions)
 *   props       fountain-0/1, monument, vedovella-0/1, metro, tram, cafe-table, scooter-<colour>, car-<colour>[-ride]
 *               (+ "-grey" versions: colour fades in as the city is freed)
 *   items       pizza, heart, bubble, pigeon, nonna-0/1, nonna-slipper, pu-moka, pu-chili, pu-garlic
 *   bosses      bufala-<mood>-<cracks>, bufala-body, tentacle-<r>, poster-<n>, flyer,
 *               buffone-<mood>-<frame>, balloon-<n>, pie, core (weak spot)
 */
export function registerArt(scene: Phaser.Scene): void {
  registerCharacters(scene);
  registerItems(scene);
  registerCities(scene);
  registerProps(scene);
  registerStory(scene);
  registerAmsterdam(scene);
  registerPolderDevil(scene);
  registerParis(scene);
  registerMisterRancid(scene);
  registerBerlin(scene);
  registerDerMaler(scene);
  registerWashington(scene);
  registerHeadlineSlime(scene);
  registerDatacenter(scene);
  registerAlgorithm(scene);
  registerLadyBufala(scene);
  registerIlBuffone(scene);
  bufferTexture(scene, 'core', generateCore(), CORE_SIZE, CORE_SIZE);
}

// ---------- Low-level helpers ----------

/** Draw a text grid (sprites.ts palette) into a new texture. */
function gridTexture(scene: Phaser.Scene, key: string, rows: string[]): void {
  const tex = scene.textures.createCanvas(key, rows[0].length * ART_SCALE, rows.length * ART_SCALE)!;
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

/** Put an art-resolution RGBA buffer into a texture, scaled up with hard pixels. */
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

/** A text grid with its own palette, as a buffer texture. */
function paletteTexture(scene: Phaser.Scene, key: string, grid: string[], palette: Record<string, string>): void {
  bufferTexture(scene, key, gridToBuffer(grid, palette), grid[0].length, grid.length);
}

/** Colour + grey versions ("key" and "key-grey"), for things that regain colour. */
function colourAndGrey(scene: Phaser.Scene, key: string, data: Uint8ClampedArray, w: number, h: number): void {
  bufferTexture(scene, key, data, w, h);
  bufferTexture(scene, `${key}-grey`, toGrey(data), w, h);
}

function loopAnim(scene: Phaser.Scene, key: string, frames: string[], frameRate: number): void {
  scene.anims.create({ key, frames: frames.map((f) => ({ key: f })), frameRate, repeat: -1 });
}

// ---------- Groups ----------

const FACINGS: Facing[] = ['down', 'up', 'side'];

/** Luigi and the racists: 3 facings × 3 frames, plus a walk animation per facing. */
function registerCharacters(scene: Phaser.Scene): void {
  const characters = [
    ['luigi', LUIGI],
    ['cugino', CUGINO],
    ['hoodie', HOODIE],
    ['blackshirt', BLACKSHIRT],
    ['tattoo', TATTOO],
    ['greenshirt', GREENSHIRT],
    ['balaclava', BALACLAVA],
    ['imp', IMP],
    ['beret', BERET],
    ['shieldcop', SHIELDCOP],
    ['casseur', CASSEUR],
    ['revolutionary', REVOLUTIONARY],
    ['bomber', BOMBER],
    ['megaphone', MEGAPHONE],
    ['militia-navy', MILITIA_NAVY],
    ['militia-black', MILITIA_BLACK],
    ['capshouter-blue', CAPSHOUTER_BLUE],
    ['capshouter-green', CAPSHOUTER_GREEN],
    ['heavy', HEAVY],
    ['militia-camo', MILITIA_CAMO],
    ['heavy-camo', HEAVY_CAMO],
    ['cop-blue', COP_BLUE],
    ['cop-black', COP_BLACK],
  ] as const;
  for (const [name, art] of characters) {
    for (const facing of FACINGS) {
      for (const frame of [0, 1, 2] as const) {
        gridTexture(scene, `${name}-${facing}-${frame}`, characterFrame(art, facing, frame));
      }
      loopAnim(scene, `${name}-walk-${facing}`, [1, 0, 2, 0].map((f) => `${name}-${facing}-${f}`), 8);
    }
  }
}

function registerItems(scene: Phaser.Scene): void {
  gridTexture(scene, 'pizza', PIZZA);
  gridTexture(scene, 'heart', HEART);
  gridTexture(scene, 'bubble', BUBBLE);

  // Defeated racists turn into pigeons
  gridTexture(scene, 'pigeon', PIGEON[0]);
  gridTexture(scene, 'pigeon-1', PIGEON[1]);
  loopAnim(scene, 'pigeon-fly', ['pigeon', 'pigeon-1'], 10);

  // Nonna (special attack): two running frames + her slipper
  NONNA_FRAMES.forEach((f, i) => paletteTexture(scene, `nonna-${i}`, f, NONNA_PALETTE));
  paletteTexture(scene, 'nonna-slipper', SLIPPER, NONNA_PALETTE);
  loopAnim(scene, 'nonna-run', ['nonna-0', 'nonna-1'], 12);

  // Power-ups (the chili and garlic are also projectiles)
  paletteTexture(scene, 'pu-moka', MOKA, POWERUP_PALETTE);
  paletteTexture(scene, 'pu-chili', CHILI, POWERUP_PALETTE);
  paletteTexture(scene, 'pu-garlic', GARLIC, POWERUP_PALETTE);
}

/** City backgrounds, by texture key. */
export const CITY_BACKGROUNDS: Record<string, CityArt> = {
  'piazza-rome': ROME_ART,
  'piazza-milan': MILAN_ART,
  'piazza-amsterdam': AMSTERDAM_ART,
  'piazza-paris': PARIS_ART,
  'piazza-berlin': BERLIN_ART,
  'piazza-washington': WASHINGTON_ART,
  'piazza-datacenter': dc.DATACENTER_ART,
};

function registerCities(scene: Phaser.Scene): void {
  for (const [key, art] of Object.entries(CITY_BACKGROUNDS)) {
    colourAndGrey(scene, key, generatePiazza(art), PIAZZA_W, PIAZZA_H);
  }
}

/** Amsterdam: the fatbike thugs and their fireworks, rush-hour cyclists, the windmill, the krul urinals, the boats. */
function registerAmsterdam(scene: Phaser.Scene): void {
  for (let f = 0; f < FATBIKE_FRAMES; f++) bufferTexture(scene, `fatbike-${f}`, generateFatbike(f), FATBIKE_W, FATBIKE_H);
  bufferTexture(scene, 'fatbike-empty', generateFatbike(0, false), FATBIKE_W, FATBIKE_H);
  bufferTexture(scene, 'rocket', generateRocket(), ROCKET_W, ROCKET_H);
  bufferTexture(scene, 'banger', generateBanger(), BANGER_W, BANGER_H);
  for (let v = 0; v < CYCLIST_VARIANTS; v++) colourAndGrey(scene, `cyclist-${v}`, generateCyclist(v), CYCLIST_W, CYCLIST_H);
  for (let f = 0; f < WINDMILL_FRAMES; f++) colourAndGrey(scene, `windmill-${f}`, generateWindmill(f), WINDMILL_W, WINDMILL_H);
  colourAndGrey(scene, 'urinal', generateUrinal(false), URINAL_W, URINAL_H);
  colourAndGrey(scene, 'urinal-busy', generateUrinal(true), URINAL_W, URINAL_H);
  for (const kind of ['small', 'medium', 'big'] as BoatKind[]) {
    const { w, h } = BOAT_SIZE[kind];
    colourAndGrey(scene, `boat-${kind}`, generateBoat(kind), w, h);
  }
  for (let i = 0; i < 3; i++) bufferTexture(scene, `swimmer-${i}`, generateSwimmer(i), SWIMMER_W, SWIMMER_H);
}

/** Amsterdam's boss: every expression × frame ('devil-shout-1', ...), wing pieces, fireball, blood stains. */
function registerPolderDevil(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS) {
    for (const frame of [0, 1]) bufferTexture(scene, `devil-${mood}-${frame}`, generateDevil(mood, frame), DEVIL_W, DEVIL_H);
  }
  for (let p = 0; p < WING_PIECES; p++) bufferTexture(scene, `devil-wing-${p}`, generateWing(p), WING_W, WING_H);
  bufferTexture(scene, 'fireball', generateFireball(), FIREBALL_SIZE, FIREBALL_SIZE);
  for (let v = 0; v < BLOOD_VARIANTS; v++) bufferTexture(scene, `blood-${v}`, generateBloodStain(v), BLOOD_W, BLOOD_H);
}

/** Paris: the carousel, café tables, Morris columns, the sanisettes, the casseurs' barricade, tear gas. */
function registerParis(scene: Phaser.Scene): void {
  for (let f = 0; f < CAROUSEL_FRAMES; f++) colourAndGrey(scene, `carousel-${f}`, generateCarousel(f), CAROUSEL_W, CAROUSEL_H);
  colourAndGrey(scene, 'bistro', generateBistroTable(), BISTRO_W, BISTRO_H);
  colourAndGrey(scene, 'metro-train', generateMetro(), METRO_TRAIN_W, METRO_TRAIN_H);
  for (let f = 0; f < NOTRE_DAME_FLAME_FRAMES; f++)
    colourAndGrey(scene, `notre-dame-fire-${f}`, generateNotreDameFlames(f), NOTRE_DAME_FLAMES.w, NOTRE_DAME_FLAMES.h);
  colourAndGrey(scene, 'morris', generateMorrisColumn(), MORRIS_W, MORRIS_H);
  colourAndGrey(scene, 'sanisette', generateSanisette(false), SANISETTE_W, SANISETTE_H);
  colourAndGrey(scene, 'sanisette-busy', generateSanisette(true), SANISETTE_W, SANISETTE_H);
  for (let f = 0; f < BARRICADE_FRAMES; f++) bufferTexture(scene, `barricade-${f}`, generateBarricade(f), BARRICADE_W, BARRICADE_H);
  loopAnim(scene, 'barricade-burn', ['barricade-0', 'barricade-1'], 8);
  gridTexture(scene, 'gas-can', GAS_CAN);
}

/** Paris's boss: every expression × frame, uranium in hand or not ('rancid-shout-1', 'rancid-shout-1-empty'), press microphones, uranium, gold coin. */
function registerMisterRancid(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS) {
    for (const frame of [0, 1]) {
      bufferTexture(scene, `rancid-${mood}-${frame}`, generateRancid(mood, frame, 'full'), RANCID_W, RANCID_H);
      bufferTexture(scene, `rancid-${mood}-${frame}-empty`, generateRancid(mood, frame, 'empty'), RANCID_W, RANCID_H);
    }
  }
  for (let v = 0; v < PRESS_MIC_VARIANTS; v++) bufferTexture(scene, `press-mic-${v}`, generateMicArmor(v), PRESS_MIC_W, PRESS_MIC_H);
  bufferTexture(scene, 'uranium', generateUranium(), URANIUM_W, URANIUM_H);
  bufferTexture(scene, 'gold-coin', generateGoldCoin(), COIN_SIZE, COIN_SIZE);
}

/** Berlin: the Brandenburg Gate, the Wall segments (fixed ones and the rising ones), the U-Bahn entrance and its yellow train, the döner stand, the speakers. */
function registerBerlin(scene: Phaser.Scene): void {
  for (let v = 0; v < WALL_VARIANTS; v++) colourAndGrey(scene, `berlin-wall-${v}`, generateWallSegment(v), WALL_W, WALL_H);
  colourAndGrey(scene, 'brandenburg-gate', generateBrandenburgGate(), GATE_W, GATE_H);
  colourAndGrey(scene, 'ubahn', generateUBahn(), UBAHN_W, UBAHN_H);
  colourAndGrey(scene, 'ubahn-train', generateUBahnTrain(), UBAHN_TRAIN_W, UBAHN_TRAIN_H);
  for (let f = 0; f < DOENER_FRAMES; f++) colourAndGrey(scene, `doener-${f}`, generateDoener(f), DOENER_W, DOENER_H);
  for (let f = 0; f < SPEAKER_FRAMES; f++) colourAndGrey(scene, `speaker-${f}`, generateSpeaker(f), SPEAKER_W, SPEAKER_H);
}

/** Berlin's boss: every expression × frame, cannon loaded or just fired ('maler-shout-1', 'maler-shout-1-fired'), slabs, brush, bucket. */
function registerDerMaler(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS) {
    for (const frame of [0, 1]) {
      bufferTexture(scene, `maler-${mood}-${frame}`, generateMaler(mood, frame, 'loaded'), MALER_W, MALER_H);
      bufferTexture(scene, `maler-${mood}-${frame}-fired`, generateMaler(mood, frame, 'fired'), MALER_W, MALER_H);
    }
  }
  for (let v = 0; v < 6; v++) bufferTexture(scene, `maler-slab-${v}`, generateSlab(v, v % 3), SLAB_W, SLAB_H);
  bufferTexture(scene, 'maler-brush', generateBrush(), BRUSH_W, BRUSH_H);
  bufferTexture(scene, 'paint-bucket', generatePaintBucket(), BUCKET_W, BUCKET_H);
}

/** Washington: the obelisk, the rally stage and its speakers (working, pumping, knocked out), the taco truck, news vans, cherry trees. */
function registerWashington(scene: Phaser.Scene): void {
  colourAndGrey(scene, 'obelisk', generateObelisk(), OBELISK_W, OBELISK_H);
  for (let f = 0; f < STAGE_FRAMES; f++) colourAndGrey(scene, `rally-stage-${f}`, generateStage(f), STAGE_W, STAGE_H);
  bufferTexture(scene, 'sound-ring', generateSoundRing(), SOUND_RING_SIZE, SOUND_RING_SIZE);
  for (let f = 0; f < RALLY_SPEAKER_FRAMES; f++) bufferTexture(scene, `rally-speaker-${f}`, generateRallySpeaker(f), RALLY_SPEAKER_W, RALLY_SPEAKER_H);
  for (let f = 0; f < TACO_TRUCK_FRAMES; f++) colourAndGrey(scene, `taco-truck-${f}`, generateTacoTruck(f), TACO_TRUCK_W, TACO_TRUCK_H);
  for (let v = 0; v < 2; v++) colourAndGrey(scene, `news-van-${v}`, generateNewsVan(v), NEWS_VAN_W, NEWS_VAN_H);
  colourAndGrey(scene, 'black-van', generateBlackVan(), NEWS_VAN_W, NEWS_VAN_H);
  colourAndGrey(scene, 'cherry-tree', generateCherryTree(), CHERRY_W, CHERRY_H);
  for (let f = 0; f < EYE_FRAMES; f++) colourAndGrey(scene, `providence-eye-${f}`, generateProvidenceEye(f), EYE_W, EYE_H);
  for (let v = 0; v < UFO_VARIANTS; v++)
    for (let f = 0; f < UFO_FRAMES; f++) colourAndGrey(scene, `ufo-${v}-${f}`, generateUfo(v, f), UFO_W, UFO_H);
}

/** Washington's boss: every expression × frame ('slime-shout-1'), its phones, the angry post. */
function registerHeadlineSlime(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS) {
    for (const frame of [0, 1]) bufferTexture(scene, `slime-${mood}-${frame}`, generateSlime(mood, frame), SLIME_W, SLIME_H);
  }
  for (let v = 0; v < PHONE_VARIANTS; v++) bufferTexture(scene, `phone-${v}`, generatePhoneArmor(v), PHONE_W, PHONE_H);
  bufferTexture(scene, 'angry-post', generatePost(), POST_W, POST_H);
}

/** Backdrops of the story snapshots (StoryScene). */
function registerStory(scene: Phaser.Scene): void {
  bufferTexture(scene, 'title-map', generateMap(), MAP_W, MAP_H);
  bufferTexture(scene, 'story-calabria', generateCalabria(), SNAP_W, SNAP_H);
  bufferTexture(scene, 'story-pizzeria', generatePizzeria(), SNAP_W, SNAP_H);
  bufferTexture(scene, 'story-posters', generatePosterBoard(), SNAP_W, SNAP_H);
}

function registerProps(scene: Phaser.Scene): void {
  colourAndGrey(scene, 'fountain-0', generateFountain(0), FOUNTAIN_W, FOUNTAIN_H);
  colourAndGrey(scene, 'fountain-1', generateFountain(1), FOUNTAIN_W, FOUNTAIN_H);
  colourAndGrey(scene, 'monument', generateMonument(), MONUMENT_W, MONUMENT_H);
  for (let f = 0; f < VEDOVELLA_FRAMES; f++) colourAndGrey(scene, `vedovella-${f}`, generateVedovella(f), VEDOVELLA_W, VEDOVELLA_H);
  colourAndGrey(scene, 'metro', generateMetroEntrance(), METRO_W, METRO_H);
  colourAndGrey(scene, 'tram', generateTram(), TRAM_W, TRAM_H);
  colourAndGrey(scene, 'cafe-table', gridToBuffer(CAFE_TABLE, PROP_PALETTE), CAFE_TABLE[0].length, CAFE_TABLE.length);

  for (const c of Object.keys(SCOOTER_COLOURS)) {
    colourAndGrey(scene, `scooter-${c}`, gridToBuffer(scooterGrid(c), PROP_PALETTE), SCOOTER[0].length, SCOOTER.length);
  }
  const [cw, ch] = [AUTO_BLU[0].length, AUTO_BLU.length];
  for (const c of Object.keys(CAR_COLOURS)) {
    colourAndGrey(scene, `car-${c}`, gridToBuffer(carGrid(c), PROP_PALETTE), cw, ch);
    colourAndGrey(scene, `car-${c}-ride`, gridToBuffer(carGrid(c, true), PROP_PALETTE), cw, ch); // see-through windows
  }
}

/** Rome's boss: every expression × crack level ('bufala-shout-2', ...), body, tentacles, posters, leaflets. */
function registerLadyBufala(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS) {
    for (let cracks = 0; cracks <= 3; cracks++) {
      bufferTexture(scene, `bufala-${mood}-${cracks}`, generateBufalaHead(mood, cracks), HEAD_W, HEAD_H);
    }
  }
  bufferTexture(scene, 'bufala-body', generateBufalaBody(), BODY_W, BODY_H);
  bufferTexture(scene, 'microphone', generateMicrophone(), MIC_W, MIC_H);
  for (const r of new Set(TENTACLE_RADII)) {
    const { px, size } = generateTentacleSegment(r);
    bufferTexture(scene, `tentacle-${r}`, px, size, size);
  }
  for (let v = 0; v < POSTER_VARIANTS; v++) bufferTexture(scene, `poster-${v}`, generatePoster(v), POSTER_W, POSTER_H);
  bufferTexture(scene, 'flyer', generateFlyer(), FLYER_W, FLYER_H);
}

/** Milan's boss: every expression × tail frame ('buffone-idle-1', ...), balloons, pie. */
function registerIlBuffone(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS) {
    for (const frame of [0, 1]) {
      bufferTexture(scene, `buffone-${mood}-${frame}`, generateBuffone(mood, frame), BUFFONE_W, BUFFONE_H);
    }
  }
  for (let v = 0; v < BALLOON_COLOURS.length; v++) bufferTexture(scene, `balloon-${v}`, generateBalloon(v), BALLOON_W, BALLOON_H);
  paletteTexture(scene, 'pie', PIE, PIE_PALETTE);
}

/**
 * The datacenter: its crew (bot, troll, robodog, drone, like: 3 facings × 3 frames + walks; the
 * drone also 'drone-high-<f>' / 'drone-low-<f>'), the server racks standing and fallen, the
 * Incognito pods ('incognito-pod', '-busy'), and the
 * moving parts of the back wall (fans, monitors, LEDs, the ring).
 */
function registerDatacenter(scene: Phaser.Scene): void {
  for (const name of CREW_LOOKS) {
    for (const facing of FACINGS) {
      for (const frame of [0, 1, 2] as const) paletteTexture(scene, `${name}-${facing}-${frame}`, crewLook(name, facing, frame), CREW_PALETTE);
      loopAnim(scene, `${name}-walk-${facing}`, [1, 0, 2, 0].map((f) => `${name}-${facing}-${f}`), 8);
    }
  }
  for (const low of [false, true]) for (const f of [0, 1]) paletteTexture(scene, `drone-${low ? 'low' : 'high'}-${f}`, droneFrame(low, f), CREW_PALETTE);

  colourAndGrey(scene, 'server-rack', dc.generateServerRack(), dc.RACK_W, dc.RACK_H);
  colourAndGrey(scene, 'server-rack-fallen', dc.generateFallenRack(), dc.FALLEN_W, dc.FALLEN_H);
  colourAndGrey(scene, 'incognito-pod', dc.generateIncognitoPod(false), dc.POD_W, dc.POD_H);
  colourAndGrey(scene, 'incognito-pod-busy', dc.generateIncognitoPod(true), dc.POD_W, dc.POD_H);
  for (let f = 0; f < dc.FAN_FRAMES; f++) colourAndGrey(scene, `dc-fan-${f}`, dc.generateFan(f), dc.FAN_SIZE, dc.FAN_SIZE);
  dc.SCREENS.forEach((_, i) => {
    for (let f = 0; f < dc.MONITOR_FRAMES; f++) colourAndGrey(scene, `dc-monitor-${i}-${f}`, dc.generateMonitorFlicker(f, i % 2 === 0), dc.SCREEN_W, dc.SCREEN_H);
  });
  for (let f = 0; f < dc.LED_FRAMES; f++) colourAndGrey(scene, `dc-leds-${f}`, dc.generateLedBlink(f), dc.LEDS_AREA.w, dc.LEDS_AREA.h);
  for (let f = 0; f < dc.RING_FRAMES; f++) colourAndGrey(scene, `dc-ring-${f}`, dc.generateRingPulse(f), dc.RING_BOX.w, dc.RING_BOX.h);

  // The ending: the dark monitor, the green pins of the freed places
  bufferTexture(scene, 'story-monitor', generateMonitorRoom(), SNAP_W, SNAP_H);
  bufferTexture(scene, 'pin-free', generateFreePin(), PIN_W, PIN_H);
}

/**
 * The datacenter's boss: every expression × frame ('algorithm-shout-1'), rebooting
 * ('algorithm-reboot-<f>'), its firewall shards, the strings of code ('code-<letter>-<f>') and the
 * letters they pop ('code-letter-<letter>'), the reticle, and the earlier bosses as holograms.
 */
function registerAlgorithm(scene: Phaser.Scene): void {
  for (const mood of BOSS_MOODS)
    for (const frame of [0, 1]) bufferTexture(scene, `algorithm-${mood}-${frame}`, algo.generateAlgorithm(mood, frame), algo.ALGO_W, algo.ALGO_H);
  for (const frame of [0, 1]) bufferTexture(scene, `algorithm-reboot-${frame}`, algo.generateAlgorithm('idle', frame, 'rebooting'), algo.ALGO_W, algo.ALGO_H);
  for (let v = 0; v < algo.SHARD_VARIANTS; v++) bufferTexture(scene, `firewall-${v}`, algo.generateFirewallShard(v), algo.SHARD_W, algo.SHARD_H);
  for (const ch of algo.CODE_LETTERS) {
    for (const f of [0, 1]) bufferTexture(scene, `code-${ch}-${f}`, algo.generateCodeString(ch, f), algo.CODE_W, algo.CODE_H);
    bufferTexture(scene, `code-letter-${ch}`, algo.generateCodeLetter(ch), algo.LETTER_W, algo.LETTER_H);
  }
  bufferTexture(scene, 'reticle', algo.generateReticle(), algo.RETICLE_SIZE, algo.RETICLE_SIZE);
  const holograms: [string, Uint8ClampedArray, number, number][] = [
    ['holo-bufala', generateBufalaHead('shout', 0), HEAD_W, HEAD_H],
    ['holo-buffone', generateBuffone('shout', 0), BUFFONE_W, BUFFONE_H],
    ['holo-devil', generateDevil('shout', 0), DEVIL_W, DEVIL_H],
    ['holo-rancid', generateRancid('shout', 0, 'full'), RANCID_W, RANCID_H],
    ['holo-maler', generateMaler('shout', 0, 'loaded'), MALER_W, MALER_H],
    ['holo-slime', generateSlime('shout', 0), SLIME_W, SLIME_H],
  ];
  holograms.forEach(([key, px, w, h], i) => bufferTexture(scene, key, algo.hologram(px, w, h, i + 3), w, h));
}
