import Phaser from 'phaser';
import { sfx } from '../../audio';
import { FACADE_H } from '../../art/city/piazza';
import { ART_SCALE, BOSS, DEPTH, GAME_HEIGHT, GAME_WIDTH, PIE_RAIN } from '../../config';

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
    g.lineStyle(2, 0xe63946, 0.8).strokeEllipse(x, y, r * 2, r * 0.8);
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
      g.lineStyle(1, 0xe63946, 0.5 + 0.3 * k).strokeEllipse(d.x, d.y, R * 2, R * 0.8);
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
