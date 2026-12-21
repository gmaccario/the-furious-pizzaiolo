export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export const PLAYER_SPEED = 220;
export const PIZZA_SPEED = 520;
export const PIZZA_COOLDOWN_MS = 250;
export const PIZZA_LIFETIME_MS = 1200;

export const PLAYER_LIVES = 3;
export const INVULNERABLE_MS = 1000;

/**
 * Enemy kinds (all fictional). `share` = exact fraction of every wave.
 * Shares must add up to 1; the last kind absorbs any rounding.
 */
export const ENEMY_KINDS = {
  // Charges in a straight line after a "!" wind-up
  cop: { hp: 3, score: 30, share: 0.1, speedMul: 0.9, behavior: 'charger', looks: ['cop-blue', 'cop-black'] },
  // Keeps its distance and shouts insults (speech-bubble projectiles)
  hoodie: { hp: 2, score: 20, share: 0.3, speedMul: 0.9, behavior: 'shouter', looks: ['hoodie'] },
  // Basic: walks straight at Luigi
  blackshirt: { hp: 1, score: 10, share: 0.3, speedMul: 1, behavior: 'walker', looks: ['blackshirt'] },
  // Fast walker
  tattoo: { hp: 1, score: 10, share: 0.3, speedMul: 1.5, behavior: 'walker', looks: ['tattoo'] },
} as const;

/**
 * Power-ups dropped by defeated racists. Moka: carried, used with E / right-click, blows up every
 * racist around. Chili / garlic: for a few seconds Luigi throws them instead of pizzas, much faster.
 */
export const POWERUPS = {
  dropChance: { cop: 0.2, hoodie: 0.12, blackshirt: 0.06, tattoo: 0.06 },
  weights: { moka: 0.3, chili: 0.35, garlic: 0.35 },
  lifetimeMs: 8000, // on the ground
  blinkMs: 3000,
  pickupRange: 28,
  rapidMs: 5000, // chili / garlic duration
  rapidCooldownMs: 85, // instead of PIZZA_COOLDOWN_MS (about 3× faster)
  mokaMax: 3, // mokas Luigi can carry
  mokaFuseMs: 700, // bubbling before the blast
  mokaRadius: 150,
};
export type PowerUpType = keyof typeof POWERUPS.weights;

/** Combo: kills close together raise a score multiplier. */
export const COMBO = {
  windowMs: 2200, // time allowed between kills to keep the combo
  // Kills needed for ×2, ×3, ×4, ×5
  thresholds: [3, 6, 10, 15],
};

/** Nonna special: a meter filled by kills; Q sends her across the square with her slipper. */
export const NONNA = {
  killsToFill: 20,
  runMs: 3200, // time to cross the screen
  freezeMs: 1900, // racists are frozen in fear when she arrives (then they move again)
};

/** Heart pickup: now and then a heart appears in the square and gives back a life. */
export const HEART_PICKUP = {
  everyMs: [15000, 25000], // time between appearances (only while Luigi has lost a life)
  lifetimeMs: 9000, // it disappears if not taken
  blinkMs: 3000, // blinks during its last seconds
  pickupRange: 28, // px from Luigi
};

/** Rideable scooters. */
export const SCOOTER = {
  speedMul: 1.7, // Luigi's speed on the scooter
  mountRange: 60, // how close Luigi must be to get on (px)
  doubleTapMs: 350, // two Space presses within this time = get on
  respawnMs: [15000, 25000], // a new one appears this long after one is used
  maxParked: 2,
  // Free spots where a new scooter can appear [x, y (base)]
  spots: [
    [60, 430],
    [880, 470],
    [340, 520],
    [690, 525],
    [60, 330],
    [910, 320],
  ],
};

/** Rideable "auto blu" (official car): same controls as the scooter, but takes 2 hits. */
export const CAR = {
  hp: 2,
  speedMul: 1.7,
  mountRange: 80,
  respawnMs: [30000, 45000],
  maxParked: 1,
  spots: [
    [830, 335],
    [140, 325],
    [790, 525],
    [250, 515],
  ],
};

/** Cop charge tuning. */
export const COP_CHARGE = {
  range: 280, // starts winding up when Luigi is this close (px)
  windupMs: 550, // "!" + tremble: time to get out of the way
  speed: 440,
  durationMs: 650,
  recoverMs: 650, // dazed after the charge
  cooldownMs: 2500,
};

/** Cop pepper spray: close range, after a short "can up" wind-up, sprays a cone at Luigi. */
export const COP_SPRAY = {
  range: 130, // sprays when Luigi is this close (closer than the charge range)
  reach: 125, // how far the cloud goes (px)
  coneDeg: 24, // half-angle of the cone
  windupMs: 450,
  durationMs: 650,
  cooldownMs: 3500,
};

/** Hoodie shouting tuning. */
export const HOODIE_SHOUT = {
  keepDistance: 230, // preferred distance from Luigi (px)
  everyMs: 2400, // time between shouts (+ random up to 800)
  range: 420, // only shouts when Luigi is this close
  speed: 210, // speech bubble speed
  lifetimeMs: 2600,
};
/** Sprite set names (one per look). */
export type EnemyLook = (typeof ENEMY_KINDS)[EnemyKind]['looks'][number];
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

// ---------- Boss: Lady Bufala (code: PosterGolem) ----------
export const BOSS_HP = 1; // core hits to win: one hit in the mouth ends the level
export const BOSS_SPEED = [40, 55, 70]; // per phase
export const BOSS_THROW_MS = [2000, 1600, 1200]; // time between volleys, per phase
export const BOSS_VOLLEY = [3, 5, 7]; // flyers per volley, per phase
export const BOSS_FLYER_SPEED = [200, 240, 280];
export const BOSS_SPREAD_DEG = 14; // angle between flyers in a volley
export const BOSS_SUMMON_MS = 5000; // spawns minions this often, from the start of the fight
export const BOSS_SUMMON_COUNT = 2;
export const BOSS_MAX_MINIONS = 3; // never more racists than this on screen during the boss fight
export const BOSS_EXPOSED_MS = 3500; // weak spot window after all posters are torn off
export const BOSS_POSTER_ROUNDS = 2; // full sets of posters to tear off before the mouth opens
// Tentacle slam: a shadow marks the spot, then a tentacle smashes down on it
export const BOSS_SLAM_EVERY_MS = 4500;
export const BOSS_SLAM_WARN_MS = 900; // how long the warning shadow shows (time to dodge)
export const BOSS_SLAM_RADIUS = 42; // hit radius on the ground (px)
export const POSTER_SCORE = 5;
export const BOSS_SCORE = 1000;

/** Exact mix for a wave of `count` enemies, shuffled. E.g. 10 → 3 hoodies, 3 black shirts, 4 tattooed. */
export function waveComposition(count: number): EnemyKind[] {
  const kinds = Object.keys(ENEMY_KINDS) as EnemyKind[];
  const list: EnemyKind[] = [];
  kinds.forEach((kind, i) => {
    const n = i === kinds.length - 1 ? count - list.length : Math.round(count * ENEMY_KINDS[kind].share);
    for (let j = 0; j < n; j++) list.push(kind);
  });
  // Fisher-Yates shuffle so the types arrive mixed
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Random kind weighted by share (for boss minions). */
export function randomKind(): EnemyKind {
  let r = Math.random();
  for (const [kind, { share }] of Object.entries(ENEMY_KINDS) as [EnemyKind, { share: number }][]) {
    if ((r -= share) < 0) return kind;
  }
  return 'tattoo';
}
