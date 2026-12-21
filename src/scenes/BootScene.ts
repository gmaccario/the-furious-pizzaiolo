import Phaser from 'phaser';
import { registerArt } from '../art/render';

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

    // Still placeholder shapes: the boss (next art pass)
    const g = this.add.graphics();

    // ---------- Boss: The Poster Golem ----------
    // Body: a hulking pile of grey concrete with angry eyes
    g.fillStyle(0x5a5a66).fillRoundedRect(0, 0, 72, 88, 10);
    g.fillStyle(0x3d3d47).fillRect(0, 70, 72, 18); // shadowed legs
    g.fillStyle(0xffd166).fillRect(16, 10, 12, 6).fillRect(44, 10, 12, 6); // glowing eyes
    g.generateTexture('golem', 72, 88);
    g.clear();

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
