import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { cycleLang, t } from '../i18n';
import { getBestScore } from '../storage';
import { music } from '../audio';
import { addText, bindMuteKey, onConfirm } from '../ui';
import { firstLevel, levelEntryScene, startNewGame } from '../levels';

/** Title screen: start, language (L), sound (M). Shows the city the game starts in. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const first = firstLevel();
    this.add.image(0, 0, first.background).setOrigin(0);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.45).setOrigin(0);

    addText(this, cx, 120, t('game.title'), 56, '#ffd166').setOrigin(0.5);
    addText(this, cx, 180, t(first.name), 24).setOrigin(0.5);

    // Little "cast" preview
    this.add.image(cx - 70, 255, 'luigi-down-0').setScale(2);
    this.add.image(cx + 10, 260, 'pizza').setScale(2);
    this.add.image(cx + 80, 255, 'hoodie-down-0').setScale(2);

    const start = addText(this, cx, 340, t('menu.start'), 22).setOrigin(0.5);
    this.tweens.add({ targets: start, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });

    const best = getBestScore();
    if (best > 0) addText(this, cx, 385, t('menu.best', { score: best }), 18, '#ffd166').setOrigin(0.5);

    addText(this, cx, GAME_HEIGHT - 60, t('hud.controls'), 14).setOrigin(0.5);
    addText(this, cx, GAME_HEIGHT - 32, t('menu.language', { lang: t('lang.name') }), 14).setOrigin(0.5);

    this.input.keyboard!.on('keydown-L', () => {
      cycleLang();
      this.scene.restart(); // redraw all text in the new language
    });

    music.play('level');
    bindMuteKey(this);
    onConfirm(this, () => {
      startNewGame(); // first city, score from zero
      this.scene.start(levelEntryScene()); // the story first
    }, 150);
  }
}
