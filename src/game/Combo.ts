import Phaser from 'phaser';
import { sfx } from '../audio';
import { COMBO, DEPTH, GAME_WIDTH } from '../config';
import { popText } from '../fx';
import { t, type TextKey } from '../i18n';
import { addText } from '../ui';
import type { GameContext } from './GameContext';

const LEVEL_COLORS = ['', '', '#80ed99', '#ffd166', '#ff9f1c', '#ff006e'];
const BAR = { w: 120, y: 64 };

/**
 * Kills close together raise a score multiplier (×2 … ×5). It ends when COMBO.windowMs pass
 * without a kill, or when Luigi gets hurt. Shown under the score, with a time-left bar.
 */
export class Combo {
  private kills = 0;
  private until = 0;
  private mult = 1;
  private readonly text: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Graphics;

  constructor(private readonly game: GameContext) {
    this.text = addText(game.scene, GAME_WIDTH - 12, 34, '', 24, '#ffd166').setOrigin(1, 0).setDepth(DEPTH.hud).setVisible(false);
    this.bar = game.scene.add.graphics().setDepth(DEPTH.hud);
  }

  get multiplier(): number {
    return this.mult;
  }

  /** One more kill. */
  add(): void {
    const { scene, player } = this.game;
    this.kills++;
    this.until = scene.time.now + COMBO.windowMs;
    const mult = 1 + COMBO.thresholds.filter((n) => this.kills >= n).length;
    if (mult > this.mult) {
      // Level up: Italian callout over Luigi, a blip, and the counter pops
      this.mult = mult;
      popText(scene, player.x, player.y - 62, t(`combo.${Math.min(mult, 5)}` as TextKey), LEVEL_COLORS[mult], 26);
      sfx.comboUp(mult);
      this.text.setScale(1.6);
      scene.tweens.add({ targets: this.text, scale: 1, duration: 250, ease: 'Back.easeOut' });
    }
    this.text.setText(`×${this.mult}  (${this.kills})`).setVisible(this.mult > 1);
  }

  reset(): void {
    this.kills = 0;
    this.mult = 1;
    this.text.setVisible(false);
    this.bar.clear();
  }

  /** Expires without kills; the bar under the counter shows the time left. */
  update(time: number): void {
    const g = this.bar.clear();
    if (this.kills === 0) return;
    if (time >= this.until) return this.reset();
    if (this.mult < 2) return;
    const left = (this.until - time) / COMBO.windowMs;
    const x = GAME_WIDTH - 12 - BAR.w;
    g.fillStyle(0x000000, 0.6).fillRect(x - 1, BAR.y - 1, BAR.w + 2, 6);
    g.fillStyle(left < 0.3 ? 0xe63946 : 0xffd166).fillRect(x, BAR.y, BAR.w * left, 4);
  }
}
