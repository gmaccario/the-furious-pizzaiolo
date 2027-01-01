import Phaser from 'phaser';
import { FACADE_H } from '../art/city/piazza';
import { ART_SCALE, DEPTH, GAME_HEIGHT, GAME_WIDTH, START_COLOUR } from '../config';
import type { BackdropAnim, CanalDef, LevelDef, PropPlacement, SolidBox } from '../levels';

/** Screen y where the skyline + sidewalk end: characters walk below this. */
export const STREET_TOP = FACADE_H * ART_SCALE;

/** Keeps a point inside the walkable street. */
export function clampToStreet(x: number, y: number, margin = 30): { x: number; y: number } {
  return {
    x: Phaser.Math.Clamp(x, margin, GAME_WIDTH - margin),
    y: Phaser.Math.Clamp(y, STREET_TOP + 20, GAME_HEIGHT - margin),
  };
}

/** A ground shadow ellipse under a prop: centre and width. */
export interface Shadow {
  x: number;
  y: number;
  w: number;
}

/** A prop in the square: grey picture + colour picture on top, solid boxes, a shadow. */
export interface Prop {
  grey: Phaser.GameObjects.Image;
  colour: Phaser.GameObjects.Image;
  zones: Phaser.GameObjects.Zone[];
  shadow: Shadow;
}

interface PropOptions {
  shadowW: number;
  solids: SolidBox[];
  flip?: boolean;
}

/**
 * The city square: background picture, props (from the level definition) and what makes them solid.
 *
 * "Colour comes back": everything is drawn twice, a grey version underneath and a colour version
 * on top whose transparency goes from START_COLOUR (almost grey) to 1 as the city is freed.
 */
export class City {
  /** Solid footprints of the props: nothing walks or flies through them. */
  readonly obstacles: Phaser.Physics.Arcade.StaticGroup;
  /** The canal's water (Amsterdam): blocks walking, not flying. Empty without a canal. */
  readonly water: Phaser.Physics.Arcade.StaticGroup;
  /** Ground shadows of the props (drawn by Shadows). */
  readonly shadows: Shadow[] = [];
  /** Screen rects of the fixed props (the boss steers around them). */
  readonly propBounds: Phaser.Geom.Rectangle[] = [];
  private colourLayers: Phaser.GameObjects.Image[] = [];
  /** The level's fixed props by their first texture key (for systems that animate one, like the rally stage). */
  private readonly fixed = new Map<string, Prop>();
  private readonly canal?: CanalDef;
  private readonly backgroundKey: string;

  constructor(
    private readonly scene: Phaser.Scene,
    level: LevelDef,
  ) {
    this.backgroundKey = level.background;
    scene.add.image(0, 0, `${level.background}-grey`).setOrigin(0);
    this.colourLayers.push(scene.add.image(0, 0, level.background).setOrigin(0).setAlpha(START_COLOUR));
    this.obstacles = scene.physics.add.staticGroup();
    for (const anim of level.backdrop ?? []) this.placeBackdrop(anim);
    for (const placement of level.props) this.placeFixed(placement);
    this.water = scene.physics.add.staticGroup();
    this.canal = level.canal;
    if (this.canal) this.addWater(this.canal);
  }

  /** Is (x, y) in the canal, or within `margin` px of it? Bridges are dry. */
  isWater(x: number, y: number, margin = 0): boolean {
    const c = this.canal;
    if (!c || y < c.top - margin || y > c.bottom + margin) return false;
    return !c.bridges.some((b) => Math.abs(x - b.x) < b.w / 2);
  }

  /**
   * Where to walk next to get from (x, y) to (tx, ty): straight there, unless the canal is in the
   * way; then to the nearest bridge, and across it.
   */
  route(x: number, y: number, tx: number, ty: number): { x: number; y: number } {
    const c = this.canal;
    if (!c) return { x: tx, y: ty };
    const mid = (c.top + c.bottom) / 2;
    const north = y < mid;
    if (north === ty < mid) return { x: tx, y: ty };
    const near = north ? c.top - 26 : c.bottom + 26; // bridge entry on this side
    const far = north ? c.bottom + 26 : c.top - 26;
    const bridge = c.bridges.reduce((best, b) =>
      Math.abs(x - b.x) + Math.abs(tx - b.x) < Math.abs(x - best.x) + Math.abs(tx - best.x) ? b : best,
    );
    const inner = bridge.w / 2 - 16;
    if (Math.abs(x - bridge.x) < inner) return { x: Phaser.Math.Clamp(x, bridge.x - inner, bridge.x + inner), y: far }; // on it: across
    return { x: bridge.x, y: near };
  }

  /** Water zones between the bridges. */
  private addWater(c: CanalDef): void {
    const edges = [0, ...c.bridges.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]).sort((a, b) => a - b), GAME_WIDTH];
    for (let i = 0; i < edges.length; i += 2) {
      const [x0, x1] = [edges[i], edges[i + 1]];
      const zone = this.scene.add.zone((x0 + x1) / 2, (c.top + c.bottom) / 2, x1 - x0, c.bottom - c.top);
      this.scene.physics.add.existing(zone, true);
      this.water.add(zone);
    }
  }

  /** One of the level's fixed props, by the texture key it was placed with. */
  fixedProp(key: string): Prop | undefined {
    return this.fixed.get(key);
  }

  /** Current alpha of the colour layer. */
  get colourAlpha(): number {
    return this.colourLayers[0].alpha;
  }

  /** Puts a prop in the square. Depth = its base y, so characters walk in front of / behind it. */
  addProp(key: string, x: number, y: number, { shadowW, solids, flip = false }: PropOptions): Prop {
    const grey = this.scene.add.image(x, y, `${key}-grey`).setOrigin(0.5, 1).setDepth(y).setFlipX(flip);
    const colour = this.scene.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y + 0.1).setFlipX(flip);
    colour.setAlpha(this.colourAlpha);
    this.colourLayers.push(colour);
    const shadow = { x, y: y - 2, w: shadowW };
    this.shadows.push(shadow);
    const zones = solids.map((box) => this.addSolid(x, y, box));
    return { grey, colour, zones, shadow };
  }

  /**
   * A piece of the background drawn again on top, at `depth`: things passing "under" it (boats
   * under the bridges) disappear behind it. `rect` is in screen px.
   */
  addOverlay(rect: Phaser.Geom.Rectangle, depth: number): void {
    const key = this.backgroundKey;
    const grey = this.scene.add.image(0, 0, `${key}-grey`).setOrigin(0).setDepth(depth);
    const colour = this.scene.add.image(0, 0, key).setOrigin(0).setDepth(depth).setAlpha(this.colourAlpha);
    for (const img of [grey, colour]) img.setCrop(rect.x, rect.y, rect.width, rect.height);
    this.colourLayers.push(colour);
  }

  removeProp(prop: Prop): void {
    prop.grey.destroy();
    prop.colour.destroy();
    this.colourLayers = this.colourLayers.filter((layer) => layer !== prop.colour);
    this.shadows.splice(this.shadows.indexOf(prop.shadow), 1);
    for (const zone of prop.zones) this.obstacles.remove(zone, true, true);
  }

  /** Fade the colour towards `amount` (0 = grey, 1 = full colour). */
  setColour(amount: number, durationMs = 1500): void {
    this.scene.tweens.add({ targets: this.colourLayers, alpha: colourAlpha(amount), duration: durationMs, ease: 'Sine.easeInOut' });
  }

  setColourNow(amount: number): void {
    for (const layer of this.colourLayers) layer.setAlpha(colourAlpha(amount));
  }

  /** Solid box at the base of a prop: centred on x, bottom at (y - lift). */
  addSolid(x: number, y: number, { w, h, lift = 0, dx = 0 }: SolidBox): Phaser.GameObjects.Zone {
    const zone = this.scene.add.zone(x + dx, y - h / 2 - lift, w, h);
    this.scene.physics.add.existing(zone, true);
    this.obstacles.add(zone);
    return zone;
  }

  /** A prop from the level definition (stays for the whole level; may be animated). */
  private placeFixed(p: PropPlacement): void {
    const prop = this.addProp(p.key, p.x, p.y, { shadowW: p.shadowW, solids: p.solids });
    this.propBounds.push(prop.grey.getBounds());
    this.fixed.set(p.key, prop);
    if (p.frames) this.animate(prop.grey, prop.colour, p.frames, p.frameMs ?? 250);
  }

  /** A moving piece of the skyline, just over the background and under everything else. */
  private placeBackdrop(a: BackdropAnim): void {
    const grey = this.scene.add.image(a.x, a.y, `${a.frames[0]}-grey`).setOrigin(0).setDepth(DEPTH.backdrop);
    const colour = this.scene.add.image(a.x, a.y, a.frames[0]).setOrigin(0).setDepth(DEPTH.backdrop);
    colour.setAlpha(this.colourAlpha);
    this.colourLayers.push(colour);
    this.animate(grey, colour, a.frames, a.frameMs);
    if (a.drift) {
      const { dx, ms, bob = 0 } = a.drift;
      this.scene.tweens.add({ targets: [grey, colour], x: a.x + dx, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      if (bob) this.scene.tweens.add({ targets: [grey, colour], y: a.y + bob, duration: ms / 5, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** Cycles a grey + colour pair through its frames. */
  private animate(grey: Phaser.GameObjects.Image, colour: Phaser.GameObjects.Image, frames: string[], ms: number): void {
    if (frames.length < 2) return;
    let frame = 0;
    this.scene.time.addEvent({
      delay: ms,
      loop: true,
      callback: () => {
        frame = (frame + 1) % frames.length;
        grey.setTexture(`${frames[frame]}-grey`);
        colour.setTexture(frames[frame]);
      },
    });
  }
}

function colourAlpha(amount: number): number {
  return START_COLOUR + (1 - START_COLOUR) * amount;
}
