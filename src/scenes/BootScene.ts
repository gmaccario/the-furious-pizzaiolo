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

    // Racist: grey body, angry red "shouting mouth"
    g.fillStyle(0x6c757d).fillRect(0, 0, 28, 28);
    g.fillStyle(0x212529).fillRect(5, 6, 6, 4).fillRect(17, 6, 6, 4); // frowning brows
    g.fillStyle(0xc1121f).fillRect(9, 17, 10, 6);
    g.generateTexture('racist', 28, 28);
    g.clear();

    // Pigeon: what a defeated racist turns into
    g.fillStyle(0x9aa5b1).fillEllipse(10, 9, 18, 12);
    g.fillStyle(0x5c677d).fillCircle(16, 5, 4);
    g.fillStyle(0xf4a261).fillTriangle(19, 4, 23, 6, 19, 7);
    g.generateTexture('pigeon', 24, 16);
    g.clear();

    // Heart (HUD)
    g.fillStyle(0xe63946).fillCircle(5, 5, 5).fillCircle(13, 5, 5).fillTriangle(0, 7, 18, 7, 9, 17);
    g.generateTexture('heart', 18, 18);
    g.clear();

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

    // Piazza floor tile (cobblestone-ish)
    g.fillStyle(0xc9a66b).fillRect(0, 0, 64, 64);
    g.lineStyle(2, 0xb08d57).strokeRect(0, 0, 32, 32).strokeRect(32, 32, 32, 32);
    g.generateTexture('floor', 64, 64);
    g.destroy();

    this.scene.start('Menu');
  }
}
