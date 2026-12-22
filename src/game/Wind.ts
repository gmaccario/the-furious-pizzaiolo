import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, WAVES } from '../config';
import { t } from '../i18n';
import { STREET_TOP } from './City';
import type { GameContext, Projectile } from './GameContext';
import { activeMembers } from './pool';

/**
 * Amsterdam's wind: from a given wave on, gusts blow across the square now and then and push
 * everything that flies (pizzas, insults) sideways: aim into the wind. Walking or riding into a
 * gust is slower, with it a bit faster (Luigi, the racists, the fatbikes). Each gust is announced
 * with a banner and white streaks blowing the same way. Calm between waves and for the boss.
 */
export class Wind {
  private active = false;
  /** -1 (to the left), 1 (to the right), 0 calm. */
  private dir = 0;
  private gustUntil = 0;
  private nextGust?: Phaser.Time.TimerEvent;

  constructor(private readonly game: GameContext) {}

  /** Called when a wave starts: windy from the level's wind wave on. */
  onWaveStart(wave: number): void {
    const def = this.game.level.wind;
    if (!def || wave < def.fromWave) return;
    this.active = true;
    this.schedule(WAVES.bannerMs + 1500);
  }

  /** Wave cleared (or the boss is coming): calm. */
  lift(): void {
    this.active = false;
    this.dir = 0;
    this.nextGust?.remove();
  }

  update(time: number, delta: number): void {
    const def = this.game.level.wind;
    if (!def || !this.dir) return;
    if (time >= this.gustUntil) {
      this.dir = 0;
      if (this.active) this.schedule(Phaser.Math.Between(...def.everyMs));
      return;
    }
    const push = this.dir * def.strength * (delta / 1000);
    for (const p of activeMembers<Projectile>(this.game.player.pizzas)) p.body.velocity.x += push;
    for (const b of activeMembers<Projectile>(this.game.enemies.bubbles)) b.body.velocity.x += push;
    if (Math.random() < 0.35) this.streak();
  }

  /**
   * Speed factor for something moving with velocity (vx, vy): 1 when calm or moving across the
   * wind, down to `against` straight into it, up to `along` straight with it.
   */
  speedFactor(vx: number, vy: number): number {
    const def = this.game.level.wind;
    const len = Math.hypot(vx, vy);
    if (!def || !this.dir || len < 1) return 1;
    const align = (vx / len) * this.dir; // -1 straight into the wind … 1 straight with it
    return align < 0 ? 1 + align * (1 - def.against) : 1 + align * (def.along - 1);
  }

  /** Blowing right now (a gust). */
  get blowing(): boolean {
    return this.dir !== 0;
  }

  private schedule(ms: number): void {
    this.nextGust?.remove();
    this.nextGust = this.game.scene.time.delayedCall(ms, () => this.gust());
  }

  private gust(): void {
    const def = this.game.level.wind;
    if (!def || !this.active || this.game.isOver) return;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.gustUntil = this.game.scene.time.now + def.gustMs;
    this.game.hud.banner(`${this.dir < 0 ? '← ' : ''}${t('wind.banner')}${this.dir > 0 ? ' →' : ''}`, 1200, '#dff3ff');
    sfx.gust();
  }

  /** A white streak of wind racing across the square. */
  private streak(): void {
    const { scene } = this.game;
    const y = Phaser.Math.Between(STREET_TOP, GAME_HEIGHT - 10);
    const len = Phaser.Math.Between(40, 110);
    const fromX = this.dir > 0 ? -len : GAME_WIDTH + len;
    const line = scene.add.rectangle(fromX, y, len, 2, 0xffffff, 0.45).setDepth(DEPTH.fx - 6);
    scene.tweens.add({
      targets: line,
      x: fromX + this.dir * (GAME_WIDTH + len * 2),
      duration: Phaser.Math.Between(500, 800),
      onComplete: () => line.destroy(),
    });
  }
}
