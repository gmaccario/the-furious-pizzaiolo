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
