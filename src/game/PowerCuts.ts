import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, POWER_CUTS, WAVES } from '../config';
import { t } from '../i18n';
import { drawVeilTexture } from './Fog';
import type { GameContext } from './GameContext';

const TEXTURE = 'power-cut';

/**
 * The datacenter's power cuts: from the level's power-cut wave on, now and then the lights flicker
 * and go out. Only a circle of emergency light around Luigi is left (Milan's fog, in the dark), and
 * the Haters' eyes glowing red. The lights come back after a few seconds, and at the end of a wave.
 * No power cuts during the boss fight.
 */
export class PowerCuts {
  private readonly veil?: Phaser.GameObjects.Image;
  private readonly eyes?: Phaser.GameObjects.Graphics;
  private active = false;
  private dark = false;
  private next?: Phaser.Time.TimerEvent;
  private bannerShown = false;

  constructor(private readonly game: GameContext) {
    if (!game.level.powerCuts) return;
    const { scene } = game;
    if (!scene.textures.exists(TEXTURE)) drawVeilTexture(scene, TEXTURE, POWER_CUTS.radius, POWER_CUTS.density, [4, 6, 16]);
    this.veil = scene.add.image(0, 0, TEXTURE).setDepth(DEPTH.fx - 5).setAlpha(0).setVisible(false);
    this.eyes = scene.add.graphics().setDepth(DEPTH.fx - 4);
  }

  onWaveStart(wave: number): void {
    const def = this.game.level.powerCuts;
    if (!def || this.active || wave < def.fromWave) return;
    this.active = true;
    this.schedule(WAVES.bannerMs + 4000);
  }

  /** Wave cleared: the lights come back (the cuts go on next wave). */
  lift(): void {
    if (this.dark) this.lightsOn();
  }

  /** The boss is here: no more cuts, lights on. */
  stop(): void {
    this.active = false;
    this.next?.remove();
    this.lift();
  }

  update(): void {
    if (!this.veil?.visible) return;
    const { player, enemies } = this.game;
    this.veil.setPosition(player.x, player.y);
    // In the dark, their eyes glow
    const g = this.eyes!.clear();
    if (!this.dark) return;
    g.fillStyle(0xff3f5a, 0.95);
    for (const e of enemies.active()) {
      g.fillRect(e.x - 5, e.y - 10, 3, 2);
      g.fillRect(e.x + 3, e.y - 10, 3, 2);
    }
  }

  private schedule(ms: number): void {
    this.next?.remove();
    this.next = this.game.scene.time.delayedCall(ms, () => this.cut());
  }

  /** The lights flicker, then go out. */
  private cut(): void {
    if (!this.active || this.game.isOver || this.game.bossFight.started) return;
    const { scene, hud } = this.game;
    const veil = this.veil!;
    veil.setVisible(true).setAlpha(0);
    scene.tweens.add({ targets: veil, alpha: { from: 0, to: 0.8 }, duration: POWER_CUTS.flickerMs / 6, yoyo: true, repeat: 2 });
    scene.time.delayedCall(POWER_CUTS.flickerMs, () => {
      if (!this.active || this.game.isOver) return;
      veil.setAlpha(1);
      this.dark = true;
      sfx.powerDown();
      if (!this.bannerShown) {
        this.bannerShown = true;
        hud.banner(t('power.banner'), 1400, '#a8dadc');
      }
      this.next = scene.time.delayedCall(Phaser.Math.Between(...POWER_CUTS.darkMs), () => this.lightsOn());
    });
  }

  private lightsOn(): void {
    const { scene } = this.game;
    const veil = this.veil!;
    this.dark = false;
    this.eyes!.clear();
    sfx.powerOn();
    scene.tweens.add({ targets: veil, alpha: 0, duration: 350, onComplete: () => veil.setVisible(false) });
    if (this.active) this.schedule(Phaser.Math.Between(...POWER_CUTS.everyMs));
  }
}
