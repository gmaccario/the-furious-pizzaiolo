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
import { ART_SCALE, GAME_WIDTH, JESTER_DECOYS } from '../../config';
import { popText, spray } from '../../fx';
import { PieRain, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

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
  exposedMs: JESTER_DECOYS.exposedMs,
};

const CONFETTI = ['fx-tomato', 'fx-cheese', 'fx-spark', 'fx-basil'] as const;

/**
 * Milan's boss: Il Buffone di corte / The Court Jester, a grotesque clown head on a fat fish
 * body (original character). Balloons are his armour, the red nose his weak spot. He throws
 * cream pies, shouts endless lists and makes pies rain from the sky (shadows show where).
 * His trick: when his nose is exposed he splits into three and shuffles them like a shell game.
 * The copies' noses flicker and they cast no shadow; a pizza pops a copy in confetti.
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
  /** Each decoy's (flickering) fake nose. */
  private readonly decoyNoses = new Map<Sprite, Phaser.GameObjects.Image>();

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

  /** Strings from his fins to each balloon; decoys copy his face. */
  protected followParts(): void {
    const { x, y } = this.sprite;
    for (const [decoy, nose] of this.decoyNoses) {
      decoy.setTexture(this.sprite.texture.key).setDepth(decoy.y);
      nose.setPosition(decoy.x + SPEC.weakSpot.x, decoy.y + SPEC.weakSpot.y).setDepth(decoy.y + 2);
    }
    this.strings.clear().setDepth(y - 1).lineStyle(1, 0xf1faee, 0.8);
    for (const balloon of this.armor.getMatching('active', true) as Image[]) {
      const anchor = STRING_ANCHORS[SLOT_ANCHOR[balloon.getData('slot') as number]];
      this.strings.lineBetween(x + anchor.x, y + anchor.y, balloon.x, balloon.y + 12);
    }
  }

  protected shotSpin(): number {
    return Phaser.Math.Between(-180, 180); // pies tumble lazily
  }

  /** Pies rain from the sky around Luigi. */
  protected createGroundAttack(time: number): GroundAttack {
    return new PieRain(this.host, time);
  }

  // ---------- The shell game ----------

  /** Nose exposed: poof, three of him. They fan out, swap places a few times, then wait. */
  protected onExpose(): void {
    if (this.dead) return;
    this.holdingStill = true;
    const { scene } = this;
    const { x, y } = this.sprite;
    const spread = JESTER_DECOYS.spreadPx;
    const cx = Phaser.Math.Clamp(x, spread + 70, GAME_WIDTH - spread - 70);
    const slots: Point[] = [-1, 0, 1].map((i) => ({ x: cx + i * spread, y }));
    spray(scene, x, y, [...CONFETTI], { count: 30, speed: 120, spin: true, duration: 700 });
    sfx.horn();

    const all: Phaser.GameObjects.Sprite[] = [this.sprite];
    for (let i = 0; i < JESTER_DECOYS.copies; i++) all.push(this.makeDecoy(x, y));
    // Fan out to the three spots, in a random order…
    Phaser.Utils.Array.Shuffle([...slots]).forEach((slot, i) =>
      scene.tweens.add({ targets: all[i], x: slot.x, y: slot.y, duration: 300, ease: 'Back.easeOut' }),
    );
    // …then swap pairs a few times
    for (let n = 0; n < JESTER_DECOYS.swaps; n++) {
      scene.time.delayedCall(350 + n * (JESTER_DECOYS.swapMs + 40), () => {
        if (!this.holdingStill) return;
        const [a, b] = Phaser.Utils.Array.Shuffle(all.filter((s) => s.active)).slice(0, 2);
        if (!a || !b) return;
        const [ax, ay, bx, by] = [a.x, a.y, b.x, b.y];
        scene.tweens.add({ targets: a, x: bx, y: by - 30, duration: JESTER_DECOYS.swapMs / 2, yoyo: false, ease: 'Sine.easeInOut',
          onComplete: () => scene.tweens.add({ targets: a, y: by, duration: JESTER_DECOYS.swapMs / 2 }) });
        scene.tweens.add({ targets: b, x: ax, y: ay + 30, duration: JESTER_DECOYS.swapMs / 2, ease: 'Sine.easeInOut',
          onComplete: () => scene.tweens.add({ targets: b, y: ay, duration: JESTER_DECOYS.swapMs / 2 }) });
        sfx.pop();
      });
    }
  }

  /** A copy: same face, a nose that flickers instead of glowing steadily, no shadow. */
  private makeDecoy(x: number, y: number): Sprite {
    const decoy = this.decoys.create(x, y, this.sprite.texture.key) as Sprite;
    decoy.body.moves = false; // placed by tweens
    decoy.body
      .setSize(SPEC.hitbox.w * ART_SCALE, SPEC.hitbox.h * ART_SCALE)
      .setOffset(SPEC.hitbox.x * ART_SCALE, SPEC.hitbox.y * ART_SCALE);
    const nose = this.scene.add.image(x, y, 'core');
    this.scene.tweens.add({ targets: nose, alpha: 0.15, duration: 170, yoyo: true, repeat: -1, delay: Phaser.Math.Between(0, 300) });
    this.decoyNoses.set(decoy, nose);
    return decoy;
  }

  /** Fooled you: a copy bursts into confetti. */
  protected popDecoy(decoy: Sprite): void {
    const { x, y } = decoy;
    this.removeDecoy(decoy, true);
    popText(this.scene, x, y - 40, 'PFFT!', '#ffd166', 20);
    sfx.horn();
  }

  /** Window over (hit or missed): the copies vanish, he moves again. */
  protected onCovered(): void {
    for (const decoy of [...this.decoyNoses.keys()]) this.removeDecoy(decoy, false);
    this.scene.tweens.killTweensOf(this.sprite);
    this.sprite.setScale(1);
    this.holdingStill = false;
  }

  private removeDecoy(decoy: Sprite, burst: boolean): void {
    const nose = this.decoyNoses.get(decoy);
    this.decoyNoses.delete(decoy);
    spray(this.scene, decoy.x, decoy.y, burst ? [...CONFETTI] : ['fx-dust'], { count: burst ? 24 : 8, speed: burst ? 110 : 40, spin: burst });
    this.scene.tweens.killTweensOf(decoy);
    nose?.destroy();
    decoy.destroy();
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
    for (const decoy of [...this.decoyNoses.keys()]) this.removeDecoy(decoy, false);
  }
}
