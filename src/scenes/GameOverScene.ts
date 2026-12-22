import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { GameResult } from '../game/Game';
import { t } from '../i18n';
import { advanceTo, currentLevel, levelCleared, levelEntryScene, LEVELS } from '../levels';
import { getBestScore, submitScore } from '../storage';
import { addMenu, addText, onConfirm, type MenuItem } from '../ui';
import { isTouch } from '../touch';

export type GameOverData = GameResult;

/**
 * End of a level. Won: "Next: <city>" (score carried over); after the last city, the ending instead.
 * Lost: retry the same level (with the score it started with) or back to the menu.
 */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(result: GameOverData): void {
    const isRecord = submitScore(result.score);
    if (result.won && !currentLevel().next) {
      // The last city: the save is done with, then the ending and the End screen
      levelCleared(result.score);
      this.scene.start('Story', { ending: { score: result.score, isRecord } });
      return;
    }
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1d1d1d).setOrigin(0);
    if (result.won) this.showWin(result, isRecord);
    else this.showLoss(result, isRecord);
  }

  private showWin({ score }: GameOverData, isRecord: boolean): void {
    const cx = GAME_WIDTH / 2;
    const level = currentLevel();
    const next = LEVELS[level.next!]; // the last city goes to the ending instead (see create)
    levelCleared(score); // saved now, so "End game" or closing the tab keeps the progress

    addText(this, cx, 100, t('win.title'), 56, '#80ed99').setOrigin(0.5);
    addText(this, cx, 160, t(level.winSubtitle), 24).setOrigin(0.5);
    addText(this, cx, 220, t('gameover.score', { score }), 26).setOrigin(0.5);
    this.showBest(265, isRecord);

    const items: MenuItem[] = [
      { label: t('win.next', { city: t(next.name) }), action: () => this.enter(() => advanceTo(next.id, score)) },
      { label: t('win.end'), action: () => this.scene.start('Menu') },
    ];
    addMenu(this, cx, 370, items);
  }

  private showLoss({ score, wave }: GameOverData, isRecord: boolean): void {
    const cx = GAME_WIDTH / 2;
    addText(this, cx, 130, t('gameover.title'), 56, '#e63946').setOrigin(0.5);
    addText(this, cx, 210, t('gameover.score', { score }), 26).setOrigin(0.5);
    addText(this, cx, 250, t('gameover.wave', { n: wave }), 20).setOrigin(0.5);
    this.showBest(295, isRecord);

    const touch = isTouch();
    addText(this, cx, 380, t(touch ? 'gameover.retryTap' : 'gameover.retry'), 18).setOrigin(0.5);
    addText(this, cx, 418, t(touch ? 'gameover.menuTap' : 'gameover.menu'), 16, '#bbbbbb')
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('Menu'));
    onConfirm(this, () => this.scene.start('Game'), 600); // same level, same starting score, no story again
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('Menu'));
  }

  private showBest(y: number, isRecord: boolean): void {
    const cx = GAME_WIDTH / 2;
    if (isRecord) {
      const rec = addText(this, cx, y, t('gameover.newBest'), 22, '#ffd166').setOrigin(0.5);
      this.tweens.add({ targets: rec, scale: 1.15, duration: 400, yoyo: true, repeat: -1 });
    } else {
      addText(this, cx, y, t('gameover.best', { score: getBestScore() }), 18, '#ffd166').setOrigin(0.5);
    }
  }

  /** On to a level (next city, or a new game): update the progress, then its story and play. */
  private enter(prepare: () => void): void {
    prepare();
    this.scene.start(levelEntryScene());
  }
}
