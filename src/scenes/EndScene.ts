import Phaser from 'phaser';
import { music, sfx } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import { levelEntryScene, startNewGame } from '../levels';
import { addMenu, addText } from '../ui';
import { centreArena } from '../screen';

export interface EndData {
  score: number;
  isRecord: boolean;
}

/**
 * After the ending snapshots: THE END, the final score, thanks, and Luigi celebrating under a
 * rain of pizzas. Play again or back to the menu.
 */
export class EndScene extends Phaser.Scene {
  constructor() {
    super('End');
  }

  create({ score, isRecord }: EndData): void {
    centreArena(this); // phones: the arena in the middle of the wider screen
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1d1a2b).setOrigin(0).setDepth(-2);
    this.cameras.main.fadeIn(500, 0, 0, 0);
    music.play('level');
    sfx.storyJingle();

    // Pizzas raining down behind everything
    this.time.addEvent({
      delay: 220,
      loop: true,
      callback: () => {
        const p = this.add.image(Phaser.Math.Between(20, GAME_WIDTH - 20), -20, 'pizza').setScale(Phaser.Math.FloatBetween(1, 1.8)).setAlpha(0.8).setDepth(-1);
        this.tweens.add({
          targets: p,
          y: GAME_HEIGHT + 30,
          angle: Phaser.Math.Between(-360, 360),
          duration: Phaser.Math.Between(2600, 4200),
          onComplete: () => p.destroy(),
        });
      },
    });

    const title = addText(this, cx, 70, t('end.title'), 64, '#ffd166').setOrigin(0.5).setDepth(10);
    this.tweens.add({ targets: title, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    addText(this, cx, 128, t('game.title'), 22).setOrigin(0.5).setDepth(10);

    // Luigi jumping for joy
    this.add.ellipse(cx, 300, 80, 16, 0x000000, 0.35).setDepth(9);
    const luigi = this.add.image(cx, 300, 'luigi-down-0').setOrigin(0.5, 1).setScale(3.5).setDepth(10);
    this.tweens.add({ targets: luigi, y: 272, duration: 320, yoyo: true, repeat: -1, ease: 'Quad.easeOut', repeatDelay: 250 });

    addText(this, cx, 336, t('end.score', { score }), 24).setOrigin(0.5).setDepth(10);
    if (isRecord) {
      const rec = addText(this, cx, 368, t('gameover.newBest'), 18, '#ffd166').setOrigin(0.5).setDepth(10);
      this.tweens.add({ targets: rec, scale: 1.15, duration: 400, yoyo: true, repeat: -1 });
    }
    addText(this, cx, 402, t('end.thanks'), 18, '#80ed99').setOrigin(0.5).setDepth(10);
    addText(this, cx, GAME_HEIGHT - 20, t('end.credits'), 12, '#bbbbbb').setOrigin(0.5).setDepth(10);

    addMenu(
      this,
      cx,
      448,
      [
        {
          label: t('win.restart'),
          action: () => {
            startNewGame();
            this.scene.start(levelEntryScene());
          },
        },
        { label: t('pause.menu'), action: () => this.scene.start('Menu') },
      ],
      1200,
    );
  }
}
