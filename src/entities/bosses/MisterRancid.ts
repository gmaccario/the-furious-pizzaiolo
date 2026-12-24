import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { PRESS_MIC_VARIANTS, RANCID_H, RANCID_HAND, RANCID_MOUTH, RANCID_W } from '../../art/bosses/misterRancid';
import { RANCID } from '../../config';
import { sfx } from '../../audio';
import { spray } from '../../fx';
import { FalloutClouds, GoldCoins, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

const toScreen = (p: Point) => artOffset(p, RANCID_W, RANCID_H);
const MOUTH = toScreen(RANCID_MOUTH);
const HAND = toScreen(RANCID_HAND);

const SPEC: BossSpec = {
  texture: 'rancid-idle-0',
  hitbox: { w: 30, h: 54, x: 17, y: 2 }, // head and jacket (the lectern below wears the armour)
  // Six reporters' microphones clamped on his gold lectern, pointing up at him: two rows of three
  armorSlots: [
    { x: -28, y: 46 }, { x: 0, y: 44 }, { x: 28, y: 46 },
    { x: -16, y: 64 }, { x: 12, y: 64 }, { x: 32, y: 60 },
  ],
  weakSpot: MOUTH,
  mouth: MOUTH,
  throwFrom: HAND, // the uranium in his raised hand
  shotKey: 'uranium',
  footprint: { halfW: 64, top: 74, bottom: 74 },
  hover: { minY: 160, maxY: 290, bobMs: 320, bobPx: 6 },
  entrance: { fromY: -170, toY: 170, ms: 2000, ease: 'Back.easeOut' }, // drops in, lectern and all
};

/**
 * Paris's boss: Mister Rancid, a pompous nationalist in a royal-blue suit and huge electric-blue
 * aviators, grinning with one gold tooth (original character). He holds every attack like a
 * press conference, from behind a solid-gold lectern: the reporters' microphones clamped all
 * over it are his armour. Once they're all knocked off he opens his mouth wide to boast anyway,
 * gold tooth flashing: that's the weak spot. He holds up a glowing chunk of uranium and throws
 * it at Luigi, a new one popping into his hand after each throw; he fills the square with
 * radioactive clouds and sends giant gold coins rolling across it.
 */
export class MisterRancid extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'press-mic-0',
    armorBits: ['fx-spark', 'fx-gold', 'fx-spark'],
    shotBits: ['fx-glow', 'fx-glow', 'fx-spark'],
    burstBits: ['fx-gold', 'fx-glow', 'fx-spark'],
    debris: ['press-mic-0', 'press-mic-1', 'press-mic-2', 'press-mic-3'],
    armorBreakSfx: () => sfx.micKnock(),
    shotHitSfx: () => sfx.pop(),
    shotBlockedSfx: () => sfx.pop(),
  };

  private nextIsFallout = false;
  /** His hand is empty until then, after a throw. */
  private emptyUntil = 0;

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.enter();
  }

  protected armorTexture(slot: number): string {
    return `press-mic-${slot % PRESS_MIC_VARIANTS}`;
  }

  /** More journalists: the microphones clamp on one after the other. */
  protected onArmorAdded(piece: Image, slot: number): void {
    piece.setScale(0.2).setAngle([-14, 0, 14, -8, 8, 18][slot] ?? 0); // all pointing up at his mouth
    this.scene.tweens.add({ targets: piece, scale: 1, duration: 200, delay: slot * 60, ease: 'Back.easeOut' });
  }

  /** Knocked off: the microphone tumbles away with a squeal of feedback. */
  protected detachArmor(piece: Image): void {
    const side = piece.x < this.sprite.x ? -1 : 1;
    spray(this.scene, piece.x, piece.y, ['fx-spark', 'fx-gold', 'fx-dust'], { count: 8, speed: 40 });
    this.scene.tweens.add({
      targets: piece,
      x: piece.x + side * Phaser.Math.Between(40, 80),
      y: piece.y + 120,
      angle: side * 280,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeIn',
      onComplete: () => piece.destroy(),
    });
  }

  protected voice(): void {
    sfx.rancidLaugh();
  }

  /** Thrown: the hand stays empty a moment, then a fresh chunk of uranium pops into it. */
  protected onThrow(): void {
    this.emptyUntil = this.scene.time.now + RANCID.rearmMs;
    this.scene.time.delayedCall(RANCID.rearmMs, () => {
      if (!this.sprite.active) return;
      spray(this.scene, this.sprite.x + HAND.x, this.sprite.y + HAND.y, ['fx-glow', 'fx-spark'], { count: 6, speed: 30, duration: 300 });
    });
  }

  protected onHurt(): void {
    sfx.rancidLaugh();
    spray(this.scene, this.sprite.x + MOUTH.x, this.sprite.y + MOUTH.y, ['fx-gold', 'fx-glow', 'fx-spark'], { count: 18, speed: 70 });
  }

  /** Expression × frame (the crest sways, the "on air" light blinks); faster while he boasts. */
  protected updateLook(time: number, mood: BossMood): void {
    const frame = Math.floor(time / (mood === 'idle' ? 260 : 120)) % 2;
    const empty = time < this.emptyUntil;
    const key = `rancid-${mood}-${frame}${empty ? '-empty' : ''}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    // The uranium in his hand glows, shedding a green spark now and then
    if (!empty && Math.random() < 0.06) {
      spray(this.scene, this.sprite.x + HAND.x, this.sprite.y + HAND.y, ['fx-glow'], { count: 1, speed: 10, duration: 400 });
    }
    // Boasting with the weak spot open: the gold tooth glints
    if (this.exposed && Math.random() < 0.12) {
      spray(this.scene, this.sprite.x + MOUTH.x + 4, this.sprite.y + MOUTH.y, ['fx-gold'], { count: 1, speed: 14, duration: 250 });
    }
  }

  /** Uranium tumbles through the air, leaving a green glow behind it. */
  protected animateShot(shot: Image, _time: number): void {
    if (Math.random() < 0.25) spray(this.scene, shot.x, shot.y, ['fx-glow'], { count: 1, speed: 6, duration: 300 });
  }

  protected shotSpin(): number {
    return 300;
  }

  /** Radioactive clouds and gold coins, taking turns. */
  protected createGroundAttack(time: number): GroundAttack {
    this.nextIsFallout = !this.nextIsFallout;
    return this.nextIsFallout ? new FalloutClouds(this.host, time) : new GoldCoins(this.host, time);
  }

  /** The microphones are gone: he stops, leans over his microphones and boasts, mouth wide open. Now! */
  protected onExpose(): void {
    if (this.dead) return;
    this.holdingStill = true;
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.06, scaleY: 1.06, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    sfx.rancidLaugh();
  }

  protected onCovered(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(1);
    this.holdingStill = false;
  }
}
