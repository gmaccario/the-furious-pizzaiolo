import Phaser from 'phaser';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, PLAYER } from '../config';
import { t, type TextKey } from '../i18n';
import { isTouch } from '../touch';
import { addText, fitText } from '../ui';

/** Where the HUD's rows sit (top-left column): hearts, mokas, Nonna meter. */
export const HUD_LAYOUT = {
  heartsY: 44,
  mokasY: 74,
  nonnaLabelY: 90,
  nonnaBarY: 104,
  iconStep: 24,
  left: 20,
};

/**
 * The always-on HUD: level title, wave, score, hearts, controls line, and big banners.
 * (Combo, Nonna, mokas and the boss bar draw their own widgets.)
 */
export class Hud {
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly waveText: Phaser.GameObjects.Text;
  private readonly hearts: Phaser.GameObjects.Image[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    levelName: TextKey,
  ) {
    addText(scene, 12, 10, t(levelName)).setDepth(DEPTH.hud); // just the city: the game's name no longer fits beside the wave
    this.waveText = addText(scene, GAME_WIDTH / 2, 10, '').setOrigin(0.5, 0).setDepth(DEPTH.hud);
    this.scoreText = addText(scene, GAME_WIDTH - 12, 10, '').setOrigin(1, 0).setDepth(DEPTH.hud);
    for (let i = 0; i < PLAYER.lives; i++) {
      this.hearts.push(scene.add.image(heartX(i), HUD_LAYOUT.heartsY, 'heart').setDepth(DEPTH.hud));
    }
    if (!isTouch()) addText(scene, 12, GAME_HEIGHT - 28, t('hud.controls'), 14).setDepth(DEPTH.hud); // a phone has the thumbsticks
  }

  setScore(score: number): void {
    this.scoreText.setText(`${t('hud.score')}: ${score}`);
  }

  setWave(n: number): void {
    this.waveText.setText(t('hud.wave', { n })).setVisible(true);
  }

  /** The boss bar takes over the top of the screen. */
  hideWave(): void {
    this.waveText.setVisible(false);
  }

  /** Heart number `index` (0-based) pops and falls. */
  loseHeart(index: number): void {
    const heart = this.hearts[index];
    if (!heart) return;
    this.scene.tweens.add({
      targets: heart,
      y: heart.y + 30,
      alpha: 0,
      scale: 1.6,
      duration: 400,
      onComplete: () => heart.setVisible(false),
    });
  }

  /** Heart number `index` (0-based) comes back. */
  restoreHeart(index: number): void {
    const heart = this.hearts[index];
    if (!heart) return;
    this.scene.tweens.killTweensOf(heart);
    heart.setVisible(true).setAlpha(1).setPosition(heartX(index), HUD_LAYOUT.heartsY).setScale(0);
    this.scene.tweens.add({ targets: heart, scale: 1, duration: 300, ease: 'Back.easeOut' });
  }

  /** Big centred text that pops in, holds, and fades out. */
  banner(text: string, durationMs: number, color = '#ffffff'): void {
    // One at a time: a new banner replaces the one still showing (two twists can announce at once)
    if (this.current?.active) {
      this.scene.tweens.killTweensOf(this.current);
      this.current.destroy();
    }
    const b = fitText(addText(this.scene, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, text, 40, color), GAME_WIDTH - 60)
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 1)
      .setScale(0.5)
      .setAlpha(0);
    this.scene.tweens.chain({
      targets: b,
      tweens: [
        { scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' },
        { alpha: 0, duration: 300, delay: Math.max(0, durationMs - 500) },
      ],
      onComplete: () => b.destroy(),
    });
    this.current = b;
  }

  /** The banner showing now, if any. */
  private current?: Phaser.GameObjects.Text;
}

function heartX(i: number): number {
  return HUD_LAYOUT.left + i * HUD_LAYOUT.iconStep;
}
