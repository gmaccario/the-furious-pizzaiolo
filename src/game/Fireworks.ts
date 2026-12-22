import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, FATBIKE } from '../config';
import { spray } from '../fx';
import type { GameContext } from './GameContext';

/** Luigi's feet are this far below his sprite's centre. */
const FEET = 16;
const SPARKS = ['fx-spark', 'fx-fire', 'fx-cheese', 'fx-basil', 'fx-water'] as const;

/**
 * The fatbike thugs' fireworks (Amsterdam). Both are telegraphed with a red ring on the ground:
 *   rocket: fired in an arc at where Luigi is, bursts where it lands;
 *   banger: dropped behind the bike, fizzes for a moment, then bangs.
 * They only hurt Luigi.
 */
export class Fireworks {
  constructor(private readonly game: GameContext) {}

  rocket(fromX: number, fromY: number, toX: number, toY: number): void {
    const { scene } = this.game;
    const { flightMs, radius } = FATBIKE.rocket;
    const ring = this.ring(toX, toY, radius, flightMs);
    const rocket = scene.add.image(fromX, fromY, 'rocket').setDepth(DEPTH.fx - 400);
    const peak = 90 + Phaser.Math.Distance.Between(fromX, fromY, toX, toY) * 0.25;
    sfx.rocket();
    let last = { x: fromX, y: fromY };
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: flightMs,
      onUpdate: (tw) => {
        const u = tw.getValue() ?? 0;
        const x = fromX + (toX - fromX) * u;
        const y = fromY + (toY - fromY) * u - Math.sin(u * Math.PI) * peak;
        rocket.setPosition(x, y).setRotation(Math.atan2(y - last.y, x - last.x) + Math.PI / 2);
        last = { x, y };
        if (Math.random() < 0.5) spray(scene, x, y, ['fx-fire', 'fx-steam'], { count: 1, speed: 10, duration: 250 });
      },
      onComplete: () => {
        rocket.destroy();
        ring.destroy();
        this.explode(toX, toY, radius);
      },
    });
  }

  banger(x: number, y: number): void {
    const { scene } = this.game;
    const { fuseMs, radius } = FATBIKE.banger;
    const banger = scene.add.image(x, y, 'banger').setDepth(y);
    const ring = this.ring(x, y, radius, fuseMs);
    sfx.fuse();
    const fizz = scene.time.addEvent({
      delay: 90,
      loop: true,
      callback: () => spray(scene, x + 2, y - 8, ['fx-fire', 'fx-cheese'], { count: 2, speed: 25, duration: 220 }),
    });
    scene.tweens.add({ targets: banger, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: -1 });
    scene.time.delayedCall(fuseMs, () => {
      fizz.remove();
      banger.destroy();
      ring.destroy();
      if (!this.game.isOver) this.explode(x, y, radius);
    });
  }

  /** Burst of colour; Luigi inside the radius gets hurt. */
  private explode(x: number, y: number, radius: number): void {
    const { scene, player } = this.game;
    if (this.game.isOver) return;
    sfx.boom();
    scene.cameras.main.shake(90, 0.005);
    spray(scene, x, y, [...SPARKS], { count: 22, speed: radius * 2.2, duration: 500 });
    const flash = scene.add.circle(x, y, radius, 0xfff1a8, 0.55).setDepth(DEPTH.fx - 3);
    scene.tweens.add({ targets: flash, scale: 1.3, alpha: 0, duration: 220, onComplete: () => flash.destroy() });
    if (Phaser.Math.Distance.Between(x, y, player.x, player.y + FEET) < radius) player.hurt({ x, y });
  }

  /** Red warning ring on the ground that closes in until the bang. */
  private ring(x: number, y: number, radius: number, ms: number): Phaser.GameObjects.Ellipse {
    const { scene } = this.game;
    const ring = scene.add.ellipse(x, y, radius * 2, radius * 1.2).setStrokeStyle(2, 0xff2244, 0.9).setDepth(2);
    ring.setScale(1.5).setFillStyle(0xff2244, 0.12);
    scene.tweens.add({ targets: ring, scale: 1, duration: ms, ease: 'Sine.easeIn' });
    return ring;
  }
}
