import Phaser from 'phaser';
import { POSTER_VARIANTS } from '../art/bossProps';
import { ART_SCALE } from '../art/render';
import { sfx } from '../audio';
import { MOUTH, HEAD_H, HEAD_W, tentaclePose, type HeadState } from '../art/golemHead';
import { FACADE_H } from '../art/piazza';
import {
  BOSS_EXPOSED_MS,
  BOSS_FLYER_SPEED,
  BOSS_HP,
  BOSS_POSTER_ROUNDS,
  BOSS_SLAM_EVERY_MS,
  BOSS_SLAM_RADIUS,
  BOSS_SLAM_WARN_MS,
  BOSS_SPEED,
  BOSS_SPREAD_DEG,
  BOSS_SUMMON_COUNT,
  BOSS_SUMMON_MS,
  BOSS_THROW_MS,
  BOSS_VOLLEY,
  GAME_HEIGHT,
  GAME_WIDTH,
} from '../config';

type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

export interface GolemCallbacks {
  onSummon(count: number): void;
  onExposed(): void;
  onHpChanged(hp: number): void;
  onArmorChanged(remaining: number): void;
  onDefeated(x: number, y: number): void;
  /** A fresh set of posters was glued on (round 2+). */
  onRearm(round: number): void;
  /** She opens her mouth to attack: time for a (false) promise. */
  onVolley(mouthX: number, mouthY: number): void;
  /** A tentacle hit the ground at (x, y). */
  onSlam(x: number, y: number, radius: number): void;
}

/** Slam timing after the warning (ms). */
const SLAM_STRIKE_MS = 140;
const SLAM_HOLD_MS = 350;
const SLAM_RETRACT_MS = 350;
/** The slamming arm is thicker than the waving ones. */
const SLAM_RADII = [5, 5, 4, 4, 4, 3, 3, 3];

interface Slam {
  tx: number;
  ty: number;
  start: number;
  struck: boolean;
  warn: Phaser.GameObjects.Graphics;
  segs: Phaser.GameObjects.Image[];
}

/** Where posters are glued on the poster-hair, relative to the head's centre. */
const POSTER_SLOTS = [
  [-30, -42], [30, -42],
  [-46, -6], [46, -6],
  [-46, 30], [46, 30],
] as const;

/** Mouth centre relative to the sprite centre, in screen pixels: the weak spot lives here. */
const MOUTH_OFFSET = {
  x: (MOUTH.x - HEAD_W / 2) * ART_SCALE,
  y: (MOUTH.y - HEAD_H / 2) * ART_SCALE,
};
/** Body centre below the head centre (screen px). */
const BODY_OFFSET_Y = 30 * ART_SCALE;
const HOVER_MIN_Y = FACADE_H * ART_SCALE + 70;
const HOVER_MAX_Y = 300;
/** Boss footprint (head + tentacles) around the sprite centre, for prop collisions. */
const FOOT_HALF_W = 58;
const FOOT_TOP = 56;
const FOOT_BOTTOM = BODY_OFFSET_Y + 34;
/** Highest she may rise to pass over a prop. */
const HOVER_OVER_MIN_Y = 120;

export const POSTER_COUNT = POSTER_SLOTS.length;

/**
 * Rome boss: Lady Bufala, a liar who has been selling false promises for years.
 * (Code name PosterGolem.) Armoured by propaganda posters: tear off BOSS_POSTER_ROUNDS full sets
 * to open the mouth, then hit the core inside it. Meanwhile it spits flyers,
 * summons racists and slams tentacles where Luigi stands.
 */
export class PosterGolem {
  readonly sprite: Sprite;
  readonly posters: Phaser.Physics.Arcade.Group;
  readonly flyers: Phaser.Physics.Arcade.Group;
  private readonly core: Phaser.GameObjects.Image;
  private readonly body: Phaser.GameObjects.Image;
  /** Tentacles: arrays of segment images, base first. */
  private readonly tentacles: Phaser.GameObjects.Image[][];

  hp = BOSS_HP;
  exposed = false;
  dead = false;
  private entering = true;
  /** Screen rects of the props: the boss (head + tentacles) is pushed out of them. */
  avoid: () => Phaser.Geom.Rectangle[] = () => [];
  private nextThrow = 0;
  private nextSummon = 0;
  private exposureId = 0;
  private shoutUntil = 0;
  private hurtUntil = 0;
  private nextSlam = 0;
  private slam?: Slam;
  /** Which set of posters is on right now (1..BOSS_POSTER_ROUNDS). */
  private round = 1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly target: Phaser.GameObjects.Components.Transform,
    private readonly cb: GolemCallbacks,
  ) {
    const x = GAME_WIDTH / 2;
    this.sprite = scene.physics.add.sprite(x, -80, 'golem-idle-0');
    this.sprite.setImmovable(true);
    // Hitbox = the concrete face, not the hair (the hair holds the posters)
    this.sprite.body.setSize(22 * ART_SCALE, 24 * ART_SCALE).setOffset(17 * ART_SCALE, 18 * ART_SCALE);

    this.core = scene.add.image(x, -60, 'core').setVisible(false);
    this.body = scene.add.image(x, -60, 'golem-body');
    this.tentacles = tentaclePose(0).map((tentacle) =>
      tentacle.map((seg) => scene.add.image(x, -60, `tentacle-${seg.r}`)),
    );
    this.posters = scene.physics.add.group();
    this.flyers = scene.physics.add.group({ defaultKey: 'flyer', maxSize: 60 });
    this.armUp();

    // Entrance: drop down from the sky, then start fighting
    scene.tweens.add({
      targets: this.sprite,
      y: 150, // lands above the fountain, in front of the Colosseum
      duration: 1800,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.entering = false;
        scene.cameras.main.shake(250, 0.015);
        sfx.scream(true); // arrival roar
        this.nextThrow = scene.time.now + 800;
        this.nextSummon = scene.time.now + BOSS_SUMMON_MS / 2; // racists join early
        this.nextSlam = scene.time.now + 2500;
      },
    });
  }

  /** 0-based phase index, rises with every core hit. */
  get phase(): number {
    return Math.min(BOSS_HP - this.hp, BOSS_SPEED.length - 1);
  }

  /**
   * To get past a prop that lies between her and Luigi, she rises above it (in front of the
   * Colosseum) instead of going through it. Returns the hover height to aim for.
   */
  private hoverOverProps(tx: number, ty: number): number {
    const s = this.sprite;
    const minX = Math.min(s.x, tx) - FOOT_HALF_W;
    const maxX = Math.max(s.x, tx) + FOOT_HALF_W;
    for (const r of this.avoid()) {
      const across = maxX > r.x && minX < r.right;
      if (!across || ty + FOOT_BOTTOM <= r.y) continue;
      const above = r.y - FOOT_BOTTOM - 4;
      if (above >= HOVER_OVER_MIN_Y) ty = Math.min(ty, above); // too tall (corner tables): the side push handles it
    }
    return ty;
  }

  /** Props are solid for the boss too: slide her sideways out of any prop she overlaps. */
  private keepOutOfProps(): void {
    const s = this.sprite;
    const halfW = FOOT_HALF_W;
    const top = FOOT_TOP;
    const bottom = FOOT_BOTTOM;
    const footprint = (x: number) => new Phaser.Geom.Rectangle(x - halfW, s.y - top, halfW * 2, top + bottom);
    let x = s.x;
    for (const r of this.avoid()) {
      if (!Phaser.Geom.Rectangle.Overlaps(footprint(x), r)) continue;
      const left = r.x - halfW - 1;
      const right = r.right + halfW + 1;
      const canLeft = left > halfW;
      const canRight = right < this.scene.scale.width - halfW;
      // Nearest free side that stays on screen
      if (canLeft && (!canRight || x - left < right - x)) x = left;
      else x = right;
    }
    if (x !== s.x) {
      s.body.reset(x, s.y);
      this.followBody();
    }
  }

  update(time: number): void {
    if (this.dead) {
      if (this.sprite.active) this.followBody(); // tentacles keep flailing while it shakes apart
      this.endSlam();
      return;
    }
    this.followBody();
    this.cullFlyers();
    this.updateFace(time);
    if (this.entering) return;
    this.keepOutOfProps();

    // Float above Luigi, bobbing, instead of walking into him
    const tx = this.target.x;
    const hover = Phaser.Math.Clamp(this.target.y - 160, HOVER_MIN_Y, HOVER_MAX_Y) + Math.sin(time / 300) * 18;
    const ty = this.hoverOverProps(tx, hover);
    if (Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, tx, ty) > 6) {
      this.scene.physics.moveTo(this.sprite, tx, ty, BOSS_SPEED[this.phase]);
    } else {
      this.sprite.body.stop();
    }

    if (time >= this.nextThrow) {
      this.throwVolley();
      this.nextThrow = time + BOSS_THROW_MS[this.phase];
    }
    if (time >= this.nextSummon) {
      this.cb.onSummon(BOSS_SUMMON_COUNT);
      this.nextSummon = time + BOSS_SUMMON_MS;
    }
    if (!this.slam && time >= this.nextSlam) this.startSlam(time);
    this.updateSlam(time);
  }

  // ---------- Called by GameScene on collisions ----------

  /** A pizza hit a poster: rip it off. */
  tearPoster(poster: Image): void {
    if (!poster.active || this.dead || this.entering) return;
    poster.setActive(false);
    poster.body.enable = false;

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

    const left = this.posters.countActive(true);
    this.cb.onArmorChanged(left);
    if (left > 0) return;

    if (this.round < BOSS_POSTER_ROUNDS) {
      // Not yet! It angrily glues on a fresh set
      this.round++;
      this.shoutUntil = this.scene.time.now + 700;
      this.scene.tweens.add({ targets: this.sprite, scale: 1.15, duration: 120, yoyo: true });
      this.scene.time.delayedCall(450, () => {
        if (this.dead) return;
        this.armUp();
        this.cb.onRearm(this.round);
      });
    } else {
      this.expose();
    }
  }

  /** A pizza hit the body. Returns true if it damaged the core. */
  hitBody(): boolean {
    if (this.dead || this.entering) return false;
    if (!this.exposed) {
      this.flash(0xffffff, 60); // "tink": armoured
      return false;
    }

    this.hp--;
    this.exposed = false;
    this.core.setVisible(false);
    this.scene.tweens.killTweensOf(this.core);
    this.flash(0xff0000, 150);
    this.hurtUntil = this.scene.time.now + 600;
    this.scene.cameras.main.shake(200, 0.012);
    this.cb.onHpChanged(this.hp);

    if (this.hp <= 0) {
      this.die();
    } else {
      // Angrier: roar, re-arm from round 1, next phase
      this.round = 1;
      this.scene.tweens.add({ targets: this.sprite, scale: 1.2, duration: 150, yoyo: true });
      this.scene.time.delayedCall(500, () => !this.dead && this.armUp());
    }
    return true;
  }

  // ---------- Internals ----------

  private armUp(): void {
    POSTER_SLOTS.forEach(([dx, dy], slot) => {
      const key = `poster-${Phaser.Math.Between(0, POSTER_VARIANTS - 1)}`; // mixed campaign posters
      const p = this.posters.create(this.sprite.x + dx, this.sprite.y + dy, key) as Image;
      p.setData('slot', slot).setAngle(Phaser.Math.Between(-8, 8));
      p.body.moves = false; // positioned by followBody(), not by physics
    });
    this.cb.onArmorChanged(POSTER_COUNT);
  }

  private expose(): void {
    this.exposed = true;
    this.core.setVisible(true).setScale(1);
    this.scene.tweens.add({ targets: this.core, scale: 1.3, duration: 250, yoyo: true, repeat: -1 });
    this.scene.tweens.add({ targets: this.core, angle: 360, duration: 2400, repeat: -1 }); // rays turn
    this.cb.onExposed();

    // If the window is missed, one set of posters comes back (same phase)
    const id = ++this.exposureId;
    this.scene.time.delayedCall(BOSS_EXPOSED_MS, () => {
      if (this.dead || !this.exposed || id !== this.exposureId) return;
      this.exposed = false;
      this.core.setVisible(false);
      this.scene.tweens.killTweensOf(this.core);
      this.round = BOSS_POSTER_ROUNDS; // a single set to tear off this time
      this.armUp();
    });
  }

  // ---------- Tentacle slam ----------

  private startSlam(time: number): void {
    // Aim at Luigi's feet, where he stands right now: keep moving to dodge
    const tx = this.target.x;
    const ty = this.target.y + 16;
    const warn = this.scene.add.graphics().setDepth(2);
    const segs = SLAM_RADII.map((r) => this.scene.add.image(this.sprite.x, this.sprite.y, `tentacle-${r}`));
    sfx.slamWarn();
    this.slam = { tx, ty, start: time, struck: false, warn, segs };
  }

  private updateSlam(time: number): void {
    const s = this.slam;
    if (!s) return;
    const t = time - s.start;
    const bx = this.sprite.x;
    const by = this.sprite.y + BODY_OFFSET_Y;
    const raised = { x: s.tx, y: s.ty - 150 }; // wind-up point above the target

    // Warning shadow: grows and pulses red until the strike
    s.warn.clear();
    if (t < BOSS_SLAM_WARN_MS + SLAM_STRIKE_MS) {
      const k = Math.min(1, t / BOSS_SLAM_WARN_MS);
      const pulse = 0.25 + 0.2 * Math.abs(Math.sin(t / 70));
      s.warn.fillStyle(0xe63946, pulse * k + 0.1);
      s.warn.fillEllipse(s.tx, s.ty, BOSS_SLAM_RADIUS * 2 * (0.4 + 0.6 * k), BOSS_SLAM_RADIUS * 0.8 * (0.4 + 0.6 * k));
      s.warn.lineStyle(2, 0xe63946, 0.8).strokeEllipse(s.tx, s.ty, BOSS_SLAM_RADIUS * 2, BOSS_SLAM_RADIUS * 0.8);
    }

    // Where the tip of the arm is right now
    let tip: { x: number; y: number };
    const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
    });
    const strikeEnd = BOSS_SLAM_WARN_MS + SLAM_STRIKE_MS;
    const holdEnd = strikeEnd + SLAM_HOLD_MS;
    const retractEnd = holdEnd + SLAM_RETRACT_MS;
    if (t < BOSS_SLAM_WARN_MS) {
      tip = lerp({ x: bx, y: by }, raised, Phaser.Math.Easing.Sine.Out(t / BOSS_SLAM_WARN_MS));
      tip.y += Math.sin(t / 60) * 3; // trembling, about to strike
    } else if (t < strikeEnd) {
      tip = lerp(raised, { x: s.tx, y: s.ty }, Phaser.Math.Easing.Quadratic.In((t - BOSS_SLAM_WARN_MS) / SLAM_STRIKE_MS));
    } else if (t < holdEnd) {
      tip = { x: s.tx, y: s.ty };
      if (!s.struck) {
        s.struck = true;
        this.cb.onSlam(s.tx, s.ty, BOSS_SLAM_RADIUS);
      }
    } else if (t < retractEnd) {
      tip = lerp({ x: s.tx, y: s.ty }, { x: bx, y: by }, Phaser.Math.Easing.Sine.In((t - holdEnd) / SLAM_RETRACT_MS));
    } else {
      this.endSlam();
      this.nextSlam = time + BOSS_SLAM_EVERY_MS;
      return;
    }

    // Lay the segments on an arc from the body to the tip (bulging upwards)
    const ctrl = { x: (bx + tip.x) / 2, y: Math.min(by, tip.y) - 60 };
    s.segs.forEach((img, i) => {
      const k = i / (s.segs.length - 1);
      const x = (1 - k) * (1 - k) * bx + 2 * (1 - k) * k * ctrl.x + k * k * tip.x;
      const y = (1 - k) * (1 - k) * by + 2 * (1 - k) * k * ctrl.y + k * k * tip.y;
      img.setPosition(x, y).setDepth(1400 + i); // over the street, tip on top
    });
  }

  private endSlam(): void {
    if (!this.slam) return;
    this.slam.warn.destroy();
    this.slam.segs.forEach((img) => img.destroy());
    this.slam = undefined;
  }

  private throwVolley(): void {
    const count = BOSS_VOLLEY[this.phase];
    const speed = BOSS_FLYER_SPEED[this.phase];
    // Flyers are spat out of the mouth
    const mx = this.sprite.x + MOUTH_OFFSET.x;
    const my = this.sprite.y + MOUTH_OFFSET.y;
    const aim = Phaser.Math.Angle.Between(mx, my, this.target.x, this.target.y);
    const spread = Phaser.Math.DegToRad(BOSS_SPREAD_DEG);
    this.shoutUntil = this.scene.time.now + 450;
    sfx.scream();
    this.cb.onVolley(mx, my);

    for (let i = 0; i < count; i++) {
      const f = this.flyers.get(mx, my) as Image | null;
      if (!f) return;
      f.setActive(true).setVisible(true).setDepth(1500); // above characters, below HUD
      f.body.enable = true;
      f.body.reset(mx, my);
      const angle = aim + (i - (count - 1) / 2) * spread;
      this.scene.physics.velocityFromRotation(angle, speed, f.body.velocity);
      f.setAngularVelocity(400);
    }
    // Little wind-up squash so the player can read the attack
    this.scene.tweens.add({ targets: this.sprite, scaleY: 0.9, duration: 80, yoyo: true });
  }

  /** Keep posters and core glued to the moving body. */
  private followBody(): void {
    const { x, y } = this.sprite;
    for (const p of this.posters.getMatching('active', true) as Image[]) {
      const [dx, dy] = POSTER_SLOTS[p.getData('slot') as number];
      p.setPosition(x + dx, y + dy).setDepth(y + 1);
    }
    this.core.setPosition(x + MOUTH_OFFSET.x, y + MOUTH_OFFSET.y).setDepth(y + 2);

    // Small body under the head, tentacles waving out of it (all drawn behind the head)
    const bx = x;
    const by = y + BODY_OFFSET_Y;
    this.body.setPosition(bx, by).setDepth(y - 1);
    const now = this.scene.time.now;
    const agitation = now < this.hurtUntil ? 3 : now < this.shoutUntil || this.exposed ? 2 : 1;
    const pose = tentaclePose(now, agitation);
    this.tentacles.forEach((tentacle, t) =>
      tentacle.forEach((img, i) => {
        const seg = pose[t][i];
        // Base segments drawn over the tip ones
        img.setPosition(bx + seg.x * ART_SCALE, by + seg.y * ART_SCALE).setDepth(y - 2 - i * 0.01);
      }),
    );
    this.sprite.setDepth(y); // ¾ view depth sorting, like the characters
  }

  /** Pick the expression: hurt > shouting (attacking or weak spot open) > snarling. Cracks = HP lost. */
  private updateFace(time: number): void {
    const state: HeadState =
      time < this.hurtUntil ? 'hurt' : time < this.shoutUntil || this.exposed ? 'shout' : 'idle';
    const key = `golem-${state}-${Math.min(3, BOSS_HP - this.hp)}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  private cullFlyers(): void {
    const m = 40;
    for (const f of this.flyers.getMatching('active', true) as Image[]) {
      if (f.x < -m || f.x > GAME_WIDTH + m || f.y < -m || f.y > GAME_HEIGHT + m) disable(f);
      // Leaflets flip over as they fly (paper flutter)
      // (never thinner than 40%: the hitbox follows the scale)
      const flip = Math.cos(this.scene.time.now / 70 + f.y * 0.05);
      f.scaleX = Math.sign(flip || 1) * Math.max(0.4, Math.abs(flip));
    }
  }

  private flash(color: number, ms: number): void {
    this.sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.scene.time.delayedCall(ms, () => {
      if (this.sprite.active) this.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    });
  }

  private die(): void {
    this.dead = true;
    this.sprite.setTexture('golem-hurt-3'); // fully cracked
    this.sprite.body.stop();
    this.sprite.body.enable = false;
    for (const f of this.flyers.getMatching('active', true) as Image[]) disable(f);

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
        this.core.destroy();
        this.body.destroy();
        this.tentacles.flat().forEach((img) => img.destroy());
        this.cb.onDefeated(x, y);
      },
    });
  }
}

export function disable(obj: Image | Sprite): void {
  obj.setActive(false).setVisible(false);
  obj.body.stop();
  obj.body.enable = false;
}
