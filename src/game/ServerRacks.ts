import Phaser from 'phaser';
import { FALLEN_H, FALLEN_W, RACK_H } from '../art/city/datacenter';
import { sfx } from '../audio';
import { ART_SCALE, DEPTH, GAME_WIDTH, SERVER_RACKS, WAVES } from '../config';
import { popText, spray } from '../fx';
import { t } from '../i18n';
import type { Prop } from './City';
import type { Body, GameContext } from './GameContext';
import { recycle } from './pool';

/** A standing rack's solid foot, and the hit zone pizzas reach (its whole tall front). */
const FOOT = { w: 44, h: 16 };
const HIT = { w: 50, h: RACK_H * ART_SCALE - 10 };
/** The fallen rack's length and its solid strip on the floor. */
const FALLEN_LEN = FALLEN_W * ART_SCALE;
const FALLEN_SOLID_H = 20;

type RackState = 'up' | 'wobbling' | 'down' | 'hot';

interface Rack {
  x: number;
  y: number;
  state: RackState;
  prop?: Prop;
  fallen?: Prop;
  bounds?: Phaser.Geom.Rectangle;
  hit: Phaser.GameObjects.Zone;
  warn?: Phaser.GameObjects.Graphics;
  /** While hot: a red glow pulsing over it. */
  glow?: Phaser.GameObjects.Rectangle;
  /** While hot: the fuse, the beeps, the smoke. */
  timers: Phaser.Time.TimerEvent[];
}

/**
 * The datacenter's server racks (the level's `serverRacks`): standing cover, like any prop. From
 * `toppleFrom` now and then one wobbles, a red zone on the floor showing where it will land, and
 * falls over: whoever is under it (Haters and Luigi alike) is crushed; it lies there as cover for a
 * while, then is hauled back up. From `overheatFrom` one overheats now and then: it glows red,
 * smokes and beeps; a pizza on it cools it down (+points), else it bursts in a ring of sparks that
 * hurts everyone near it. Both stop when the boss comes (the fallen racks are hauled up).
 */
export class ServerRacks {
  private readonly racks: Rack[] = [];
  private toppling = false;
  private overheating = false;
  private nextTopple?: Phaser.Time.TimerEvent;
  private nextHeat?: Phaser.Time.TimerEvent;
  private toppleBanner = false;
  private heatBanner = false;

  constructor(private readonly game: GameContext) {
    const def = game.level.serverRacks;
    if (!def) return;
    const { scene, player } = game;
    const hits = scene.physics.add.staticGroup();
    for (const { x, y } of def.spots) {
      const hit = scene.add.zone(x, y - HIT.h / 2, HIT.w, HIT.h);
      hits.add(hit);
      const rack: Rack = { x, y, state: 'up', hit, timers: [] };
      hit.setData('rack', rack);
      this.racks.push(rack);
      this.standUp(rack, false);
    }
    scene.physics.add.overlap(player.pizzas, hits, (pizza, zone) => this.onPizza(pizza as Body, (zone as Phaser.GameObjects.Zone).getData('rack') as Rack));
  }

  onWaveStart(wave: number): void {
    const def = this.game.level.serverRacks;
    if (!def) return;
    if (!this.toppling && wave >= def.toppleFrom) {
      this.toppling = true;
      this.scheduleTopple(WAVES.bannerMs + 3000);
    }
    if (!this.overheating && wave >= def.overheatFrom) {
      this.overheating = true;
      this.scheduleHeat(WAVES.bannerMs + 2000);
    }
  }

  /** The boss is here: no more toppling or overheating; fallen racks go back up, hot ones cool. */
  stop(): void {
    this.toppling = false;
    this.overheating = false;
    this.nextTopple?.remove();
    this.nextHeat?.remove();
    for (const rack of this.racks) {
      if (rack.state === 'hot') this.coolDown(rack, false);
      if (rack.state === 'down') this.haulUp(rack);
    }
  }

  // ---------- Toppling ----------

  private scheduleTopple(ms: number): void {
    this.nextTopple?.remove();
    this.nextTopple = this.game.scene.time.delayedCall(ms, () => {
      if (this.game.isOver || !this.toppling) return;
      this.scheduleTopple(Phaser.Math.Between(...SERVER_RACKS.toppleEveryMs));
      this.tryTopple();
    });
  }

  /** The floor a rack at (x, y) covers when it falls `dir` (-1 left, 1 right). */
  private fallZone(rack: Rack, dir: number): Phaser.Geom.Rectangle {
    const x0 = dir > 0 ? rack.x : rack.x - FALLEN_LEN;
    return new Phaser.Geom.Rectangle(x0, rack.y - FALLEN_H * ART_SCALE + 6, FALLEN_LEN, FALLEN_H * ART_SCALE);
  }

  /** A standing rack whose fall zone is on the screen and clear of the other props. */
  private tryTopple(): void {
    const { city } = this.game;
    for (const rack of Phaser.Utils.Array.Shuffle(this.racks.filter((r) => r.state === 'up'))) {
      for (const dir of Phaser.Utils.Array.Shuffle([-1, 1])) {
        const zone = this.fallZone(rack, dir);
        if (zone.x < 10 || zone.right > GAME_WIDTH - 10) continue;
        const others = [...city.propBounds.filter((b) => b !== rack.bounds), ...this.game.vehicles.bounds(), ...this.game.hideouts.bounds()];
        if (others.some((b) => Phaser.Geom.Rectangle.Overlaps(b, zone))) continue;
        this.wobble(rack, dir, zone);
        return;
      }
    }
  }

  /** It wobbles and creaks, the floor where it will land flashes red. */
  private wobble(rack: Rack, dir: number, zone: Phaser.Geom.Rectangle): void {
    const { scene, hud } = this.game;
    rack.state = 'wobbling';
    const g = scene.add.graphics().setDepth(DEPTH.ground + 1);
    rack.warn = g;
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: SERVER_RACKS.wobbleMs,
      onUpdate: (tw) => {
        const k = tw.getValue() ?? 0;
        const flash = 0.18 + 0.3 * Math.abs(Math.sin(k * 14));
        g.clear().fillStyle(0xff2244, flash).fillRect(zone.x, zone.y, zone.width, zone.height);
        g.lineStyle(2, 0xff2244, 0.8).strokeRect(zone.x, zone.y, zone.width, zone.height);
      },
    });
    const imgs = rack.prop ? [rack.prop.grey, rack.prop.colour] : [];
    scene.tweens.add({ targets: imgs, angle: { from: -3, to: 3 }, duration: 110, yoyo: true, repeat: Math.floor(SERVER_RACKS.wobbleMs / 220) });
    sfx.creak();
    if (!this.toppleBanner) {
      this.toppleBanner = true;
      hud.banner(t('racks.banner'), 1300, '#ff8fa3');
    }
    scene.time.delayedCall(SERVER_RACKS.wobbleMs, () => this.fall(rack, dir, zone));
  }

  /** Down it goes: it crushes whoever is under it, then lies across the floor as cover. */
  private fall(rack: Rack, dir: number, zone: Phaser.Geom.Rectangle): void {
    rack.warn?.destroy();
    rack.warn = undefined;
    if (this.game.isOver || rack.state !== 'wobbling') return;
    const { scene, city, player, enemies } = this.game;
    this.removeStanding(rack);
    rack.state = 'down';
    const cx = zone.centerX;
    const fallen = city.addProp('server-rack-fallen', cx, rack.y + 4, { shadowW: FALLEN_LEN, solids: [{ w: FALLEN_LEN - 8, h: FALLEN_SOLID_H }], flip: dir < 0 });
    for (const img of [fallen.grey, fallen.colour]) {
      img.setAngle(-dir * 70).setOrigin(dir > 0 ? 0 : 1, 1).setX(rack.x);
      scene.tweens.add({ targets: img, angle: 0, duration: 260, ease: 'Quad.easeIn', onComplete: () => img.setOrigin(0.5, 1).setX(cx) });
    }
    rack.fallen = fallen;
    rack.bounds = new Phaser.Geom.Rectangle(zone.x, zone.y, zone.width, zone.height);
    city.propBounds.push(rack.bounds);

    scene.time.delayedCall(250, () => {
      scene.cameras.main.shake(200, 0.012);
      sfx.crash();
      spray(scene, cx, rack.y - 6, ['fx-spark', 'fx-dust', 'fx-cyan'], { count: 18, speed: 70, duration: 600 });
      // Crushed: every Hater whose feet are under it, and Luigi
      let crushed = 0;
      for (const e of enemies.active()) {
        if (!zone.contains(e.x, e.y + 16)) continue;
        this.game.killEnemy(e, 'traffic');
        crushed++;
      }
      if (crushed) {
        this.game.addScore(SERVER_RACKS.crushScore * crushed);
        popText(scene, cx, zone.y - 20, t('racks.crushed'), '#ffd166', 18);
        this.game.waves.checkCleared();
      }
      if (zone.contains(player.feet.x, player.feet.y)) player.hurt({ x: cx, y: zone.centerY });
    });
    scene.time.delayedCall(Phaser.Math.Between(...SERVER_RACKS.downMs), () => this.haulUp(rack));
  }

  /** Hauled back up where it stood, if nobody is standing there (else a moment later). */
  private haulUp(rack: Rack): void {
    if (rack.state !== 'down' || this.game.isOver) return;
    const { player, enemies } = this.game;
    const spot = new Phaser.Geom.Rectangle(rack.x - 34, rack.y - 40, 68, 48);
    const busy = spot.contains(player.feet.x, player.feet.y) || enemies.active().some((e) => spot.contains(e.x, e.y + 16));
    if (busy && this.toppling) {
      this.game.scene.time.delayedCall(800, () => this.haulUp(rack));
      return;
    }
    if (rack.fallen) this.game.city.removeProp(rack.fallen);
    rack.fallen = undefined;
    this.removeBounds(rack);
    this.standUp(rack, true);
  }

  private standUp(rack: Rack, animate: boolean): void {
    const { city, scene } = this.game;
    const prop = city.addProp('server-rack', rack.x, rack.y, { shadowW: 50, solids: [FOOT] });
    rack.prop = prop;
    rack.state = 'up';
    rack.bounds = prop.grey.getBounds();
    city.propBounds.push(rack.bounds);
    if (animate) {
      for (const img of [prop.grey, prop.colour]) {
        img.setScale(1, 0.1);
        scene.tweens.add({ targets: img, scaleY: 1, duration: 350, ease: 'Back.easeOut' });
      }
      spray(scene, rack.x, rack.y - 4, ['fx-dust'], { count: 6, speed: 25 });
    }
  }

  private removeStanding(rack: Rack): void {
    if (rack.prop) this.game.city.removeProp(rack.prop);
    rack.prop = undefined;
    this.removeBounds(rack);
  }

  private removeBounds(rack: Rack): void {
    const bounds = this.game.city.propBounds;
    if (rack.bounds && bounds.includes(rack.bounds)) bounds.splice(bounds.indexOf(rack.bounds), 1);
    rack.bounds = undefined;
  }

  // ---------- Overheating ----------

  private scheduleHeat(ms: number): void {
    this.nextHeat?.remove();
    this.nextHeat = this.game.scene.time.delayedCall(ms, () => {
      if (this.game.isOver || !this.overheating) return;
      this.scheduleHeat(Phaser.Math.Between(...SERVER_RACKS.overheatEveryMs));
      const rack = Phaser.Utils.Array.GetRandom(this.racks.filter((r) => r.state === 'up'));
      if (rack) this.heatUp(rack);
    });
  }

  /** It glows red, smokes and beeps faster and faster: cool it with a pizza before it bursts. */
  private heatUp(rack: Rack): void {
    const { scene, hud } = this.game;
    rack.state = 'hot';
    const imgs = rack.prop ? [rack.prop.grey, rack.prop.colour] : [];
    for (const img of imgs) img.setTint(0xff5a4a);
    const h = RACK_H * ART_SCALE;
    rack.glow = scene.add.rectangle(rack.x, rack.y - h / 2, 48, h, 0xff3a20, 0.2).setDepth(rack.y + 0.2).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: rack.glow, alpha: { from: 0.15, to: 0.55 }, duration: 260, yoyo: true, repeat: -1 });
    const { fuseMs } = SERVER_RACKS;
    const start = scene.time.now;
    let bright = false;
    const beep = () => {
      if (rack.state !== 'hot') return;
      const left = fuseMs - (scene.time.now - start);
      sfx.beep();
      bright = !bright;
      for (const img of imgs) img.setTint(bright ? 0xffb0a0 : 0xff5a4a);
      spray(scene, rack.x + Phaser.Math.Between(-14, 14), rack.y - RACK_H * ART_SCALE + 10, ['fx-steam', 'fx-dust'], { count: 2, speed: 20, angle: -Math.PI / 2, spread: 0.4, duration: 700 });
      rack.timers.push(scene.time.delayedCall(Math.max(120, left / 5), beep));
    };
    beep();
    popText(scene, rack.x, rack.y - RACK_H * ART_SCALE - 10, t('racks.hot'), '#ff6b6b', 14);
    rack.timers.push(scene.time.delayedCall(fuseMs, () => this.burst(rack)));
    if (!this.heatBanner) {
      this.heatBanner = true;
      hud.banner(t('racks.heatBanner'), 1400, '#ff9f1c');
    }
  }

  /** A pizza on a rack: it splats (racks are cover); on a hot one it cools it down. */
  private onPizza(pizza: Body, rack: Rack): void {
    if (!pizza.active || (rack.state !== 'up' && rack.state !== 'hot' && rack.state !== 'wobbling')) return;
    spray(this.game.scene, pizza.x, pizza.y, ['fx-tomato', 'fx-cheese'], { count: 4, speed: 20, duration: 300 });
    recycle(pizza);
    if (rack.state === 'hot') this.coolDown(rack, true);
  }

  private coolDown(rack: Rack, byPizza: boolean): void {
    const { scene } = this.game;
    for (const timer of rack.timers) timer.remove();
    rack.timers = [];
    for (const img of rack.prop ? [rack.prop.grey, rack.prop.colour] : []) img.clearTint();
    rack.glow?.destroy();
    rack.glow = undefined;
    rack.state = 'up';
    if (!byPizza) return;
    sfx.cooled();
    this.game.addScore(SERVER_RACKS.coolScore);
    popText(scene, rack.x, rack.y - RACK_H * ART_SCALE - 10, `${t('racks.cooled')} +${SERVER_RACKS.coolScore}`, '#a8dadc', 16);
    spray(scene, rack.x, rack.y - RACK_H, ['fx-steam', 'fx-water', 'fx-steam'], { count: 14, speed: 50, duration: 600 });
  }

  /** Too late: it bursts. Sparks in a ring; Haters near it are knocked out, Luigi is hurt. */
  private burst(rack: Rack): void {
    if (rack.state !== 'hot' || this.game.isOver) return;
    const { scene, player, enemies } = this.game;
    this.coolDown(rack, false);
    const cx = rack.x;
    const cy = rack.y - 20;
    const r = SERVER_RACKS.burstRadius;
    sfx.burst();
    scene.cameras.main.shake(250, 0.014);
    spray(scene, cx, cy, ['fx-spark', 'fx-fire', 'fx-cyan', 'fx-dust'], { count: 34, speed: r * 1.4, duration: 600 });
    const ring = scene.add.circle(cx, rack.y, 10).setStrokeStyle(4, 0xff9f1c).setDepth(DEPTH.ground + 2);
    ring.setScale(1, 0.45);
    scene.tweens.add({ targets: ring, radius: r, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    const near = (x: number, y: number) => Phaser.Math.Distance.Between(x, y / 0.45, cx, rack.y / 0.45) < r;
    let hit = false;
    for (const e of enemies.active()) {
      if (!near(e.x, e.y + 16)) continue;
      this.game.killEnemy(e, 'traffic');
      hit = true;
    }
    if (hit) this.game.waves.checkCleared();
    if (near(player.feet.x, player.feet.y)) player.hurt({ x: cx, y: cy });
  }
}
