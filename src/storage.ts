const BEST_KEY = 'bestScore';

export function getBestScore(): number {
  return Number(localStorage.getItem(BEST_KEY)) || 0;
}

/** Saves the score if it's a new record. Returns true when it is. */
export function submitScore(score: number): boolean {
  if (score <= getBestScore()) return false;
  localStorage.setItem(BEST_KEY, String(score));
  return true;
}

// ---------- Saved game: the city reached and the score carried into it ----------

const SAVE_KEY = 'savedGame';

export interface SavedGame {
  level: string;
  /** Score the city was entered with. */
  score: number;
  /** Score when its boss arrived, once reached: Continue then starts at the boss. */
  bossScore?: number;
}

/** The saved game, if there is a valid one (unchecked level id: the levels module validates it). */
export function loadGame(): SavedGame | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Partial<SavedGame> | null;
    if (data && typeof data.level === 'string' && typeof data.score === 'number') {
      const bossScore = typeof data.bossScore === 'number' ? data.bossScore : undefined;
      return { level: data.level, score: data.score, bossScore };
    }
  } catch {
    // corrupt save: ignore it
  }
  return undefined;
}

export function saveGame(game: SavedGame): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(game));
}

export function clearSavedGame(): void {
  localStorage.removeItem(SAVE_KEY);
}
