export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export const PLAYER_SPEED = 220;
export const PIZZA_SPEED = 520;
export const PIZZA_COOLDOWN_MS = 250;
export const PIZZA_LIFETIME_MS = 1200;

export const PLAYER_LIVES = 3;
export const INVULNERABLE_MS = 1000;

/** Enemy kinds. Bomber = basic, Hoodie = tougher. All fictional. */
export const ENEMY_KINDS = {
  racist: { hp: 1, score: 10 },
  hoodie: { hp: 2, score: 20 },
} as const;
export type EnemyKind = keyof typeof ENEMY_KINDS;
export const HIT_STUN_MS = 180; // a non-lethal hit pushes the enemy back for this long
export const HIT_KNOCKBACK = 220;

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
  hoodieChance: number; // 0..1, share of hoodies in the wave
}

/** Difficulty curve. Tweak the numbers here to rebalance. */
export function getWave(n: number): WaveSpec {
  const i = n - 1;
  return {
    count: 6 + 4 * i,
    spawnMs: Math.max(350, 1300 - 150 * i),
    speedMin: 60 + 10 * i,
    speedMax: 110 + 12 * i,
    hoodieChance: Math.min(0.5, 0.1 + 0.1 * i), // 10% in wave 1 → 50% by wave 5
  };
}

// ---------- Boss: The Poster Golem ----------
export const BOSS_HP = 3; // core hits to win; each hit starts a harder phase
export const BOSS_SPEED = [40, 55, 70]; // per phase
export const BOSS_THROW_MS = [2000, 1600, 1200]; // time between volleys, per phase
export const BOSS_VOLLEY = [3, 5, 7]; // flyers per volley, per phase
export const BOSS_FLYER_SPEED = [200, 240, 280];
export const BOSS_SPREAD_DEG = 14; // angle between flyers in a volley
export const BOSS_SUMMON_MS = 5000; // from phase 2: spawns minions this often
export const BOSS_SUMMON_COUNT = 2;
export const BOSS_EXPOSED_MS = 3500; // weak spot window after all posters are torn off
export const POSTER_SCORE = 5;
export const BOSS_SCORE = 1000;
