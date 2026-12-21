import Phaser from 'phaser';
import { sfx, toggleMute } from './audio';
import { GAME_WIDTH } from './config';
import { t } from './i18n';

/** Shared look for all on-screen text (swap for a pixel font later). */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = 18,
  color = '#ffffff',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, { fontFamily: 'monospace', fontSize: `${size}px`, color })
    .setShadow(2, 2, '#000', 0);
}

/**
 * Calls `action` once on click or a fresh (non auto-repeat) key press.
 * The delay stops a held fire button from skipping a screen.
 */
export function onConfirm(scene: Phaser.Scene, action: () => void, delayMs = 400): void {
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    sfx.confirm();
    action();
  };
  scene.time.delayedCall(delayMs, () => {
    scene.input.once('pointerdown', fire);
    scene.input.keyboard!.on('keydown-SPACE', (e: KeyboardEvent) => !e.repeat && fire());
    scene.input.keyboard!.on('keydown-ENTER', (e: KeyboardEvent) => !e.repeat && fire());
  });
}

export interface MenuItem {
  label: string;
  action: () => void;
}

/**
 * Vertical list of choices. Mouse: hover + click. Keyboard: Up/Down (or W/S) + Space/Enter.
 * The delay stops a held fire button from picking an option by accident.
 */
export function addMenu(scene: Phaser.Scene, x: number, y: number, items: MenuItem[], delayMs = 600): void {
  let selected = 0;
  let enabled = false;
  let done = false;

  const texts = items.map((item, i) =>
    addText(scene, x, y + i * 44, item.label, 26).setOrigin(0.5).setInteractive({ useHandCursor: true }),
  );
  const refresh = () =>
    texts.forEach((txt, i) => {
      txt.setText(i === selected ? `> ${items[i].label} <` : items[i].label);
      txt.setColor(i === selected ? '#ffd166' : '#bbbbbb');
    });
  const choose = (i: number) => {
    if (!enabled || done) return;
    done = true;
    sfx.confirm();
    items[i].action();
  };
  const move = (d: number) => {
    selected = (selected + d + items.length) % items.length;
    sfx.select();
    refresh();
  };

  texts.forEach((txt, i) => {
    txt.on('pointerover', () => {
      selected = i;
      refresh();
    });
    txt.on('pointerdown', () => choose(i));
  });
  const kb = scene.input.keyboard!;
  for (const key of ['UP', 'W']) kb.on(`keydown-${key}`, () => move(-1));
  for (const key of ['DOWN', 'S']) kb.on(`keydown-${key}`, () => move(1));
  for (const key of ['SPACE', 'ENTER']) {
    kb.on(`keydown-${key}`, (e: KeyboardEvent) => !e.repeat && choose(selected));
  }

  refresh();
  scene.time.delayedCall(delayMs, () => (enabled = true));
}

/** M toggles sound in this scene, with a small "Sound: on/off" toast. */
export function bindMuteKey(scene: Phaser.Scene): void {
  scene.input.keyboard!.on('keydown-M', () => {
    const muted = toggleMute();
    const toast = addText(scene, GAME_WIDTH - 12, 40, t(muted ? 'sound.off' : 'sound.on'), 14)
      .setOrigin(1, 0)
      .setDepth(6000);
    scene.tweens.add({ targets: toast, alpha: 0, delay: 700, duration: 400, onComplete: () => toast.destroy() });
  });
}
