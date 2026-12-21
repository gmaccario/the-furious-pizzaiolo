import Phaser from 'phaser';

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
    action();
  };
  scene.time.delayedCall(delayMs, () => {
    scene.input.once('pointerdown', fire);
    scene.input.keyboard!.on('keydown-SPACE', (e: KeyboardEvent) => !e.repeat && fire());
    scene.input.keyboard!.on('keydown-ENTER', (e: KeyboardEvent) => !e.repeat && fire());
  });
}
