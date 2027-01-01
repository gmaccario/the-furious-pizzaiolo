import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, VAPOUR, WAVES } from '../config';
import { spray } from '../fx';
import { t } from '../i18n';
import type { GameContext } from './GameContext';

const TEXTURE = 'vapour';

/**
 * The datacenter's cooling vapour: from the level's vapour wave on, now and then a floor vent
 * hisses and frosts over, then a thick cloud of cold vapour billows up from it and hides the
 * floor around it (over the characters, under the HUD) for a few seconds. Not during the boss.
 */
export class Vapour {
  private active = false;
  private next?: Phaser.Time.TimerEvent;
  private bannerShown = false;
  private readonly clouds: Phaser.GameObjects.Image[] = [];

  constructor(private readonly game: GameContext) {
    if (!game.level.vapour) return;
    if (!game.scene.textures.exists(TEXTURE)) drawVapourTexture(game.scene);
  }

  onWaveStart(wave: number): void {
    const def = this.game.level.vapour;
    if (!def || this.active || wave < def.fromWave) return;
    this.active = true;
    this.schedule(WAVES.bannerMs + 1500);
  }

  /** The boss is here: the vents close, the clouds clear. */
  stop(): void {
    this.active = false;
    this.next?.remove();
    for (const c of this.clouds) this.game.scene.tweens.add({ targets: c, alpha: 0, duration: 600, onComplete: () => c.destroy() });
    this.clouds.length = 0;
  }

  private schedule(ms: number): void {
    this.next?.remove();
    this.next = this.game.scene.time.delayedCall(ms, () => {
      if (!this.active || this.game.isOver) return;
      this.schedule(Phaser.Math.Between(...VAPOUR.everyMs));
      this.puff(Phaser.Utils.Array.GetRandom(this.game.level.vapour!.vents));
    });
  }

  /** The vent hisses and frosts, then the cloud billows up, hangs there and thins away. */
  private puff(vent: { x: number; y: number }): void {
    const { scene, hud } = this.game;
    sfx.hiss();
    spray(scene, vent.x, vent.y, ['fx-steam', 'fx-shimmer', 'fx-steam'], { count: 10, speed: 30, angle: -Math.PI / 2, spread: 0.8, duration: VAPOUR.warnMs });
    if (!this.bannerShown) {
      this.bannerShown = true;
      hud.banner(t('vapour.banner'), 1300, '#dff6ff');
    }
    scene.time.delayedCall(VAPOUR.warnMs, () => {
      if (!this.active || this.game.isOver) return;
      const cloud = scene.add.image(vent.x, vent.y - VAPOUR.height * 0.3, TEXTURE).setDepth(DEPTH.fx - 6).setScale(0.3).setAlpha(0);
      this.clouds.push(cloud);
      scene.tweens.add({ targets: cloud, scale: 1, alpha: 1, duration: VAPOUR.riseMs, ease: 'Quad.easeOut' });
      scene.tweens.add({ targets: cloud, x: cloud.x + Phaser.Math.Between(-20, 20), y: cloud.y - 10, duration: 3000, ease: 'Sine.easeInOut' });
      scene.tweens.add({
        targets: cloud,
        alpha: 0,
        delay: VAPOUR.riseMs + Phaser.Math.Between(...VAPOUR.holdMs),
        duration: VAPOUR.fadeMs,
        onComplete: () => {
          this.clouds.splice(this.clouds.indexOf(cloud), 1);
          cloud.destroy();
        },
      });
    });
  }
}

/** A soft cloud: thick white in the middle, thinning to nothing at the edges, a few lumps. */
function drawVapourTexture(scene: Phaser.Scene): void {
  const { width: w, height: h } = VAPOUR;
  const tex = scene.textures.createCanvas(TEXTURE, w, h)!;
  const ctx = tex.getContext();
  const lumps = [
    [0.5, 0.55, 0.5],
    [0.32, 0.5, 0.32],
    [0.68, 0.48, 0.34],
    [0.5, 0.32, 0.32],
  ];
  for (const [fx, fy, fr] of lumps) {
    const g = ctx.createRadialGradient(w * fx, h * fy, 0, w * fx, h * fy, Math.min(w, h) * fr * 1.3);
    g.addColorStop(0, 'rgba(230, 245, 255, 0.85)');
    g.addColorStop(0.55, 'rgba(210, 235, 250, 0.55)');
    g.addColorStop(1, 'rgba(200, 230, 250, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  tex.refresh();
}
