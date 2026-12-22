import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { BLOOD_VARIANTS, DEVIL_H, DEVIL_MOUTH, DEVIL_W, WING_PIECES } from '../../art/bosses/polderDevil';
import { sfx } from '../../audio';
import { ART_SCALE, DEPTH } from '../../config';
import { spray } from '../../fx';
import { FireLine, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

/** He leaves a blood stain every this many px he moves. */
const STAIN_STEP = 16;

const toScreen = (p: Point) => artOffset(p, DEVIL_W, DEVIL_H);

const SPEC: BossSpec = {
  texture: 'devil-idle-0',
  hitbox: { w: 30, h: 46, x: 17, y: 6 }, // head and belly (the wings protect them)
  // Wing pieces: left wing top → tip, then the right wing (mirrored)
  armorSlots: [
    { x: -64, y: -36 }, { x: -86, y: -4 }, { x: -70, y: 26 },
    { x: 64, y: -36 }, { x: 86, y: -4 }, { x: 70, y: 26 },
  ],
  weakSpot: toScreen(DEVIL_MOUTH),
  mouth: toScreen(DEVIL_MOUTH),
  shotKey: 'fireball',
  footprint: { halfW: 100, top: 66, bottom: 66 },
  hover: { minY: 160, maxY: 300, bobMs: 240, bobPx: 12 },
  entrance: { fromY: -150, toY: 160, ms: 2200, ease: 'Cubic.easeOut' }, // swoops down
};

/**
 * Amsterdam's boss: The Polder Devil / Il Diavolo del Polder, a gaunt grey-faced devil in a
 * leather robe with long white hair (original character), leaving blood stains where he goes. His
 * red gargoyle wings are his armour: smash
 * them with pizzas. Then
 * he takes a deep breath to spit fire, and his glowing open mouth is the weak spot. He throws
 * fireballs, sets lines of fire across the square and calls his imps out of his flames.
 */
export class PolderDevil extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'devil-wing-0',
    armorBits: ['fx-tomato', 'fx-dust', 'fx-spark'],
    shotBits: ['fx-fire', 'fx-fire', 'fx-cheese'],
    burstBits: ['fx-fire', 'fx-spark', 'fx-cheese'],
    debris: ['devil-wing-0', 'devil-wing-1', 'devil-wing-2'],
    armorBreakSfx: () => sfx.stoneCrack(),
    shotHitSfx: () => sfx.fizzle(),
    shotBlockedSfx: () => sfx.fizzle(),
  };

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.enter();
  }

  protected armorTexture(slot: number): string {
    return `devil-wing-${slot % WING_PIECES}`;
  }

  /** The right wing is the left one mirrored; wings unfold one piece after the other. */
  protected onArmorAdded(piece: Image, slot: number): void {
    piece.setFlipX(slot >= WING_PIECES).setScale(0.3);
    this.scene.tweens.add({ targets: piece, scale: 1, duration: 240, delay: (slot % WING_PIECES) * 70, ease: 'Back.easeOut' });
  }

  /** Smashed off: the stone piece tumbles down in a puff of dust and fades. */
  protected detachArmor(piece: Image): void {
    const side = (piece.getData('slot') as number) >= WING_PIECES ? 1 : -1;
    spray(this.scene, piece.x, piece.y, ['fx-tomato', 'fx-dust', 'fx-spark'], { count: 8, speed: 45 });
    this.scene.tweens.add({
      targets: piece,
      x: piece.x + side * 60,
      y: piece.y + 140,
      angle: side * 200,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeIn',
      onComplete: () => piece.destroy(),
    });
  }

  /** Wings flapping: the tips move most. */
  protected armorOffset(slot: number, time: number): Point {
    const reach = (slot % WING_PIECES) + 1;
    return { x: 0, y: Math.sin(time / 160) * 3 * reach };
  }

  protected voice(): void {
    sfx.devilRoar();
  }

  protected onHurt(): void {
    sfx.devilRoar();
    spray(this.scene, this.sprite.x, this.sprite.y - 40, ['fx-fire', 'fx-cheese'], { count: 16, speed: 70 });
  }

  /** Expression + hair sway: faster when he's angry. Blood drips on the ground as he moves. */
  protected updateLook(time: number, mood: BossMood): void {
    const frame = Math.floor(time / (mood === 'idle' ? 160 : 80)) % 2;
    const key = `devil-${mood}-${frame}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    this.dripBlood();
  }

  private lastStain = { x: 0, y: 0 };

  /** Every STAIN_STEP px he moves, a stain under his feet or his claws; it dries and fades. */
  private dripBlood(): void {
    const { x, y } = this.sprite;
    if (this.entering || Phaser.Math.Distance.Between(x, y, this.lastStain.x, this.lastStain.y) < STAIN_STEP) return;
    this.lastStain = { x, y };
    const feet = y + (DEVIL_H * ART_SCALE) / 2 - 4;
    const spot = Phaser.Math.RND.pick([-36, -10, 0, 10, 36]);
    const stain = this.scene.add
      .image(x + spot + Phaser.Math.Between(-4, 4), feet + Phaser.Math.Between(-4, 4), `blood-${Phaser.Math.Between(0, BLOOD_VARIANTS - 1)}`)
      .setDepth(DEPTH.ground + 1)
      .setFlipX(Math.random() < 0.5)
      .setAlpha(0.9);
    this.scene.tweens.add({ targets: stain, alpha: 0, delay: 3500, duration: 1800, onComplete: () => stain.destroy() });
  }

  /** Fireballs flicker and leave sparks. */
  protected animateShot(shot: Image, time: number): void {
    shot.setScale(1 + Math.sin(time / 40 + shot.x) * 0.12);
    if (Math.random() < 0.15) spray(this.scene, shot.x, shot.y, ['fx-fire'], { count: 1, speed: 8, duration: 200 });
  }

  protected shotSpin(): number {
    return 0;
  }

  protected createGroundAttack(time: number): GroundAttack {
    return new FireLine(this.host, time);
  }

  /** Wings gone: he stops and takes a deep breath, chest swelling, mouth glowing. Now! */
  protected onExpose(): void {
    if (this.dead) return;
    this.holdingStill = true;
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.08, scaleY: 1.12, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    sfx.devilRoar();
  }

  protected onCovered(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(1);
    this.holdingStill = false;
  }
}
