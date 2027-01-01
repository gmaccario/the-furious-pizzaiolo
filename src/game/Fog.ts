import type Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, WAVES } from '../config';
import { t } from '../i18n';
import type { GameContext } from './GameContext';

const TEXTURE = 'fog';

/**
 * Milan's "nebbia": from a given wave on, a milky fog covers the square and Luigi only sees
 * clearly in a circle around himself. It rolls in when such a wave starts, lifts when the wave
 * is cleared, and never covers the boss fight. One big fog picture with a soft hole in the
 * middle follows Luigi.
 */
export class Fog {
  private readonly image?: Phaser.GameObjects.Image;

  constructor(private readonly game: GameContext) {
    const def = game.level.fog;
    if (!def) return;
    const { scene } = game;
    if (!scene.textures.exists(TEXTURE)) drawVeilTexture(scene, TEXTURE, def.radius, def.density, [214, 218, 224]);
    this.image = scene.add.image(0, 0, TEXTURE).setDepth(DEPTH.fx - 5).setAlpha(0).setVisible(false);
  }

  /** Called when a wave starts: fog rolls in from the level's fog wave on. */
  onWaveStart(wave: number): void {
    const def = this.game.level.fog;
    if (!this.image || !def || wave < def.fromWave) return;
    // After the "Wave N" banner
    this.game.scene.time.delayedCall(WAVES.bannerMs, () => this.game.hud.banner(t('fog.banner'), 1400, '#dfe3e8'));
    this.image.setVisible(true);
    this.game.scene.tweens.add({ targets: this.image, alpha: 1, duration: 2500, ease: 'Sine.easeInOut' });
  }

  /** Wave cleared (or the boss is coming): the fog lifts. */
  lift(): void {
    if (!this.image?.visible) return;
    const img = this.image;
    this.game.scene.tweens.add({
      targets: img,
      alpha: 0,
      duration: 1500,
      ease: 'Sine.easeInOut',
      onComplete: () => img.setVisible(false),
    });
  }

  update(): void {
    if (this.image?.visible) this.image.setPosition(this.game.player.x, this.game.player.y);
  }
}

/**
 * A veil twice the screen size with a soft clear hole in the middle, so the hole can follow Luigi
 * anywhere and the veil still covers it all: Milan's fog (milky), the datacenter's power cuts (dark).
 */
export function drawVeilTexture(scene: Phaser.Scene, key: string, radius: number, density: number, [r, g, b]: [number, number, number]): void {
  const w = GAME_WIDTH * 2;
  const h = GAME_HEIGHT * 2;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${density})`;
  ctx.fillRect(0, 0, w, h);
  // Soft clear circle in the middle
  ctx.globalCompositeOperation = 'destination-out';
  const hole = ctx.createRadialGradient(w / 2, h / 2, radius * 0.55, w / 2, h / 2, radius);
  hole.addColorStop(0, 'rgba(0, 0, 0, 1)');
  hole.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = hole;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  tex.refresh();
}
