import Phaser from 'phaser';

/**
 * Generates placeholder textures so the game is playable without art.
 * Replace with this.load.image / spritesheets once pixel art exists.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const g = this.add.graphics();

    // Luigi: red body (shirt), white cap stripe to show facing direction
    g.fillStyle(0xd62828).fillRect(0, 0, 32, 32);
    g.fillStyle(0xffffff).fillRect(22, 10, 10, 12);
    g.generateTexture('luigi', 32, 32);
    g.clear();

    // Pizza: crust + tomato + basil dots
    g.fillStyle(0xe9c46a).fillCircle(8, 8, 8);
    g.fillStyle(0xe63946).fillCircle(8, 8, 6);
    g.fillStyle(0x2a9d8f).fillCircle(5, 6, 1.5).fillCircle(10, 10, 1.5);
    g.generateTexture('pizza', 16, 16);
    g.clear();

    // Piazza floor tile (cobblestone-ish)
    g.fillStyle(0xc9a66b).fillRect(0, 0, 64, 64);
    g.lineStyle(2, 0xb08d57).strokeRect(0, 0, 32, 32).strokeRect(32, 32, 32, 32);
    g.generateTexture('floor', 64, 64);
    g.destroy();

    this.scene.start('Game');
  }
}
