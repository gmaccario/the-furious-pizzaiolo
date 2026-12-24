import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { RANCID_H, RANCID_MOUTH, RANCID_W, RIND_VARIANTS } from '../../art/bosses/misterRancid';
import { sfx } from '../../audio';
import { spray } from '../../fx';
import { CheeseWheels, StinkClouds, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

const toScreen = (p: Point) => artOffset(p, RANCID_W, RANCID_H);
const MOUTH = toScreen(RANCID_MOUTH);

const SPEC: BossSpec = {
  texture: 'rancid-idle-0',
  hitbox: { w: 30, h: 54, x: 17, y: 2 }, // head and jacket (the lectern below wears the armour)
  // Six chunks of red wax rind coating his cheese-wheel lectern: two rows of three
  armorSlots: [
    { x: -26, y: 50 }, { x: 0, y: 48 }, { x: 26, y: 50 },
    { x: -26, y: 66 }, { x: 0, y: 66 }, { x: 26, y: 66 },
  ],
  weakSpot: MOUTH,
  mouth: MOUTH,
  shotKey: 'cheese-chunk',
  footprint: { halfW: 64, top: 74, bottom: 74 },
  hover: { minY: 160, maxY: 290, bobMs: 320, bobPx: 6 },
  entrance: { fromY: -170, toY: 170, ms: 2000, ease: 'Back.easeOut' }, // drops in, lectern and all
};

/**
 * Paris's boss: Mister Rancid, a pompous nationalist in a royal-blue suit and huge electric-blue
 * aviators, grinning with one gold tooth (original character). He holds every attack like a
 * press conference, from behind a lectern that is a mouldy cheese wheel: chunks of its red wax
 * rind are his armour. Once they're all off he opens his mouth wide to boast, gold tooth
 * flashing: that's the weak spot. He throws mouldy cheese, fills the square with stink clouds
 * and sends cheese wheels rolling across it.
 */
export class MisterRancid extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'rind-0',
    armorBits: ['fx-wax', 'fx-cheese', 'fx-wax'],
    shotBits: ['fx-cheese', 'fx-mould', 'fx-stink'],
    burstBits: ['fx-cheese', 'fx-wax', 'fx-stink'],
    debris: ['rind-0', 'rind-1', 'cheese-chunk'],
    armorBreakSfx: () => sfx.waxCrack(),
    shotHitSfx: () => sfx.pop(),
    shotBlockedSfx: () => sfx.pop(),
  };

  private nextIsStink = false;

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.enter();
  }

  protected armorTexture(slot: number): string {
    return `rind-${slot % RIND_VARIANTS}`;
  }

  /** A fresh coat of wax: the chunks slap on one after the other. */
  protected onArmorAdded(piece: Image, slot: number): void {
    piece.setScale(0.2).setFlipX(slot % 2 === 1);
    this.scene.tweens.add({ targets: piece, scale: 1, duration: 200, delay: slot * 60, ease: 'Back.easeOut' });
  }

  /** Knocked off: the chunk of wax tumbles away and the cheese shows through. */
  protected detachArmor(piece: Image): void {
    const side = piece.x < this.sprite.x ? -1 : 1;
    spray(this.scene, piece.x, piece.y, ['fx-wax', 'fx-cheese', 'fx-mould'], { count: 8, speed: 40 });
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

  protected onHurt(): void {
    sfx.rancidLaugh();
    spray(this.scene, this.sprite.x + MOUTH.x, this.sprite.y + MOUTH.y, ['fx-cheese', 'fx-stink', 'fx-spark'], { count: 18, speed: 70 });
  }

  /** Expression × frame (the crest sways, the "on air" light blinks); faster while he boasts. */
  protected updateLook(time: number, mood: BossMood): void {
    const frame = Math.floor(time / (mood === 'idle' ? 260 : 120)) % 2;
    const key = `rancid-${mood}-${frame}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    // Boasting with the weak spot open: the gold tooth glints
    if (this.exposed && Math.random() < 0.12) {
      spray(this.scene, this.sprite.x + MOUTH.x + 4, this.sprite.y + MOUTH.y, ['fx-cheese'], { count: 1, speed: 14, duration: 250 });
    }
  }

  /** Mouldy cheese tumbles through the air, shedding crumbs. */
  protected animateShot(shot: Image, _time: number): void {
    if (Math.random() < 0.08) spray(this.scene, shot.x, shot.y, ['fx-mould'], { count: 1, speed: 6, duration: 250 });
  }

  protected shotSpin(): number {
    return 300;
  }

  /** Stink clouds and cheese wheels, taking turns. */
  protected createGroundAttack(time: number): GroundAttack {
    this.nextIsStink = !this.nextIsStink;
    return this.nextIsStink ? new StinkClouds(this.host, time) : new CheeseWheels(this.host, time);
  }

  /** The wax is gone: he stops, leans over his microphones and boasts, mouth wide open. Now! */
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
