import Phaser from 'phaser';
import { sfx } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH, MIME, MIME_WALL } from '../config';
import { popText, spray } from '../fx';
import { STREET_TOP } from './City';
import type { Body, GameContext } from './GameContext';
import { recycle } from './pool';

/** How tall the glass pane looks above its footprint (screen px). */
const PANE_H = 44;

interface Wall {
  zone: Phaser.GameObjects.Zone;
  g: Phaser.GameObjects.Graphics;
  hp: number;
  dieAt: number;
  /** Runs up and down the screen (else across). */
  vertical: boolean;
  fading: boolean;
}

/**
 * Paris's invisible walls, built by the mimes: a faint shimmering pane between a mime and Luigi.
 * They stop Luigi and his pizzas (not the racists, nor their insults: they're the mimes' friends).
 * MIME_WALL.hp pizza hits shatter one; otherwise it fades after MIME_WALL.lifeMs.
 */
export class MimeWalls {
  /** Their footprints: solid for Luigi, a target for pizzas. */
  readonly group: Phaser.Physics.Arcade.StaticGroup;
  private walls: Wall[] = [];

  constructor(private readonly game: GameContext) {
    const { scene, player } = game;
    this.group = scene.physics.add.staticGroup();
    scene.physics.add.collider(player.sprite, this.group);
    scene.physics.add.overlap(player.pizzas, this.group, (pizza, zone) => this.onPizza(pizza as Body, zone as Phaser.GameObjects.Zone));
  }

  /** Room for one more wall. */
  get canBuild(): boolean {
    return this.walls.length < MIME.maxWalls;
  }

  /** A mime at `from` presses his hands on the air: a wall appears between him and Luigi. */
  build(from: { x: number; y: number }, luigi: { x: number; y: number }): void {
    if (!this.canBuild || this.game.isOver) return;
    const dx = from.x - luigi.x;
    const dy = from.y - luigi.y;
    const dist = Math.hypot(dx, dy);
    if (dist < MIME_WALL.minFromLuigi + 20) return; // too close to squeeze a wall in
    // Closer to the mime than to Luigi, and never on top of Luigi
    const along = Math.max(MIME_WALL.minFromLuigi + MIME_WALL.thick, dist * 0.55);
    const x = Phaser.Math.Clamp(luigi.x + (dx / dist) * along, 40, GAME_WIDTH - 40);
    const y = Phaser.Math.Clamp(luigi.y + 18 + (dy / dist) * along, STREET_TOP + 20, GAME_HEIGHT - 10); // at the feet
    const vertical = Math.abs(dx) > Math.abs(dy);
    const [w, h] = vertical ? [MIME_WALL.thick, MIME_WALL.long] : [MIME_WALL.long, MIME_WALL.thick];

    const { scene } = this.game;
    const zone = scene.add.zone(x, y, w, h);
    scene.physics.add.existing(zone, true);
    this.group.add(zone);
    const g = scene.add.graphics().setDepth(y + h / 2);
    const wall: Wall = { zone, g, hp: MIME_WALL.hp, dieAt: scene.time.now + MIME_WALL.lifeMs, vertical, fading: false };
    this.walls.push(wall);
    this.draw(wall, 0);
    g.setAlpha(0);
    scene.tweens.add({ targets: g, alpha: 1, duration: 250 });
    spray(scene, x, y - PANE_H / 2, ['fx-shimmer', 'fx-shimmer'], { count: 10, speed: 30, duration: 500 });
    sfx.mimeWall();
  }

  update(time: number): void {
    for (const wall of [...this.walls]) {
      if (!wall.fading && time >= wall.dieAt) this.remove(wall, false);
      else if (!wall.fading) this.draw(wall, time);
    }
  }

  /** All gone (level over). */
  clear(): void {
    for (const wall of [...this.walls]) this.remove(wall, false);
  }

  // ---------- Internals ----------

  private onPizza(pizza: Body, zone: Phaser.GameObjects.Zone): void {
    const wall = this.walls.find((w) => w.zone === zone);
    if (!pizza.active || !wall || wall.fading) return;
    recycle(pizza);
    const { scene } = this.game;
    wall.hp--;
    spray(scene, pizza.x, pizza.y, ['fx-tomato', 'fx-shimmer', 'fx-cheese'], { count: 6, speed: 25, duration: 300 });
    if (wall.hp > 0) {
      sfx.wallBonk();
      wall.g.setAlpha(1.6);
      scene.tweens.add({ targets: wall.g, alpha: 1, duration: 150 });
      return;
    }
    sfx.wallBreak();
    popText(scene, zone.x, zone.y - PANE_H, `+${MIME_WALL.score}`, '#e6f7ff', 14);
    this.game.addScore(MIME_WALL.score);
    this.remove(wall, true);
  }

  /** Off it goes: shattered (bits of glass), or faded away at the end of its life. */
  private remove(wall: Wall, shattered: boolean): void {
    wall.fading = true;
    this.walls = this.walls.filter((w) => w !== wall);
    this.group.remove(wall.zone, true, true);
    const { scene } = this.game;
    if (shattered) {
      const { x, y } = wall.zone;
      spray(scene, x, y - PANE_H / 2, ['fx-shimmer', 'fx-shimmer', 'fx-steam'], { count: 18, speed: 60, spin: true, duration: 600 });
      wall.g.destroy();
      return;
    }
    scene.tweens.add({ targets: wall.g, alpha: 0, duration: MIME_WALL.fadeMs, onComplete: () => wall.g.destroy() });
  }

  /** A pane of glass standing on its footprint: barely there, a shimmer running along it, cracks as it takes hits. */
  private draw(wall: Wall, time: number): void {
    const { zone, vertical, hp } = wall;
    const w = vertical ? MIME_WALL.thick : MIME_WALL.long;
    const h = vertical ? MIME_WALL.long : MIME_WALL.thick;
    const left = zone.x - w / 2;
    const bottom = zone.y + h / 2;
    const top = zone.y - h / 2 - PANE_H; // the pane rises above the back edge of the footprint
    const g = wall.g.clear();
    const pulse = 0.1 + 0.06 * Math.sin(time / 180 + zone.x);
    g.fillStyle(0xe6f7ff, pulse).fillRect(left, top, w, bottom - top);
    g.lineStyle(2, 0xe6f7ff, 0.35 + pulse).strokeRect(left, top, w, bottom - top);
    // The shimmer: a bright diagonal glint sliding along the pane
    const span = vertical ? h + PANE_H : w;
    const k = ((time / 1400 + zone.y / 97) % 1) * span;
    g.lineStyle(2, 0xffffff, 0.45);
    if (vertical) g.lineBetween(left, top + k, left + w, top + k - 8);
    else g.lineBetween(left + k, top, left + k - 10, bottom);
    // Cracks once hit
    const cracks = MIME_WALL.hp - hp;
    g.lineStyle(1, 0xffffff, 0.8);
    for (let i = 0; i < cracks; i++) {
      const cx = left + w * (0.3 + 0.35 * i);
      const cy = top + (bottom - top) * (0.35 + 0.2 * i);
      g.lineBetween(cx, cy, cx + 6, cy - 7).lineBetween(cx, cy, cx - 5, cy + 6).lineBetween(cx, cy, cx + 7, cy + 4);
    }
  }
}
