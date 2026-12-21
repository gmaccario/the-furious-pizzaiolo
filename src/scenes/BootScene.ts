import Phaser from 'phaser';
import { registerArt } from '../art/render';
import { registerFxTextures } from '../fx';

/**
 * Builds every texture in code: pixel art from src/art (no image files),
 * plus the boss placeholders that are still simple shapes.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    registerArt(this); // pixel art from src/art (characters, props, piazza)
    registerFxTextures(this); // particle bits

    // Still placeholder shapes: the boss's posters, flyers and core (next art pass)
    const g = this.add.graphics();

    // Poster: armour plate glued to the golem (also its projectile when scaled down)
    g.fillStyle(0xf1faee).fillRect(0, 0, 22, 28);
    g.fillStyle(0xe63946).fillRect(2, 3, 18, 6);
    g.fillStyle(0x1d3557).fillRect(3, 12, 16, 2).fillRect(3, 16, 12, 2).fillRect(3, 20, 14, 2);
    g.generateTexture('poster', 22, 28);
    g.clear();

    // Flyer: crumpled paper projectile
    g.fillStyle(0xf1faee).fillRect(0, 0, 14, 14);
    g.fillStyle(0xe63946).fillRect(2, 2, 10, 4);
    g.generateTexture('flyer', 14, 14);
    g.clear();

    // Core: the weak spot under the posters
    g.fillStyle(0xff006e).fillCircle(12, 12, 12);
    g.fillStyle(0xffd6ff).fillCircle(12, 12, 5);
    g.generateTexture('core', 24, 24);
    g.clear();

    g.destroy();

    this.scene.start('Menu');
  }
}
