import Phaser from 'phaser';
import { sfx, toggleMute } from './audio';
import { GAME_WIDTH, TOUCH } from './config';
import { t } from './i18n';
import { isTouch } from './touch';

/** Pixel font for all text (Press Start 2P, SIL Open Font License: public/fonts/OFL.txt). */
export const FONT_FAMILY = '"Press Start 2P", monospace';

/**
 * Maps the requested size to the pixel font's sharp sizes (multiples of 8): at 16 px one font
 * pixel is exactly one art pixel (ART_SCALE 2). The font is wide, so sizes shrink a little.
 * Touch screens: a phone shows the picture at about 70%, so the smallest size grows (TOUCH.smallFont).
 */
export function pixelFontSize(size: number): number {
  if (size >= 48) return 32;
  if (size >= 36) return 24;
  if (size >= 16) return 16;
  return isTouch() ? TOUCH.smallFont : 8;
}

/** Shrinks a text's font (by sharp steps) until it fits in `maxWidth`. */
export function fitText(text: Phaser.GameObjects.Text, maxWidth: number): Phaser.GameObjects.Text {
  let size = parseInt(String(text.style.fontSize), 10);
  while (text.width > maxWidth && size > 8) {
    size -= 8;
    text.setFontSize(size);
  }
  return text;
}

/** Shared look for all on-screen text. */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = 18,
  color = '#ffffff',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT_FAMILY,
      fontSize: `${pixelFontSize(size)}px`,
      color,
      padding: { y: 2 }, // room for accents on capitals (È, À)
    })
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
    // A tap anywhere, except on something tappable of its own (a language switch, a menu link)
    scene.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => over.length === 0 && fire());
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

/** V toggles sound in this scene, with a small "Sound: on/off" toast. */
export function bindMuteKey(scene: Phaser.Scene): void {
  scene.input.keyboard!.on('keydown-V', () => {
    const muted = toggleMute();
    const toast = addText(scene, GAME_WIDTH - 12, 40, t(muted ? 'sound.off' : 'sound.on'), 14)
      .setOrigin(1, 0)
      .setDepth(6000);
    scene.tweens.add({ targets: toast, alpha: 0, delay: 700, duration: 400, onComplete: () => toast.destroy() });
  });
}
