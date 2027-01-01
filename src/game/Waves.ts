import { sfx } from '../audio';
import { BOSS, WAVE_CURVE, WAVES, type EnemyKind } from '../config';
import type { LevelDef } from '../levels/types';
import { reachedBoss, type EnemyMix } from '../levels';
import { t } from '../i18n';
import type { GameContext } from './GameContext';

/** A wave's numbers, from the difficulty curve in config. */
export interface WaveSpec {
  count: number;
  spawnMs: number;
  speedMin: number;
  speedMax: number;
}

export function waveSpec(n: number): WaveSpec {
  return {
    count: WAVE_CURVE.count(n),
    spawnMs: WAVE_CURVE.spawnMs(n),
    speedMin: WAVE_CURVE.speedMin(n),
    speedMax: WAVE_CURVE.speedMax(n),
  };
}

/**
 * Level flow: wave 1 … the level's last wave (WAVES.beforeBoss unless it says otherwise), each
 * cleared wave brings back some colour, then the boss.
 */
export class Waves {
  /** Current wave number (0 before the first). */
  wave = 0;
  /** Enemies of the current wave not spawned yet (-1 once the wave is cleared). */
  private toSpawn = 0;

  constructor(private readonly game: GameContext) {}

  /** Waves before the boss in this level. */
  get last(): number {
    return this.game.level.waves ?? WAVES.beforeBoss;
  }

  start(n: number): void {
    const { scene, hud, enemies } = this.game;
    const spec = waveSpec(n);
    this.wave = n;
    this.toSpawn = spec.count;
    enemies.setPace(spec);
    this.game.fog.onWaveStart(n);
    this.game.wind.onWaveStart(n);
    this.game.rain.onWaveStart(n);
    this.game.casseurs.onWaveStart(n);
    this.game.techno.onWaveStart(n);
    this.game.risingWalls.onWaveStart(n);
    this.game.spotlights.onWaveStart(n);
    this.game.rally.onWaveStart(n);
    this.game.serverRacks.onWaveStart(n);
    this.game.powerCuts.onWaveStart(n);
    this.game.vapour.onWaveStart(n);
    const mix = mixForWave(this.game.level, n);
    const queue = waveComposition(spec.count, mix);
    hud.setWave(n);
    hud.banner(t('hud.wave', { n }), WAVES.bannerMs, '#ffd166');
    sfx.waveStart();

    scene.time.delayedCall(WAVES.bannerMs, () => {
      scene.time.addEvent({
        delay: spec.spawnMs,
        repeat: spec.count - 1,
        startAt: spec.spawnMs, // first enemy right away
        callback: () => {
          if (this.game.isOver) return;
          enemies.spawn(queue.pop() ?? randomKind(mix));
          this.toSpawn--;
        },
      });
    });
  }

  /** Straight to the boss (?boss in the address): the city already looks almost free. */
  skipToBoss(): void {
    this.wave = this.last;
    this.game.city.setColourNow(this.wave / (this.last + 1));
    this.game.rain.onWaveStart(this.wave); // already pouring, if it would be by now
    this.game.techno.onWaveStart(this.wave); // and the bass already pumping
    this.game.spotlights.onWaveStart(this.wave); // and the cameras already rolling
    this.startBoss();
  }

  /** Call after any enemy is removed: the wave ends when all have spawned and none are left. */
  checkCleared(): void {
    const { game } = this;
    if (game.isOver || game.bossFight.started || this.toSpawn > 0 || game.enemies.count > 0) return;

    this.toSpawn = -1; // don't clear the same wave twice
    game.fog.lift();
    game.wind.lift();
    game.powerCuts.lift();
    const bonus = WAVES.clearBonus * this.wave;
    game.city.setColour(this.wave / (this.last + 1));
    game.addScore(bonus);
    game.hud.banner(t('wave.cleared', { bonus }), WAVES.breakMs - 200, '#80ed99');
    sfx.waveClear();
    // A breather: a heart back for each cleared wave
    for (let i = 0; i < WAVES.clearHeal; i++) if (game.player.heal()) sfx.heartPickup();

    game.scene.time.delayedCall(WAVES.breakMs, () => {
      if (game.isOver) return;
      if (this.wave >= this.last) this.startBoss();
      else this.start(this.wave + 1);
    });
  }

  private startBoss(): void {
    reachedBoss(this.game.currentScore); // checkpoint: a game over can retry from here
    this.game.enemies.setPace(waveSpec(BOSS.minionWave)); // how fast the minions it calls walk
    this.game.risingWalls.stop(); // Berlin: the walls sink for the boss (the techno plays on)
    this.game.rally.stop(); // Washington: the rally is over (the spotlights stay on)
    this.game.serverRacks.stop(); // the datacenter: the racks stand still, the lights stay on, the vents close
    this.game.powerCuts.stop();
    this.game.vapour.stop();
    this.game.bossFight.start();
  }
}

/**
 * The level's mix for wave n: kinds that come later (the level's `enemyFrom`) are left out, the
 * others share their place in proportion.
 */
export function mixForWave(level: LevelDef, n: number): EnemyMix {
  const from = level.enemyFrom ?? {};
  const kinds = (Object.keys(level.enemyMix) as EnemyKind[]).filter((k) => (from[k] ?? 1) <= n);
  const total = kinds.reduce((sum, k) => sum + (level.enemyMix[k] ?? 0), 0);
  if (!kinds.length || total <= 0) return level.enemyMix;
  return Object.fromEntries(kinds.map((k) => [k, (level.enemyMix[k] ?? 0) / total]));
}

/**
 * Exact mix for a wave of `count` enemies, shuffled. The last kind takes the rounding.
 * E.g. Rome, 10 → 1 cop, 3 hoodies, 3 black shirts, 3 tattooed.
 */
export function waveComposition(count: number, mix: EnemyMix): EnemyKind[] {
  const kinds = Object.keys(mix) as EnemyKind[];
  const list: EnemyKind[] = [];
  kinds.forEach((kind, i) => {
    const n = i === kinds.length - 1 ? count - list.length : Math.round(count * (mix[kind] ?? 0));
    for (let j = 0; j < n; j++) list.push(kind);
  });
  // Fisher-Yates shuffle so the types arrive mixed
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** One kind at random, weighted by the mix (for boss minions). */
export function randomKind(mix: EnemyMix): EnemyKind {
  const entries = Object.entries(mix) as [EnemyKind, number][];
  let r = Math.random();
  for (const [kind, share] of entries) if ((r -= share) < 0) return kind;
  return entries[entries.length - 1][0];
}
