import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, RAIN, WAVES } from '../config';
import { spray } from '../fx';
import { t } from '../i18n';
import { STREET_TOP } from './City';
import type { GameContext } from './GameContext';

interface Puddle {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/**
 * Paris's rain: from the level's rain wave on it pours, and keeps pouring to the end (boss
 * included). The wet cobbles make Luigi slide: his speed follows the keys a little late
 * (`grip`), so he drifts when he changes direction. Puddles form on the square and splash
 * when he runs through them.
 */
export class Rain {
  private wet = false;
  private readonly drops: Phaser.GameObjects.Rectangle[] = [];
  private readonly puddles: Puddle[] = [];
  private lastSplash = 0;

  constructor(private readonly game: GameContext) {}

  /** How fast Luigi's speed follows the keys (per second): Infinity when dry (no sliding). */
  get grip(): number {
    return this.wet ? RAIN.grip : Number.POSITIVE_INFINITY;
  }

  /** Called when a wave starts (and when the game skips straight to the boss). */
  onWaveStart(wave: number): void {
    const def = this.game.level.rain;
    if (!def || this.wet || wave < def.fromWave) return;
    this.wet = true;
    const { scene } = this.game;
    scene.time.delayedCall(WAVES.bannerMs, () => !this.game.isOver && this.game.hud.banner(t('rain.banner'), 1400, '#bde0fe'));
    sfx.rain();

    // A grey-blue veil over the square, and the rain falling through it
    const gloom = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1b2a40, 0).setOrigin(0).setDepth(DEPTH.fx - 8);
    scene.tweens.add({ targets: gloom, fillAlpha: 0.16, duration: 2500 });
    for (let i = 0; i < RAIN.drops; i++) {
      const drop = scene.add
        .rectangle(Phaser.Math.Between(0, GAME_WIDTH + 60), Phaser.Math.Between(-GAME_HEIGHT, GAME_HEIGHT), 2, Phaser.Math.Between(8, 14), 0xbde0fe, 0)
        .setDepth(DEPTH.fx - 7)
        .setAngle(12);
      scene.tweens.add({ targets: drop, fillAlpha: Phaser.Math.FloatBetween(0.35, 0.6), duration: 1500, delay: Phaser.Math.Between(0, 2000) });
      drop.setData('speed', Phaser.Math.Between(520, 700));
      this.drops.push(drop);
    }
    this.makePuddles();
  }

  update(time: number, delta: number): void {
    if (!this.wet) return;
    const dt = delta / 1000;
    for (const d of this.drops) {
      const v = d.getData('speed') as number;
      d.y += v * dt;
      d.x -= v * 0.21 * dt; // slanted, like the drops
      if (d.y > GAME_HEIGHT + 10) {
        // Landed: a tiny splash on the ground now and then, then back to the top
        if (d.y > STREET_TOP && Math.random() < 0.15) this.ripple(d.x, GAME_HEIGHT - Phaser.Math.Between(0, GAME_HEIGHT - STREET_TOP));
        d.setPosition(Phaser.Math.Between(0, GAME_WIDTH + 60), Phaser.Math.Between(-60, -10));
      }
    }
    this.splashUnderLuigi(time);
  }

  // ---------- Internals ----------

  /** Puddles in free spots of the square (not under the props), drawn on the ground. */
  private makePuddles(): void {
    const { scene, city } = this.game;
    const g = scene.add.graphics().setDepth(DEPTH.ground).setAlpha(0);
    for (let tries = 0; this.puddles.length < RAIN.puddles && tries < 200; tries++) {
      const p: Puddle = {
        x: Phaser.Math.Between(50, GAME_WIDTH - 50),
        y: Phaser.Math.Between(STREET_TOP + 40, GAME_HEIGHT - 20),
        rx: Phaser.Math.Between(22, 40),
        ry: Phaser.Math.Between(8, 13),
      };
      const box = new Phaser.Geom.Rectangle(p.x - p.rx - 10, p.y - p.ry - 10, p.rx * 2 + 20, p.ry * 2 + 20);
      if (city.propBounds.some((r) => Phaser.Geom.Rectangle.Overlaps(r, box))) continue;
      if (this.puddles.some((q) => Math.abs(q.x - p.x) < q.rx + p.rx + 20 && Math.abs(q.y - p.y) < 40)) continue;
      this.puddles.push(p);
      g.fillStyle(0x3d5a80, 0.45).fillEllipse(p.x, p.y, p.rx * 2, p.ry * 2);
      g.fillStyle(0x98c1d9, 0.35).fillEllipse(p.x - p.rx * 0.25, p.y - p.ry * 0.3, p.rx, p.ry * 0.6); // the sky in it
    }
    scene.tweens.add({ targets: g, alpha: 1, duration: 4000 });
  }

  /** Running through a puddle: splash! */
  private splashUnderLuigi(time: number): void {
    const { player } = this.game;
    if (!player.moving || time - this.lastSplash < RAIN.splashEveryMs) return;
    const { x, y } = player.feet;
    const inPuddle = this.puddles.some((p) => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 <= 1);
    if (!inPuddle) return;
    this.lastSplash = time;
    spray(this.game.scene, x, y, ['fx-water', 'fx-water', 'fx-shimmer'], { count: 6, speed: 30, angle: -Math.PI / 2, spread: 1.4, duration: 350 });
    sfx.puddle();
  }

  /** A drop hitting the ground: a small ring that spreads and fades. */
  private ripple(x: number, y: number): void {
    const { scene } = this.game;
    const ring = scene.add.ellipse(x, y, 6, 3).setStrokeStyle(1, 0xbde0fe, 0.6).setDepth(DEPTH.ground + 1);
    scene.tweens.add({ targets: ring, scaleX: 2.4, scaleY: 2.4, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
  }

  /** Pouring (it never stops once it has started). */
  get raining(): boolean {
    return this.wet;
  }
}
