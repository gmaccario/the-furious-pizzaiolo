import Phaser from 'phaser';
import { isMuted, toggleMute } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { isTouch } from '../touch';

/** What the touch screen says this frame (read by the Player). */
export interface TouchInput {
  /** The touch controls are showing. */
  readonly active: boolean;
  /** Left thumb: direction to walk (length 0 or 1). */
  readonly move: Phaser.Math.Vector2;
  /** Right thumb: the direction to aim, while it's down (radians), else null. */
  readonly aim: number | null;
  /** Right thumb down: keep throwing. */
  readonly firing: boolean;
}

export interface TouchActions {
  moka(): void;
  nonna(): void;
  ride(): void;
  pause(): void;
  /** For the buttons' looks: what's available right now. */
  state(): { mokas: number; nonnaReady: boolean; canRide: boolean };
}

const STICK_R = 56;
const DEAD = 0.25;
/** The left part of the screen moves Luigi; the rest aims and throws. */
const MOVE_ZONE = GAME_WIDTH * 0.45;

interface Stick {
  id: number;
  base: Phaser.GameObjects.Arc;
  knob: Phaser.GameObjects.Arc;
  home: { x: number; y: number };
}

interface Button {
  x: number;
  y: number;
  r: number;
  ring: Phaser.GameObjects.Arc;
  parts: Phaser.GameObjects.GameObject[];
  onTap(): void;
}

/**
 * Twin-stick touch controls: a floating stick under the left thumb to walk, one under the right
 * thumb to aim (Luigi throws while it's held), and buttons for the moka, Nonna, getting on a
 * scooter, pause and sound. Hidden on desktops until a finger touches the screen.
 */
export class TouchControls implements TouchInput {
  active = false;
  readonly move = new Phaser.Math.Vector2();
  aim: number | null = null;
  firing = false;

  private readonly left: Stick;
  private readonly right: Stick;
  private readonly buttons: Button[] = [];
  private readonly ui: Phaser.GameObjects.GameObject[] = [];
  private actions?: TouchActions;
  private moka!: Button;
  private mokaCount!: Phaser.GameObjects.Text;
  private nonna!: Button;
  private ride!: Button;
  private speaker!: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.left = this.stick(130, GAME_HEIGHT - 120);
    this.right = this.stick(GAME_WIDTH - 250, GAME_HEIGHT - 120);

    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.down(p));
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => this.drag(p));
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => this.up(p));
    scene.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.up(p));
    scene.events.on('resume', () => this.releaseAll()); // fingers lifted while paused
    this.setActive(isTouch());
  }

  /** The game systems exist: wire the buttons. */
  bind(actions: TouchActions): void {
    this.actions = actions;
    const s = this.scene;
    const icon = (key: string, b: { x: number; y: number }, scale: number) => s.add.image(b.x, b.y, key).setScale(scale);

    this.moka = this.button(GAME_WIDTH - 70, GAME_HEIGHT - 190, 32, () => actions.moka());
    this.addParts(this.moka, icon('pu-moka', this.moka, 1.1));
    this.mokaCount = this.text(this.moka.x + 22, this.moka.y + 20, '', 14);
    this.addParts(this.moka, this.mokaCount);

    this.nonna = this.button(GAME_WIDTH - 70, GAME_HEIGHT - 95, 32, () => actions.nonna());
    this.addParts(this.nonna, icon('nonna-0', this.nonna, 0.9));

    this.ride = this.button(GAME_WIDTH - 150, GAME_HEIGHT - 260, 30, () => actions.ride());
    this.addParts(this.ride, this.text(this.ride.x, this.ride.y, 'RIDE', 12));
    s.tweens.add({ targets: this.ride.ring, scale: 1.12, duration: 350, yoyo: true, repeat: -1 });

    const pause = this.button(GAME_WIDTH - 34, 62, 22, () => actions.pause());
    const bars = s.add.graphics().fillStyle(0xffffff, 0.9);
    bars.fillRect(pause.x - 7, pause.y - 8, 5, 16).fillRect(pause.x + 2, pause.y - 8, 5, 16);
    this.addParts(pause, bars);

    const sound = this.button(GAME_WIDTH - 86, 62, 22, () => {
      toggleMute();
      this.drawSpeaker(sound);
    });
    this.speaker = s.add.graphics();
    this.addParts(sound, this.speaker);
    this.drawSpeaker(sound);
    this.setActive(this.active);
  }

  /** Each frame: dim what can't be used now, show RIDE only next to a vehicle. */
  update(): void {
    if (!this.active || !this.actions) return;
    const { mokas, nonnaReady, canRide } = this.actions.state();
    this.setAlpha(this.moka, mokas > 0 ? 1 : 0.35);
    this.mokaCount.setText(mokas > 0 ? String(mokas) : '');
    this.setAlpha(this.nonna, nonnaReady ? 1 : 0.35);
    for (const o of [this.ride.ring, ...this.ride.parts]) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(canRide);
  }

  // ---------- Fingers ----------

  private down(p: Phaser.Input.Pointer): void {
    if (!p.wasTouch) return;
    if (!this.active) this.setActive(true); // a touch on a desktop: show the controls from now on
    const b = this.buttons.find((b) => this.visible(b) && Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r + 8);
    if (b) {
      this.scene.tweens.add({ targets: b.ring, scale: 0.85, duration: 60, yoyo: true });
      b.onTap();
      return;
    }
    const stick = p.x < MOVE_ZONE ? this.left : this.right;
    if (stick.id !== -1) return; // that thumb is already down
    stick.id = p.id;
    stick.base.setPosition(p.x, p.y).setAlpha(1);
    stick.knob.setPosition(p.x, p.y).setAlpha(1);
    if (stick === this.right) this.firing = true;
  }

  private drag(p: Phaser.Input.Pointer): void {
    for (const stick of [this.left, this.right]) {
      if (stick.id !== p.id) continue;
      const dx = p.x - stick.base.x;
      const dy = p.y - stick.base.y;
      const len = Math.hypot(dx, dy);
      const k = len > STICK_R ? STICK_R / len : 1;
      stick.knob.setPosition(stick.base.x + dx * k, stick.base.y + dy * k);
      const strong = len / STICK_R > DEAD;
      if (stick === this.left) {
        if (strong) this.move.set(dx, dy).normalize();
        else this.move.set(0, 0);
      } else if (strong) this.aim = Math.atan2(dy, dx);
    }
  }

  private releaseAll(): void {
    for (const stick of [this.left, this.right]) if (stick.id !== -1) this.up({ id: stick.id } as Phaser.Input.Pointer);
  }

  private up(p: Phaser.Input.Pointer): void {
    for (const stick of [this.left, this.right]) {
      if (stick.id !== p.id) continue;
      stick.id = -1;
      stick.base.setPosition(stick.home.x, stick.home.y).setAlpha(0.35);
      stick.knob.setPosition(stick.home.x, stick.home.y).setAlpha(0.35);
      if (stick === this.left) this.move.set(0, 0);
      else {
        this.firing = false;
        this.aim = null;
      }
    }
  }

  // ---------- Drawing ----------

  private stick(x: number, y: number): Stick {
    const base = this.scene.add.circle(x, y, STICK_R, 0xffffff, 0.12).setStrokeStyle(3, 0xffffff, 0.5);
    const knob = this.scene.add.circle(x, y, 24, 0xffffff, 0.4);
    for (const o of [base, knob]) o.setDepth(DEPTH.hud + 10).setAlpha(0.35);
    this.ui.push(base, knob);
    return { id: -1, base, knob, home: { x, y } };
  }

  private button(x: number, y: number, r: number, onTap: () => void): Button {
    const ring = this.scene.add.circle(x, y, r, 0x1b1b1f, 0.45).setStrokeStyle(3, 0xffffff, 0.7).setDepth(DEPTH.hud + 10);
    this.ui.push(ring);
    const b: Button = { x, y, r, ring, parts: [], onTap };
    this.buttons.push(b);
    return b;
  }

  private addParts(b: Button, ...parts: (Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth)[]): void {
    for (const p of parts) p.setDepth(DEPTH.hud + 11);
    b.parts.push(...parts);
    this.ui.push(...parts);
  }

  private text(x: number, y: number, s: string, size: number): Phaser.GameObjects.Text {
    return this.scene.add
      .text(x, y, s, { fontFamily: '"Press Start 2P", monospace', fontSize: `${size}px`, color: '#ffffff' })
      .setOrigin(0.5)
      .setStroke('#1b1b1f', 4);
  }

  private drawSpeaker(b: Button): void {
    const g = this.speaker.clear().fillStyle(0xffffff, 0.9);
    g.fillRect(b.x - 9, b.y - 4, 5, 8);
    g.fillTriangle(b.x - 5, b.y, b.x + 2, b.y - 9, b.x + 2, b.y + 9);
    g.lineStyle(2, isMuted() ? 0xe63946 : 0xffffff, 0.9);
    if (isMuted()) g.lineBetween(b.x - 10, b.y - 10, b.x + 10, b.y + 10);
    else g.lineBetween(b.x + 6, b.y - 5, b.x + 6, b.y + 5);
  }

  private setAlpha(b: Button, a: number): void {
    for (const o of [b.ring, ...b.parts]) (o as unknown as Phaser.GameObjects.Components.Alpha).setAlpha(a);
  }

  private visible(b: Button): boolean {
    return b.ring.visible;
  }

  private setActive(on: boolean): void {
    this.active = on;
    for (const o of this.ui) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(on);
    if (on && this.actions) this.update();
  }
}
