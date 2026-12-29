import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { MALER_CRACK, MALER_H, MALER_MOUTH, MALER_MUZZLE, MALER_SLABS, MALER_W } from '../../art/bosses/derMaler';
import { sfx } from '../../audio';
import { ART_SCALE, MALER } from '../../config';
import { spray } from '../../fx';
import { GreyFlood, PaintBuckets, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

const toScreen = (p: Point) => artOffset(p, MALER_W, MALER_H);
const CRACK = toScreen(MALER_CRACK);
const MUZZLE = toScreen(MALER_MUZZLE);
const MOUTH = toScreen(MALER_MOUTH);
/** Armour textures registered (maler-slab-0 …): each has its own speckles and daubs. */
export const MALER_SLAB_TEXTURES = 6;

/**
 * While armoured only his head is solid to pizzas, so a pizza can reach the slabs on the tank
 * below it (else it would "tink" off the body first). Once the tank stalls, the crack counts too.
 */
const HEAD_HITBOX = { w: 78, h: 70, x: 21, y: 6 };
const EXPOSED_HITBOX = { w: 78, h: 98, x: 21, y: 6 };

const SPEC: BossSpec = {
  texture: 'maler-idle-0',
  hitbox: HEAD_HITBOX,
  armorSlots: MALER_SLABS.map(toScreen),
  weakSpot: CRACK,
  mouth: MOUTH,
  throwFrom: MUZZLE, // the brushes come out of the cannon
  shotKey: 'maler-brush',
  footprint: { halfW: 114, top: 104, bottom: 104 },
  hover: { minY: 185, maxY: 280, bobMs: 300, bobPx: 4 },
  entrance: { fromY: -210, toY: 190, ms: 2200, ease: 'Cubic.easeOut' }, // rolls in from the top
};

/**
 * Berlin's boss: Der Maler (The Painter), a furious cartoon pig with a toothbrush moustache,
 * poking out of a toy-sized war tank, one arm stiffly raised the whole fight. He has no talent:
 * he can only paint the world white, grey and black. Grey concrete slabs bolted on his tank,
 * daubed in his dull greys, are his armour; once they're all off he stops dead, and the crack in
 * the tank's front plate glows: that's the weak spot. His cannon fires paint brushes at Luigi;
 * he drops giant buckets of grey paint and floods the square with grey from both sides.
 */
export class DerMaler extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'maler-slab-0',
    armorBits: ['fx-concrete', 'fx-dust', 'fx-tomato', 'fx-cheese'],
    shotBits: ['fx-grey', 'fx-grey', 'fx-dust'],
    burstBits: ['fx-tomato', 'fx-cheese', 'fx-basil', 'fx-spark', 'fx-gold'], // the colour comes back
    debris: ['maler-slab-0', 'maler-slab-2', 'maler-brush', 'paint-bucket'],
    armorBreakSfx: () => sfx.stoneCrack(),
    shotHitSfx: () => sfx.paintSplash(),
    shotBlockedSfx: () => sfx.paintSplash(),
  };

  private nextIsFlood = false;
  /** The cannon shows the "fired" frame until then. */
  private firedUntil = 0;

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.enter();
  }

  protected armorTexture(slot: number): string {
    return `maler-slab-${slot % MALER_SLAB_TEXTURES}`;
  }

  /** The slabs slam onto the hull one after the other. */
  protected onArmorAdded(piece: Image, slot: number): void {
    piece.setScale(1.6).setAlpha(0);
    this.scene.tweens.add({ targets: piece, scale: 1, alpha: 1, duration: 180, delay: slot * 70, ease: 'Quad.easeIn' });
  }

  /** Cracked off by a pizza: the slab falls away in chunks, splattered with tomato and cheese. */
  protected detachArmor(piece: Image): void {
    spray(this.scene, piece.x, piece.y, ['fx-concrete', 'fx-concrete', 'fx-dust'], { count: 10, speed: 50 });
    const side = piece.x < this.sprite.x ? -1 : 1;
    this.scene.tweens.add({
      targets: piece,
      x: piece.x + side * Phaser.Math.Between(20, 60),
      y: piece.y + 90,
      angle: side * Phaser.Math.Between(60, 160),
      alpha: 0,
      duration: 650,
      ease: 'Quad.easeIn',
      onComplete: () => piece.destroy(),
    });
  }

  protected voice(loud = false): void {
    sfx.malerSqueal(loud);
  }

  /** A brush shot out of the cannon: recoil, a puff of grey paint at the muzzle. */
  protected onThrow(): void {
    this.firedUntil = this.scene.time.now + MALER.firedMs;
    sfx.brushShot();
    spray(this.scene, this.sprite.x + MUZZLE.x, this.sprite.y + MUZZLE.y, ['fx-grey', 'fx-grey', 'fx-dust'], { count: 8, speed: 40, duration: 400 });
  }

  protected onHurt(): void {
    sfx.malerSqueal(true);
    spray(this.scene, this.sprite.x + CRACK.x, this.sprite.y + CRACK.y, ['fx-tomato', 'fx-cheese', 'fx-spark', 'fx-gold'], { count: 20, speed: 80 });
  }

  /** Expression × frame (the tracks roll, the saluting arm twitches), the cannon loaded or just fired. */
  protected updateLook(time: number, mood: BossMood): void {
    const frame = Math.floor(time / (mood === 'idle' ? 240 : 120)) % 2;
    const fired = time < this.firedUntil;
    const key = `maler-${mood}-${frame}${fired ? '-fired' : ''}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    // Weak spot open: the crack sparks
    if (this.exposed && Math.random() < 0.15) {
      spray(this.scene, this.sprite.x + CRACK.x, this.sprite.y + CRACK.y, ['fx-gold', 'fx-spark'], { count: 1, speed: 20, duration: 250 });
    }
  }

  /** A flying brush drips grey paint. */
  protected animateShot(shot: Image, _time: number): void {
    if (Math.random() < 0.2) spray(this.scene, shot.x, shot.y, ['fx-grey'], { count: 1, speed: 8, duration: 300 });
  }

  protected shotSpin(): number {
    return 520;
  }

  /** Paint buckets and the grey flood, taking turns. */
  protected createGroundAttack(time: number): GroundAttack {
    this.nextIsFlood = !this.nextIsFlood;
    return this.nextIsFlood ? new GreyFlood(this.host, time) : new PaintBuckets(this.host, time);
  }

  /** The slabs are gone: he stops, squealing, and the crack in his tank glows. Now! */
  protected onExpose(): void {
    if (this.dead) return;
    this.setHitbox(EXPOSED_HITBOX);
    this.holdingStill = true;
    this.scene.tweens.add({ targets: this.sprite, x: this.sprite.x + 3, duration: 50, yoyo: true, repeat: -1 }); // the engine stalls, shaking
    sfx.malerSqueal(true);
  }

  protected onCovered(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.holdingStill = false;
    this.setHitbox(HEAD_HITBOX);
  }

  private setHitbox(h: typeof HEAD_HITBOX): void {
    this.sprite.body.setSize(h.w * ART_SCALE, h.h * ART_SCALE).setOffset(h.x * ART_SCALE, h.y * ART_SCALE);
  }
}
