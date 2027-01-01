import { clearSavedGame, loadGame, saveGame } from '../storage';
import { URL_OPTIONS } from '../urlOptions';
import { AMSTERDAM } from './amsterdam';
import { BERLIN } from './berlin';
import { DATACENTER } from './datacenter';
import { MILAN } from './milan';
import { PARIS } from './paris';
import { ROME } from './rome';
import { WASHINGTON } from './washington';
import type { LevelDef, LevelId } from './types';

export type { BackdropAnim, CanalDef, CrossingDef, EnemyMix, HideoutDef, LevelDef, LevelId, PropPlacement, SolidBox, StorySnap } from './types';

/** All levels, in play order. */
export const LEVELS: Record<LevelId, LevelDef> = {
  rome: ROME,
  milan: MILAN,
  amsterdam: AMSTERDAM,
  paris: PARIS,
  berlin: BERLIN,
  washington: WASHINGTON,
  datacenter: DATACENTER,
};

/**
 * Where the player is in the game: which level, the score they started it with (so a retry
 * restarts from the same score), whether to skip its waves (?boss in the address, or a retry
 * from the boss checkpoint) and the score when its boss arrived (the checkpoint, once reached).
 * Kept here rather than in scene data, so every "restart" button simply replays the current level.
 */
const progress: { level: LevelId; startScore: number; skipToBoss: boolean; bossScore: number | undefined } = {
  level: URL_OPTIONS.level,
  startScore: 0,
  skipToBoss: URL_OPTIONS.skipToBoss,
  bossScore: undefined,
};

/** The level a new game starts at (Rome, unless the address says otherwise). */
export function firstLevel(): LevelDef {
  return LEVELS[URL_OPTIONS.level];
}

export function currentLevel(): LevelDef {
  return LEVELS[progress.level];
}

/** Score a play starts with: the city's, or the checkpoint's when starting at the boss. */
export function levelStartScore(): number {
  return progress.skipToBoss ? (progress.bossScore ?? progress.startScore) : progress.startScore;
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

/** Menu → play: first level, score from zero. A new game replaces the saved one. */
export function startNewGame(): void {
  progress.level = URL_OPTIONS.level;
  progress.startScore = 0;
  progress.skipToBoss = URL_OPTIONS.skipToBoss;
  progress.bossScore = undefined;
  if (!URL_OPTIONS.fromAddress) clearSavedGame();
}

/** The saved game the menu can offer: the city reached and its starting score. */
export function savedGame(): { level: LevelDef; score: number; bossScore?: number } | undefined {
  if (URL_OPTIONS.fromAddress) return undefined;
  const save = loadGame();
  if (!save || !(save.level in LEVELS)) return undefined;
  return { level: LEVELS[save.level as LevelId], score: save.score, bossScore: save.bossScore };
}

/** Menu → continue: the saved city, with the score it was reached with (at its boss, if reached). */
export function continueGame(): boolean {
  const save = savedGame();
  if (!save) return false;
  progress.level = save.level.id;
  progress.startScore = save.score;
  progress.bossScore = save.bossScore;
  progress.skipToBoss = save.bossScore !== undefined;
  return true;
}

/** The boss arrived: remember the checkpoint (and save it), so a loss can retry from here. */
export function reachedBoss(score: number): void {
  if (progress.bossScore !== undefined && progress.skipToBoss) return; // already starting from it
  progress.bossScore = score;
  if (!URL_OPTIONS.fromAddress) saveGame({ level: progress.level, score: progress.startScore, bossScore: score });
}

/** A checkpoint at this city's boss, if the player reached it. */
export function hasBossCheckpoint(): boolean {
  return progress.bossScore !== undefined;
}

/** Game over → retry: from the boss checkpoint, or the whole city again (which drops the checkpoint). */
export function retryLevel(fromBoss: boolean): void {
  progress.skipToBoss = fromBoss && progress.bossScore !== undefined;
  if (progress.skipToBoss) return;
  progress.bossScore = undefined;
  if (!URL_OPTIONS.fromAddress) saveGame({ level: progress.level, score: progress.startScore });
}

/** Level won: save the next city (or, after the last one, clear the save: the game is done). */
export function levelCleared(score: number): void {
  if (URL_OPTIONS.fromAddress) return;
  const next = currentLevel().next;
  if (next) saveGame({ level: next, score });
  else clearSavedGame();
}

/** Level won → on to the next city, keeping the score. */
export function advanceTo(level: LevelId, score: number): void {
  progress.level = level;
  progress.startScore = score;
  progress.skipToBoss = false; // the shortcut only applies to the level you started at
  progress.bossScore = undefined;
}
