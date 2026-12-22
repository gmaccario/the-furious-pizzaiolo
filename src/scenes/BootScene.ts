import Phaser from 'phaser';
import { registerArt } from '../art/textures';
import { registerFxTextures } from '../fx';
import { URL_OPTIONS } from '../urlOptions';

/** Builds every texture in code: pixel art from src/art (no image files). */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    registerArt(this); // pixel art from src/art (characters, props, piazza, boss)
    registerFxTextures(this); // particle bits

    if (URL_OPTIONS.ending) this.scene.start('Story', { ending: { score: 0, isRecord: false } });
    else this.scene.start('Menu');
  }
}
