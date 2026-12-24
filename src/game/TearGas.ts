import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, TEAR_GAS, TOUCH } from '../config';
import { spray } from '../fx';
import { isTouch } from '../touch';
import type { GameContext } from './GameContext';

interface Cloud {
  x: number;
  y: number;
  until: number;
  g: Phaser.GameObjects.Graphics;
}

/**
 * The riot cops' tear gas (Paris): a canister arcs through the air to where Luigi stood (a ring
 * on the ground marks the spot), then a pale cloud hangs there for TEAR_GAS.lingerMs. Luigi's
 * feet in a cloud: he gets hurt (and blinks safe for a moment, as after any hit).
 */
export class TearGas {
  private clouds: Cloud[] = [];

  constructor(private readonly game: GameContext) {}

  /** A canister thrown from (x, y), landing at (tx, ty) (on the ground). */
  lob(x: number, y: number, tx: number, ty: number): void {
    const { scene } = this.game;
    const ring = scene.add.graphics().setDepth(DEPTH.ground + 1);
    const can = scene.add.image(x, y, 'gas-can').setDepth(DEPTH.fx - 1);
    const R = TEAR_GAS.radius;
    const line = 1 + (isTouch() ? TOUCH.warnLineBoost : 0);
    sfx.throw();
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: TEAR_GAS.flightMs,
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 0;
        const arc = Math.sin(k * Math.PI) * 90; // up and over
        can.setPosition(Phaser.Math.Linear(x, tx, k), Phaser.Math.Linear(y, ty, k) - arc).setAngle(k * 540);
        ring.clear().lineStyle(line, 0xbde0fe, 0.4 + 0.4 * k).strokeEllipse(tx, ty, R * 2, R * 0.9);
      },
      onComplete: () => {
        ring.destroy();
        can.destroy();
        if (!this.game.isOver) this.release(tx, ty);
      },
    });
  }

  update(time: number): void {
    const { player } = this.game;
    for (const c of [...this.clouds]) {
      if (time >= c.until) {
        this.clouds = this.clouds.filter((o) => o !== c);
        this.game.scene.tweens.add({ targets: c.g, alpha: 0, duration: 500, onComplete: () => c.g.destroy() });
        continue;
      }
      this.draw(c, time);
      if (Math.random() < 0.25) spray(this.game.scene, c.x + Phaser.Math.Between(-30, 30), c.y - 6, ['fx-steam'], { count: 1, speed: 20, angle: -Math.PI / 2, spread: 0.6, duration: 600 });
      const { x, y } = player.feet;
      if (!player.hidden && ((x - c.x) / TEAR_GAS.radius) ** 2 + ((y - c.y) / (TEAR_GAS.radius * 0.45)) ** 2 <= 1) player.hurt({ x: c.x, y: c.y });
    }
  }

  /** The canister bursts: a cloud on the ground. */
  private release(x: number, y: number): void {
    const { scene } = this.game;
    sfx.mokaHiss();
    spray(scene, x, y, ['fx-steam', 'fx-steam', 'fx-dust'], { count: 16, speed: 45, duration: 600 });
    const g = scene.add.graphics().setDepth(DEPTH.ground + 2);
    this.clouds.push({ x, y, until: scene.time.now + TEAR_GAS.lingerMs, g });
  }

  /** A pale, billowing cloud: a few overlapping puffs that breathe in and out. */
  private draw(c: Cloud, time: number): void {
    const R = TEAR_GAS.radius;
    const g = c.g.clear();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + time / 900;
      const px = c.x + Math.cos(a) * R * 0.45;
      const py = c.y - 8 + Math.sin(a) * R * 0.18;
      const r = R * (0.55 + 0.08 * Math.sin(time / 200 + i));
      g.fillStyle(0xe8eef2, 0.28).fillEllipse(px, py, r * 2, r * 1.1);
    }
    g.lineStyle(1, 0xffffff, 0.3).strokeEllipse(c.x, c.y, R * 2, R * 0.9);
  }
}
