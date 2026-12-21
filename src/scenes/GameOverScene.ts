import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import { getBestScore, submitScore } from '../storage';
import { addText, onConfirm } from '../ui';

export interface GameOverData {
  score: number;
  wave: number;
  won: boolean;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create({ score, wave, won }: GameOverData): void {
    const cx = GAME_WIDTH / 2;
    const isRecord = submitScore(score);

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1d1d1d).setOrigin(0);

    if (won) {
      addText(this, cx, 130, t('win.title'), 56, '#80ed99').setOrigin(0.5);
      addText(this, cx, 210, t('gameover.score', { score }), 26).setOrigin(0.5);
      addText(this, cx, 250, t('win.subtitle'), 20).setOrigin(0.5);
    } else {
      addText(this, cx, 130, t('gameover.title'), 56, '#e63946').setOrigin(0.5);
      addText(this, cx, 210, t('gameover.score', { score }), 26).setOrigin(0.5);
      addText(this, cx, 250, t('gameover.wave', { n: wave }), 20).setOrigin(0.5);
    }

    if (isRecord) {
      const rec = addText(this, cx, 295, t('gameover.newBest'), 22, '#ffd166').setOrigin(0.5);
      this.tweens.add({ targets: rec, scale: 1.15, duration: 400, yoyo: true, repeat: -1 });
    } else {
      addText(this, cx, 295, t('gameover.best', { score: getBestScore() }), 18, '#ffd166').setOrigin(0.5);
    }

    addText(this, cx, 380, t(won ? 'win.retry' : 'gameover.retry'), 18).setOrigin(0.5);
    addText(this, cx, 410, t('gameover.menu'), 16, '#bbbbbb').setOrigin(0.5);

    onConfirm(this, () => this.scene.start('Game'), 600);
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('Menu'));
  }
}
