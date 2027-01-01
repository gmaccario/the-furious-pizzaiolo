import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { ALGO_EYE, ALGO_H, ALGO_W, CODE_EASTER_EGG, CODE_WORDS, SHARD_VARIANTS } from '../../art/bosses/algorithm';
import { sfx } from '../../audio';
import { ALGORITHM, DEPTH } from '../../config';
import { popText, spray } from '../../fx';
import { t, type TextKey } from '../../i18n';
import { FakeNewsBanners, FireLine, GoldCoins, GreyFlood, MicBlast, PieRain, type AttackHost, type GroundAttack, type Point } from './attacks';
import { artOffset, FinalBoss, type BossCallbacks, type BossSpec, type BossStyle } from './FinalBoss';

type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

const EYE = artOffset(ALGO_EYE, ALGO_W, ALGO_H);
const SHARDS = 6;
/** Where each firewall shard starts on its ring around the eye (they turn from there). */
const SHARD_SLOTS: Point[] = Array.from({ length: SHARDS }, (_, i) => {
  const a = (i / SHARDS) * Math.PI * 2;
  return { x: EYE.x + Math.cos(a) * ALGORITHM.orbitRx, y: EYE.y + Math.sin(a) * ALGORITHM.orbitRy };
});

/** The hexagon is solid to pizzas; the shards orbit outside it, so pizzas reach them. */
const HITBOX = { w: 44, h: 36, x: 26, y: 18 };
/** A string of code only hurts at its head (the bottom, red half), not along its green tail. */
const CODE_HIT = { w: 10, h: 40, y: 46 };

const SPEC: BossSpec = {
  texture: 'algorithm-idle-0',
  hitbox: HITBOX,
  armorSlots: SHARD_SLOTS,
  weakSpot: EYE,
  mouth: EYE, // the code streams out of the eye
  shotKey: 'code-B-0',
  footprint: { halfW: 90, top: 80, bottom: 90 },
  hover: { minY: 160, maxY: 270, bobMs: 520, bobPx: 6 },
  entrance: { fromY: -200, toY: 180, ms: 2600, ease: 'Sine.easeOut' }, // boots up and descends
  exposedMs: 4000,
};

/** One of the earlier bosses' signature attacks, replayed as a hologram: whose face, and the attack. */
interface Replay {
  face: string;
  name: TextKey;
  make(boss: Algorithm, host: AttackHost, time: number): GroundAttack;
}

const REPLAYS: Replay[] = [
  { face: 'holo-bufala', name: 'bufala.name', make: (b, h, time) => new MicBlast(h, time, () => b.eyeAt(), () => b.eyeAt(26, 10)) },
  { face: 'holo-buffone', name: 'buffone.name', make: (_b, h, time) => new PieRain(h, time) },
  { face: 'holo-devil', name: 'devil.name', make: (_b, h, time) => new FireLine(h, time) },
  { face: 'holo-rancid', name: 'rancid.name', make: (_b, h, time) => new GoldCoins(h, time) },
  { face: 'holo-maler', name: 'maler.name', make: (_b, h, time) => new GreyFlood(h, time) },
  { face: 'holo-slime', name: 'slime.name', make: (_b, h, time) => new FakeNewsBanners(h, time, t('slime.banner')) },
];

/**
 * The datacenter's boss: The Algorithm (an original character: no real logo, no real AI's face).
 * A giant geometric eye in a gunmetal hexagon, at the centre of a glowing neural network.
 *
 * - Armour: six firewall shards (burning brick) orbiting the eye.
 * - Weak spot: the core, while it reboots (the shards gone: the eye goes dark, a loading ring turns).
 * - Volleys: strings of binary code streaming out of the eye, one real 7-bit ASCII letter each:
 *   a volley spells a word (CODE_WORDS), now and then LUIGI. A swatted string shows its letter.
 * - It learns: the longer Luigi keeps moving the same way, the more it aims where he'll be (a red
 *   reticle on the floor shows its guess). Change direction and it has to learn again.
 * - Ground attacks: it replays every earlier boss's signature attack, the old boss's face
 *   flickering up beside it as a cyan hologram: in order once, then shuffled.
 */
export class Algorithm extends FinalBoss {
  readonly style: BossStyle = {
    armorIcon: 'firewall-0',
    armorBits: ['fx-fire', 'fx-spark', 'fx-dust'],
    shotBits: ['fx-code', 'fx-spark', 'fx-code'],
    burstBits: ['fx-cyan', 'fx-code', 'fx-tomato', 'fx-cheese', 'fx-basil'],
    debris: ['firewall-0', 'firewall-1', 'firewall-2', 'code-letter-L'],
    armorBreakSfx: () => sfx.crash(),
    shotHitSfx: () => sfx.pop(),
    shotBlockedSfx: () => sfx.pop(),
  };

  /** The word the current volley spells. */
  private word = 'BOT';
  private readonly lengths: (3 | 5 | 7)[] = [3, 5, 7];
  private nextLength = 0;
  /** Its replays: in order the first time round, shuffled after. */
  private replays = [...REPLAYS];
  private replayIndex = 0;
  private hologram?: Phaser.GameObjects.Image;
  private hologramSide = 1;

  /** What it has learnt: Luigi's average velocity, his average speed, and how sure it is (0..1). */
  private readonly habit = new Phaser.Math.Vector2();
  private speedAvg = 0;
  private confidence = 0;
  private readonly reticle: Phaser.GameObjects.Image;
  private nextLearnedText = 0;
  private lastTime = 0;
  /** Luigi is in an Incognito pod: it has lost him, and fires blind around here. */
  private lostAt?: Point;

  constructor(scene: Phaser.Scene, target: Phaser.GameObjects.Components.Transform, cb: BossCallbacks) {
    super(scene, target, cb, SPEC);
    this.reticle = scene.add.image(0, 0, 'reticle').setDepth(DEPTH.ground + 2).setAlpha(0);
    this.enter();
  }

  /** The eye (screen px), plus an offset: where the microphone's sound waves come from. */
  eyeAt(dx = 0, dy = 0): Point {
    return { x: this.sprite.x + EYE.x + dx, y: this.sprite.y + EYE.y + dy };
  }

  update(time: number): void {
    const dt = this.lastTime ? Math.min(0.1, (time - this.lastTime) / 1000) : 0;
    this.lastTime = time;
    if (!this.dead && !this.entering) this.learn(dt, time);
    super.update(time);
  }

  // ---------- It learns how Luigi moves ----------

  private learn(dt: number, time: number): void {
    const body = (this.target as unknown as { body?: Phaser.Physics.Arcade.Body }).body;
    if (!body) return;
    // In an Incognito pod (hidden: his sprite is invisible), Luigi is gone: it forgets him
    const hidden = !(this.target as unknown as Phaser.GameObjects.Components.Visible).visible;
    if (hidden) {
      if (!this.lostAt) {
        this.lostAt = { x: this.target.x, y: this.target.y };
        this.habit.set(0, 0);
        this.speedAvg = 0;
        this.confidence = 0;
        this.reticle.setAlpha(0);
        const e = this.eyeAt();
        popText(this.scene, e.x, e.y + 110, t('algo.lost'), '#ff4fb0', 16); // under it, clear of its shouts
        sfx.glitch();
      }
      return;
    }
    this.lostAt = undefined;
    const v = body.velocity;
    const k = 1 - Math.exp(-ALGORITHM.learnRate * dt);
    this.habit.lerp(v, k);
    this.speedAvg += (v.length() - this.speedAvg) * k;
    // Sure when his average velocity is as fast as his average speed: always the same way
    this.confidence = this.speedAvg > 30 ? Phaser.Math.Clamp(this.habit.length() / this.speedAvg, 0, 1) ** 2 : 0;
    const at = this.aimPoint();
    const sure = this.confidence > 0.35;
    this.reticle.setPosition(at.x, at.y + 16).setAlpha(sure ? this.confidence : 0).setAngle(time / 8);
    if (sure && this.confidence > 0.8 && time >= this.nextLearnedText) {
      this.nextLearnedText = time + 7000;
      popText(this.scene, at.x, at.y - 30, t('algo.learned'), '#ff3f5a', 14);
    }
  }

  /** Where Luigi will be, if he keeps doing what he does (lost: anywhere around where he vanished). */
  protected aimPoint(): Point {
    if (this.lostAt) return { x: this.lostAt.x + Phaser.Math.Between(-220, 220), y: this.lostAt.y + Phaser.Math.Between(-120, 120) };
    const lead = (ALGORITHM.leadMs / 1000) * this.confidence;
    return { x: this.target.x + this.habit.x * lead, y: this.target.y + this.habit.y * lead };
  }

  // ---------- Volleys: words in binary code ----------

  /** The next volley's word: a 3, 5 or 7-letter one in turn (now and then LUIGI). */
  protected volleySize(): number {
    const n = this.lengths[this.nextLength++ % this.lengths.length];
    this.word = n === 5 && Math.random() < ALGORITHM.easterEggChance ? CODE_EASTER_EGG : Phaser.Utils.Array.GetRandom(CODE_WORDS[n]);
    return this.word.length;
  }

  /** Each string of the volley carries its letter, upright, hurting only at its head. */
  protected onShotFired(shot: Image, i: number): void {
    const ch = this.word[i] ?? '!';
    shot.setData('ch', ch).setTexture(`code-${ch}-0`).setAngle(0);
    shot.body.setSize(CODE_HIT.w, CODE_HIT.h).setOffset(0, CODE_HIT.y);
  }

  /** The digits shimmer as it flies. */
  protected animateShot(shot: Image, time: number): void {
    const key = `code-${shot.getData('ch') as string}-${Math.floor(time / 120) % 2}`;
    if (shot.texture.key !== key) shot.setTexture(key);
  }

  protected shotSpin(): number {
    return 0; // falling code stays upright
  }

  /** Swatted: the letter it carried floats up for a moment. */
  protected onShotSwatted(shot: Image): void {
    const letter = this.scene.add.image(shot.x, shot.y + 20, `code-letter-${shot.getData('ch') as string}`).setDepth(DEPTH.fx);
    letter.setScale(0.5);
    this.scene.tweens.add({ targets: letter, scale: 1.4, y: letter.y - 40, alpha: 0, duration: ALGORITHM.letterMs, ease: 'Quad.easeOut', onComplete: () => letter.destroy() });
  }

  protected onThrow(): void {
    const e = this.eyeAt();
    spray(this.scene, e.x, e.y, ['fx-code'], { count: 6, speed: 40, duration: 350 });
  }

  // ---------- Ground attacks: the old bosses, replayed ----------

  protected createGroundAttack(time: number): GroundAttack {
    if (this.replayIndex >= this.replays.length) {
      this.replayIndex = 0;
      this.replays = Phaser.Utils.Array.Shuffle([...REPLAYS]);
    }
    const replay = this.replays[this.replayIndex++];
    this.showHologram(replay);
    return replay.make(this, this.host, time);
  }

  /** The old boss's face flickers up beside it, in glitchy cyan, with its name. */
  private showHologram(replay: Replay): void {
    const { scene } = this;
    this.hologram?.destroy();
    this.hologramSide = this.sprite.x < 480 ? 1 : -1; // on the roomier side
    const holo = scene.add.image(this.sprite.x + this.hologramSide * 170, this.sprite.y - 10, replay.face).setDepth(DEPTH.fx - 30).setAlpha(0);
    this.hologram = holo;
    scene.tweens.add({ targets: holo, alpha: { from: 0, to: 0.85 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => holo.active && holo.setAlpha(0.8) });
    scene.tweens.add({ targets: holo, alpha: 0, delay: ALGORITHM.hologramMs, duration: 300, onComplete: () => holo.destroy() });
    popText(scene, holo.x, holo.y - holo.height / 2 - 6, `${t('algo.replay')} ${t(replay.name)}`, '#3ef0ff', 12);
    sfx.glitch();
  }

  /** The hologram follows it, jittering now and then like a bad signal. */
  protected followParts(time: number): void {
    const holo = this.hologram;
    if (!holo?.active) return;
    const jitter = Math.random() < 0.08 ? Phaser.Math.Between(-6, 6) : 0;
    holo.setPosition(this.sprite.x + this.hologramSide * 170 + jitter, this.sprite.y - 10 + Math.sin(time / 300) * 4);
  }

  // ---------- Armour: firewall shards orbiting the eye ----------

  protected armorTexture(slot: number): string {
    return `firewall-${slot % SHARD_VARIANTS}`;
  }

  /** Each shard turns round the eye on the ring, from its slot. */
  protected armorOffset(slot: number, time: number): Point {
    const start = (slot / SHARDS) * Math.PI * 2;
    const a = start + (time / ALGORITHM.orbitMs) * Math.PI * 2;
    const { orbitRx: rx, orbitRy: ry } = ALGORITHM;
    return { x: Math.cos(a) * rx - Math.cos(start) * rx, y: Math.sin(a) * ry - Math.sin(start) * ry };
  }

  protected onArmorAdded(piece: Image, slot: number): void {
    piece.setScale(0.1);
    this.scene.tweens.add({ targets: piece, scale: 1, duration: 260, delay: slot * 80, ease: 'Back.easeOut' });
  }

  /** Smashed: the burning bricks fly off and fade. */
  protected detachArmor(piece: Image): void {
    const a = Phaser.Math.Angle.Between(this.sprite.x, this.sprite.y, piece.x, piece.y);
    spray(this.scene, piece.x, piece.y, ['fx-fire', 'fx-spark'], { count: 8, speed: 50 });
    this.scene.tweens.add({
      targets: piece,
      x: piece.x + Math.cos(a) * 90,
      y: piece.y + Math.sin(a) * 60 + 60,
      angle: Phaser.Math.Between(-300, 300),
      alpha: 0,
      duration: 700,
      ease: 'Quad.easeIn',
      onComplete: () => piece.destroy(),
    });
  }

  protected voice(loud?: boolean): void {
    sfx.algoVoice(loud);
  }

  protected onHurt(): void {
    const e = this.eyeAt();
    spray(this.scene, e.x, e.y, ['fx-cyan', 'fx-code', 'fx-spark', 'fx-tomato'], { count: 26, speed: 90 });
    sfx.glitch();
  }

  /** Expression × frame; rebooting (the weak spot open) shows the dark eye and the core. */
  protected updateLook(time: number, mood: BossMood): void {
    const frame = Math.floor(time / (mood === 'idle' ? 400 : 150)) % 2;
    const key = this.exposed && mood !== 'hurt' ? `algorithm-reboot-${frame}` : `algorithm-${mood}-${frame}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    if (Math.random() < 0.04) {
      const e = this.eyeAt(Phaser.Math.Between(-60, 60), 50);
      spray(this.scene, e.x, e.y, ['fx-code'], { count: 1, speed: 20, angle: Math.PI / 2, spread: 0.2, duration: 600 }); // dripping data
    }
  }

  /** The shards are gone: it stops dead and reboots. The core is exposed: now! */
  protected onExpose(): void {
    if (this.dead) return;
    this.holdingStill = true;
    this.confidence = 0; // it forgets while it reboots
    this.habit.set(0, 0);
    const e = this.eyeAt();
    popText(this.scene, e.x, e.y - 70, t('algo.rebooting'), '#3ef0ff', 16);
    sfx.powerDown();
  }

  protected onCovered(): void {
    this.holdingStill = false;
    if (!this.dead) sfx.powerOn();
  }

  protected onDeath(): void {
    this.hologram?.destroy();
    this.reticle.destroy();
    sfx.powerDown();
  }

  protected destroyParts(): void {
    this.hologram?.destroy();
    if (this.reticle.active) this.reticle.destroy();
  }
}

