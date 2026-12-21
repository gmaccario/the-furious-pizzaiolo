import { URL_OPTIONS } from '../urlOptions';
import { AMSTERDAM } from './amsterdam';
import { MILAN } from './milan';
import { ROME } from './rome';
import type { LevelDef, LevelId } from './types';

export type { CanalDef, CrossingDef, EnemyMix, LevelDef, LevelId, PropPlacement, SolidBox, StorySnap } from './types';

/** All levels, in play order. */
export const LEVELS: Record<LevelId, LevelDef> = {
  rome: ROME,
  milan: MILAN,
  amsterdam: AMSTERDAM,
};

/**
 * Where the player is in the game: which level, the score they started it with (so a retry
 * restarts from the same score) and whether to skip its waves (?boss in the address).
 * Kept here rather than in scene data, so every "restart" button simply replays the current level.
 */
const progress = {
  level: URL_OPTIONS.level as LevelId,
  startScore: 0,
  skipToBoss: URL_OPTIONS.skipToBoss,
};

/** The level a new game starts at (Rome, unless the address says otherwise). */
export function firstLevel(): LevelDef {
  return LEVELS[URL_OPTIONS.level];
}

export function currentLevel(): LevelDef {
  return LEVELS[progress.level];
}

export function levelStartScore(): number {
  return progress.startScore;
}

export function skipToBoss(): boolean {
  return progress.skipToBoss;
}

/**
 * Scene that starts a level freshly entered (from the menu or the previous city): the story
 * snapshots, unless the address skips straight to the boss (then straight to the game).
 */
export function levelEntryScene(): 'Story' | 'Game' {
  return progress.skipToBoss || currentLevel().story.length === 0 ? 'Game' : 'Story';
}

/** Menu → play: first level, score from zero. */
export function startNewGame(): void {
  progress.level = URL_OPTIONS.level;
  progress.startScore = 0;
  progress.skipToBoss = URL_OPTIONS.skipToBoss;
}

/** Level won → on to the next city, keeping the score. */
export function advanceTo(level: LevelId, score: number): void {
  progress.level = level;
  progress.startScore = score;
  progress.skipToBoss = false; // the shortcut only applies to the level you started at
}
