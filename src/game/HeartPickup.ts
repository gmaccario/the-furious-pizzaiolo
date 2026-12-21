import Phaser from 'phaser';
import { sfx } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH, HEART_PICKUP, PLAYER } from '../config';
import { spray } from '../fx';
import { STREET_TOP } from './City';
import type { GameContext } from './GameContext';
import { GroundItem } from './GroundItem';

/** Now and then, while Luigi is missing a life, a heart appears in the square: +1 life. */
export class HeartPickup {
  private item?: GroundItem;

  constructor(private readonly game: GameContext) {
    this.schedule();
  }

  /** The heart on the ground, if any (for its shadow). */
  get position(): { x: number; y: number } | undefined {
    return this.item?.alive ? this.item.image : undefined;
  }

  update(): void {
    const { player } = this.game;
    if (!this.item?.tryPickUp({ x: player.x, y: player.y + 6 })) return;
    this.item = undefined;
    if (!player.heal()) return;
    sfx.heartPickup();
    spray(this.game.scene, player.x, player.y - 10, ['fx-spark'], { count: 14, speed: 50, duration: 500 });
  }

  private schedule(): void {
    const [min, max] = HEART_PICKUP.everyMs;
    this.game.scene.time.delayedCall(Phaser.Math.Between(min, max), () => {
      if (this.game.isOver) return;
      if (!this.item?.alive && this.game.player.lives < PLAYER.lives) this.spawn();
      this.schedule();
    });
  }

  private spawn(): void {
    const spot = this.freeSpot();
    if (!spot) return;
    const { scene } = this.game;
    const { x, y } = spot;
    const heart = scene.add.image(x, y, 'heart').setDepth(y).setScale(0);
    scene.tweens.add({ targets: heart, scale: 1.5, duration: 300, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: heart, y: y - 6, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    spray(scene, x, y, ['fx-spark'], { count: 8, speed: 30 });
    sfx.heartAppear();
    const sparkle = scene.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => heart.active && spray(scene, heart.x, heart.y, ['fx-spark'], { count: 1, speed: 15, duration: 400 }),
    });
    heart.once('destroy', () => sparkle.remove());
    this.item = new GroundItem(scene, heart, HEART_PICKUP);
  }

  /** On the street, not in a prop or vehicle, not right under Luigi but not too far either. */
  private freeSpot(): { x: number; y: number } | undefined {
    const { city, vehicles, player } = this.game;
    const blocked = [...city.propBounds, ...vehicles.bounds()].map((r) =>
      Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(r), 20, 20),
    );
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(60, GAME_WIDTH - 60);
      const y = Phaser.Math.Between(STREET_TOP + 50, GAME_HEIGHT - 40);
      const dist = Phaser.Math.Distance.Between(x, y, player.x, player.y);
      if (dist > 130 && dist < 520 && !blocked.some((r) => r.contains(x, y)) && !city.isWater(x, y, 30)) return { x, y };
    }
    return undefined;
  }
}
