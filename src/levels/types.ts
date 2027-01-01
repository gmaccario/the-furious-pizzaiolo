import type Phaser from 'phaser';
import type { BossCallbacks, FinalBoss } from '../entities/bosses/FinalBoss';
import type { EnemyKind } from '../config';

/** A point on the screen (px). */
export interface ScreenPoint {
  x: number;
  y: number;
}
import type { TextKey } from '../i18n';

export type LevelId = 'rome' | 'milan' | 'amsterdam' | 'paris' | 'berlin' | 'washington' | 'datacenter';

/** A solid box at the base of a prop: nothing walks or flies through it. */
export interface SolidBox {
  w: number;
  h: number;
  /** Raise the box this many px above the prop's base (for props with a front lip). */
  lift?: number;
  /** Shift the box sideways from the prop's centre (props with several feet, like a gate's columns). */
  dx?: number;
}

/** A prop standing in the square: a texture (grey + colour versions) placed by its base. */
export interface PropPlacement {
  key: string;
  x: number;
  y: number;
  shadowW: number;
  solids: SolidBox[];
  /** Animated props: texture keys to cycle through, and how fast. */
  frames?: string[];
  frameMs?: number;
}

/** An animated piece of the background: frames cycled in place, top-left at (x, y) in screen px. */
export interface BackdropAnim {
  frames: string[];
  x: number;
  y: number;
  frameMs: number;
  /** Optional drift (screen px): it glides `dx` across and back every `ms`, bobbing `bob` px. */
  drift?: { dx: number; ms: number; bob?: number };
}

/** A hideout: its base (bottom centre) and which side the way in is on. */
export interface HideoutDef {
  x: number;
  y: number;
  /** The way in faces left (the picture is flipped). Default: right. */
  doorLeft?: boolean;
}

/** Exact fraction of every wave for each kind of racist (adds up to 1). Kinds left out never come. */
export type EnemyMix = Partial<Record<EnemyKind, number>>;

export interface FogDef {
  /** First wave with fog (it lifts after each wave and for the boss). */
  fromWave: number;
  /** Radius of the clear circle around Luigi (px). */
  radius: number;
  /** How thick the fog is outside the circle (0..1). */
  density: number;
}

/**
 * A canal across the square (screen px): nobody walks into the water, except over the bridges;
 * pizzas and insults fly over it. Racists on the wrong side walk to the nearest bridge.
 */
export interface CanalDef {
  /** Top and bottom edges of the water. */
  top: number;
  bottom: number;
  /** Bridges: centre x and deck width. */
  bridges: { x: number; w: number }[];
}

/** Gusts that push everything that flies sideways (Amsterdam). */
export interface WindDef {
  /** First windy wave (calm between waves and for the boss). */
  fromWave: number;
  /** Time between gusts, random in this range (ms). */
  everyMs: [number, number];
  gustMs: number;
  /** Sideways push on pizzas and insults (px/s²). */
  strength: number;
  /** Walking or riding straight into a gust: speed × this (e.g. 0.7). Sideways: in between. */
  against: number;
  /** Straight along with a gust: speed × this (e.g. 1.15). */
  along: number;
}

/** Spots inside the square where racists appear (e.g. coming up the metro stairs). */
export interface Entrances {
  points: { x: number; y: number }[];
  /** Chance (0..1) that a new racist uses one of these instead of a screen edge. */
  share: number;
}

/**
 * Something that races along the crossing lane now and then and runs over whoever is in it,
 * racists and Luigi alike (Rome: a motorcade of auto blu; Milan: the tram).
 */
export interface CrossingDef {
  /** Texture keys of one pass, front first (all face right). Called for each pass. */
  convoy: () => string[];
  speed: number;
  /** Space between vehicles of a convoy (px). */
  gap: number;
  /** Time between passes, random in this range (ms). */
  everyMs: [number, number];
  /** The lane flashes and the warning sounds this long before it arrives (ms). */
  warnMs: number;
  warn: () => void;
  /** Sound as it goes by. */
  pass: () => void;
  /** 'random' each pass, or 'alternate' left/right. */
  direction: 'random' | 'alternate';
}

export interface BossDef {
  create(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks): FinalBoss;
  name: TextKey;
  /** Banner when the fight starts ("Pop the balloons, then hit the nose!"). */
  hint: TextKey;
  /** Banner when the weak spot opens (default: the generic "Weak spot! Hit it!"). */
  exposed?: TextKey;
  /** Banner when a fresh set of armour comes back. */
  rearm: TextKey;
  /** Who the boss calls in (default: the level's enemyMix). */
  minions?: EnemyMix;
  /** What the boss shouts during volleys, picked at random. */
  shouts: TextKey[];
}

/** Everything that makes a level different. The rules of play are the same for every level. */
/** A sprite placed on a story snapshot: photo px (600 × 300), feet at (x, y). */
export interface StorySprite {
  key: string;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}

/** One snapshot of the story: a photo (with sprites, sign, posters, fog on it) and its caption. */
export interface StorySnap {
  /** Texture of the photo: a story backdrop or a city background (cropped to 2:1). */
  photo: string;
  /** For city backgrounds: texture px cut off the top before the 2:1 crop. */
  cropY?: number;
  /** Show the whole picture (fit to the photo's height, centred on a dark ground), not cropped. */
  fit?: boolean;
  caption: TextKey;
  sprites?: StorySprite[];
  /** Text painted on the shop sign (the pizzeria). */
  sign?: string;
  /** Text glowing on a monitor in the photo (the ending's last shot), with a blinking cursor. */
  screen?: string;
  /** Slogans for the election boards, repeated along them. */
  posters?: TextKey[];
  fog?: boolean;
}

export interface LevelDef {
  id: LevelId;
  name: TextKey;
  /** Background texture (with a "-grey" twin): see art/textures.ts. */
  background: string;
  /** The central monument first, then the smaller decor. */
  props: PropPlacement[];
  /** Animated pieces of the skyline, drawn just over the background (Paris: Notre-Dame's flames). */
  backdrop?: BackdropAnim[];
  /** Places Luigi can hide in for a few seconds (Amsterdam's urinals). See HIDEOUT. */
  hideouts?: HideoutDef[];
  /** Texture of the hideouts (default 'urinal'); `<key>-busy` while Luigi is inside. */
  hideoutLook?: string;
  /** What pops up as Luigi goes in (default none) and comes out of a hideout (default "AAAH!"). */
  hideoutSay?: { enter?: TextKey; exit?: TextKey };
  /** Who the racists are in this city, and how many of each. */
  enemyMix: EnemyMix;
  /** Traffic crossing the square along the bottom lane (see CROSSING_LANE). */
  crossing?: CrossingDef;
  /** Fog that hides the square except around Luigi (Milan's nebbia). */
  fog?: FogDef;
  canal?: CanalDef;
  /** Boats sail along the canal and sink when hit (see BOATS). Needs a canal. */
  boats?: boolean;
  wind?: WindDef;
  /** Rain from this wave on (Paris): wet cobbles, Luigi slides. See RAIN. */
  rain?: { fromWave: number };
  /** The casseurs run across the square now and then (Paris). See CASSEURS. */
  casseurs?: boolean;
  /**
   * Techno from this wave on (Berlin): the bass counts in, then the racists rush. See TECHNO.
   * `speakers`: where the sound systems stand (screen px, their base); the pulse rings start there.
   */
  techno?: { fromWave: number; speakers: { x: number; y: number }[] };
  /** Concrete walls rise out of the ground from this wave on and sink again (Berlin). See RISING_WALLS. */
  risingWalls?: { fromWave: number };
  /** TV spotlights sweep the square from this wave on (Washington): Haters in the light are "on air". See SPOTLIGHTS. */
  spotlights?: { fromWave: number };
  /**
   * The rally from this wave on (Washington): speaker stacks (screen px, their base) blast volleys
   * of insults until pizzas knock them out. See RALLY.
   */
  rally?: { fromWave: number; speakers: { x: number; y: number }[] };
  /** Server racks standing in the room (the datacenter), their base in screen px: cover that topples over
   * from `toppleFrom`, and overheats (a pizza cools it) from `overheatFrom`. See SERVER_RACKS. */
  serverRacks?: { spots: ScreenPoint[]; toppleFrom: number; overheatFrom: number };
  /** Power cuts from this wave on (the datacenter): now and then the lights go out. See POWER_CUTS. */
  powerCuts?: { fromWave: number };
  /** Cooling vapour hisses out of the floor vents (screen px) from this wave on. See VAPOUR. */
  vapour?: { fromWave: number; vents: ScreenPoint[] };
  /** Waves before the boss (default WAVES.beforeBoss): the datacenter, the finale, has more. */
  waves?: number;
  /** First wave each kind of the mix comes in (default 1): the datacenter's crew arrives bit by bit. */
  enemyFrom?: Partial<Record<EnemyKind, number>>;
  /** Label of the level's pin on the title map (default: its name). The datacenter is a secret: "?". */
  mapLabel?: TextKey;
  /** Extra places racists come into the square from, besides the screen edges (Milan's metro). */
  entrances?: Entrances;
  boss: BossDef;
  /** The snapshots Luigi sends home before the level (see StoryScene), in order; empty = none. */
  story: StorySnap[];
  /** Subtitle of the "level complete" screen. */
  winSubtitle: TextKey;
  next?: LevelId;
}

/** 'bufala.shout.' × 3 → ['bufala.shout.1', 'bufala.shout.2', 'bufala.shout.3'] */
export function numberedKeys(prefix: string, count: number): TextKey[] {
  return Array.from({ length: count }, (_, i) => `${prefix}${i + 1}` as TextKey);
}
