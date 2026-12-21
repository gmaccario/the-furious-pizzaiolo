import type { TextKey } from './i18n';

export type LevelId = 'rome' | 'milan';

export interface LevelDef {
  id: LevelId;
  /** Background textures: `${piazza}` and `${piazza}-grey`. */
  piazza: string;
  nameKey: TextKey;
  /** Which boss shows up after the waves. */
  boss: 'golem' | 'clown';
  /** Boss texts: name, hint, rearm banner, win subtitle, and the prefix of the numbered shouts. */
  bossName: TextKey;
  bossHint: TextKey;
  bossRearm: TextKey;
  winSubtitle: TextKey;
  shoutPrefix: string;
  shoutCount: number;
  next?: LevelId;
}

export const LEVELS: Record<LevelId, LevelDef> = {
  rome: {
    id: 'rome',
    piazza: 'piazza',
    nameKey: 'level.rome',
    boss: 'golem',
    bossName: 'boss.name',
    bossHint: 'boss.hint',
    bossRearm: 'boss.rearm',
    winSubtitle: 'win.subtitle',
    shoutPrefix: 'boss.promise.',
    shoutCount: 15,
    next: 'milan',
  },
  milan: {
    id: 'milan',
    piazza: 'piazza-milan',
    nameKey: 'level.milan',
    boss: 'clown',
    bossName: 'clown.name',
    bossHint: 'clown.hint',
    bossRearm: 'clown.rearm',
    winSubtitle: 'win.subtitle.milan',
    shoutPrefix: 'clown.shout.',
    shoutCount: 15,
  },
};

/**
 * The level being played, and the score carried over from the previous one.
 * Kept here (not in scene data) so every "restart" button replays the same level.
 */
const fromUrl = new URLSearchParams(location.search).get('level');
/** Where a new game starts: Rome, or Milan with ?level=milan (dev shortcut). */
export const FIRST_LEVEL: LevelId = fromUrl === 'milan' ? 'milan' : 'rome';
let current: LevelId = FIRST_LEVEL;
let carried = 0;

export function currentLevel(): LevelDef {
  return LEVELS[current];
}

/** Score at the start of the current level (kept when retrying it). */
export function carriedScore(): number {
  return carried;
}

export function startLevel(id: LevelId, scoreSoFar = 0): void {
  current = id;
  carried = scoreSoFar;
}
