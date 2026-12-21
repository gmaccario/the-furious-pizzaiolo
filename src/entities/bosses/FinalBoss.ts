import Phaser from 'phaser';
import type { BossMood } from '../../art/bosses/common';
import { sfx } from '../../audio';
import { ART_SCALE, BOSS, DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../../config';
import type { Bit } from '../../fx';
import { activeMembers, isOffscreen, recycle, takeFrom } from '../../game/pool';

type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
export interface Point {
  x: number;
  y: number;
}

/** What the boss tells the game (GameScene's BossFight reacts with banners, effects, minions). */
export interface BossCallbacks {
  onSummon(count: number): void;
  onExposed(): void;
  onHpChanged(hp: number): void;
  onArmorChanged(remaining: number): void;
  onDefeated(x: number, y: number): void;
  /** A fresh set of armour came back (round 2+). */
  onRearm(round: number): void;
  /** The boss opens its mouth to attack: time to shout something. */
  onVolley(mouthX: number, mouthY: number): void;
  /** A ground attack hit at (x, y). */
  onSlam(x: number, y: number, radius: number): void;
}

/** How the game should dress the fight around this boss (particles, sounds, HUD icon). */
export interface BossStyle {
  armorIcon: string; // texture for the HUD armour row
  armorBits: Bit[]; // particles when a piece of armour breaks
  shotBits: Bit[]; // particles when a projectile splats
  burstBits: Bit[]; // particles when the boss is defeated
  debris: string[]; // textures flying out of the final burst (with pigeons)
  armorBreakSfx(): void;
  /** A pizza swats a projectile. */
  shotHitSfx(): void;
  /** A projectile splats on a prop (optional). */
  shotBlockedSfx?(): void;
}

/** Fixed numbers that tell the bosses apart. Offsets are in screen px from the sprite centre. */
export interface BossSpec {
  texture: string;
  /** Hit box in art pixels, relative to the texture's top-left. */
  hitbox: { w: number; h: number; x: number; y: number };
  armorSlots: readonly Point[];
  weakSpot: Point;
  mouth: Point; // where projectiles come from
  shotKey: string;
  /** Footprint (head + body) around the sprite centre: props are solid for the boss too. */
  footprint: { halfW: number; top: number; bottom: number };
  /** Floats this far above Luigi, within these screen limits, bobbing. */
  hover: { minY: number; maxY: number; bobMs: number; bobPx: number };
  entrance: { fromY: number; toY: number; ms: number; ease: string };
  /** Ground attack timing after the warning: strike, hold on the ground, pull back (ms). */
  slam: { strikeMs: number; holdMs: number; retractMs: number };
}

/** Where the ground attack is in its life. */
export type SlamPhase = 'warn' | 'strike' | 'hold' | 'retract';

/** The visible part of a ground attack (a tentacle, a spring glove). */
export interface SlamArm {
  /** `k` = 0..1 progress inside the phase. */
  draw(origin: Point, target: Point, phase: SlamPhase, k: number, elapsedMs: number): void;
  destroy(): void;
}

/** Highest the boss may rise to float over a prop that stands between it and Luigi. */
const HOVER_OVER_MIN_Y = 120;

interface Slam {
  target: Point;
  start: number;
  struck: boolean;
  warn: Phaser.GameObjects.Graphics;
  arm: SlamArm;
}

/**
 * A level's final boss. The rules are the same for every boss:
 *
 * 1. It drops in, then floats above Luigi (going over props, never through them).
 * 2. It wears armour (posters, balloons): break BOSS.armorRounds full sets with pizzas.
 * 3. Then its weak spot glows for BOSS.exposedMs: hit it to win (missed → one set comes back).
 * 4. Meanwhile it throws volleys, calls racists and smashes the ground where Luigi stands.
 *
 * Subclasses (LadyBufala, IlBuffone) only decide how it all looks and sounds.
 */
export abstract class FinalBoss {
  readonly sprite: Sprite;
  /** Armour pieces: each pizza hit breaks one. */
  readonly armor: Phaser.Physics.Arcade.Group;
  /** Projectiles that hurt Luigi. */
  readonly shots: Phaser.Physics.Arcade.Group;
  abstract readonly style: BossStyle;

  hp = BOSS.hp;
  exposed = false;
  dead = false;
  /** Screen rects of the props (set by the game): the boss is pushed out of them. */
  avoid: () => Phaser.Geom.Rectangle[] = () => [];

  protected readonly weakSpot: Phaser.GameObjects.Image;
  protected entering = true;
  /** Which set of armour is on right now (1..BOSS.armorRounds). */
  protected round = 1;
  protected shoutUntil = 0;
  protected hurtUntil = 0;

  private nextThrow = 0;
  private nextSummon = 0;
  private nextSlam = 0;
  private slam?: Slam;
  private exposureId = 0;

  constructor(
    protected readonly scene: Phaser.Scene,
    protected readonly target: Phaser.GameObjects.Components.Transform,
    private readonly cb: BossCallbacks,
    protected readonly spec: BossSpec,
  ) {
    const { hitbox, entrance } = spec;
    this.sprite = scene.physics.add.sprite(GAME_WIDTH / 2, entrance.fromY, spec.texture);
    this.sprite.setImmovable(true);
    this.sprite.body
      .setSize(hitbox.w * ART_SCALE, hitbox.h * ART_SCALE)
      .setOffset(hitbox.x * ART_SCALE, hitbox.y * ART_SCALE);
    this.weakSpot = scene.add.image(this.sprite.x, entrance.fromY, 'core').setVisible(false);
    this.armor = scene.physics.add.group();
    this.shots = scene.physics.add.group({ defaultKey: spec.shotKey, maxSize: 60 });
  }

  /** Call right after construction (subclass parts exist by then): armour on, drop in. */
  protected enter(): void {
    this.armUp();
    const { entrance } = this.spec;
    this.scene.tweens.add({
      targets: this.sprite,
      y: entrance.toY,
      duration: entrance.ms,
      ease: entrance.ease,
      onComplete: () => {
        this.entering = false;
        this.scene.cameras.main.shake(250, 0.014);
        this.voice(true); // arrival roar
        const now = this.scene.time.now;
        this.nextThrow = now + 800;
        this.nextSummon = now + BOSS.summonMs / 2; // racists join early
        this.nextSlam = now + 2500;
      },
    });
  }

  /** 0-based phase index, rises with every weak-spot hit. */
  get phase(): number {
    return Math.min(BOSS.hp - this.hp, BOSS.speed.length - 1);
  }

  // ---------- What subclasses provide ----------

  /** Texture for the armour piece in this slot. */
  protected abstract armorTexture(slot: number): string;
  /** Animate a broken piece away (it must destroy itself at the end). */
  protected abstract detachArmor(piece: Image): void;
  /** Roar / honk. `loud` on arrival. */
  protected abstract voice(loud?: boolean): void;
  /** Pick the texture for the current mood. */
  protected abstract updateLook(time: number, mood: BossMood): void;
  /** The thing that smashes the ground. */
  protected abstract createSlamArm(): SlamArm;
  /** Where the ground attack comes out of (screen px). */
  protected abstract slamOrigin(): Point;

  /** A fresh armour piece is on (e.g. pop-in tween). */
  protected onArmorAdded(_piece: Image, _slot: number): void {}
  /** Extra wobble of a piece around its slot (e.g. balloons bobbing). */
  protected armorOffset(_slot: number, _time: number): Point {
    return { x: 0, y: 0 };
  }
  /** Keep extra parts (tentacles, strings) attached to the body. */
  protected followParts(_time: number): void {}
  /** Per-frame animation of a flying projectile. */
  protected animateShot(_shot: Image, _time: number): void {}
  /** Spin given to each projectile (deg/s). */
  protected shotSpin(): number {
    return 400;
  }
  /** The weak spot was hit. */
  protected onHurt(): void {}
  /** Just died (before shaking apart). */
  protected onDeath(): void {}
  /** Destroy extra parts at the very end. */
  protected destroyParts(): void {}

  // ---------- Every frame ----------

  update(time: number): void {
    if (this.dead) {
      if (this.sprite.active) this.followBody(time); // parts keep flailing while it shakes apart
      this.endSlam();
      return;
    }
    this.followBody(time);
    this.updateShots(time);
    this.updateLook(time, this.mood(time));
    if (this.entering) return;
    this.keepOutOfProps(time);
    this.hover(time);

    if (time >= this.nextThrow) {
      this.throwVolley();
      this.nextThrow = time + BOSS.throwMs[this.phase];
    }
    if (time >= this.nextSummon) {
      this.cb.onSummon(BOSS.summonCount);
      this.nextSummon = time + BOSS.summonMs;
    }
    if (!this.slam && time >= this.nextSlam) this.startSlam(time);
    this.updateSlam(time);
  }

  /** Hurt > shouting (attacking, or weak spot open) > idle. */
  protected mood(time: number): BossMood {
    if (time < this.hurtUntil) return 'hurt';
    if (time < this.shoutUntil || this.exposed) return 'shout';
    return 'idle';
  }

  // ---------- Called by the game on collisions ----------

  /** A pizza hit an armour piece: break it. */
  breakArmor(piece: Image): void {
    if (!piece.active || this.dead || this.entering) return;
    piece.setActive(false);
    piece.body.enable = false;
    this.detachArmor(piece);

    const left = this.armor.countActive(true);
    this.cb.onArmorChanged(left);
    if (left > 0) return;

    if (this.round < BOSS.armorRounds) {
      // Not yet! A fresh set goes on, angrily
      this.round++;
      this.shoutUntil = this.scene.time.now + 700;
      this.scene.tweens.add({ targets: this.sprite, scale: 1.15, duration: 120, yoyo: true });
      this.scene.time.delayedCall(450, () => {
        if (this.dead) return;
        this.armUp();
        this.voice();
        this.cb.onRearm(this.round);
      });
    } else {
      this.expose();
    }
  }

  /** A pizza hit the body. Returns true if it damaged the weak spot. */
  hitBody(): boolean {
    if (this.dead || this.entering) return false;
    if (!this.exposed) {
      this.flash(0xffffff, 60); // "tink": armoured
      return false;
    }

    this.hp--;
    this.exposed = false;
    this.hideWeakSpot();
    this.flash(0xff0000, 150);
    this.hurtUntil = this.scene.time.now + 600;
    this.scene.cameras.main.shake(200, 0.012);
    this.onHurt();
    this.cb.onHpChanged(this.hp);

    if (this.hp <= 0) {
      this.die();
    } else {
      // Angrier: re-arm from round 1, next phase
      this.round = 1;
      this.scene.tweens.add({ targets: this.sprite, scale: 1.2, duration: 150, yoyo: true });
      this.scene.time.delayedCall(500, () => !this.dead && this.armUp());
    }
    return true;
  }

  // ---------- Armour and weak spot ----------

  private armUp(): void {
    this.spec.armorSlots.forEach((slot, i) => {
      const piece = this.armor.create(this.sprite.x + slot.x, this.sprite.y + slot.y, this.armorTexture(i)) as Image;
      piece.setData('slot', i);
      piece.body.moves = false; // positioned by followBody(), not by physics
      this.onArmorAdded(piece, i);
    });
    this.cb.onArmorChanged(this.spec.armorSlots.length);
  }

  private expose(): void {
    this.exposed = true;
    this.weakSpot.setVisible(true).setScale(1);
    this.scene.tweens.add({ targets: this.weakSpot, scale: 1.3, duration: 250, yoyo: true, repeat: -1 });
    this.scene.tweens.add({ targets: this.weakSpot, angle: 360, duration: 2400, repeat: -1 }); // rays turn
    this.cb.onExposed();

    // Window missed: one set of armour comes back (same phase)
    const id = ++this.exposureId;
    this.scene.time.delayedCall(BOSS.exposedMs, () => {
      if (this.dead || !this.exposed || id !== this.exposureId) return;
      this.exposed = false;
      this.hideWeakSpot();
      this.round = BOSS.armorRounds;
      this.armUp();
    });
  }

  private hideWeakSpot(): void {
    this.weakSpot.setVisible(false);
    this.scene.tweens.killTweensOf(this.weakSpot);
  }

  /** Keep armour, weak spot and parts glued to the moving body; ¾ view depth sorting. */
  private followBody(time: number): void {
    const { x, y } = this.sprite;
    for (const piece of activeMembers<Image>(this.armor)) {
      const slotIndex = piece.getData('slot') as number;
      const slot = this.spec.armorSlots[slotIndex];
      const wobble = this.armorOffset(slotIndex, time);
      piece.setPosition(x + slot.x + wobble.x, y + slot.y + wobble.y).setDepth(y + 1);
    }
    this.weakSpot.setPosition(x + this.spec.weakSpot.x, y + this.spec.weakSpot.y).setDepth(y + 2);
    this.sprite.setDepth(y);
    this.followParts(time);
  }

  // ---------- Movement ----------

  /** Float above Luigi, bobbing, instead of walking into him. */
  private hover(time: number): void {
    const { minY, maxY, bobMs, bobPx } = this.spec.hover;
    const tx = this.target.x;
    const wanted = Phaser.Math.Clamp(this.target.y - 160, minY, maxY) + Math.sin(time / bobMs) * bobPx;
    const ty = this.riseOverProps(tx, wanted);
    if (Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, tx, ty) > 6) {
      this.scene.physics.moveTo(this.sprite, tx, ty, BOSS.speed[this.phase]);
    } else {
      this.sprite.body.stop();
    }
  }

  /** To get past a prop between it and Luigi, the boss rises above it. Returns the height to aim for. */
  private riseOverProps(tx: number, ty: number): number {
    const { halfW, bottom } = this.spec.footprint;
    const minX = Math.min(this.sprite.x, tx) - halfW;
    const maxX = Math.max(this.sprite.x, tx) + halfW;
    for (const r of this.avoid()) {
      const across = maxX > r.x && minX < r.right;
      if (!across || ty + bottom <= r.y) continue;
      const above = r.y - bottom - 4;
      if (above >= HOVER_OVER_MIN_Y) ty = Math.min(ty, above); // too tall: the side push handles it
    }
    return ty;
  }

  /** Props are solid for the boss too: slide it sideways out of any prop it overlaps. */
  private keepOutOfProps(time: number): void {
    const { halfW, top, bottom } = this.spec.footprint;
    const s = this.sprite;
    const footprint = (x: number) => new Phaser.Geom.Rectangle(x - halfW, s.y - top, halfW * 2, top + bottom);
    let x = s.x;
    for (const r of this.avoid()) {
      if (!Phaser.Geom.Rectangle.Overlaps(footprint(x), r)) continue;
      const left = r.x - halfW - 1;
      const right = r.right + halfW + 1;
      const canLeft = left > halfW;
      const canRight = right < GAME_WIDTH - halfW;
      x = canLeft && (!canRight || x - left < right - x) ? left : right; // nearest free side on screen
    }
    if (x !== s.x) {
      s.body.reset(x, s.y);
      this.followBody(time);
    }
  }

  // ---------- Attacks ----------

  private throwVolley(): void {
    const count = BOSS.volley[this.phase];
    const speed = BOSS.shotSpeed[this.phase];
    const mx = this.sprite.x + this.spec.mouth.x;
    const my = this.sprite.y + this.spec.mouth.y;
    const aim = Phaser.Math.Angle.Between(mx, my, this.target.x, this.target.y);
    const spread = Phaser.Math.DegToRad(BOSS.spreadDeg);
    this.shoutUntil = this.scene.time.now + 450;
    this.voice();
    this.cb.onVolley(mx, my);

    for (let i = 0; i < count; i++) {
      const shot = takeFrom<Image>(this.shots, mx, my);
      if (!shot) break;
      shot.setDepth(DEPTH.fx - 500); // above characters, below the HUD
      this.scene.physics.velocityFromRotation(aim + (i - (count - 1) / 2) * spread, speed, shot.body.velocity);
      shot.setAngularVelocity(this.shotSpin());
    }
    // Little wind-up squash so the player can read the attack
    this.scene.tweens.add({ targets: this.sprite, scaleY: 0.9, duration: 80, yoyo: true });
  }

  private updateShots(time: number): void {
    for (const shot of activeMembers<Image>(this.shots)) {
      if (isOffscreen(shot, GAME_WIDTH, GAME_HEIGHT)) recycle(shot);
      else this.animateShot(shot, time);
    }
  }

  /** Ground attack: a red circle marks where Luigi stands now; then the arm smashes it. */
  private startSlam(time: number): void {
    const warn = this.scene.add.graphics().setDepth(DEPTH.ground + 1);
    sfx.slamWarn();
    // Luigi's feet are ~16 px below his centre: keep moving to dodge
    this.slam = { target: { x: this.target.x, y: this.target.y + 16 }, start: time, struck: false, warn, arm: this.createSlamArm() };
  }

  private updateSlam(time: number): void {
    const s = this.slam;
    if (!s) return;
    const t = time - s.start;
    const { strikeMs, holdMs, retractMs } = this.spec.slam;
    const strikeEnd = BOSS.slamWarnMs + strikeMs;
    const holdEnd = strikeEnd + holdMs;
    const retractEnd = holdEnd + retractMs;
    if (t >= retractEnd) {
      this.endSlam();
      this.nextSlam = time + BOSS.slamEveryMs;
      return;
    }

    this.drawWarning(s, t);
    let phase: SlamPhase;
    let k: number;
    if (t < BOSS.slamWarnMs) [phase, k] = ['warn', t / BOSS.slamWarnMs];
    else if (t < strikeEnd) [phase, k] = ['strike', (t - BOSS.slamWarnMs) / strikeMs];
    else if (t < holdEnd) [phase, k] = ['hold', (t - strikeEnd) / holdMs];
    else [phase, k] = ['retract', (t - holdEnd) / retractMs];

    if (phase === 'hold' && !s.struck) {
      s.struck = true;
      this.cb.onSlam(s.target.x, s.target.y, BOSS.slamRadius);
    }
    if (phase === 'warn') this.shoutUntil = Math.max(this.shoutUntil, time + 50);
    s.arm.draw(this.slamOrigin(), s.target, phase, k, t);
  }

  /** Warning circle: grows and pulses red until the strike. */
  private drawWarning(s: Slam, t: number): void {
    s.warn.clear();
    if (t >= BOSS.slamWarnMs + this.spec.slam.strikeMs) return;
    const r = BOSS.slamRadius;
    const k = Math.min(1, t / BOSS.slamWarnMs);
    const pulse = 0.25 + 0.2 * Math.abs(Math.sin(t / 70));
    const grow = 0.4 + 0.6 * k;
    s.warn.fillStyle(0xe63946, pulse * k + 0.1).fillEllipse(s.target.x, s.target.y, r * 2 * grow, r * 0.8 * grow);
    s.warn.lineStyle(2, 0xe63946, 0.8).strokeEllipse(s.target.x, s.target.y, r * 2, r * 0.8);
  }

  private endSlam(): void {
    if (!this.slam) return;
    this.slam.warn.destroy();
    this.slam.arm.destroy();
    this.slam = undefined;
  }

  // ---------- Effects and death ----------

  protected flash(color: number, ms: number): void {
    this.sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(ms, () => {
      if (this.sprite.active) this.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    });
  }

  private die(): void {
    this.dead = true;
    this.hurtUntil = Number.POSITIVE_INFINITY; // hurt face for good
    this.updateLook(this.scene.time.now, 'hurt');
    this.sprite.body.stop();
    this.sprite.body.enable = false;
    for (const shot of activeMembers<Image>(this.shots)) recycle(shot);
    this.onDeath();

    // Shake apart, then poof
    this.scene.tweens.add({
      targets: this.sprite,
      x: this.sprite.x + 4,
      duration: 40,
      yoyo: true,
      repeat: 15,
      onComplete: () => {
        const { x, y } = this.sprite;
        this.sprite.destroy();
        this.weakSpot.destroy();
        this.destroyParts();
        this.cb.onDefeated(x, y);
      },
    });
  }
}

/** Art pixel of a boss texture → offset from the sprite centre (screen px). */
export function artOffset(p: Point, artW: number, artH: number): Point {
  return { x: (p.x - artW / 2) * ART_SCALE, y: (p.y - artH / 2) * ART_SCALE };
}
