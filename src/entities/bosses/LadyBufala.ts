import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { HEAD_H, HEAD_W, MOUTH, POSTER_VARIANTS, tentaclePose } from '../../art/bosses/ladyBufala';
import { FACADE_H } from '../../art/city/piazza';
import { sfx } from '../../audio';
import { ART_SCALE, BOSS } from '../../config';
import { MicBlast, SlamAttack, type GroundAttack, type Point, type SlamArm, type SlamPhase } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

/** Body centre below the head centre (screen px): the tentacles grow out of it. */
const BODY_OFFSET_Y = 30 * ART_SCALE;
const MOUTH_OFFSET = artOffset(MOUTH, HEAD_W, HEAD_H);

const SPEC: BossSpec = {
  texture: 'bufala-idle-0',
  hitbox: { w: 22, h: 24, x: 17, y: 18 }, // the concrete face, not the poster hair
  // Posters glued on the poster-hair
  armorSlots: [
    { x: -30, y: -42 }, { x: 30, y: -42 },
    { x: -46, y: -6 }, { x: 46, y: -6 },
    { x: -46, y: 30 }, { x: 46, y: 30 },
  ],
  weakSpot: MOUTH_OFFSET,
  mouth: MOUTH_OFFSET,
  shotKey: 'flyer',
  footprint: { halfW: 58, top: 56, bottom: BODY_OFFSET_Y + 34 },
  hover: { minY: FACADE_H * ART_SCALE + 70, maxY: 300, bobMs: 300, bobPx: 18 },
  entrance: { fromY: -80, toY: 150, ms: 1800, ease: 'Bounce.easeOut' }, // drops from the sky above the fountain
};

/** Tentacle slam timing after the warning (ms). */
const SLAM = { strikeMs: 140, holdMs: 350, retractMs: 350 };

/**
 * Rome's boss: Lady Bufala, a liar who has been selling false promises for years.
 * A giant floating concrete head with hair of campaign posters (her armour), spitting leaflets
 * smashing the ground with a tentacle and shouting sound waves into a microphone.
 */
export class LadyBufala extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'poster-0',
    armorBits: ['fx-paper', 'fx-paper', 'fx-ink'],
    shotBits: ['fx-paper'],
    burstBits: ['fx-dust', 'fx-paper', 'fx-spark'],
    debris: ['poster-0', 'poster-1'],
    armorBreakSfx: () => sfx.posterRip(),
    shotHitSfx: () => sfx.posterRip(),
  };

  private readonly body: Phaser.GameObjects.Image;
  /** Waving tentacles: arrays of segment images, base first. */
  private readonly tentacles: Phaser.GameObjects.Image[][];

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    const { x, y } = this.sprite;
    this.body = scene.add.image(x, y, 'bufala-body');
    this.tentacles = tentaclePose(0).map((tentacle) => tentacle.map((seg) => scene.add.image(x, y, `tentacle-${seg.r}`)));
    this.enter();
  }

  protected armorTexture(): string {
    return `poster-${Phaser.Math.Between(0, POSTER_VARIANTS - 1)}`; // mixed campaign posters
  }

  protected onArmorAdded(piece: Image): void {
    piece.setAngle(Phaser.Math.Between(-8, 8));
  }

  /** Torn off: the poster flutters away. */
  protected detachArmor(poster: Image): void {
    const dir = poster.x < this.sprite.x ? -1 : 1;
    this.scene.tweens.add({
      targets: poster,
      x: poster.x + dir * Phaser.Math.Between(60, 120),
      y: poster.y + Phaser.Math.Between(40, 100),
      angle: dir * Phaser.Math.Between(90, 270),
      alpha: 0,
      duration: 700,
      ease: 'Quad.easeOut',
      onComplete: () => poster.destroy(),
    });
  }

  protected voice(loud = false): void {
    sfx.scream(loud);
  }

  /** Expression + cracks (one per hit taken; fully cracked when dead). */
  protected updateLook(_time: number, mood: BossMood): void {
    const cracks = this.dead ? 3 : Math.min(3, BOSS.hp - this.hp);
    const key = `bufala-${mood}-${cracks}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  /** Small body under the head, tentacles waving out of it (all behind the head). */
  protected followParts(time: number): void {
    const { x, y } = this.sprite;
    const by = y + BODY_OFFSET_Y;
    this.body.setPosition(x, by).setDepth(y - 1);
    const mood = this.mood(time);
    const pose = tentaclePose(time, mood === 'hurt' ? 3 : mood === 'shout' ? 2 : 1);
    this.tentacles.forEach((tentacle, t) =>
      tentacle.forEach((img, i) => {
        const seg = pose[t][i];
        img.setPosition(x + seg.x * ART_SCALE, by + seg.y * ART_SCALE).setDepth(y - 2 - i * 0.01); // base over tip
      }),
    );
  }

  /** Leaflets flip over as they fly (never thinner than 40%: the hitbox follows the scale). */
  protected animateShot(shot: Image, time: number): void {
    const flip = Math.cos(time / 70 + shot.y * 0.05);
    shot.scaleX = Math.sign(flip || 1) * Math.max(0.4, Math.abs(flip));
  }

  private nextIsMic = false;

  /**
   * Taking turns: a tentacle smashes the ground where Luigi stands, or she grabs a microphone and
   * shouts sound waves at him.
   */
  protected createGroundAttack(time: number): GroundAttack {
    this.nextIsMic = !this.nextIsMic;
    if (!this.nextIsMic) {
      const origin = () => ({ x: this.sprite.x, y: this.sprite.y + BODY_OFFSET_Y });
      return new SlamAttack(this.host, time, new TentacleArm(this.scene), origin, SLAM);
    }
    const mouth = () => ({ x: this.sprite.x + MOUTH_OFFSET.x, y: this.sprite.y + MOUTH_OFFSET.y });
    const micAt = () => ({ x: this.sprite.x + MOUTH_OFFSET.x + 26, y: this.sprite.y + MOUTH_OFFSET.y + 10 });
    return new MicBlast(this.host, time, mouth, micAt);
  }

  protected destroyParts(): void {
    this.body.destroy();
    this.tentacles.flat().forEach((img) => img.destroy());
  }
}

/** The slamming tentacle: thicker than the waving ones, laid on an arc from the body to its tip. */
class TentacleArm implements SlamArm {
  private static readonly RADII = [5, 5, 4, 4, 4, 3, 3, 3];
  private readonly segs: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene) {
    this.segs = TentacleArm.RADII.map((r) => scene.add.image(0, 0, `tentacle-${r}`));
  }

  draw(origin: Point, target: Point, phase: SlamPhase, k: number, elapsedMs: number): void {
    const raised = { x: target.x, y: target.y - 150 }; // wind-up point above the target
    const E = Phaser.Math.Easing;
    let tip: Point;
    switch (phase) {
      case 'warn':
        tip = lerp(origin, raised, E.Sine.Out(k));
        tip.y += Math.sin(elapsedMs / 60) * 3; // trembling, about to strike
        break;
      case 'strike':
        tip = lerp(raised, target, E.Quadratic.In(k));
        break;
      case 'hold':
        tip = { ...target };
        break;
      case 'retract':
        tip = lerp(target, origin, E.Sine.In(k));
        break;
    }
    // Quadratic curve bulging upwards
    const ctrl = { x: (origin.x + tip.x) / 2, y: Math.min(origin.y, tip.y) - 60 };
    this.segs.forEach((img, i) => {
      const u = i / (this.segs.length - 1);
      const x = (1 - u) ** 2 * origin.x + 2 * (1 - u) * u * ctrl.x + u * u * tip.x;
      const y = (1 - u) ** 2 * origin.y + 2 * (1 - u) * u * ctrl.y + u * u * tip.y;
      img.setPosition(x, y).setDepth(1400 + i); // over the street, tip on top
    });
  }

  destroy(): void {
    this.segs.forEach((img) => img.destroy());
  }
}

function lerp(a: Point, b: Point, k: number): Point {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
