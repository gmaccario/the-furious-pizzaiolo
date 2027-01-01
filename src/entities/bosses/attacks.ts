import Phaser from 'phaser';
import { sfx } from '../../audio';
import { FACADE_H } from '../../art/city/piazza';
import { ART_SCALE, BOSS, DEPTH, FAKE_BANNER, FALLOUT_CLOUD, FIRE_LINE, GAME_HEIGHT, GAME_WIDTH, GOLD_COIN, GREY_FLOOD, MIC_BLAST, PAINT_BUCKET, PIE_RAIN, STATIC_BURST, TOUCH } from '../../config';
import { addText } from '../../ui';
import { isTouch } from '../../touch';

/** Warning outlines: thicker on touch screens, where the picture is shown smaller. */
const warnLine = (px: number): number => px + (isTouch() ? TOUCH.warnLineBoost : 0);

/** Top of the walkable street (screen px). */
const STREET_TOP = FACADE_H * ART_SCALE;

export interface Point {
  x: number;
  y: number;
}

/** What a ground attack can use from its boss. */
export interface AttackHost {
  readonly scene: Phaser.Scene;
  /** Luigi. */
  readonly target: Phaser.GameObjects.Components.Transform;
  /** Something lands at (x, y): Luigi is hurt if his feet are within `radius`. Light = a pie, not a slam. */
  impact(x: number, y: number, radius: number, light?: boolean): void;
  /** Luigi's aim is scrambled by static for `ms` (his throws veer). */
  scramble(ms: number): void;
  /** Show the shouting face for a while. */
  shout(ms: number): void;
  /** 0-based phase of the fight (rises with every weak-spot hit). */
  readonly phase: number;
}

/** A boss's ground attack (one at a time; the boss starts a new one every BOSS.slamEveryMs). */
export interface GroundAttack {
  /** Returns true when it's over. */
  update(time: number): boolean;
  destroy(): void;
}

/** Luigi's feet are ~16 px below his centre. */
const feetOf = (t: Phaser.GameObjects.Components.Transform): Point => ({ x: t.x, y: t.y + 16 });

// ---------------------------------------------------------------------------------------------
// Slam: a red circle marks where Luigi stands, then an arm (tentacle…) smashes it
// ---------------------------------------------------------------------------------------------

/** Where the slam is in its life. */
export type SlamPhase = 'warn' | 'strike' | 'hold' | 'retract';

/** The visible part of a slam (a tentacle). */
export interface SlamArm {
  /** `k` = 0..1 progress inside the phase. */
  draw(origin: Point, target: Point, phase: SlamPhase, k: number, elapsedMs: number): void;
  destroy(): void;
}

/** Slam timing after the warning: strike, hold on the ground, pull back (ms). */
export interface SlamTiming {
  strikeMs: number;
  holdMs: number;
  retractMs: number;
}

export class SlamAttack implements GroundAttack {
  private readonly target: Point;
  private readonly warn: Phaser.GameObjects.Graphics;
  private struck = false;

  constructor(
    private readonly host: AttackHost,
    private readonly start: number,
    private readonly arm: SlamArm,
    private readonly origin: () => Point,
    private readonly timing: SlamTiming,
  ) {
    this.target = feetOf(host.target); // where he stands *now*: keep moving to dodge
    this.warn = host.scene.add.graphics().setDepth(DEPTH.ground + 1);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const t = time - this.start;
    const { strikeMs, holdMs, retractMs } = this.timing;
    const strikeEnd = BOSS.slamWarnMs + strikeMs;
    const holdEnd = strikeEnd + holdMs;
    if (t >= holdEnd + retractMs) return true;

    this.drawWarning(t, strikeEnd);
    let phase: SlamPhase;
    let k: number;
    if (t < BOSS.slamWarnMs) [phase, k] = ['warn', t / BOSS.slamWarnMs];
    else if (t < strikeEnd) [phase, k] = ['strike', (t - BOSS.slamWarnMs) / strikeMs];
    else if (t < holdEnd) [phase, k] = ['hold', (t - strikeEnd) / holdMs];
    else [phase, k] = ['retract', (t - holdEnd) / retractMs];

    if (phase === 'hold' && !this.struck) {
      this.struck = true;
      this.host.impact(this.target.x, this.target.y, BOSS.slamRadius);
    }
    if (phase === 'warn') this.host.shout(50);
    this.arm.draw(this.origin(), this.target, phase, k, t);
    return false;
  }

  /** Warning circle: grows and pulses red until the strike. */
  private drawWarning(t: number, strikeEnd: number): void {
    const g = this.warn.clear();
    if (t >= strikeEnd) return;
    const { x, y } = this.target;
    const r = BOSS.slamRadius;
    const k = Math.min(1, t / BOSS.slamWarnMs);
    const pulse = 0.25 + 0.2 * Math.abs(Math.sin(t / 70));
    const grow = 0.4 + 0.6 * k;
    g.fillStyle(0xe63946, pulse * k + 0.1).fillEllipse(x, y, r * 2 * grow, r * 0.8 * grow);
    g.lineStyle(warnLine(2), 0xe63946, 0.8).strokeEllipse(x, y, r * 2, r * 0.8);
  }

  destroy(): void {
    this.warn.destroy();
    this.arm.destroy();
  }
}

// ---------------------------------------------------------------------------------------------
// Pie rain: pies fall from the sky; their shadows on the ground show where they'll land
// ---------------------------------------------------------------------------------------------

interface Drop {
  x: number;
  y: number;
  /** When its shadow appears. */
  at: number;
  pie: Phaser.GameObjects.Image;
  landed: boolean;
}

export class PieRain implements GroundAttack {
  private readonly drops: Drop[];
  private readonly shadows: Phaser.GameObjects.Graphics;

  constructor(
    private readonly host: AttackHost,
    start: number,
  ) {
    const { scene } = host;
    this.shadows = scene.add.graphics().setDepth(DEPTH.ground + 1);
    const feet = feetOf(host.target);
    const count = PIE_RAIN.count[host.phase];
    // The first pie aims right at Luigi, the others around him
    this.drops = Array.from({ length: count }, (_, i) => {
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = i === 0 ? 0 : Phaser.Math.Between(PIE_RAIN.radius * 1.6, PIE_RAIN.spreadPx);
      return {
        x: Phaser.Math.Clamp(feet.x + Math.cos(a) * d, 30, GAME_WIDTH - 30),
        y: Phaser.Math.Clamp(feet.y + Math.sin(a) * d * 0.6, STREET_TOP + 30, GAME_HEIGHT - 12),
        at: start + i * PIE_RAIN.staggerMs,
        pie: scene.add.image(0, -60, 'pie').setScale(1.6).setVisible(false).setDepth(DEPTH.fx - 1),
        landed: false,
      };
    });
    host.shout(700);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const g = this.shadows.clear();
    const R = PIE_RAIN.radius;
    let done = true;
    for (const d of this.drops) {
      if (d.landed) continue;
      done = false;
      const t = time - d.at;
      if (t < 0) continue;
      // Shadow grows as the pie comes down
      const k = Math.min(1, t / PIE_RAIN.warnMs);
      const size = 0.35 + 0.65 * k;
      g.fillStyle(0x000000, 0.12 + 0.3 * k).fillEllipse(d.x, d.y, R * 2 * size, R * 0.8 * size);
      g.lineStyle(warnLine(1), 0xe63946, 0.5 + 0.3 * k).strokeEllipse(d.x, d.y, R * 2, R * 0.8);
      // Falling for the last part of the warning
      const fallStart = PIE_RAIN.warnMs - PIE_RAIN.fallMs;
      if (t >= fallStart) {
        const u = Math.min(1, (t - fallStart) / PIE_RAIN.fallMs);
        d.pie.setVisible(true).setPosition(d.x, Phaser.Math.Linear(-60, d.y - 6, u * u)).setAngle(u * 540);
      }
      if (t >= PIE_RAIN.warnMs) {
        d.landed = true;
        d.pie.destroy();
        this.host.impact(d.x, d.y, R, true);
      }
    }
    return done;
  }

  destroy(): void {
    this.shadows.destroy();
    for (const d of this.drops) d.pie.destroy();
  }
}

// ---------- Fire line (the Polder Devil) ----------

/** Luigi's feet are this far below his sprite's centre. */
const FEET = 16;

interface Line {
  horizontal: boolean;
  /** y of a horizontal line, x of a vertical one (screen px). */
  pos: number;
}

/**
 * A line of fire across the square, through where Luigi stands: it glows on the ground first
 * (FIRE_LINE.warnMs: step off it!), then bursts into flames along its whole length. From phase 2
 * a second line crosses it, from phase 3 a third runs parallel.
 */
export class FireLine implements GroundAttack {
  private readonly lines: Line[];
  private readonly g: Phaser.GameObjects.Graphics;
  private burning = false;
  private hit = false;

  constructor(
    private readonly host: AttackHost,
    private readonly start: number,
  ) {
    const { x, y } = host.target;
    const feetY = Phaser.Math.Clamp(y + FEET, STREET_TOP + 20, GAME_HEIGHT - 20);
    const first: Line = Math.random() < 0.5 ? { horizontal: true, pos: feetY } : { horizontal: false, pos: x };
    this.lines = [first];
    const count = FIRE_LINE.count[host.phase] ?? 1;
    if (count > 1) this.lines.push({ horizontal: !first.horizontal, pos: first.horizontal ? x : feetY });
    if (count > 2) {
      const offset = first.horizontal ? (feetY > (STREET_TOP + GAME_HEIGHT) / 2 ? -130 : 130) : x > GAME_WIDTH / 2 ? -180 : 180;
      this.lines.push({ horizontal: first.horizontal, pos: first.pos + offset });
    }
    this.g = host.scene.add.graphics().setDepth(DEPTH.ground + 1);
    host.shout(FIRE_LINE.warnMs);
  }

  update(time: number): boolean {
    const t = time - this.start;
    const { warnMs, burnMs, halfWidth } = FIRE_LINE;
    if (t >= warnMs + burnMs) return true;
    const g = this.g.clear();
    if (t < warnMs) {
      // Glowing warning: pulses faster as it gets closer
      const pulse = 0.35 + 0.35 * Math.abs(Math.sin(t / (90 - (t / warnMs) * 50)));
      for (const l of this.lines) this.band(g, l, halfWidth * 0.6, 0xff2244, pulse);
      return false;
    }
    if (!this.burning) {
      this.burning = true;
      sfx.fireWhoosh();
      this.host.scene.cameras.main.shake(120, 0.006);
    }
    // Flames: hot core, flickering edges, sparks along the line
    const fade = 1 - (t - warnMs) / burnMs;
    for (const l of this.lines) {
      this.band(g, l, halfWidth, 0xff6b1a, 0.55 * fade);
      this.band(g, l, halfWidth * 0.5, 0xffd166, 0.8 * fade);
      if (Math.random() < 0.6) this.sparks(l);
    }
    // Luigi on a line gets burnt (once per attack)
    const { x, y } = this.host.target;
    const feet = y + FEET;
    for (const l of this.lines) {
      const d = l.horizontal ? Math.abs(feet - l.pos) : Math.abs(x - l.pos);
      if (!this.hit && d < halfWidth) {
        this.hit = true;
        this.host.impact(l.horizontal ? x : l.pos, l.horizontal ? l.pos : feet, halfWidth + 6, true);
      }
    }
    return false;
  }

  destroy(): void {
    this.g.destroy();
  }

  private band(g: Phaser.GameObjects.Graphics, l: Line, half: number, color: number, alpha: number): void {
    g.fillStyle(color, alpha);
    if (l.horizontal) g.fillRect(0, l.pos - half / 2, GAME_WIDTH, half);
    else g.fillRect(l.pos - half / 2, STREET_TOP, half, GAME_HEIGHT - STREET_TOP);
  }

  private sparks(l: Line): void {
    const along = l.horizontal ? Phaser.Math.Between(0, GAME_WIDTH) : Phaser.Math.Between(STREET_TOP, GAME_HEIGHT);
    const x = l.horizontal ? along : l.pos;
    const y = l.horizontal ? l.pos : along;
    const scene = this.host.scene;
    const bit = scene.add.image(x, y, Math.random() < 0.5 ? 'fx-fire' : 'fx-cheese').setDepth(DEPTH.fx - 10).setScale(2);
    scene.tweens.add({ targets: bit, y: y - Phaser.Math.Between(20, 50), alpha: 0, duration: 400, onComplete: () => bit.destroy() });
  }
}

// ---------------------------------------------------------------------------------------------
// Mic blast: a microphone squeals, a cone towards Luigi glows, then sound waves fan out along it
// ---------------------------------------------------------------------------------------------

export class MicBlast implements GroundAttack {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly warnG: Phaser.GameObjects.Graphics;
  private readonly mic: Phaser.GameObjects.Image;
  private readonly half: number;
  private readonly waves: number;
  private aim = 0;
  private from: Point;
  private fired = 0;
  private hit = false;

  /** `mouth`: where the waves come from; `micAt`: where the microphone is held (both follow the boss). */
  constructor(
    private readonly host: AttackHost,
    private readonly start: number,
    private readonly mouth: () => Point,
    private readonly micAt: () => Point,
  ) {
    const { scene, phase } = host;
    this.half = MIC_BLAST.halfAngle[phase] ?? MIC_BLAST.halfAngle[0];
    this.waves = MIC_BLAST.waves[phase] ?? MIC_BLAST.waves[0];
    this.from = mouth();
    this.warnG = scene.add.graphics().setDepth(DEPTH.ground + 1);
    this.g = scene.add.graphics().setDepth(DEPTH.fx - 20);
    const m = micAt();
    this.mic = scene.add.image(m.x, m.y, 'microphone').setAngle(-25).setScale(0);
    scene.tweens.add({ targets: this.mic, scale: 1.3, duration: 200, ease: 'Back.easeOut' });
    // Shouting the whole time, until the last wave has gone
    host.shout(MIC_BLAST.warnMs + (this.waves - 1) * MIC_BLAST.waveGapMs + (MIC_BLAST.range / MIC_BLAST.speed) * 1000);
    sfx.micSqueal();
  }

  update(time: number): boolean {
    const t = time - this.start;
    const { warnMs, waveGapMs, speed, range, thickness } = MIC_BLAST;
    const m = this.micAt();
    this.mic.setPosition(m.x + Math.sin(t / 25) * (t < warnMs ? 1.5 : 0), m.y).setDepth(m.y + 3);

    if (t < warnMs) {
      // Aim at Luigi until the last moment, then lock: step sideways to dodge
      this.from = this.mouth();
      const feet = feetOf(this.host.target);
      this.aim = Phaser.Math.Angle.Between(this.from.x, this.from.y, feet.x, feet.y);
      const pulse = 0.18 + 0.2 * Math.abs(Math.sin(t / (80 - (t / warnMs) * 40)));
      const w = this.warnG.clear().fillStyle(0xff2244, pulse);
      w.slice(this.from.x, this.from.y, range, this.aim - this.half, this.aim + this.half, false).fillPath();
      w.lineStyle(warnLine(3), 0xff2244, pulse + 0.3);
      for (const side of [-1, 1]) {
        const a = this.aim + side * this.half;
        w.lineBetween(this.from.x, this.from.y, this.from.x + Math.cos(a) * range, this.from.y + Math.sin(a) * range);
      }
      return false;
    }
    this.warnG.clear();

    const sinceFirst = t - warnMs;
    const due = Math.min(this.waves, Math.floor(sinceFirst / waveGapMs) + 1);
    while (this.fired < due) {
      this.fired++;
      sfx.micWave();
      this.host.scene.cameras.main.shake(60, 0.003);
    }

    // Draw every wave in flight; check Luigi against each
    const g = this.g.clear();
    const feet = feetOf(this.host.target);
    const d = Phaser.Math.Distance.Between(this.from.x, this.from.y, feet.x, feet.y);
    const off = Math.abs(Phaser.Math.Angle.Wrap(Phaser.Math.Angle.Between(this.from.x, this.from.y, feet.x, feet.y) - this.aim));
    let alive = false;
    for (let i = 0; i < this.fired; i++) {
      const r = 30 + ((sinceFirst - i * waveGapMs) / 1000) * speed;
      if (r > range) continue;
      alive = true;
      const fade = 1 - (r / range) ** 2;
      // A thick glowing wave and a thinner echo just behind it
      for (const [w, color, a, back] of [[18, 0xff9f1c, 0.55, 0], [8, 0xffffff, 1, 0], [6, 0xffd166, 0.7, 14]] as const) {
        g.lineStyle(w, color, a * fade).beginPath();
        g.arc(this.from.x, this.from.y, Math.max(4, r - back), this.aim - this.half, this.aim + this.half, false).strokePath();
      }
      if (!this.hit && off < this.half && Math.abs(d - r) < thickness) {
        this.hit = true;
        this.host.impact(feet.x, feet.y, 20, true);
      }
    }
    return !alive && this.fired >= this.waves;
  }

  destroy(): void {
    this.g.destroy();
    this.warnG.destroy();
    const mic = this.mic;
    this.host.scene.tweens.add({ targets: mic, scale: 0, duration: 150, onComplete: () => mic.destroy() });
  }
}

// ---------------------------------------------------------------------------------------------
// Radioactive clouds (Mister Rancid): glowing green zones of fallout; standing in one hurts
// ---------------------------------------------------------------------------------------------

interface Fallout {
  x: number;
  y: number;
  /** When it starts to show. */
  at: number;
}

export class FalloutClouds implements GroundAttack {
  private readonly clouds: Fallout[];
  private readonly g: Phaser.GameObjects.Graphics;
  private nextHurt = 0;
  private puffed = 0;

  constructor(
    private readonly host: AttackHost,
    private readonly start: number,
  ) {
    const feet = feetOf(host.target);
    const count = FALLOUT_CLOUD.count[host.phase] ?? FALLOUT_CLOUD.count[0];
    // The first right where Luigi stands, the others around him
    this.clouds = Array.from({ length: count }, (_, i) => {
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = i === 0 ? 0 : Phaser.Math.Between(FALLOUT_CLOUD.radius * 1.5, FALLOUT_CLOUD.spreadPx);
      return {
        x: Phaser.Math.Clamp(feet.x + Math.cos(a) * d, 40, GAME_WIDTH - 40),
        y: Phaser.Math.Clamp(feet.y + Math.sin(a) * d * 0.6, STREET_TOP + 30, GAME_HEIGHT - 16),
        at: start + i * 120,
      };
    });
    this.g = host.scene.add.graphics().setDepth(DEPTH.ground + 2);
    host.shout(FALLOUT_CLOUD.warnMs);
  }

  update(time: number): boolean {
    const { warnMs, lingerMs, radius: R, hurtEveryMs } = FALLOUT_CLOUD;
    const t = time - this.start;
    if (t >= warnMs + lingerMs + 300) return true;
    const g = this.g.clear();
    const feet = feetOf(this.host.target);
    for (const c of this.clouds) {
      const ct = time - c.at;
      if (ct < 0) continue;
      if (ct < warnMs) {
        // Warning: a faint green ring that fills in
        const k = ct / warnMs;
        g.fillStyle(0xb6ff3b, 0.08 + 0.15 * k).fillEllipse(c.x, c.y, R * 2 * k, R * 0.9 * k);
        g.lineStyle(warnLine(2), 0xb6ff3b, 0.5 + 0.3 * k).strokeEllipse(c.x, c.y, R * 2, R * 0.9);
        continue;
      }
      const life = ct - warnMs;
      if (life > lingerMs) continue;
      const fade = life > lingerMs - 400 ? (lingerMs - life) / 400 : 1;
      // The fallout: glowing green puffs that pulse, sparks and wavy heat rising
      const glow = 0.75 + 0.25 * Math.sin(time / 90);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + time / 700;
        const r = R * (0.5 + 0.08 * Math.sin(time / 180 + i));
        g.fillStyle(i % 2 ? 0xb6ff3b : 0x5fd12e, 0.3 * fade * glow).fillEllipse(c.x + Math.cos(a) * R * 0.45, c.y - 6 + Math.sin(a) * R * 0.18, r * 2, r);
      }
      g.fillStyle(0xeaff9a, 0.8 * fade);
      for (let i = 0; i < 4; i++) {
        const a = time / 300 + i * 1.7;
        g.fillRect(c.x + Math.cos(a) * R * 0.7, c.y - 8 + Math.sin(a * 1.3) * R * 0.25, 2, 2);
      }
      g.lineStyle(2, 0x5fd12e, 0.6 * fade);
      for (let w = -1; w <= 1; w++) {
        const wx = c.x + w * 16;
        const rise = (time / 12 + w * 20) % 30;
        g.beginPath();
        for (let k = 0; k <= 6; k++) {
          const py = c.y - 10 - rise - k * 3;
          const px = wx + Math.sin(py / 4) * 3;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
      if (this.puffed < this.clouds.length && life < 50) {
        this.puffed++;
        sfx.geiger();
      }
      const inside = ((feet.x - c.x) / R) ** 2 + ((feet.y - c.y) / (R * 0.45)) ** 2 <= 1;
      if (inside && time >= this.nextHurt) {
        this.nextHurt = time + hurtEveryMs;
        this.host.impact(feet.x, feet.y, 12, true);
      }
    }
    return false;
  }

  destroy(): void {
    this.g.destroy();
  }
}

// ---------------------------------------------------------------------------------------------
// Gold coins (Mister Rancid): giant coins roll across the square along lanes; sidestep them
// ---------------------------------------------------------------------------------------------

interface CoinLane {
  y: number;
  dir: number;
  /** When its coin sets off (after the warning). */
  go: number;
  coin: Phaser.GameObjects.Image;
  hit: boolean;
  rolled: boolean;
}

export class GoldCoins implements GroundAttack {
  private readonly lanes: CoinLane[];
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(
    private readonly host: AttackHost,
    start: number,
  ) {
    const { scene } = host;
    const feet = feetOf(host.target);
    const count = GOLD_COIN.lanes[host.phase] ?? GOLD_COIN.lanes[0];
    const top = STREET_TOP + 30;
    const bottom = GAME_HEIGHT - 20;
    const ys = [feet.y];
    for (let i = 1; i < count; i++) {
      const off = Math.ceil(i / 2) * GOLD_COIN.laneGap * (i % 2 ? -1 : 1);
      ys.push(Phaser.Math.Clamp(feet.y + off, top, bottom));
    }
    this.lanes = ys.map((y, i) => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      return {
        y: Phaser.Math.Clamp(y, top, bottom),
        dir,
        go: start + GOLD_COIN.warnMs + i * GOLD_COIN.staggerMs,
        coin: scene.add.image(dir > 0 ? -40 : GAME_WIDTH + 40, y - 14, 'gold-coin').setScale(1.4).setVisible(false),
        hit: false,
        rolled: false,
      };
    });
    this.g = scene.add.graphics().setDepth(DEPTH.ground + 1);
    host.shout(GOLD_COIN.warnMs);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const g = this.g.clear();
    const feet = feetOf(this.host.target);
    const R = GOLD_COIN.radius;
    let done = true;
    for (const l of this.lanes) {
      if (time < l.go) {
        // The lane flashes yellow, an arrow at the side it comes from
        done = false;
        const pulse = 0.12 + 0.18 * Math.abs(Math.sin(time / 80));
        g.fillStyle(0xffd166, pulse).fillRect(0, l.y - R, GAME_WIDTH, R * 2);
        g.lineStyle(warnLine(2), 0xffd166, 0.7).strokeRect(0, l.y - R, GAME_WIDTH, R * 2);
        const ax = l.dir > 0 ? 18 : GAME_WIDTH - 18;
        g.fillStyle(0xffd166, 0.9).fillTriangle(ax - 8 * l.dir, l.y - 8, ax - 8 * l.dir, l.y + 8, ax + 8 * l.dir, l.y);
        continue;
      }
      const x = (l.dir > 0 ? -40 : GAME_WIDTH + 40) + l.dir * ((time - l.go) / 1000) * GOLD_COIN.speed;
      if ((l.dir > 0 && x > GAME_WIDTH + 40) || (l.dir < 0 && x < -40)) {
        l.coin.setVisible(false);
        continue;
      }
      done = false;
      if (!l.rolled) {
        l.rolled = true;
        sfx.coinRoll();
      }
      l.coin.setVisible(true).setPosition(x, l.y - 14).setAngle(l.coin.angle + l.dir * 14).setDepth(l.y);
      if (Math.random() < 0.3) {
        const bit = this.host.scene.add.image(x - l.dir * 20, l.y, Math.random() < 0.5 ? 'fx-dust' : 'fx-spark').setDepth(DEPTH.fx - 10).setScale(2);
        this.host.scene.tweens.add({ targets: bit, y: l.y - 10, alpha: 0, duration: 300, onComplete: () => bit.destroy() });
      }
      if (!l.hit && Math.abs(feet.y - l.y) < R && Math.abs(feet.x - x) < R + 8) {
        l.hit = true;
        this.host.impact(feet.x, feet.y, 30);
      }
    }
    return done;
  }

  destroy(): void {
    this.g.destroy();
    for (const l of this.lanes) l.coin.destroy();
  }
}

// ---------------------------------------------------------------------------------------------
// Grey flood (Der Maler): grey paint pours in from both sides and closes in on Luigi
// ---------------------------------------------------------------------------------------------

export class GreyFlood implements GroundAttack {
  private readonly g: Phaser.GameObjects.Graphics;
  /** Final inner edges of the paint (screen x): the safe strip is between them. */
  private readonly left: number;
  private readonly right: number;
  private nextHurt = 0;
  private poured = false;

  constructor(
    private readonly host: AttackHost,
    private readonly start: number,
  ) {
    const gap = GREY_FLOOD.gap[host.phase] ?? GREY_FLOOD.gap[0];
    const centre = Phaser.Math.Clamp(host.target.x, gap / 2 + 30, GAME_WIDTH - gap / 2 - 30);
    this.left = centre - gap / 2;
    this.right = centre + gap / 2;
    this.g = host.scene.add.graphics().setDepth(DEPTH.ground + 2);
    host.shout(GREY_FLOOD.warnMs);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const { warnMs, closeMs, holdMs, recedeMs, hurtEveryMs } = GREY_FLOOD;
    const t = time - this.start;
    if (t >= warnMs + closeMs + holdMs + recedeMs) return true;
    const g = this.g.clear();
    if (t < warnMs) {
      // The edges glow grey, the safe strip is outlined: get in there
      const pulse = 0.15 + 0.15 * Math.abs(Math.sin(t / 90));
      g.fillStyle(0x8a8a8a, pulse).fillRect(0, STREET_TOP, this.left, GAME_HEIGHT - STREET_TOP);
      g.fillRect(this.right, STREET_TOP, GAME_WIDTH - this.right, GAME_HEIGHT - STREET_TOP);
      g.lineStyle(warnLine(3), 0xffffff, 0.7);
      for (const x of [this.left, this.right]) g.lineBetween(x, STREET_TOP, x, GAME_HEIGHT);
      // Arrows pointing inward along the edges
      g.fillStyle(0xffffff, 0.7);
      for (let y = STREET_TOP + 50; y < GAME_HEIGHT; y += 110) {
        g.fillTriangle(14, y - 10, 14, y + 10, 32, y);
        g.fillTriangle(GAME_WIDTH - 14, y - 10, GAME_WIDTH - 14, y + 10, GAME_WIDTH - 32, y);
      }
      return false;
    }
    if (!this.poured) {
      this.poured = true;
      sfx.paintPour();
    }
    // How far in the paint has come: 0 at the edges … 1 at the safe strip
    const k = t < warnMs + closeMs ? Phaser.Math.Easing.Sine.InOut((t - warnMs) / closeMs) : t < warnMs + closeMs + holdMs ? 1 : 1 - (t - warnMs - closeMs - holdMs) / recedeMs;
    const l = this.left * k;
    const r = GAME_WIDTH - (GAME_WIDTH - this.right) * k;
    this.paint(g, 0, l, 1, time);
    this.paint(g, r, GAME_WIDTH, -1, time);
    // Standing in the paint hurts
    const feet = feetOf(this.host.target);
    if ((feet.x < l || feet.x > r) && feet.y > STREET_TOP && time >= this.nextHurt && k > 0.2) {
      this.nextHurt = time + hurtEveryMs;
      this.host.impact(feet.x, feet.y, 12, true);
    }
    return false;
  }

  /** A sheet of grey paint between x0 and x1, its inner front wavy, a few drops on top. */
  private paint(g: Phaser.GameObjects.Graphics, x0: number, x1: number, dir: number, time: number): void {
    if (x1 - x0 < 1) return;
    g.fillStyle(0x7a7a78, 0.85).fillRect(x0, STREET_TOP, x1 - x0, GAME_HEIGHT - STREET_TOP);
    const front = dir > 0 ? x1 : x0;
    g.fillStyle(0x9d9d9b, 0.95);
    for (let y = STREET_TOP; y < GAME_HEIGHT; y += 18) {
      const bulge = 8 + Math.sin(y / 23 + time / 160) * 6;
      g.fillEllipse(front, y + 9, bulge * 2, 20);
    }
    g.fillStyle(0xc4c4c2, 0.6);
    for (let y = STREET_TOP + 20; y < GAME_HEIGHT; y += 70) g.fillEllipse(front - dir * 30, y + Math.sin(time / 300 + y) * 8, 26, 8); // shine
  }

  destroy(): void {
    this.g.destroy();
  }
}

// ---------------------------------------------------------------------------------------------
// Paint buckets (Der Maler): giant buckets of grey paint fall on the square
// ---------------------------------------------------------------------------------------------

interface Bucket {
  x: number;
  y: number;
  at: number;
  img: Phaser.GameObjects.Image;
  landed: boolean;
}

export class PaintBuckets implements GroundAttack {
  private readonly buckets: Bucket[];
  private readonly shadows: Phaser.GameObjects.Graphics;

  constructor(
    private readonly host: AttackHost,
    start: number,
  ) {
    const { scene } = host;
    this.shadows = scene.add.graphics().setDepth(DEPTH.ground + 1);
    const feet = feetOf(host.target);
    const count = PAINT_BUCKET.count[host.phase] ?? PAINT_BUCKET.count[0];
    this.buckets = Array.from({ length: count }, (_, i) => {
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = i === 0 ? 0 : Phaser.Math.Between(PAINT_BUCKET.radius * 1.8, PAINT_BUCKET.spreadPx);
      return {
        x: Phaser.Math.Clamp(feet.x + Math.cos(a) * d, 30, GAME_WIDTH - 30),
        y: Phaser.Math.Clamp(feet.y + Math.sin(a) * d * 0.6, STREET_TOP + 30, GAME_HEIGHT - 12),
        at: start + i * PAINT_BUCKET.staggerMs,
        img: scene.add.image(0, -60, 'paint-bucket').setVisible(false).setDepth(DEPTH.fx - 1),
        landed: false,
      };
    });
    host.shout(700);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const g = this.shadows.clear();
    const R = PAINT_BUCKET.radius;
    let done = true;
    for (const b of this.buckets) {
      if (b.landed) continue;
      done = false;
      const t = time - b.at;
      if (t < 0) continue;
      const k = Math.min(1, t / PAINT_BUCKET.warnMs);
      const size = 0.35 + 0.65 * k;
      g.fillStyle(0x000000, 0.12 + 0.3 * k).fillEllipse(b.x, b.y, R * 2 * size, R * 0.8 * size);
      g.lineStyle(warnLine(2), 0xe63946, 0.5 + 0.3 * k).strokeEllipse(b.x, b.y, R * 2, R * 0.8);
      const fallStart = PAINT_BUCKET.warnMs - PAINT_BUCKET.fallMs;
      if (t >= fallStart) {
        const u = Math.min(1, (t - fallStart) / PAINT_BUCKET.fallMs);
        b.img.setVisible(true).setPosition(b.x, Phaser.Math.Linear(-60, b.y - 14, u * u)).setAngle(u * 200);
      }
      if (t >= PAINT_BUCKET.warnMs) {
        b.landed = true;
        b.img.destroy();
        this.stain(b.x, b.y);
        sfx.paintSplash();
        this.host.impact(b.x, b.y, R);
      }
    }
    return done;
  }

  /** A grey splash stays on the ground a while (harmless), then fades. */
  private stain(x: number, y: number): void {
    const { scene } = this.host;
    const R = PAINT_BUCKET.radius;
    const g = scene.add.graphics().setDepth(DEPTH.ground);
    g.fillStyle(0x7a7a78, 0.9).fillEllipse(x, y, R * 2.2, R * 0.9);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random();
      g.fillEllipse(x + Math.cos(a) * R * 1.2, y + Math.sin(a) * R * 0.5, 12, 6);
    }
    g.fillStyle(0xb0b0ae, 0.7).fillEllipse(x - R * 0.3, y - R * 0.12, R * 0.8, R * 0.25);
    scene.tweens.add({ targets: g, alpha: 0, delay: PAINT_BUCKET.stainMs, duration: 600, onComplete: () => g.destroy() });
  }

  destroy(): void {
    this.shadows.destroy();
    for (const b of this.buckets) b.img.destroy();
  }
}

// ---------------------------------------------------------------------------------------------
// Fake-news banners (the Headline Slime): long red banners sweep across the square in lanes
// ---------------------------------------------------------------------------------------------

interface BannerLane {
  y: number;
  dir: number;
  go: number;
  banner: Phaser.GameObjects.Container;
  hit: boolean;
}

export class FakeNewsBanners implements GroundAttack {
  private readonly lanes: BannerLane[];
  private readonly g: Phaser.GameObjects.Graphics;
  private static readonly LENGTH = 260;

  /** `label`: the words on the banners (FAKE NEWS!, in the player's language). */
  constructor(
    private readonly host: AttackHost,
    start: number,
    label: string,
  ) {
    const { scene } = host;
    const feet = feetOf(host.target);
    const count = FAKE_BANNER.lanes[host.phase] ?? FAKE_BANNER.lanes[0];
    const top = STREET_TOP + 30;
    const bottom = GAME_HEIGHT - 24;
    const H = FAKE_BANNER.height;
    const L = FakeNewsBanners.LENGTH;
    this.lanes = Array.from({ length: count }, (_, i) => {
      const off = Math.ceil(i / 2) * FAKE_BANNER.laneGap * (i % 2 ? -1 : 1);
      const y = Phaser.Math.Clamp(feet.y + off, top, bottom);
      const dir = Math.random() < 0.5 ? 1 : -1;
      // The banner: a red band with a white border and the words, a "ticker" stripe below
      const band = scene.add.rectangle(0, 0, L, H, 0xd62839).setStrokeStyle(3, 0xffffff);
      const ticker = scene.add.rectangle(0, H / 2 - 4, L - 6, 5, 0x1b1b1f);
      const words = addText(scene, 0, -2, label, 16, '#ffffff').setOrigin(0.5);
      const banner = scene.add.container(dir > 0 ? -L : GAME_WIDTH + L, y - H / 2, [band, ticker, words]).setVisible(false);
      return { y, dir, go: start + FAKE_BANNER.warnMs + i * FAKE_BANNER.staggerMs, banner, hit: false };
    });
    this.g = scene.add.graphics().setDepth(DEPTH.ground + 1);
    host.shout(FAKE_BANNER.warnMs);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const g = this.g.clear();
    const feet = feetOf(this.host.target);
    const H = FAKE_BANNER.height;
    const L = FakeNewsBanners.LENGTH;
    let done = true;
    for (const l of this.lanes) {
      if (time < l.go) {
        // The lane flashes red, an arrow at the side the banner comes from
        done = false;
        const pulse = 0.12 + 0.18 * Math.abs(Math.sin(time / 80));
        g.fillStyle(0xff4d6d, pulse).fillRect(0, l.y - H, GAME_WIDTH, H);
        g.lineStyle(warnLine(2), 0xff4d6d, 0.75).strokeRect(0, l.y - H, GAME_WIDTH, H);
        const ax = l.dir > 0 ? 18 : GAME_WIDTH - 18;
        const ay = l.y - H / 2;
        g.fillStyle(0xff4d6d, 0.9).fillTriangle(ax - 8 * l.dir, ay - 8, ax - 8 * l.dir, ay + 8, ax + 8 * l.dir, ay);
        continue;
      }
      const x = (l.dir > 0 ? -L / 2 : GAME_WIDTH + L / 2) + l.dir * ((time - l.go) / 1000) * FAKE_BANNER.speed;
      if ((l.dir > 0 && x > GAME_WIDTH + L / 2) || (l.dir < 0 && x < -L / 2)) {
        l.banner.setVisible(false);
        continue;
      }
      done = false;
      if (!l.banner.visible) sfx.fireWhoosh();
      l.banner.setVisible(true).setPosition(x, l.y - H / 2 + Math.sin(time / 90) * 2).setDepth(DEPTH.fx - 10); // over the props: it flies low across everything
      if (!l.hit && feet.y > l.y - H && feet.y < l.y + 4 && Math.abs(feet.x - x) < L / 2) {
        l.hit = true;
        this.host.impact(feet.x, feet.y, 30, true);
      }
    }
    return done;
  }

  destroy(): void {
    this.g.destroy();
    for (const l of this.lanes) l.banner.destroy();
  }
}

// ---------------------------------------------------------------------------------------------
// Static burst (the Headline Slime): a ring of static where Luigi stands; caught inside when it
// bursts, his aim is scrambled for a while (no damage)
// ---------------------------------------------------------------------------------------------

export class StaticBurst implements GroundAttack {
  private readonly at: Point;
  private readonly g: Phaser.GameObjects.Graphics;
  private burst = false;

  constructor(
    private readonly host: AttackHost,
    private readonly start: number,
  ) {
    this.at = feetOf(host.target);
    this.g = host.scene.add.graphics().setDepth(DEPTH.ground + 1);
    host.shout(STATIC_BURST.warnMs);
    sfx.slamWarn();
  }

  update(time: number): boolean {
    const g = this.g.clear();
    const t = time - this.start;
    const R = STATIC_BURST.radius;
    if (t < STATIC_BURST.warnMs) {
      // A flickering ring of static fills in as it charges
      const k = t / STATIC_BURST.warnMs;
      g.fillStyle(0x9ad0ff, 0.1 + 0.1 * k).fillEllipse(this.at.x, this.at.y, R * 2, R * 0.9);
      g.lineStyle(warnLine(3), 0x9ad0ff, 0.5 + 0.4 * Math.abs(Math.sin(time / 60))).strokeEllipse(this.at.x, this.at.y, R * 2, R * 0.9);
      for (let i = 0; i < 60 * k; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random());
        g.fillStyle(Math.random() < 0.5 ? 0xffffff : 0x6f7f9a, 0.7).fillRect(this.at.x + Math.cos(a) * R * d, this.at.y + Math.sin(a) * R * 0.45 * d, 3, 2);
      }
      return false;
    }
    if (!this.burst) {
      this.burst = true;
      sfx.fizzle();
      this.host.scene.cameras.main.flash(120, 180, 210, 255);
      const feet = feetOf(this.host.target);
      if (((feet.x - this.at.x) / R) ** 2 + ((feet.y - this.at.y) / (R * 0.45)) ** 2 <= 1) this.host.scramble(STATIC_BURST.scrambleMs);
    }
    // The static fades out
    const fade = 1 - (t - STATIC_BURST.warnMs) / 400;
    if (fade <= 0) return true;
    for (let i = 0; i < 80; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random());
      g.fillStyle(Math.random() < 0.5 ? 0xffffff : 0x9ad0ff, fade).fillRect(this.at.x + Math.cos(a) * R * d, this.at.y + Math.sin(a) * R * 0.45 * d, 4, 2);
    }
    return false;
  }

  destroy(): void {
    this.g.destroy();
  }
}
