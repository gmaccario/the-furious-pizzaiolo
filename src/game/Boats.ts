import Phaser from 'phaser';
import type { BoatKind } from '../art/city/amsterdam';
import { sfx } from '../audio';
import { BOATS, DEPTH, GAME_WIDTH } from '../config';
import { popText, spray } from '../fx';
import { flash } from './animation';
import type { Body, GameContext } from './GameContext';
import { recycle } from './pool';

/** Boats keep below everything that stands or walks (people on the bridges stay in front). */
const BOAT_DEPTH = 0.5;
/** The bridges, drawn again just above the boats: they sail under them. */
const BRIDGE_DEPTH = 0.8;

interface Boat {
  kind: BoatKind;
  /** The grey picture, with the physics body. */
  sprite: Body;
  /** The colour picture on top of it: fades in with the city's colour. */
  colour: Phaser.GameObjects.Image;
  /** Its dark reflection on the water, under the hull. */
  reflection: Phaser.GameObjects.Ellipse;
  hp: number;
  /** Waterline (screen y): the boat's base sits on it. */
  water: number;
  sinking: boolean;
  nextShout: number;
  nextWake: number;
}

/**
 * Amsterdam's boats: rowboats (one racist), motor sloops (two, shouting insults at Luigi) and the
 * tour boat full of tourists sail along the canal, under the bridges, two lanes (one each way).
 * Pizzas hit them (they also block shots across the canal); enough hits and down it goes. A
 * racists' boat scores, its crew turns into pigeons; the tour boat gives nothing: the tourists
 * swim to the quay in their life rings.
 */
export class Boats {
  private readonly boats: Boat[] = [];
  private readonly group?: Phaser.Physics.Arcade.Group;

  constructor(private readonly game: GameContext) {
    const { level, scene, city, player } = game;
    const canal = level.canal;
    if (!level.boats || !canal) return;

    // The bridges over the boats: deck, railings and the shadow on the water to their right
    for (const b of canal.bridges) {
      const full = b.w + 12; // the level gives the width between the railings
      city.addOverlay(new Phaser.Geom.Rectangle(b.x - full / 2 - 2, canal.top - 12, full + 14, canal.bottom - canal.top + 22), BRIDGE_DEPTH);
    }
    this.group = scene.physics.add.group();
    scene.physics.add.overlap(player.pizzas, this.group, (pizza, boat) => this.onHit(pizza as Body, boat as Body));
    scene.time.delayedCall(BOATS.firstMs, () => this.launch());
  }

  update(time: number): void {
    for (const boat of [...this.boats]) {
      const { sprite } = boat;
      if (boat.sinking) continue;
      sprite.y = boat.water + Math.round(Math.sin(time / 300 + sprite.x / 40)); // bobbing
      this.sync(boat);
      const gone = sprite.body.velocity.x > 0 ? sprite.x - sprite.displayWidth / 2 > GAME_WIDTH + 10 : sprite.x + sprite.displayWidth / 2 < -10;
      if (gone) {
        this.remove(boat);
        continue;
      }
      if (time >= boat.nextWake) {
        boat.nextWake = time + 140;
        this.wake(boat);
      }
      if (boat.kind === 'medium' && time >= boat.nextShout && !this.game.isOver && !this.game.player.hidden) {
        boat.nextShout = time + Phaser.Math.Between(...BOATS.kinds.medium.shoutEveryMs);
        if (sprite.x > 40 && sprite.x < GAME_WIDTH - 40) this.game.enemies.shoutInsult(sprite);
      }
    }
  }

  // ---------- Internals ----------

  /** A new boat now and then, if there's room; then the next one. */
  private launch(): void {
    const { game } = this;
    if (game.isOver) return;
    game.scene.time.delayedCall(Phaser.Math.Between(...BOATS.everyMs), () => this.launch());
    if (this.boats.filter((b) => !b.sinking).length >= BOATS.maxAtOnce) return;

    const canal = game.level.canal!;
    const kind = pickKind();
    const rightward = Math.random() < 0.5;
    // One lane each way: rightward boats a little farther up the canal
    const water = rightward ? canal.bottom - 10 : canal.bottom - 2;
    const sameWay = this.boats.filter((b) => !b.sinking && b.sprite.body.velocity.x > 0 === rightward);
    if (sameWay.some((b) => (rightward ? b.sprite.x - b.sprite.displayWidth / 2 < 40 : b.sprite.x + b.sprite.displayWidth / 2 > GAME_WIDTH - 40))) return; // still coming in
    let speed = Phaser.Math.Between(...BOATS.kinds[kind].speed);
    for (const b of sameWay) speed = Math.min(speed, Math.abs(b.sprite.body.velocity.x)); // no overtaking

    const sprite = game.scene.physics.add.sprite(0, water, `boat-${kind}-grey`) as Body;
    this.group!.add(sprite);
    const half = sprite.displayWidth / 2;
    sprite.setOrigin(0.5, 1).setFlipX(!rightward).setDepth(BOAT_DEPTH + (rightward ? 0 : 0.1));
    sprite.setX(rightward ? -half : GAME_WIDTH + half);
    sprite.body.setSize(sprite.width - 8, Math.min(sprite.height, 30)).setOffset(4, sprite.height - Math.min(sprite.height, 30));
    sprite.body.setAllowGravity(false);
    sprite.setVelocityX(rightward ? speed : -speed);
    const colour = game.scene.add.image(0, 0, `boat-${kind}`).setOrigin(0.5, 1).setDepth(sprite.depth + 0.01);
    const reflection = game.scene.add.ellipse(0, 0, sprite.displayWidth * 0.92, 8, 0x0b1e22, 0.45).setDepth(BOAT_DEPTH - 0.05);
    const boat: Boat = { kind, sprite, colour, reflection, hp: BOATS.kinds[kind].hp, water, sinking: false, nextShout: game.scene.time.now + 1500, nextWake: 0 };
    this.boats.push(boat);
    this.sync(boat);
  }

  /** The colour picture follows the grey one (place, flip, tilt, lean); sinking crops both. */
  private sync(boat: Boat): void {
    const { sprite, colour, reflection } = boat;
    reflection.setPosition(sprite.x, boat.water + 2);
    colour.setPosition(sprite.x, sprite.y).setFlipX(sprite.flipX).setAngle(sprite.angle).setScale(sprite.scaleX, sprite.scaleY);
    colour.setAlpha(this.game.city.colourAlpha * sprite.alpha);
  }

  /**
   * The wake: two lines of foam spreading out behind the stern in a V, fading, and a ripple
   * pushed ahead of the bow.
   */
  private wake(boat: Boat): void {
    const { scene } = this.game;
    const { sprite, water } = boat;
    const dir = Math.sign(sprite.body.velocity.x) || 1;
    const stern = sprite.x - dir * (sprite.displayWidth / 2 - 4);
    const canal = this.game.level.canal!;
    for (const side of [-1, 1]) {
      const line = scene.add.rectangle(stern, water + (side < 0 ? -1 : 2), 8, 2, 0xdff3f5, 0.7).setDepth(BOAT_DEPTH - 0.04);
      const ty = Phaser.Math.Clamp(water + side * 9, canal.top + 8, canal.bottom - 1);
      scene.tweens.add({ targets: line, x: stern - dir * 34, y: ty, scaleX: 1.8, alpha: 0, duration: 900, ease: 'Sine.easeOut', onComplete: () => line.destroy() });
    }
    const bow = sprite.x + dir * (sprite.displayWidth / 2 - 2);
    const ripple = scene.add.rectangle(bow, water + 1, 6, 2, 0xdff3f5, 0.6).setDepth(BOAT_DEPTH - 0.04);
    scene.tweens.add({ targets: ripple, x: bow + dir * 6, scaleX: 0.3, alpha: 0, duration: 400, onComplete: () => ripple.destroy() });
  }

  private onHit(pizza: Body, sprite: Body): void {
    const boat = this.boats.find((b) => b.sprite === sprite);
    if (!pizza.active || !boat || boat.sinking) return;
    const { scene } = this.game;
    recycle(pizza);
    spray(scene, pizza.x, pizza.y, ['fx-tomato', 'fx-cheese'], { count: 6, speed: 35 });
    flash(scene, sprite, 0xffffff, 80);
    flash(scene, boat.colour, 0xffffff, 80);
    sfx.boatHit();
    boat.hp--;
    if (boat.hp <= 0) this.sink(boat);
  }

  private sink(boat: Boat): void {
    const { game } = this;
    const { scene } = game;
    const { sprite, kind, water } = boat;
    boat.sinking = true;
    sprite.body.enable = false;
    sprite.setVelocityX(0);
    sfx.sink();
    popText(scene, sprite.x, water - sprite.displayHeight - 10, 'GLUG GLUG!', '#a8dadc', 18);

    const score = BOATS.kinds[kind].score;
    if (score > 0) {
      // A racists' boat: points (with the combo), Nonna's meter, the crew flies off as pigeons
      game.combo.add();
      const points = score * game.combo.multiplier;
      game.addScore(points);
      game.nonna.addCharge();
      popText(scene, sprite.x, water - sprite.displayHeight - 30, `+${points}`, '#ff9f1c', 20);
      const crew = kind === 'small' ? 1 : 2;
      for (let i = 0; i < crew; i++) pigeon(scene, sprite.x + (i - (crew - 1) / 2) * 24, water - 24);
    } else {
      this.swimAway(sprite.x, sprite.displayWidth, water);
    }

    scene.tweens.add({ targets: boat.reflection, scaleX: 0.3, alpha: 0, duration: BOATS.sinkMs });
    // Down it goes: tilting, sinking below the waterline (the part under the water is cut off)
    const height = sprite.height;
    const tilt = (sprite.flipX ? -1 : 1) * Phaser.Math.Between(8, 14);
    scene.tweens.addCounter({
      from: 0,
      to: height,
      duration: BOATS.sinkMs,
      ease: 'Quad.easeIn',
      onUpdate: (tw) => {
        const d = tw.getValue() ?? 0;
        sprite.setY(water + d).setAngle(tilt * (d / height));
        sprite.setCrop(0, 0, sprite.width, Math.max(0, height - d));
        boat.colour.setCrop(0, 0, sprite.width, Math.max(0, height - d));
        this.sync(boat);
        if (Math.random() < 0.4) spray(scene, sprite.x + Phaser.Math.Between(-sprite.displayWidth / 3, sprite.displayWidth / 3), water - 2, ['fx-water'], { count: 2, speed: 25, angle: -Math.PI / 2, spread: 0.8, duration: 350 });
      },
      onComplete: () => this.remove(boat),
    });
  }

  /** The tour boat's tourists bob up in their life rings and swim off to the nearest quay. */
  private swimAway(x: number, width: number, water: number): void {
    const { scene, level } = this.game;
    const canal = level.canal!;
    popText(scene, x, water - 100, 'OH NEE!', '#ffffff', 16); // Dutch: oh no!
    for (let i = 0; i < 5; i++) {
      const sx = x + (i - 2) * (width / 6);
      const sw = scene.add.image(sx, water - 4, `swimmer-${i % 3}`).setDepth(BRIDGE_DEPTH - 0.05).setAlpha(0);
      const toTop = i % 2 === 0;
      scene.tweens.add({ targets: sw, alpha: 1, duration: 250, delay: 300 + i * 120 });
      scene.tweens.add({
        targets: sw,
        x: sx + Phaser.Math.Between(-40, 40),
        y: toTop ? canal.top + 10 : canal.bottom - 2,
        duration: 2600,
        delay: 300 + i * 120,
        ease: 'Sine.easeInOut',
      });
      scene.tweens.add({ targets: sw, angle: { from: -8, to: 8 }, duration: 300, yoyo: true, repeat: 8 });
      scene.tweens.add({ targets: sw, alpha: 0, delay: 3000 + i * 120, duration: 500, onComplete: () => sw.destroy() });
    }
  }

  private remove(boat: Boat): void {
    this.boats.splice(this.boats.indexOf(boat), 1);
    boat.sprite.destroy();
    boat.colour.destroy();
    boat.reflection.destroy();
  }
}

function pickKind(): BoatKind {
  let r = Math.random();
  for (const [kind, k] of Object.entries(BOATS.kinds) as [BoatKind, { weight: number }][]) {
    r -= k.weight;
    if (r <= 0) return kind;
  }
  return 'small';
}

/** A racist off a sunk boat: poof, pigeon, away. */
function pigeon(scene: Phaser.Scene, x: number, y: number): void {
  spray(scene, x, y, ['fx-dust'], { count: 5, speed: 20, duration: 300 });
  const p = scene.add.sprite(x, y, 'pigeon').setDepth(DEPTH.fx).play('pigeon-fly');
  const dir = Math.random() < 0.5 ? 1 : -1;
  p.setFlipX(dir < 0);
  scene.tweens.add({ targets: p, x: x + dir * Phaser.Math.Between(80, 150), y: y - Phaser.Math.Between(120, 180), alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
}
