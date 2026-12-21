import Phaser from 'phaser';
import { CROSSING_LANE } from '../art/city/piazza';
import { ART_SCALE, DEPTH, GAME_WIDTH } from '../config';
import { popText, spray } from '../fx';
import type { CrossingDef } from '../levels';
import { addText } from '../ui';
import type { Body, GameContext } from './GameContext';

/** The crossing lane in screen px (drawn on the pavement by each city: road marks, tram rails). */
export const LANE = {
  top: CROSSING_LANE.top * ART_SCALE,
  bottom: CROSSING_LANE.bottom * ART_SCALE,
};
/** Vehicles run with their wheels here, near the bottom edge of the lane. */
const WHEELS_Y = LANE.bottom - 4;
/** Characters' feet are this far below their centre. */
const FEET = 16;
const SLAMS = ['SBAM!', 'BONK!', 'CRASH!', 'PAF!'];

interface Mover {
  grey: Phaser.GameObjects.Image;
  colour: Phaser.GameObjects.Image;
  halfW: number;
}

/**
 * Traffic crossing the square along the bottom lane (the level's `crossing`): first a warning
 * (sound, the lane flashes, a sign where it comes from), then it races through and runs over
 * whoever is on the lane: racists are defeated (with points), Luigi loses a heart.
 */
export class Crossing {
  private movers: Mover[] = [];
  private dir = 1;
  private readonly flash: Phaser.GameObjects.Rectangle;
  private readonly shadows: Phaser.GameObjects.Graphics;

  constructor(private readonly game: GameContext) {
    const { scene } = game;
    this.flash = scene.add
      .rectangle(0, LANE.top, GAME_WIDTH, LANE.bottom - LANE.top, 0xe63946, 0)
      .setOrigin(0)
      .setDepth(DEPTH.ground + 1);
    this.shadows = scene.add.graphics().setDepth(DEPTH.ground);
    const def = game.level.crossing;
    if (def) this.schedule(def);
  }

  /** Vehicles don't park with their base on the lane. */
  blocksParking(baseY: number): boolean {
    return !!this.game.level.crossing && baseY > LANE.top - 4;
  }

  update(): void {
    const g = this.shadows.clear();
    if (this.movers.length === 0) return;
    const step = (this.game.scene.game.loop.delta / 1000) * this.game.level.crossing!.speed * this.dir;
    for (const m of this.movers) {
      m.grey.x += step;
      m.colour.x = m.grey.x;
      g.fillStyle(0x000000, 0.22).fillEllipse(m.grey.x, WHEELS_Y - 1, m.halfW * 2, 10);
    }
    this.runOver();
    // Gone past the far edge
    const gone = (m: Mover) => (this.dir > 0 ? m.grey.x - m.halfW > GAME_WIDTH + 20 : m.grey.x + m.halfW < -20);
    for (const m of this.movers.filter(gone)) {
      m.grey.destroy();
      m.colour.destroy();
    }
    this.movers = this.movers.filter((m) => m.grey.active);
  }

  // ---------- Internals ----------

  private schedule(def: CrossingDef): void {
    const [min, max] = def.everyMs;
    this.game.scene.time.delayedCall(Phaser.Math.Between(min, max), () => {
      if (this.game.isOver) return;
      this.dir = def.direction === 'alternate' ? -this.dir : Math.random() < 0.5 ? 1 : -1;
      this.warn(def);
      this.game.scene.time.delayedCall(def.warnMs, () => {
        if (this.game.isOver) return;
        this.launch(def);
        this.schedule(def);
      });
    });
  }

  /** The lane flashes red and a "!" sign blinks at the side it will come from. */
  private warn(def: CrossingDef): void {
    const { scene } = this.game;
    def.warn();
    const blinks = Math.max(1, Math.round(def.warnMs / 250));
    scene.tweens.add({ targets: this.flash, fillAlpha: { from: 0, to: 0.28 }, duration: 125, yoyo: true, repeat: blinks - 1 });

    const x = this.dir > 0 ? 26 : GAME_WIDTH - 26;
    const y = (LANE.top + LANE.bottom) / 2;
    const sign = scene.add.triangle(x, y, 0, 26, 15, 0, 30, 26, 0xffd166).setStrokeStyle(3, 0x1b1b1f).setDepth(DEPTH.hud - 2);
    const mark = addText(scene, x, y + 3, '!', 16, '#1b1b1f').setOrigin(0.5).setDepth(DEPTH.hud - 1);
    scene.tweens.add({ targets: [sign, mark], alpha: 0.2, duration: 125, yoyo: true, repeat: blinks - 1 });
    scene.time.delayedCall(def.warnMs, () => {
      sign.destroy();
      mark.destroy();
    });
  }

  /** The convoy lines up just outside the screen edge and starts moving (see update). */
  private launch(def: CrossingDef): void {
    const { scene, city } = this.game;
    let edge = this.dir > 0 ? 0 : GAME_WIDTH; // where the next vehicle's front goes
    for (const key of def.convoy()) {
      const w = scene.textures.get(key).getSourceImage().width;
      const x = edge - (this.dir * w) / 2;
      const make = (k: string) =>
        scene.add.image(x, WHEELS_Y, k).setOrigin(0.5, 1).setDepth(WHEELS_Y).setFlipX(this.dir < 0);
      const grey = make(`${key}-grey`);
      const colour = make(key).setDepth(WHEELS_Y + 0.1).setAlpha(city.colourAlpha);
      this.movers.push({ grey, colour, halfW: w / 2 - 4 });
      edge -= this.dir * (w + def.gap);
    }
    def.pass();
  }

  /** Everyone with their feet on the lane in front of a vehicle gets run over. */
  private runOver(): void {
    const { game } = this;
    const hit = (o: { x: number; y: number }) => {
      const feet = o.y + FEET;
      if (feet < LANE.top || feet > LANE.bottom + 6) return undefined;
      return this.movers.find((m) => Math.abs(o.x - m.grey.x) < m.halfW + 6);
    };

    let killed = false;
    for (const e of game.enemies.active()) {
      const m = hit(e);
      if (!m) continue;
      this.slam(e);
      game.killEnemy(e, 'traffic');
      killed = true;
    }
    if (killed) game.waves.checkCleared();

    const m = hit(game.player);
    // Knocked up and off the road, away from the vehicle
    if (m) game.player.hurt({ x: m.grey.x, y: LANE.bottom + 30 });
  }

  private slam(e: Body): void {
    const { scene } = this.game;
    popText(scene, e.x, e.y - 30, Phaser.Utils.Array.GetRandom(SLAMS), '#ffffff', 20);
    spray(scene, e.x, e.y, ['fx-dust', 'fx-spark'], { count: 8, speed: 60, angle: this.dir > 0 ? 0 : Math.PI, spread: 0.8 });
  }
}
