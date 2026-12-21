import type Phaser from 'phaser';
import { DEPTH } from '../config';
import type { GameContext } from './GameContext';

/**
 * Soft ground shadows under props, characters, items and the floating boss:
 * they ground the ¾ view. Redrawn every frame, just above the floor.
 */
export class Shadows {
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(private readonly game: GameContext) {
    this.g = game.scene.add.graphics().setDepth(DEPTH.ground);
  }

  draw(): void {
    const { city, heart, player, enemies, bossFight } = this.game;
    const g = this.g.clear();

    g.fillStyle(0x000000, 0.2);
    for (const s of city.shadows) g.fillEllipse(s.x, s.y, s.w, s.w * 0.22);
    const h = heart.position;
    if (h) g.fillEllipse(h.x, h.y + 16, 16, 4);

    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(player.x, player.y + 19, 22, 7);
    for (const e of enemies.active()) g.fillEllipse(e.x, e.y + 19, 22, 7);

    const boss = bossFight.boss;
    if (boss && !boss.dead && boss.sprite.active) {
      // It floats: its shadow lies on the ground well below it, and is fainter
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(boss.sprite.x, Math.min(boss.sprite.y + 170, 520), 110, 22);
    }
  }
}
