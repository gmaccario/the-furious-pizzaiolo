import type Phaser from 'phaser';
import type { BossCallbacks, FinalBoss } from '../entities/bosses/FinalBoss';
import type { TextKey } from '../i18n';

export type LevelId = 'rome' | 'milan';

/** A solid box at the base of a prop: nothing walks or flies through it. */
export interface SolidBox {
  w: number;
  h: number;
  /** Raise the box this many px above the prop's base (for props with a front lip). */
  lift?: number;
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

export interface BossDef {
  create(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks): FinalBoss;
  name: TextKey;
  /** Banner when the fight starts ("Pop the balloons, then hit the nose!"). */
  hint: TextKey;
  /** Banner when a fresh set of armour comes back. */
  rearm: TextKey;
  /** What the boss shouts during volleys, picked at random. */
  shouts: TextKey[];
}

/** Everything that makes a level different. The rules of play are the same for every level. */
export interface LevelDef {
  id: LevelId;
  name: TextKey;
  /** Background texture (with a "-grey" twin): see art/textures.ts. */
  background: string;
  /** The central monument first, then the smaller decor. */
  props: PropPlacement[];
  boss: BossDef;
  /** Subtitle of the "level complete" screen. */
  winSubtitle: TextKey;
  next?: LevelId;
}

/** 'bufala.shout.' × 3 → ['bufala.shout.1', 'bufala.shout.2', 'bufala.shout.3'] */
export function numberedKeys(prefix: string, count: number): TextKey[] {
  return Array.from({ length: count }, (_, i) => `${prefix}${i + 1}` as TextKey);
}
