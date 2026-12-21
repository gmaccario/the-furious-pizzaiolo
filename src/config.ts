export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export const PLAYER_SPEED = 220;
export const PIZZA_SPEED = 520;
export const PIZZA_COOLDOWN_MS = 250;
export const PIZZA_LIFETIME_MS = 1200;

export const PLAYER_LIVES = 3;
export const INVULNERABLE_MS = 1000;

export const ENEMY_SCORE = 10;

// ---------- Waves ----------
export const WAVE_BANNER_MS = 1500; // "Wave N" banner before enemies arrive
export const WAVE_BREAK_MS = 2000; // pause after a wave is cleared
export const WAVE_CLEAR_BONUS = 50; // multiplied by wave number
export const WAVES_BEFORE_BOSS = 5; // Step 4: the boss arrives after this wave

export interface WaveSpec {
  count: number; // enemies in the wave
  spawnMs: number; // time between spawns
  speedMin: number;
  speedMax: number;
}

/** Difficulty curve. Tweak the numbers here to rebalance. */
export function getWave(n: number): WaveSpec {
  const i = n - 1;
  return {
    count: 6 + 4 * i,
    spawnMs: Math.max(350, 1300 - 150 * i),
    speedMin: 60 + 10 * i,
    speedMax: 110 + 12 * i,
  };
}
