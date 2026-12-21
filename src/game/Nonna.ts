import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, NONNA } from '../config';
import { popText, spray } from '../fx';
import { t } from '../i18n';
import { addText } from '../ui';
import { STREET_TOP } from './City';
import type { GameContext } from './GameContext';
import { HUD_LAYOUT } from './Hud';

const SLAPS = ['PAF!', 'SBAM!', 'TAC!', 'PEM!'];
const BAR_W = 90;

/**
 * Nonna, the special attack: kills fill her meter; when it's full, Q sends her running across
 * the square with her slipper. Every racist freezes in fear, and each one she passes is slapped
 * out of the game. Insults and boss projectiles vanish; Luigi is safe meanwhile.
 * The boss is not hurt (only a pizza on the weak spot beats it).
 */
export class Nonna {
  private charge = 0;
  private running = false;
  private readonly label: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Graphics;

  constructor(private readonly game: GameContext) {
    this.label = addText(game.scene, 12, HUD_LAYOUT.nonnaLabelY, t('hud.nonna'), 14, '#dddddd').setDepth(DEPTH.hud);
    this.bar = game.scene.add.graphics().setDepth(DEPTH.hud);
  }

  private get ready(): boolean {
    return this.charge >= NONNA.killsToFill;
  }

  /** A kill fills the meter (not while she runs). */
  addCharge(): void {
    if (this.running || this.ready) return;
    this.charge++;
    if (this.ready) {
      sfx.nonnaReady();
      popText(this.game.scene, this.game.player.x, this.game.player.y - 44, t('nonna.ready'), '#ffd166', 22);
    }
  }

  /** Meter under the mokas; when full it reads "Q: NONNA!" and blinks. */
  update(time: number): void {
    const g = this.bar.clear();
    const x = 12;
    const y = HUD_LAYOUT.nonnaBarY;
    const blinkOn = this.ready && Math.floor(time / 250) % 2 === 1;
    g.fillStyle(0x000000, 0.6).fillRect(x - 1, y - 1, BAR_W + 2, 8);
    g.fillStyle(blinkOn ? 0xffffff : 0xd62828).fillRect(x, y, (BAR_W * this.charge) / NONNA.killsToFill, 6);
    this.label.setText(t(this.ready ? 'nonna.ready' : 'hud.nonna')).setColor(this.ready ? '#ffd166' : '#dddddd');
  }

  /** Q pressed. */
  call(): void {
    const { game } = this;
    const { scene, player, enemies } = game;
    if (!this.ready || this.running || game.isOver) return;
    this.running = true;
    this.charge = 0;
    game.hud.banner(t('nonna.banner'), 900, '#ffd166');
    sfx.nonnaCall();
    player.protectFor(NONNA.runMs + 300);
    enemies.clearBubbles();
    game.bossFight.clearShots();
    enemies.freezeAll(NONNA.freezeMs);

    // She runs left → right at Luigi's height
    const y = Phaser.Math.Clamp(player.y, STREET_TOP + 60, GAME_HEIGHT - 60);
    const nonna = scene.add.sprite(-40, y, 'nonna-0').setScale(1.3).setDepth(DEPTH.fx + 2).play('nonna-run');
    const slipper = scene.add.image(-40, y, 'nonna-slipper').setScale(1.3).setDepth(DEPTH.fx + 3).setOrigin(0.1, 0.5);
    scene.tweens.add({ targets: slipper, angle: { from: -70, to: 50 }, duration: 110, yoyo: true, repeat: -1 });
    scene.tweens.add({
      targets: nonna,
      x: GAME_WIDTH + 40,
      duration: NONNA.runMs,
      onUpdate: () => {
        slipper.setPosition(nonna.x + 14, nonna.y - 8);
        if (scene.time.now % 60 < 17) spray(scene, nonna.x - 12, nonna.y + 24, ['fx-dust'], { count: 1, speed: 15 });
        for (const e of enemies.active()) {
          if (e.x > nonna.x + 12) continue; // not reached yet
          popText(scene, e.x, e.y - 30, Phaser.Utils.Array.GetRandom(SLAPS), '#ffffff', 22);
          spray(scene, e.x, e.y, ['fx-spark', 'fx-dust'], { count: 8, speed: 50 });
          sfx.slap();
          game.killEnemy(e, 'nonna');
        }
      },
      onComplete: () => {
        nonna.destroy();
        slipper.destroy();
        this.running = false;
        game.waves.checkCleared();
      },
    });
  }
}
