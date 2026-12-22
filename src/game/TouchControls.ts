import Phaser from 'phaser';
import { isMuted, toggleMute } from '../audio';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { canFullscreen, isFullscreen, isTouch, toggleFullscreen } from '../touch';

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
  /** For the buttons' looks: what's available right now; where the RIDE button floats, if Luigi can get on. */
  state(): { mokas: number; nonnaReady: boolean; rideAt?: { x: number; y: number } };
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
  private rideLabel!: Phaser.GameObjects.Text;
  private speaker!: Phaser.GameObjects.Graphics;
  private fullscreenIcon?: Phaser.GameObjects.Graphics;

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

    // RIDE floats right above the scooter or car Luigi is next to (see update); tap it or the vehicle
    this.ride = this.button(0, 0, 32, () => actions.ride());
    this.ride.ring.setFillStyle(0x2a9d8f, 0.85);
    this.rideLabel = this.text(0, 0, 'RIDE', 12);
    this.addParts(this.ride, this.rideLabel);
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

    // Full screen, where the browser allows it (not on iPhones; inside a page that allows it)
    if (canFullscreen()) {
      const full = this.button(GAME_WIDTH - 138, 62, 22, () => toggleFullscreen());
      this.fullscreenIcon = s.add.graphics();
      this.addParts(full, this.fullscreenIcon);
      this.drawFullscreen(full);
      const redraw = () => this.drawFullscreen(full);
      document.addEventListener('fullscreenchange', redraw);
      s.events.once('shutdown', () => document.removeEventListener('fullscreenchange', redraw));
    }
    this.setActive(this.active);
  }

  /** Each frame: dim what can't be used now, show RIDE only next to a vehicle. */
  update(): void {
    if (!this.active || !this.actions) return;
    const { mokas, nonnaReady, rideAt } = this.actions.state();
    this.setAlpha(this.moka, mokas > 0 ? 1 : 0.35);
    this.mokaCount.setText(mokas > 0 ? String(mokas) : '');
    this.setAlpha(this.nonna, nonnaReady ? 1 : 0.35);
    for (const o of [this.ride.ring, ...this.ride.parts]) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(!!rideAt);
    if (rideAt) {
      const y = Math.max(rideAt.y, 110); // not under the HUD
      this.ride.x = rideAt.x;
      this.ride.y = y;
      this.ride.ring.setPosition(rideAt.x, y);
      this.rideLabel.setPosition(rideAt.x, y);
    }
  }

  // ---------- Fingers ----------

  private down(p: Phaser.Input.Pointer): void {
    if (!p.wasTouch) return;
    if (!this.active) this.setActive(true); // a touch on a desktop: show the controls from now on
    const b = this.buttons.find((b) => this.visible(b) && this.hits(b, p));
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

  /** A finger on the button (a little bigger than it looks). RIDE also takes a tap on the vehicle under it. */
  private hits(b: Button, p: Phaser.Input.Pointer): boolean {
    if (Phaser.Math.Distance.Between(p.x, p.y, b.x, b.y) <= b.r + 10) return true;
    return b === this.ride && Math.abs(p.x - b.x) < 50 && p.y > b.y && p.y < b.y + 80;
  }

  private drawFullscreen(b: Button): void {
    const g = this.fullscreenIcon!.clear().lineStyle(3, 0xffffff, 0.9);
    const k = isFullscreen() ? -1 : 1; // corners pointing out (go full screen) or in (leave it)
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = b.x + sx * (k > 0 ? 8 : 3);
      const cy = b.y + sy * (k > 0 ? 8 : 3);
      g.lineBetween(cx, cy, cx - sx * k * 5, cy);
      g.lineBetween(cx, cy, cx, cy - sy * k * 5);
    }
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
