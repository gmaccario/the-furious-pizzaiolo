import Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, SPOTLIGHTS } from '../config';
import { t } from '../i18n';
import { STREET_TOP } from './City';
import type { GameContext } from './GameContext';

interface Beam {
  /** Where the beam comes from, off the top of the screen. */
  srcX: number;
  /** It sweeps between these x, along y. */
  x0: number;
  x1: number;
  y: number;
  periodMs: number;
  phase: number;
  x: number;
}

/**
 * Washington's TV spotlights: from the level's spotlight wave on, beams sweep back and forth
 * across the square. A Hater whose feet are in a beam is "on air" (a red tally light over his
 * head): pizzas bounce off him, he walks faster and shouts sooner. Lure them into the shadows.
 * The beams stay on for the boss.
 */
export class Spotlights {
  private active = false;
  private readonly beams: Beam[] = [];
  private readonly g: Phaser.GameObjects.Graphics;
  /** Dusk: the square dims a little once the cameras roll, so the pools of light stand out. */
  private readonly dusk: Phaser.GameObjects.Rectangle;
  private readonly tally: Phaser.GameObjects.Graphics;

  constructor(private readonly game: GameContext) {
    const { scene } = game;
    this.dusk = scene.add.rectangle(0, STREET_TOP - 4, GAME_WIDTH, GAME_HEIGHT - STREET_TOP + 4, 0x1b1030, 0).setOrigin(0).setDepth(DEPTH.ground + 0.4);
    this.g = scene.add.graphics().setDepth(DEPTH.ground + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.tally = scene.add.graphics().setDepth(DEPTH.fx - 5);
    const top = STREET_TOP + 50;
    const bottom = GAME_HEIGHT - 50;
    for (let i = 0; i < SPOTLIGHTS.count; i++) {
      const lane = SPOTLIGHTS.count === 1 ? 0.5 : i / (SPOTLIGHTS.count - 1);
      this.beams.push({
        srcX: i % 2 ? GAME_WIDTH - 140 : 140,
        x0: 80,
        x1: GAME_WIDTH - 80,
        y: top + (bottom - top) * (0.25 + lane * 0.5),
        periodMs: Phaser.Math.Between(...SPOTLIGHTS.sweepMs),
        phase: i * Math.PI,
        x: GAME_WIDTH / 2,
      });
    }
  }

  /** Called when a wave starts (and when the game skips straight to the boss). */
  onWaveStart(wave: number): void {
    const def = this.game.level.spotlights;
    if (!def || this.active || wave < def.fromWave) return;
    this.active = true;
    this.game.scene.tweens.add({ targets: this.dusk, fillAlpha: SPOTLIGHTS.dusk, duration: 1500 });
    this.game.scene.time.delayedCall(1800, () => !this.game.isOver && this.game.hud.banner(t('spotlights.banner'), 2200, '#fff1a8'));
  }

  /** True if (x, y) (someone's feet) is in a beam. */
  lit(x: number, y: number): boolean {
    if (!this.active) return false;
    const r = SPOTLIGHTS.radius;
    return this.beams.some((b) => ((x - b.x) / r) ** 2 + ((y - b.y) / (r * 0.45)) ** 2 <= 1);
  }

  /** Racists' speed × this at (x, y): faster in the light. */
  speedFactor(x: number, y: number): number {
    return this.lit(x, y) ? SPOTLIGHTS.speedMul : 1;
  }

  update(time: number): void {
    this.g.clear();
    this.tally.clear();
    if (!this.active || this.game.isOver) return;
    const r = SPOTLIGHTS.radius;
    for (const b of this.beams) {
      const k = (Math.sin((time / b.periodMs) * Math.PI * 2 + b.phase) + 1) / 2;
      b.x = b.x0 + (b.x1 - b.x0) * k;
      // The cone from above, then the pool of light on the ground (brighter in the middle)
      this.g.fillStyle(0xfff4c2, 0.07).fillTriangle(b.srcX - 10, -10, b.srcX + 10, -10, b.x + r * 0.9, b.y).fillTriangle(b.srcX - 10, -10, b.x - r * 0.9, b.y, b.x + r * 0.9, b.y);
      this.g.fillStyle(0xfff0a8, 0.3).fillEllipse(b.x, b.y, r * 2, r * 0.9);
      this.g.fillStyle(0xffffff, 0.18).fillEllipse(b.x, b.y, r * 1.2, r * 0.5);
      this.g.lineStyle(2, 0xfff0a8, 0.5).strokeEllipse(b.x, b.y, r * 2, r * 0.9);
    }
    // On air: a red tally light blinks over every Hater in the light
    const blink = Math.floor(time / 200) % 2 === 0;
    for (const e of this.game.enemies.active()) {
      if (!this.lit(e.x, e.y + 16)) continue;
      this.tally.fillStyle(0x1b1b1f, 1).fillCircle(e.x, e.y - 30, 5);
      this.tally.fillStyle(blink ? 0xff2d2d : 0xa4161a, 1).fillCircle(e.x, e.y - 30, 3.5);
    }
  }
}
