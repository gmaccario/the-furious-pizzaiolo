import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, HIDEOUT } from '../config';
import { popText, spray } from '../fx';
import { t } from '../i18n';
import type { HideoutDef } from '../levels';
import type { Prop } from './City';
import { STREET_TOP } from './City';
import type { GameContext } from './GameContext';

/** Luigi's feet are this far below his sprite's centre. */
const FEET = 18;
/** The urinal's solid footprint (screen px). */
const SOLID = { w: 40, h: 14 };
/** The way in: this far to the side of the urinal's centre, just above its base. */
const DOOR = { dx: 30, dy: -6 };

interface Hideout {
  def: HideoutDef;
  prop: Prop;
  door: { x: number; y: number };
  /** Can't be used again before this time (just used). */
  busyUntil: number;
}

/**
 * Places to hide (Amsterdam's krul urinals, Paris's sanisettes, the datacenter's Incognito pods): walk into the way in and Luigi disappears inside for
 * HIDEOUT.hideMs at most. Nobody can see or hurt him; the racists lose him and search the square.
 * He comes out by himself, or earlier by throwing. Then that urinal is busy for a while.
 */
export class Hideouts {
  private readonly spots: Hideout[] = [];
  private inside?: { spot: Hideout; since: number; wasFiring: boolean; nextSearch: number };
  private readonly timer: Phaser.GameObjects.Graphics;

  /** Texture of the hideouts (and `<key>-busy` when Luigi is inside): the urinal, the sanisette… */
  private readonly look: string;

  constructor(private readonly game: GameContext) {
    this.look = game.level.hideoutLook ?? 'urinal';
    for (const def of game.level.hideouts ?? []) {
      const side = def.doorLeft ? -1 : 1;
      const prop = game.city.addProp(this.look, def.x, def.y, { shadowW: 44, solids: [SOLID], flip: def.doorLeft });
      this.spots.push({ def, prop, door: { x: def.x + side * DOOR.dx, y: def.y + DOOR.dy }, busyUntil: 0 });
    }
    this.timer = game.scene.add.graphics().setDepth(DEPTH.hud - 3);
  }

  /** Screen rects of the hideouts and the way in beside each (vehicles don't park there, racks don't fall there). */
  bounds(): Phaser.Geom.Rectangle[] {
    return this.spots.map((s) => {
      const r = s.prop.grey.getBounds();
      const reach = DOOR.dx + HIDEOUT.enterRange + 20; // the way in, with room to walk up to it
      const door = new Phaser.Geom.Rectangle(s.def.doorLeft ? s.def.x - reach : s.def.x, s.door.y - 40, reach, 60);
      return Phaser.Geom.Rectangle.Union(r, door);
    });
  }

  update(time: number): void {
    if (this.inside) return this.whileInside(time);
    const { player, vehicles, isOver } = this.game;
    if (isOver || vehicles.riding || this.spots.length === 0) return;
    const feet = { x: player.x, y: player.y + FEET };
    for (const spot of this.spots) {
      if (time < spot.busyUntil) continue;
      // A box by the way in: close beside it, from a bit below to a bit above its base
      const side = spot.def.doorLeft ? -1 : 1;
      const dx = (feet.x - spot.def.x) * side; // how far out on the door side
      const dy = feet.y - spot.door.y;
      if (dx > 0 && dx < DOOR.dx + HIDEOUT.enterRange && Math.abs(dy) < HIDEOUT.enterRange) {
        this.enter(spot, time);
        return;
      }
    }
  }

  private enter(spot: Hideout, time: number): void {
    const { scene, player, enemies } = this.game;
    player.hide(HIDEOUT.hideMs, this.searchSpot(spot));
    this.inside = { spot, since: time, wasFiring: player.firing, nextSearch: time + HIDEOUT.wanderMs };
    this.setLook(spot, true);
    sfx.hideIn();
    sfx.whistle();
    spray(scene, spot.door.x, spot.door.y, ['fx-dust'], { count: 5, speed: 20 });
    const say = this.game.level.hideoutSay?.enter;
    if (say) popText(scene, Phaser.Math.Clamp(spot.def.x, 100, GAME_WIDTH - 100), spot.def.y - spot.prop.grey.displayHeight - 30, t(say), '#ff4fb0', 16);
    // The racists look around: where did he go?
    for (const e of enemies.active()) popText(scene, e.x, e.y - 36, '?', '#ffd166', 20);
    // The iron screen rattles a bit while he's in
    scene.tweens.add({ targets: [spot.prop.grey, spot.prop.colour], x: spot.def.x + 1, duration: 70, yoyo: true, repeat: 3 });
  }

  private whileInside(time: number): void {
    const inside = this.inside!;
    const { player, isOver } = this.game;
    if (isOver) {
      this.timer.clear();
      return;
    }
    const elapsed = time - inside.since;
    const firing = player.firing;
    const pressed = firing && !inside.wasFiring; // a fresh press, not the throw he walked in with
    inside.wasFiring = firing;
    if (elapsed >= HIDEOUT.hideMs || (pressed && elapsed >= HIDEOUT.minMs)) return this.exit(time);

    if (time >= inside.nextSearch) {
      inside.nextSearch = time + HIDEOUT.wanderMs;
      player.searchAt(this.searchSpot(inside.spot));
    }
    // Time left: a ring above the urinal that empties
    const left = 1 - elapsed / HIDEOUT.hideMs;
    const { x, y } = inside.spot.def;
    const top = y - inside.spot.prop.grey.displayHeight - 12;
    this.timer.clear();
    this.timer.fillStyle(0x000000, 0.45).fillCircle(x, top, 10);
    this.timer.lineStyle(4, left > 0.3 ? 0x80ed99 : 0xff6b6b, 1);
    this.timer.beginPath();
    this.timer.arc(x, top, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    this.timer.strokePath();
  }

  private exit(time: number): void {
    const { spot } = this.inside!;
    const { scene, player } = this.game;
    this.inside = undefined;
    this.timer.clear();
    player.unhide(spot.door.x, spot.door.y - FEET);
    spot.busyUntil = time + HIDEOUT.busyMs;
    this.setLook(spot, false);
    for (const img of [spot.prop.grey, spot.prop.colour]) img.setTint(0x8a8a8a); // busy: darker for a while
    scene.time.delayedCall(HIDEOUT.busyMs, () => {
      for (const img of [spot.prop.grey, spot.prop.colour]) img.clearTint();
      spray(scene, spot.def.x, spot.def.y - 30, ['fx-spark'], { count: 5, speed: 25 }); // ready again
    });
    sfx.hideOut();
    const say = this.game.level.hideoutSay?.exit;
    popText(scene, spot.door.x, spot.door.y - 56, say ? t(say) : 'AAAH!', '#a8dadc', 18);
    spray(scene, spot.door.x, spot.door.y, ['fx-dust'], { count: 6, speed: 30 });
  }

  private setLook(spot: Hideout, occupied: boolean): void {
    const key = occupied ? `${this.look}-busy` : this.look;
    spot.prop.grey.setTexture(`${key}-grey`);
    spot.prop.colour.setTexture(key);
  }

  /** Somewhere for the racists to search: on the street, dry, well away from the urinal. */
  private searchSpot(spot: Hideout): { x: number; y: number } {
    const { city } = this.game;
    for (let i = 0; i < 20; i++) {
      const x = Phaser.Math.Between(60, GAME_WIDTH - 60);
      const y = Phaser.Math.Between(STREET_TOP + 30, GAME_HEIGHT - 40);
      if (!city.isWater(x, y, 20) && Phaser.Math.Distance.Between(x, y, spot.def.x, spot.def.y) > 260) return { x, y };
    }
    return { x: GAME_WIDTH - spot.def.x, y: GAME_HEIGHT - spot.def.y + STREET_TOP };
  }
}
