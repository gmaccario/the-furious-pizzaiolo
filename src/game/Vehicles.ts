import Phaser from 'phaser';
import { CAR_COLOURS, SCOOTER_COLOURS } from '../art/props';
import { sfx } from '../audio';
import { CAR, DEPTH, DOUBLE_TAP_MS, GAME_HEIGHT, GAME_WIDTH, SCOOTER, type VehicleTuning } from '../config';
import { popText, spray } from '../fx';
import { t } from '../i18n';
import { addText } from '../ui';
import { flash } from './animation';
import { STREET_TOP, type Prop } from './City';
import type { GameContext } from './GameContext';

type VehicleKind = 'scooter' | 'car';

/** Per-kind data: tuning, solid footprint, where Luigi sits, texture keys. */
const VEHICLES: Record<
  VehicleKind,
  {
    tuning: VehicleTuning;
    solid: { w: number; h: number };
    seat: { x: number; y: number }; // Luigi's seat relative to the vehicle (facing right)
    textures: string[];
    rideTexture: (key: string) => string;
    hintY: number; // the "2× SPACE" hint floats this far above the base
    honk: () => void;
    vroomColor: string;
  }
> = {
  scooter: {
    tuning: SCOOTER,
    solid: { w: 42, h: 14 },
    seat: { x: 9, y: 21 }, // the seat is toward the back
    textures: Object.keys(SCOOTER_COLOURS).map((c) => `scooter-${c}`),
    rideTexture: (key) => key,
    hintY: 44,
    honk: () => sfx.horn(),
    vroomColor: '#8fd3c1',
  },
  car: {
    tuning: CAR,
    solid: { w: 84, h: 18 },
    seat: { x: -12, y: 17 }, // driver's seat: Luigi's head shows through the front window
    textures: Object.keys(CAR_COLOURS).map((c) => `car-${c}`),
    rideTexture: (key) => `${key}-ride`, // see-through windows
    hintY: 52,
    honk: () => sfx.carHorn(),
    vroomColor: '#4cc9ff',
  },
};

interface Parked {
  kind: VehicleKind;
  key: string;
  x: number;
  y: number;
  prop: Prop;
}

interface Ride {
  kind: VehicleKind;
  image: Phaser.GameObjects.Image;
  hp: number;
  smoking: boolean;
}

/**
 * Scooters and the "auto blu" Luigi can ride: two quick Space presses next to one = get on.
 * Riding is faster, and the vehicle takes hits instead of Luigi (scooter: 1, car: 2).
 * Parked ones are solid props; new ones show up now and then in a random free spot of the square
 * (never on a prop, a urinal, another vehicle, the canal or the traffic lane).
 */
export class Vehicles {
  private parked: Parked[] = [];
  private ride?: Ride;
  private rightward = true;
  private lastSpaceTap = 0;
  private readonly hint: Phaser.GameObjects.Text;

  constructor(private readonly game: GameContext) {
    this.hint = addText(game.scene, 0, 0, t('scooter.hint'), 13, '#8fd3c1')
      .setOrigin(0.5)
      .setDepth(DEPTH.hud - 2)
      .setVisible(false);
    // A single scooter at the start, somewhere free
    const start = this.freeSpot('scooter');
    if (start) this.park('scooter', 'scooter-mint', start.x, start.y, Math.random() < 0.5);
    this.scheduleNext('car'); // the auto blu shows up later
  }

  get riding(): boolean {
    return !!this.ride;
  }

  get facingRight(): boolean {
    return this.rightward;
  }

  /** Luigi's speed multiplier (1 on foot). */
  get speedMul(): number {
    return this.ride ? VEHICLES[this.ride.kind].tuning.speedMul : 1;
  }

  /** Screen rects of the parked vehicles (the boss steers around them). */
  bounds(): Phaser.Geom.Rectangle[] {
    return this.parked.map((v) => v.prop.grey.getBounds());
  }

  /** Next to a parked vehicle, on foot (the touch screen's RIDE button shows). */
  get canMount(): boolean {
    return !this.ride && !this.game.isOver && !!this.nearby();
  }

  /** Where the touch screen's RIDE button floats: just above the vehicle Luigi can get on. */
  get mountSpot(): { x: number; y: number } | undefined {
    const v = this.canMount ? this.nearby() : undefined;
    return v && { x: v.x, y: v.y - VEHICLES[v.kind].hintY - 6 };
  }

  /** RIDE button: get on the nearest vehicle. */
  tryMount(): void {
    const v = this.canMount ? this.nearby() : undefined;
    if (v) this.mount(v);
  }

  /** Space pressed: two quick taps next to a vehicle = get on. */
  onSpaceTap(): void {
    const now = this.game.scene.time.now;
    const quick = now - this.lastSpaceTap < DOUBLE_TAP_MS;
    this.lastSpaceTap = now;
    if (!quick || this.ride || this.game.isOver) return;
    const v = this.nearby();
    if (v) this.mount(v);
  }

  /** Each frame: the vehicle follows Luigi; the "2× SPACE" hint shows next to a parked one. */
  update(time: number): void {
    const near = this.ride ? undefined : this.nearby();
    this.hint.setVisible(!!near && !this.game.touch.active); // on a phone the RIDE button shows instead
    if (near) this.hint.setPosition(near.x, near.y - VEHICLES[near.kind].hintY);

    const r = this.ride;
    if (!r) return;
    const { sprite } = this.game.player;
    const spec = VEHICLES[r.kind];
    if (Math.abs(sprite.body.velocity.x) > 1) this.rightward = sprite.body.velocity.x > 0;
    const moving = this.game.player.moving;
    const dir = this.rightward ? 1 : -1;
    const bob = moving ? Math.round(Math.sin(time / 45)) : 0;
    r.image.setPosition(sprite.x + spec.seat.x * dir, sprite.y + spec.seat.y + bob).setFlipX(!this.rightward);
    r.image.setDepth(sprite.depth + 0.5); // in front of Luigi: he sits in it
    if (r.kind === 'car') this.fitCarBody();

    const scene = this.game.scene;
    if (moving && time % 90 < 17) {
      const back = r.image.x - dir * (r.image.displayWidth / 2 - 2);
      spray(scene, back, r.image.y - 6, ['fx-dust'], { count: 1, speed: 12, duration: 300 }); // exhaust
    }
    if (r.smoking && time % 120 < 17) {
      const front = r.image.x + dir * (r.image.displayWidth / 2 - 14);
      spray(scene, front, r.image.y - 24, ['fx-dust', 'fx-ink'], { count: 1, speed: 15, angle: -Math.PI / 2, spread: 0.6, duration: 600 });
    }
  }

  /**
   * Hit while riding: the vehicle takes the blow. The scooter breaks at once; the auto blu
   * gets dented and smokes first, and breaks on the second hit.
   */
  takeHit(from?: { x: number; y: number }): void {
    const r = this.ride;
    if (!r) return;
    const { scene, player } = this.game;
    player.knockBack(from);
    this.game.hitStop(60);
    player.startInvulnerable();

    r.hp--;
    if (r.hp > 0) {
      sfx.hit();
      sfx.tink();
      scene.cameras.main.shake(120, 0.008);
      flash(scene, r.image, 0xffffff, 90);
      spray(scene, r.image.x, r.image.y - 14, ['fx-spark', 'fx-dust'], { count: 10, speed: 50, duration: 400 });
      r.smoking = true;
      return;
    }

    this.ride = undefined;
    player.fitBody();
    sfx.crash();
    scene.cameras.main.shake(180, 0.012);
    const img = r.image;
    spray(scene, img.x, img.y - 12, ['fx-spark', 'fx-dust', 'fx-ink'], { count: 18, speed: 70, duration: 600, spin: true });
    img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    scene.tweens.add({ targets: img, alpha: 0, scaleY: 0.3, y: img.y + 6, duration: 300, onComplete: () => img.destroy() });
  }

  // ---------- Internals ----------

  private park(kind: VehicleKind, key: string, x: number, y: number, flip: boolean): Parked {
    const { solid } = VEHICLES[kind];
    const prop = this.game.city.addProp(key, x, y, { shadowW: solid.w, solids: [solid], flip });
    const v: Parked = { kind, key, x, y, prop };
    this.parked.push(v);
    return v;
  }

  /** Closest parked vehicle within reach of Luigi's feet, if any. */
  private nearby(): Parked | undefined {
    const feet = this.game.player.feet;
    const dist = (v: Parked) => Phaser.Math.Distance.Between(feet.x, feet.y, v.x, v.y - 7);
    return this.parked
      .filter((v) => dist(v) < VEHICLES[v.kind].tuning.mountRange)
      .sort((a, b) => dist(a) - dist(b))[0];
  }

  private mount(v: Parked): void {
    const { scene, player } = this.game;
    const spec = VEHICLES[v.kind];
    this.game.city.removeProp(v.prop);
    this.parked = this.parked.filter((p) => p !== v);
    this.ride = {
      kind: v.kind,
      image: scene.add.image(player.x, player.y, spec.rideTexture(v.key)).setOrigin(0.5, 1),
      hp: spec.tuning.hp,
      smoking: false,
    };
    this.lastSpaceTap = 0;
    if (v.kind === 'car') this.fitCarBody();
    spec.honk();
    popText(scene, player.x, player.y - 40, 'VROOM!', spec.vroomColor, 22);
    spray(scene, player.x, player.y + 18, ['fx-dust'], { count: 6, speed: 30 });
    this.scheduleNext(v.kind); // a replacement shows up later
  }

  /** In the car, Luigi's hit box covers the whole car. */
  private fitCarBody(): void {
    const { solid, seat } = VEHICLES.car;
    this.game.player.fitBody({ width: solid.w, offsetX: seat.x * (this.rightward ? 1 : -1) });
  }

  /** A new vehicle of this kind shows up later in a free spot (if full or no room: try again later). */
  private scheduleNext(kind: VehicleKind): void {
    const { tuning, textures } = VEHICLES[kind];
    const [min, max] = tuning.respawnMs;
    this.game.scene.time.delayedCall(Phaser.Math.Between(min, max), () => {
      if (this.game.isOver) return;
      if (this.parked.filter((v) => v.kind === kind).length >= tuning.maxParked) return this.scheduleNext(kind);

      const spot = this.freeSpot(kind);
      if (!spot) return this.scheduleNext(kind);
      const { x, y } = spot;
      // A random colour, different from the parked ones if possible
      const fresh = textures.filter((k) => !this.parked.some((v) => v.key === k));
      const key = Phaser.Utils.Array.GetRandom(fresh.length ? fresh : textures);
      const v = this.park(kind, key, x, y, Math.random() < 0.5);
      for (const img of [v.prop.grey, v.prop.colour]) {
        img.setScale(0);
        this.game.scene.tweens.add({ targets: img, scale: 1, duration: 300, ease: 'Back.easeOut' });
      }
      spray(this.game.scene, x, y - 10, ['fx-dust', 'fx-spark'], { count: 8, speed: 30 });
      VEHICLES[kind].honk();
    });
  }

  /**
   * A random spot (base point) where this kind of vehicle fits: on the street, dry, off the
   * traffic lane, clear of the props, the urinals, the entrances and the other vehicles, and not on Luigi.
   * Undefined if no free spot turns up.
   */
  private freeSpot(kind: VehicleKind): { x: number; y: number } | undefined {
    const { city, crossing, hideouts, player } = this.game;
    const { solid } = VEHICLES[kind];
    const w = solid.w + 24; // room around it, to walk between
    const h = 54; // the picture's height, roughly
    const taken = [
      ...city.propBounds,
      ...hideouts.bounds(),
      // where racists come out (Milan's metro stairs)
      ...(this.game.level.entrances?.points ?? []).map((p) => new Phaser.Geom.Rectangle(p.x - 40, p.y - 30, 80, 70)),
      // their footprints from where they stand (one just appearing is still scaling up)
      ...this.parked.map((v) => {
        const vw = VEHICLES[v.kind].solid.w + 24;
        return new Phaser.Geom.Rectangle(v.x - vw / 2, v.y - h, vw, h + 6);
      }),
    ];
    const feet = player.feet;
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(w / 2 + 10, GAME_WIDTH - w / 2 - 10);
      const y = Phaser.Math.Between(STREET_TOP + h + 10, GAME_HEIGHT - 12);
      const box = new Phaser.Geom.Rectangle(x - w / 2, y - h, w, h + 6);
      if (crossing.blocksParking(y)) continue;
      if (city.isWater(x - solid.w / 2, y - 6, 30) || city.isWater(x + solid.w / 2, y - 6, 30) || city.isWater(x, y - h, 10)) continue;
      if (Phaser.Math.Distance.Between(x, y, feet.x, feet.y) < 110) continue;
      if (taken.some((r) => Phaser.Geom.Rectangle.Overlaps(r, box))) continue;
      return { x, y };
    }
    return undefined;
  }
}
