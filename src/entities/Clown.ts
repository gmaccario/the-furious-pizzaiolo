import Phaser from 'phaser';
import { BALLOON_COLOURS, CLOWN_H, CLOWN_MOUTH, CLOWN_NOSE, CLOWN_STRINGS, CLOWN_W, type ClownState } from '../art/milan';
import { ART_SCALE } from '../art/render';
import { sfx } from '../audio';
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
import type { Boss, BossCallbacks } from './Boss';
import { disable } from './PosterGolem';

type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

/** Art pixel → offset from the sprite centre, in screen px. */
const off = (p: { x: number; y: number }) => ({
  x: (p.x - CLOWN_W / 2) * ART_SCALE,
  y: (p.y - CLOWN_H / 2) * ART_SCALE,
});
const NOSE = off(CLOWN_NOSE);
const MOUTH = off(CLOWN_MOUTH);
const STRING_ANCHORS = CLOWN_STRINGS.map(off);

/** Balloon positions around his head (screen px from the sprite centre) and the fin each is tied to. */
const BALLOON_SLOTS = [
  { x: -80, y: -36, anchor: 0 },
  { x: -66, y: -70, anchor: 0 },
  { x: -40, y: -94, anchor: 0 },
  { x: 40, y: -94, anchor: 1 },
  { x: 66, y: -70, anchor: 1 },
  { x: 80, y: -36, anchor: 1 },
];
export const BALLOON_COUNT = BALLOON_SLOTS.length;

const SLAM_STRIKE_MS = 120;
const SLAM_HOLD_MS = 350;
const SLAM_RETRACT_MS = 300;
const SPRING_COILS = 9;

const HOVER_MIN_Y = 210;
const HOVER_MAX_Y = 300;
/** Footprint (head + fish body + tail) around the sprite centre, for prop collisions. */
const FOOT_HALF_W = 58;
const FOOT_TOP = 58;
const FOOT_BOTTOM = 52;
const HOVER_OVER_MIN_Y = 120;

interface Punch {
  tx: number;
  ty: number;
  start: number;
  struck: boolean;
  warn: Phaser.GameObjects.Graphics;
  coils: Phaser.GameObjects.Image[];
  glove: Phaser.GameObjects.Image;
}

/**
 * Milan boss: Il Buffone, a grotesque clown head on a fat fish body. Same rules as Lady Bufala:
 * pop BOSS_POSTER_ROUNDS sets of balloons to make him drop his guard, then hit the red nose.
 * Meanwhile he throws cream pies, shouts endless lists, calls racists and punches the ground
 * with a boxing glove on a spring, out of his mouth.
 */
export class Clown implements Boss {
  readonly sprite: Sprite;
  readonly armor: Phaser.Physics.Arcade.Group;
  readonly shots: Phaser.Physics.Arcade.Group;
  private readonly nose: Phaser.GameObjects.Image;
  private readonly strings: Phaser.GameObjects.Graphics;

  hp = BOSS_HP;
  exposed = false;
  dead = false;
  avoid: () => Phaser.Geom.Rectangle[] = () => [];
  private entering = true;
  private nextThrow = 0;
  private nextSummon = 0;
  private nextPunch = 0;
  private punch?: Punch;
  private exposureId = 0;
  private shoutUntil = 0;
  private hurtUntil = 0;
  private round = 1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly target: Phaser.GameObjects.Components.Transform,
    private readonly cb: BossCallbacks,
  ) {
    const x = GAME_WIDTH / 2;
    this.sprite = scene.physics.add.sprite(x, -120, 'clown-idle-0');
    this.sprite.setImmovable(true);
    // Hitbox = the clown face (balloons protect it), not the fish
    this.sprite.body.setSize(22 * ART_SCALE, 24 * ART_SCALE).setOffset(19 * ART_SCALE, 5 * ART_SCALE);
    this.strings = scene.add.graphics();
    this.nose = scene.add.image(x, -120, 'core').setVisible(false);
    this.armor = scene.physics.add.group();
    this.shots = scene.physics.add.group({ defaultKey: 'pie', maxSize: 60 });
    this.armUp();

    // Entrance: floats down under his balloons, then flops into place
    scene.tweens.add({
      targets: this.sprite,
      y: 150,
      duration: 2000,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.entering = false;
        scene.cameras.main.shake(250, 0.012);
        sfx.horn();
        this.nextThrow = scene.time.now + 800;
        this.nextSummon = scene.time.now + BOSS_SUMMON_MS / 2;
        this.nextPunch = scene.time.now + 2500;
      },
    });
  }

  get phase(): number {
    return Math.min(BOSS_HP - this.hp, BOSS_SPEED.length - 1);
  }

  update(time: number): void {
    if (this.dead) {
      if (this.sprite.active) this.followBody(time);
      this.endPunch();
      return;
    }
    this.followBody(time);
    this.cullShots();
    this.updateFace(time);
    if (this.entering) return;
    this.keepOutOfProps(time);

    const tx = this.target.x;
    const hover = Phaser.Math.Clamp(this.target.y - 160, HOVER_MIN_Y - 60, HOVER_MAX_Y) + Math.sin(time / 260) * 14;
    const ty = this.hoverOverProps(tx, hover);
    if (Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, tx, ty) > 6) {
      this.scene.physics.moveTo(this.sprite, tx, ty, BOSS_SPEED[this.phase]);
    } else {
      this.sprite.body.stop();
    }

    if (time >= this.nextThrow) {
      this.throwPies();
      this.nextThrow = time + BOSS_THROW_MS[this.phase];
    }
    if (time >= this.nextSummon) {
      this.cb.onSummon(BOSS_SUMMON_COUNT);
      this.nextSummon = time + BOSS_SUMMON_MS;
    }
    if (!this.punch && time >= this.nextPunch) this.startPunch(time);
    this.updatePunch(time);
  }

  // ---------- Called by GameScene on collisions ----------

  /** A pizza hit a balloon: POP. */
  breakArmor(balloon: Image): void {
    if (!balloon.active || this.dead || this.entering) return;
    balloon.setActive(false);
    balloon.body.enable = false;
    this.scene.tweens.add({
      targets: balloon,
      scale: 1.8,
      alpha: 0,
      duration: 90,
      onComplete: () => balloon.destroy(),
    });

    const left = this.armor.countActive(true);
    this.cb.onArmorChanged(left);
    if (left > 0) return;

    if (this.round < BOSS_POSTER_ROUNDS) {
      // He angrily blows up a new bunch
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

  hitBody(): boolean {
    if (this.dead || this.entering) return false;
    if (!this.exposed) {
      this.flash(0xffffff, 60);
      return false;
    }
    this.hp--;
    this.exposed = false;
    this.nose.setVisible(false);
    this.scene.tweens.killTweensOf(this.nose);
    this.flash(0xff0000, 150);
    this.hurtUntil = this.scene.time.now + 600;
    this.scene.cameras.main.shake(200, 0.012);
    sfx.horn(); // the nose honks
    this.cb.onHpChanged(this.hp);

    if (this.hp <= 0) {
      this.die();
    } else {
      this.round = 1;
      this.scene.tweens.add({ targets: this.sprite, scale: 1.2, duration: 150, yoyo: true });
      this.scene.time.delayedCall(500, () => !this.dead && this.armUp());
    }
    return true;
  }

  // ---------- Internals ----------

  private armUp(): void {
    BALLOON_SLOTS.forEach((slot, i) => {
      const key = `balloon-${(i + this.round) % BALLOON_COLOURS.length}`;
      const b = this.armor.create(this.sprite.x + slot.x, this.sprite.y + slot.y, key) as Image;
      b.setData('slot', i).setScale(0.2);
      b.body.moves = false; // positioned by followBody()
      this.scene.tweens.add({ targets: b, scale: 1, duration: 260, delay: i * 50, ease: 'Back.easeOut' });
    });
    this.cb.onArmorChanged(BALLOON_COUNT);
  }

  private expose(): void {
    this.exposed = true;
    this.nose.setVisible(true).setScale(1);
    this.scene.tweens.add({ targets: this.nose, scale: 1.3, duration: 250, yoyo: true, repeat: -1 });
    this.scene.tweens.add({ targets: this.nose, angle: 360, duration: 2400, repeat: -1 });
    this.cb.onExposed();

    const id = ++this.exposureId;
    this.scene.time.delayedCall(BOSS_EXPOSED_MS, () => {
      if (this.dead || !this.exposed || id !== this.exposureId) return;
      this.exposed = false;
      this.nose.setVisible(false);
      this.scene.tweens.killTweensOf(this.nose);
      this.round = BOSS_POSTER_ROUNDS; // a single bunch this time
      this.armUp();
    });
  }

  private hoverOverProps(tx: number, ty: number): number {
    const s = this.sprite;
    const minX = Math.min(s.x, tx) - FOOT_HALF_W;
    const maxX = Math.max(s.x, tx) + FOOT_HALF_W;
    for (const r of this.avoid()) {
      const across = maxX > r.x && minX < r.right;
      if (!across || ty + FOOT_BOTTOM <= r.y) continue;
      const above = r.y - FOOT_BOTTOM - 4;
      if (above >= HOVER_OVER_MIN_Y) ty = Math.min(ty, above);
    }
    return ty;
  }

  private keepOutOfProps(time: number): void {
    const s = this.sprite;
    const footprint = (x: number) =>
      new Phaser.Geom.Rectangle(x - FOOT_HALF_W, s.y - FOOT_TOP, FOOT_HALF_W * 2, FOOT_TOP + FOOT_BOTTOM);
    let x = s.x;
    for (const r of this.avoid()) {
      if (!Phaser.Geom.Rectangle.Overlaps(footprint(x), r)) continue;
      const left = r.x - FOOT_HALF_W - 1;
      const right = r.right + FOOT_HALF_W + 1;
      const canLeft = left > FOOT_HALF_W;
      const canRight = right < this.scene.scale.width - FOOT_HALF_W;
      if (canLeft && (!canRight || x - left < right - x)) x = left;
      else x = right;
    }
    if (x !== s.x) {
      s.body.reset(x, s.y);
      this.followBody(time);
    }
  }

  // ---------- Spring punch ----------

  private startPunch(time: number): void {
    const tx = this.target.x;
    const ty = this.target.y + 16;
    const warn = this.scene.add.graphics().setDepth(2);
    const coils = Array.from({ length: SPRING_COILS }, () => this.scene.add.image(this.sprite.x, this.sprite.y, 'spring'));
    const glove = this.scene.add.image(this.sprite.x, this.sprite.y, 'glove').setScale(1.6);
    sfx.slamWarn();
    this.shoutUntil = time + BOSS_SLAM_WARN_MS;
    this.punch = { tx, ty, start: time, struck: false, warn, coils, glove };
  }

  private updatePunch(time: number): void {
    const p = this.punch;
    if (!p) return;
    const t = time - p.start;
    const mx = this.sprite.x + MOUTH.x;
    const my = this.sprite.y + MOUTH.y;

    p.warn.clear();
    if (t < BOSS_SLAM_WARN_MS + SLAM_STRIKE_MS) {
      const k = Math.min(1, t / BOSS_SLAM_WARN_MS);
      const pulse = 0.25 + 0.2 * Math.abs(Math.sin(t / 70));
      p.warn.fillStyle(0xe63946, pulse * k + 0.1);
      p.warn.fillEllipse(p.tx, p.ty, BOSS_SLAM_RADIUS * 2 * (0.4 + 0.6 * k), BOSS_SLAM_RADIUS * 0.8 * (0.4 + 0.6 * k));
      p.warn.lineStyle(2, 0xe63946, 0.8).strokeEllipse(p.tx, p.ty, BOSS_SLAM_RADIUS * 2, BOSS_SLAM_RADIUS * 0.8);
    }

    // How far the spring is stretched out of his mouth (0 = coiled, 1 = on the target)
    const strikeEnd = BOSS_SLAM_WARN_MS + SLAM_STRIKE_MS;
    const holdEnd = strikeEnd + SLAM_HOLD_MS;
    const retractEnd = holdEnd + SLAM_RETRACT_MS;
    let k: number;
    if (t < BOSS_SLAM_WARN_MS) {
      k = 0.08 + Math.abs(Math.sin(t / 50)) * 0.04; // the glove trembles at his lips
    } else if (t < strikeEnd) {
      k = Phaser.Math.Easing.Back.Out((t - BOSS_SLAM_WARN_MS) / SLAM_STRIKE_MS);
    } else if (t < holdEnd) {
      k = 1;
      if (!p.struck) {
        p.struck = true;
        this.cb.onSlam(p.tx, p.ty, BOSS_SLAM_RADIUS);
      }
    } else if (t < retractEnd) {
      k = 1 - Phaser.Math.Easing.Sine.In((t - holdEnd) / SLAM_RETRACT_MS);
    } else {
      this.endPunch();
      this.nextPunch = time + BOSS_SLAM_EVERY_MS;
      return;
    }

    // Lay the coils along the line, wobbling sideways like a spring
    const gx = mx + (p.tx - mx) * k;
    const gy = my + (p.ty - 8 - my) * k;
    const nx = -(gy - my);
    const ny = gx - mx;
    const len = Math.hypot(nx, ny) || 1;
    p.coils.forEach((img, i) => {
      const u = (i + 1) / (SPRING_COILS + 1);
      const wob = (i % 2 ? 1 : -1) * 4;
      img.setPosition(mx + (gx - mx) * u + (nx / len) * wob, my + (gy - my) * u + (ny / len) * wob).setDepth(1400 + i);
    });
    p.glove.setPosition(gx, gy).setDepth(1400 + SPRING_COILS).setFlipX(gx < mx);
  }

  private endPunch(): void {
    if (!this.punch) return;
    this.punch.warn.destroy();
    this.punch.coils.forEach((img) => img.destroy());
    this.punch.glove.destroy();
    this.punch = undefined;
  }

  private throwPies(): void {
    const count = BOSS_VOLLEY[this.phase];
    const speed = BOSS_FLYER_SPEED[this.phase];
    const mx = this.sprite.x + MOUTH.x;
    const my = this.sprite.y + MOUTH.y;
    const aim = Phaser.Math.Angle.Between(mx, my, this.target.x, this.target.y);
    const spread = Phaser.Math.DegToRad(BOSS_SPREAD_DEG);
    this.shoutUntil = this.scene.time.now + 450;
    sfx.horn();
    this.cb.onVolley(mx, my);

    for (let i = 0; i < count; i++) {
      const f = this.shots.get(mx, my) as Image | null;
      if (!f) return;
      f.setActive(true).setVisible(true).setDepth(1500);
      f.body.enable = true;
      f.body.reset(mx, my);
      this.scene.physics.velocityFromRotation(aim + (i - (count - 1) / 2) * spread, speed, f.body.velocity);
      f.setAngularVelocity(Phaser.Math.Between(-180, 180));
    }
    this.scene.tweens.add({ targets: this.sprite, scaleY: 0.9, duration: 80, yoyo: true });
  }

  /** Keep balloons, strings and nose glued to the moving body. */
  private followBody(time: number): void {
    const { x, y } = this.sprite;
    this.strings.clear().setDepth(y - 1);
    this.strings.lineStyle(1, 0xf1faee, 0.8);
    for (const b of this.armor.getMatching('active', true) as Image[]) {
      const i = b.getData('slot') as number;
      const slot = BALLOON_SLOTS[i];
      const bob = Math.sin(time / 300 + i) * 4;
      b.setPosition(x + slot.x, y + slot.y + bob).setDepth(y + 1);
      const a = STRING_ANCHORS[slot.anchor];
      this.strings.lineBetween(x + a.x, y + a.y, b.x, b.y + 12);
    }
    this.nose.setPosition(x + NOSE.x, y + NOSE.y).setDepth(y + 2);
    this.sprite.setDepth(y);
  }

  private updateFace(time: number): void {
    const state: ClownState =
      time < this.hurtUntil ? 'hurt' : time < this.shoutUntil || this.exposed ? 'shout' : 'idle';
    const agitated = time < this.hurtUntil || this.exposed;
    const frame = Math.floor(time / (agitated ? 90 : 220)) % 2; // tail flapping
    const key = `clown-${state}-${frame}`;
    if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
  }

  private cullShots(): void {
    const m = 40;
    for (const f of this.shots.getMatching('active', true) as Image[]) {
      if (f.x < -m || f.x > GAME_WIDTH + m || f.y < -m || f.y > GAME_HEIGHT + m) disable(f);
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
    this.hurtUntil = Number.POSITIVE_INFINITY; // X eyes for good
    this.sprite.setTexture('clown-hurt-0');
    this.sprite.body.stop();
    this.sprite.body.enable = false;
    for (const f of this.shots.getMatching('active', true) as Image[]) disable(f);
    // Last balloons fly away
    for (const b of this.armor.getMatching('active', true) as Image[]) {
      b.setActive(false);
      this.scene.tweens.add({ targets: b, y: -40, duration: 1500, ease: 'Quad.easeIn', onComplete: () => b.destroy() });
    }
    this.strings.clear();

    this.scene.tweens.add({
      targets: this.sprite,
      x: this.sprite.x + 4,
      duration: 40,
      yoyo: true,
      repeat: 15,
      onComplete: () => {
        const { x, y } = this.sprite;
        this.sprite.destroy();
        this.nose.destroy();
        this.strings.destroy();
        this.cb.onDefeated(x, y);
      },
    });
  }
}
