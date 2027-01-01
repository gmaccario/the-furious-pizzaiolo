import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { PHONE_VARIANTS, SLIME_H, SLIME_HAND, SLIME_MOUTH, SLIME_W } from '../../art/bosses/headlineSlime';
import { sfx } from '../../audio';
import { ART_SCALE } from '../../config';
import { spray } from '../../fx';
import { t } from '../../i18n';
import { FakeNewsBanners, StaticBurst, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

const toScreen = (p: Point) => artOffset(p, SLIME_W, SLIME_H);
const MOUTH = toScreen(SLIME_MOUTH);
const HAND = toScreen(SLIME_HAND);

/**
 * While armoured only the band of its eyes is solid to pizzas, so a pizza can reach the phones
 * stuck all around it (else it would "tink" off the goo first). Once the phones are gone and it
 * opens its mouth, the whole blob counts.
 */
const EYES_HITBOX = { w: 40, h: 14, x: 18, y: 14 };
const EXPOSED_HITBOX = { w: 56, h: 46, x: 10, y: 8 };

/** Phones stuck in the goo (art px): on both arms, the sides and under the mouth, clear of the eyes. */
const PHONE_SLOTS: Point[] = [
  { x: 8, y: 24 },
  { x: 68, y: 16 },
  { x: 12, y: 42 },
  { x: 64, y: 44 },
  { x: 27, y: 57 },
  { x: 49, y: 59 },
];

const SPEC: BossSpec = {
  texture: 'slime-idle-0',
  hitbox: EYES_HITBOX,
  armorSlots: PHONE_SLOTS.map(toScreen),
  weakSpot: MOUTH,
  mouth: MOUTH,
  throwFrom: HAND, // the posts are flung from its raised right arm
  shotKey: 'angry-post',
  footprint: { halfW: 70, top: 80, bottom: 80 },
  hover: { minY: 170, maxY: 285, bobMs: 420, bobPx: 8 },
  entrance: { fromY: -180, toY: 180, ms: 2200, ease: 'Sine.easeOut' }, // oozes down from the sky
};

/**
 * Washington's boss: The Headline Slime (an original character, nobody's lookalike). A floating
 * blob of acid-green goo made of melted headlines, ink dripping from it, a ghostly tail, two
 * mismatched googly eyes and a huge shouting mouth whose tongue is a rolled-up newspaper. Phones
 * stuck in its goo, all scrolling angry posts, are its armour; once they're all knocked out it
 * opens its mouth wide to shout anyway: that's the weak spot. It flings angry posts at Luigi,
 * sends fake-news banners sweeping across the square and sets off static that scrambles his aim.
 */
export class HeadlineSlime extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'phone-0',
    armorBits: ['fx-spark', 'fx-paper', 'fx-glow'],
    shotBits: ['fx-paper', 'fx-ink', 'fx-paper'],
    burstBits: ['fx-glow', 'fx-paper', 'fx-tomato', 'fx-cheese', 'fx-basil'],
    debris: ['phone-0', 'phone-1', 'phone-2', 'angry-post'],
    armorBreakSfx: () => sfx.micKnock(),
    shotHitSfx: () => sfx.pop(),
    shotBlockedSfx: () => sfx.pop(),
  };

  private nextIsStatic = true;

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.enter();
  }

  protected armorTexture(slot: number): string {
    return `phone-${slot % PHONE_VARIANTS}`;
  }

  /** The phones squelch into the goo one after the other, at a jaunty angle. */
  protected onArmorAdded(piece: Image, slot: number): void {
    piece.setScale(0.2).setAngle([-20, 18, -10, 12, -6, 8][slot] ?? 0);
    this.scene.tweens.add({ targets: piece, scale: 1, duration: 220, delay: slot * 70, ease: 'Back.easeOut' });
  }

  /** Knocked out: the phone pops out of the goo with a splat, its screen cracking. */
  protected detachArmor(piece: Image): void {
    const side = piece.x < this.sprite.x ? -1 : 1;
    spray(this.scene, piece.x, piece.y, ['fx-glow', 'fx-spark', 'fx-paper'], { count: 9, speed: 45 });
    this.scene.tweens.add({
      targets: piece,
      x: piece.x + side * Phaser.Math.Between(40, 90),
      y: piece.y + 130,
      angle: side * 340,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeIn',
      onComplete: () => piece.destroy(),
    });
  }

  protected voice(): void {
    sfx.shout();
  }

  /** A post flung from its arm: a blob of goo splatters off. */
  protected onThrow(): void {
    spray(this.scene, this.sprite.x + HAND.x, this.sprite.y + HAND.y, ['fx-glow'], { count: 4, speed: 30, duration: 300 });
  }

  protected onHurt(): void {
    sfx.shout();
    spray(this.scene, this.sprite.x + MOUTH.x, this.sprite.y + MOUTH.y, ['fx-paper', 'fx-glow', 'fx-ink', 'fx-tomato'], { count: 20, speed: 80 });
  }

  /** Expression × frame (it wobbles, the ink drips); faster while it shouts. Goo drips off it. */
  protected updateLook(time: number, mood: BossMood): void {
    const frame = Math.floor(time / (mood === 'idle' ? 300 : 130)) % 2;
    const key = `slime-${mood}-${frame}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    if (Math.random() < 0.05) {
      const x = this.sprite.x + Phaser.Math.Between(-40, 40);
      spray(this.scene, x, this.sprite.y + 40, ['fx-glow'], { count: 1, speed: 20, angle: Math.PI / 2, spread: 0.2, duration: 500 });
    }
    // Shouting with the weak spot open: scraps of headlines fly out of its mouth
    if (this.exposed && Math.random() < 0.15) {
      spray(this.scene, this.sprite.x + MOUTH.x, this.sprite.y + MOUTH.y, ['fx-paper'], { count: 1, speed: 30, duration: 300 });
    }
  }

  /** A post flutters as it flies. */
  protected animateShot(shot: Image, time: number): void {
    shot.setScale(1, 0.85 + 0.15 * Math.sin(time / 50));
  }

  protected shotSpin(): number {
    return 0; // posts fly flat, like cards
  }

  /** Fake-news banners and static bursts, taking turns. */
  protected createGroundAttack(time: number): GroundAttack {
    this.nextIsStatic = !this.nextIsStatic;
    return this.nextIsStatic ? new StaticBurst(this.host, time) : new FakeNewsBanners(this.host, time, t('slime.banner'));
  }

  /** The phones are gone: it stops, swells up and shouts with its mouth wide open. Now! */
  protected onExpose(): void {
    if (this.dead) return;
    this.setHitbox(EXPOSED_HITBOX);
    this.holdingStill = true;
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.08, scaleY: 0.94, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    sfx.shout();
  }

  protected onCovered(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(1);
    this.holdingStill = false;
    this.setHitbox(EYES_HITBOX);
  }

  private setHitbox(h: typeof EYES_HITBOX): void {
    this.sprite.body.setSize(h.w * ART_SCALE, h.h * ART_SCALE).setOffset(h.x * ART_SCALE, h.y * ART_SCALE);
  }
}
