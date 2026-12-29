import Phaser from 'phaser';
import { WALL_H, WALL_VARIANTS, WALL_W } from '../art/city/berlin';
import { sfx } from '../audio';
import { ART_SCALE, DEPTH, GAME_HEIGHT, GAME_WIDTH, RISING_WALLS, WAVES } from '../config';
import { spray } from '../fx';
import { t } from '../i18n';
import { STREET_TOP, type Prop } from './City';
import type { GameContext } from './GameContext';

const SEG_W = WALL_W * ART_SCALE;
const SEG_H = WALL_H * ART_SCALE;

interface Row {
  /** Left edge and base (screen px). */
  x: number;
  y: number;
  segments: number;
  props: Prop[];
  /** Screen rect of the risen row (in city.propBounds while it stands). */
  bounds?: Phaser.Geom.Rectangle;
  warn?: Phaser.GameObjects.Graphics;
}

/**
 * Berlin's rising walls: from the level's walls wave on, now and then a row of concrete Wall
 * segments rises out of the ground and splits the square for a while, then sinks again. Cracks
 * and dust warn first. While it stands it's a solid prop like any other: Luigi, the racists,
 * pizzas and insults all stop on it (cover for you, cover for them).
 * It never rises on anyone: the row must be clear of Luigi, the racists, props and vehicles,
 * both when it's chosen and when it comes up (else it stays down). They stop when the boss comes.
 */
export class RisingWalls {
  private active = false;
  private next?: Phaser.Time.TimerEvent;
  private readonly rows: Row[] = [];
  private bannerShown = false;

  constructor(private readonly game: GameContext) {}

  /** Called when a wave starts (and when the game skips straight to the boss). */
  onWaveStart(wave: number): void {
    const def = this.game.level.risingWalls;
    if (!def || this.active || wave < def.fromWave) return;
    this.active = true;
    this.schedule(WAVES.bannerMs + 6000); // after the techno's first count-in, so the two don't arrive together
  }

  /** The boss is here: no more walls, and the ones standing sink. */
  stop(): void {
    this.active = false;
    this.next?.remove();
    // Rows still only cracks never come up: rise() sees it's stopped and clears them
    for (const row of [...this.rows]) if (row.bounds) this.sink(row);
  }

  // ---------- Internals ----------

  private schedule(ms: number): void {
    this.next?.remove();
    this.next = this.game.scene.time.delayedCall(ms, () => this.tryRise());
  }

  private tryRise(): void {
    if (this.game.isOver) return;
    this.schedule(Phaser.Math.Between(...RISING_WALLS.everyMs));
    if (this.rows.length >= RISING_WALLS.maxUp) return;
    const row = this.pickRow();
    if (!row) return;
    this.rows.push(row);
    this.warn(row);
    this.game.scene.time.delayedCall(RISING_WALLS.warnMs, () => this.rise(row));
  }

  /** A free row somewhere in the square, or undefined if none turns up. */
  private pickRow(): Row | undefined {
    for (let tries = 0; tries < 25; tries++) {
      const segments = Phaser.Math.Between(...RISING_WALLS.segments);
      const w = segments * SEG_W;
      const x = Phaser.Math.Between(20, GAME_WIDTH - 20 - w);
      const y = Phaser.Math.Between(STREET_TOP + SEG_H * 0.6, GAME_HEIGHT - 24);
      const row: Row = { x, y, segments, props: [] };
      if (this.isFree(row)) return row;
    }
    return undefined;
  }

  /** The row's footprint, grown by the clearance, touches nobody and nothing. */
  private isFree(row: Row): boolean {
    const { player, enemies, city, vehicles, crossing } = this.game;
    if (crossing.blocksParking(row.y + RISING_WALLS.clearance)) return false; // never on the track (or too close to it)
    const c = RISING_WALLS.clearance;
    const foot = new Phaser.Geom.Rectangle(row.x - c, row.y - RISING_WALLS.solidH - c, row.segments * SEG_W + c * 2, RISING_WALLS.solidH + c * 2);
    const tall = new Phaser.Geom.Rectangle(row.x - 10, row.y - SEG_H, row.segments * SEG_W + 20, SEG_H + 10);
    if (foot.contains(player.feet.x, player.feet.y)) return false;
    if (enemies.active().some((e) => foot.contains(e.x, e.y + 16))) return false;
    if ([...city.propBounds, ...vehicles.bounds()].some((r) => Phaser.Geom.Rectangle.Overlaps(r, tall))) return false;
    if (this.rows.some((o) => o !== row && Math.abs(o.y - row.y) < SEG_H * 0.7 && o.x < row.x + row.segments * SEG_W + 40 && row.x < o.x + o.segments * SEG_W + 40)) return false;
    const boss = this.game.bossFight.boss;
    if (boss && !boss.dead && Phaser.Geom.Rectangle.Overlaps(tall, boss.sprite.getBounds())) return false;
    return true;
  }

  /** Cracks spread along where it will come up, dust puffs, the ground rumbles. */
  private warn(row: Row): void {
    const { scene } = this.game;
    const g = scene.add.graphics().setDepth(DEPTH.ground + 1);
    row.warn = g;
    const w = row.segments * SEG_W;
    const steps = 8;
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: RISING_WALLS.warnMs,
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 0;
        g.clear();
        g.fillStyle(0x2b2b2f, 0.18 + 0.25 * k).fillRect(row.x, row.y - RISING_WALLS.solidH, w, RISING_WALLS.solidH);
        g.lineStyle(2, 0x1b1b1f, 0.8);
        g.beginPath();
        g.moveTo(row.x, row.y - 8);
        for (let i = 1; i <= Math.ceil(steps * k); i++) g.lineTo(row.x + (w * i) / steps, row.y - 8 + (i % 2 ? -5 : 4));
        g.strokePath();
      },
    });
    for (let i = 0; i < row.segments; i++) spray(scene, row.x + SEG_W * (i + 0.5), row.y - 6, ['fx-dust'], { count: 5, speed: 20, duration: 500 });
    sfx.wallRumble();
    if (!this.bannerShown) {
      this.bannerShown = true;
      this.game.hud.banner(t('walls.banner'), 1300, '#d9d9d9');
    }
  }

  private rise(row: Row): void {
    row.warn?.destroy();
    row.warn = undefined;
    if (!this.active || this.game.isOver || !this.isFree(row)) {
      // Someone walked onto it: it stays down this time
      if (this.rows.includes(row)) this.rows.splice(this.rows.indexOf(row), 1);
      return;
    }
    const { scene, city } = this.game;
    for (let i = 0; i < row.segments; i++) {
      const v = Phaser.Math.Between(0, WALL_VARIANTS - 1);
      const prop = city.addProp(`berlin-wall-${v}`, row.x + SEG_W * (i + 0.5), row.y, { shadowW: SEG_W, solids: [{ w: SEG_W, h: RISING_WALLS.solidH }] });
      for (const img of [prop.grey, prop.colour]) {
        img.setScale(1, 0.05);
        scene.tweens.add({ targets: img, scaleY: 1, duration: RISING_WALLS.riseMs, delay: i * 60, ease: 'Back.easeOut' });
      }
      row.props.push(prop);
      spray(scene, row.x + SEG_W * (i + 0.5), row.y - 4, ['fx-dust', 'fx-dust'], { count: 8, speed: 45, duration: 600 });
    }
    row.bounds = new Phaser.Geom.Rectangle(row.x, row.y - SEG_H, row.segments * SEG_W, SEG_H);
    city.propBounds.push(row.bounds);
    sfx.wallRise();
    scene.cameras.main.shake(140, 0.006);
    scene.time.delayedCall(Phaser.Math.Between(...RISING_WALLS.upMs), () => {
      if (this.rows.includes(row) && row.bounds) this.sink(row);
    });
  }

  private sink(row: Row): void {
    const { scene, city } = this.game;
    if (!row.bounds) return; // already sinking
    city.propBounds.splice(city.propBounds.indexOf(row.bounds), 1);
    row.bounds = undefined;
    if (!this.game.isOver) sfx.wallSink();
    for (const prop of row.props) {
      // Not solid any more as soon as it starts going down
      for (const zone of prop.zones) (zone.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      scene.tweens.add({
        targets: [prop.grey, prop.colour],
        scaleY: 0.02,
        duration: RISING_WALLS.sinkMs,
        ease: 'Quad.easeIn',
        onComplete: () => {
          if (prop.grey.active) city.removeProp(prop);
        },
      });
      spray(scene, prop.grey.x, row.y - 4, ['fx-dust'], { count: 5, speed: 25, duration: 450 });
    }
    scene.time.delayedCall(RISING_WALLS.sinkMs + 20, () => {
      if (this.rows.includes(row)) this.rows.splice(this.rows.indexOf(row), 1);
    });
  }
}
