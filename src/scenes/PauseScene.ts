import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import { duckMusic } from '../audio';
import { addMenu, addText } from '../ui';

/** Overlay launched on top of the paused GameScene (Esc / P). */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setOrigin(0);
    addText(this, cx, 150, t('pause.title'), 48, '#ffd166').setOrigin(0.5);

    duckMusic(true);
    this.events.once('shutdown', () => duckMusic(false)); // however the pause ends

    const resume = () => {
      this.scene.resume('Game');
      this.scene.stop();
    };

    addMenu(
      this,
      cx,
      250,
      [
        { label: t('pause.resume'), action: resume },
        { label: t('pause.restart'), action: () => this.scene.start('Game') },
        {
          label: t('pause.menu'),
          action: () => {
            this.scene.stop('Game');
            this.scene.start('Menu');
          },
        },
      ],
      150,
    );

    // Same keys close the pause
    const kb = this.input.keyboard!;
    kb.once('keydown-ESC', resume);
    kb.once('keydown-P', resume);
  }
}
