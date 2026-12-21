import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import {
  BALLOON_COLOURS,
  BUFFONE_H,
  BUFFONE_MOUTH,
  BUFFONE_NOSE,
  BUFFONE_STRINGS,
  BUFFONE_W,
} from '../../art/bosses/ilBuffone';
import { sfx } from '../../audio';
import {
  artOffset,
  FinalBoss,
  type BossCallbacks,
  type BossSpec,
  type BossStyle,
  type Point,
  type SlamArm,
  type SlamPhase,
} from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

const toScreen = (p: Point) => artOffset(p, BUFFONE_W, BUFFONE_H);
/** Fin tips the balloon strings are tied to (screen px from the sprite centre). */
const STRING_ANCHORS = BUFFONE_STRINGS.map(toScreen);
/** Which fin holds each balloon's string (same order as armorSlots). */
const SLOT_ANCHOR = [0, 0, 0, 1, 1, 1];

const SPEC: BossSpec = {
  texture: 'buffone-idle-0',
  hitbox: { w: 22, h: 24, x: 19, y: 5 }, // the clown face (the balloons protect it), not the fish
  // Balloons floating around his head
  armorSlots: [
    { x: -80, y: -36 }, { x: -66, y: -70 }, { x: -40, y: -94 },
    { x: 40, y: -94 }, { x: 66, y: -70 }, { x: 80, y: -36 },
  ],
  weakSpot: toScreen(BUFFONE_NOSE),
  mouth: toScreen(BUFFONE_MOUTH),
  shotKey: 'pie',
  footprint: { halfW: 58, top: 58, bottom: 52 },
  hover: { minY: 150, maxY: 300, bobMs: 260, bobPx: 14 },
  entrance: { fromY: -120, toY: 150, ms: 2000, ease: 'Back.easeOut' }, // floats down under his balloons
  slam: { strikeMs: 120, holdMs: 350, retractMs: 300 },
};

/**
 * Milan's boss: Il Buffone, a grotesque clown head on a fat fish body (original character).
 * Balloons are his armour, the red nose his weak spot; he throws cream pies, shouts endless
 * lists and punches the ground with a boxing glove on a spring that shoots out of his mouth.
 */
export class IlBuffone extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'balloon-0',
    armorBits: ['fx-tomato', 'fx-spark'],
    shotBits: ['fx-cheese', 'fx-cheese'],
    burstBits: ['fx-cheese', 'fx-tomato', 'fx-spark'],
    debris: BALLOON_COLOURS.map((_, i) => `balloon-${i}`),
    armorBreakSfx: () => sfx.pop(),
    shotHitSfx: () => sfx.slap(), // splat
    shotBlockedSfx: () => sfx.slap(),
  };

  private readonly strings: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.strings = scene.add.graphics();
    this.enter();
  }

  protected armorTexture(slot: number): string {
    return `balloon-${(slot + this.round) % BALLOON_COLOURS.length}`;
  }

  /** New balloons are blown up one after the other. */
  protected onArmorAdded(balloon: Image, slot: number): void {
    balloon.setScale(0.2);
    this.scene.tweens.add({ targets: balloon, scale: 1, duration: 260, delay: slot * 50, ease: 'Back.easeOut' });
  }

  /** POP. */
  protected detachArmor(balloon: Image): void {
    this.scene.tweens.add({ targets: balloon, scale: 1.8, alpha: 0, duration: 90, onComplete: () => balloon.destroy() });
  }

  protected armorOffset(slot: number, time: number): Point {
    return { x: 0, y: Math.sin(time / 300 + slot) * 4 }; // bobbing on their strings
  }

  protected voice(): void {
    sfx.horn();
  }

  protected onHurt(): void {
    sfx.horn(); // the nose honks
  }

  /** Expression + tail frame: the tail flaps faster when he's in trouble. */
  protected updateLook(time: number, mood: BossMood): void {
    const agitated = mood === 'hurt' || this.exposed;
    const frame = Math.floor(time / (agitated ? 90 : 220)) % 2;
    const key = `buffone-${mood}-${frame}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  /** Strings from his fins to each balloon. */
  protected followParts(): void {
    const { x, y } = this.sprite;
    this.strings.clear().setDepth(y - 1).lineStyle(1, 0xf1faee, 0.8);
    for (const balloon of this.armor.getMatching('active', true) as Image[]) {
      const anchor = STRING_ANCHORS[SLOT_ANCHOR[balloon.getData('slot') as number]];
      this.strings.lineBetween(x + anchor.x, y + anchor.y, balloon.x, balloon.y + 12);
    }
  }

  protected shotSpin(): number {
    return Phaser.Math.Between(-180, 180); // pies tumble lazily
  }

  protected slamOrigin(): Point {
    return { x: this.sprite.x + SPEC.mouth.x, y: this.sprite.y + SPEC.mouth.y };
  }

  protected createSlamArm(): SlamArm {
    return new SpringGlove(this.scene);
  }

  /** The last balloons fly away. */
  protected onDeath(): void {
    for (const balloon of this.armor.getMatching('active', true) as Image[]) {
      balloon.setActive(false);
      this.scene.tweens.add({ targets: balloon, y: -40, duration: 1500, ease: 'Quad.easeIn', onComplete: () => balloon.destroy() });
    }
    this.strings.clear();
  }

  protected destroyParts(): void {
    this.strings.destroy();
  }
}

/** A boxing glove on a spring: shoots out of his mouth to the target, wobbling like a spring. */
class SpringGlove implements SlamArm {
  private static readonly COILS = 9;
  private readonly coils: Phaser.GameObjects.Image[];
  private readonly glove: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.coils = Array.from({ length: SpringGlove.COILS }, () => scene.add.image(0, 0, 'spring'));
    this.glove = scene.add.image(0, 0, 'glove').setScale(1.6);
  }

  draw(origin: Point, target: Point, phase: SlamPhase, k: number, elapsedMs: number): void {
    // How far the spring is stretched (0 = at his lips, 1 = on the target)
    const E = Phaser.Math.Easing;
    const stretch = {
      warn: 0.08 + Math.abs(Math.sin(elapsedMs / 50)) * 0.04, // trembling at his lips
      strike: E.Back.Out(k),
      hold: 1,
      retract: 1 - E.Sine.In(k),
    }[phase];

    const gx = origin.x + (target.x - origin.x) * stretch;
    const gy = origin.y + (target.y - 8 - origin.y) * stretch;
    // Coils sit along the line, pushed alternately to each side
    const len = Math.hypot(gx - origin.x, gy - origin.y) || 1;
    const nx = -(gy - origin.y) / len;
    const ny = (gx - origin.x) / len;
    this.coils.forEach((img, i) => {
      const u = (i + 1) / (this.coils.length + 1);
      const side = (i % 2 ? 1 : -1) * 4;
      img.setPosition(origin.x + (gx - origin.x) * u + nx * side, origin.y + (gy - origin.y) * u + ny * side).setDepth(1400 + i);
    });
    this.glove.setPosition(gx, gy).setDepth(1400 + this.coils.length).setFlipX(gx < origin.x);
  }

  destroy(): void {
    this.coils.forEach((img) => img.destroy());
    this.glove.destroy();
  }
}
