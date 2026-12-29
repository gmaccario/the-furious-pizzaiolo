import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, TECHNO, WAVES } from '../config';
import { t } from '../i18n';
import type { GameContext } from './GameContext';

/**
 * Berlin's techno: from the level's techno wave on, now and then the bass kicks in. First a
 * count-in of TECHNO.countIn kicks: a coloured pulse ring spreads from each speaker and flashes
 * under every racist (get ready, find some room). Then the drop: for TECHNO.boostMs the racists
 * rush at TECHNO.speedMul, a ring under each of them on every beat. It keeps going for the boss.
 */
export class Techno {
  private active = false;
  /** Kicks still to come in the current count-in (0 = not counting in). */
  private kicksLeft = 0;
  private nextKick = 0;
  private boostUntil = 0;
  private nextDropBeat = 0;
  private nextCountIn = 0;
  private beat = 0;
  private bannerShown = false;
  private readonly veil: Phaser.GameObjects.Rectangle;

  constructor(private readonly game: GameContext) {
    this.veil = game.scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xff006e, 0).setOrigin(0).setDepth(DEPTH.fx - 9);
  }

  /** Called when a wave starts (and when the game skips straight to the boss). */
  onWaveStart(wave: number): void {
    const def = this.game.level.techno;
    if (!def || this.active || wave < def.fromWave) return;
    this.active = true;
    this.nextCountIn = -1; // set on the next update: the scene clock may not be running yet
  }

  /** Racists' speed × this (1 except during a drop). */
  get speedFactor(): number {
    return this.game.scene.time.now < this.boostUntil ? TECHNO.speedMul : 1;
  }

  update(time: number): void {
    if (!this.active || this.game.isOver) return;
    if (this.nextCountIn < 0) this.nextCountIn = time + WAVES.bannerMs + 2500;
    if (this.kicksLeft === 0 && time < this.boostUntil) {
      // The drop: a ring under every racist on each beat, the square flashes
      if (time >= this.nextDropBeat) {
        this.nextDropBeat = time + TECHNO.beatMs;
        sfx.technoKick(true);
        this.flash(0.07);
        this.ringsUnderRacists(0.9);
      }
      return;
    }
    if (this.kicksLeft === 0 && time >= this.nextCountIn) {
      this.kicksLeft = TECHNO.countIn;
      this.nextKick = time;
      if (!this.bannerShown || Math.random() < 0.4) this.game.hud.banner(t('techno.banner'), TECHNO.beatMs * TECHNO.countIn, '#ff7bd5');
      this.bannerShown = true;
    }
    if (this.kicksLeft > 0 && time >= this.nextKick) {
      this.kicksLeft--;
      this.nextKick = time + TECHNO.beatMs;
      this.beat++;
      sfx.technoKick(false);
      this.ringsFromSpeakers();
      this.ringsUnderRacists(0.5);
      if (this.kicksLeft === 0) {
        // Drop!
        this.boostUntil = time + TECHNO.beatMs + TECHNO.boostMs;
        this.nextDropBeat = time + TECHNO.beatMs;
        this.nextCountIn = this.boostUntil + Phaser.Math.Between(...TECHNO.everyMs);
        this.game.scene.time.delayedCall(TECHNO.beatMs, () => {
          if (this.game.isOver) return;
          sfx.bassDrop();
          this.game.scene.cameras.main.shake(160, 0.005);
        });
      }
    }
  }

  // ---------- Internals ----------

  private colour(): number {
    return TECHNO.ringColours[this.beat % TECHNO.ringColours.length];
  }

  /** A big ring spreading across the square from each speaker. */
  private ringsFromSpeakers(): void {
    const { scene } = this.game;
    for (const s of this.game.level.techno?.speakers ?? []) {
      const ring = scene.add.ellipse(s.x, s.y - 4, 40, 16).setStrokeStyle(4, this.colour(), 0.8).setDepth(DEPTH.ground + 1);
      scene.tweens.add({ targets: ring, scaleX: 9, scaleY: 9, alpha: 0, duration: TECHNO.beatMs * 1.6, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    }
  }

  /** A small pulsing ring at the feet of every racist. */
  private ringsUnderRacists(alpha: number): void {
    const { scene, enemies } = this.game;
    const colour = this.colour();
    for (const e of enemies.active()) {
      const ring = scene.add.ellipse(e.x, e.y + 16, 26, 10).setStrokeStyle(3, colour, alpha).setDepth(DEPTH.ground + 1);
      scene.tweens.add({ targets: ring, scaleX: 2, scaleY: 2, alpha: 0, duration: TECHNO.beatMs * 0.9, onComplete: () => ring.destroy() });
    }
  }

  private flash(alpha: number): void {
    this.veil.setFillStyle(this.colour(), alpha);
    this.game.scene.tweens.add({ targets: this.veil, fillAlpha: 0, duration: TECHNO.beatMs * 0.8 });
  }
}
