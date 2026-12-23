import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCREEN } from './config';
import { coarse } from './touch';
import { URL_OPTIONS } from './urlOptions';

/**
 * The screen's shape. On desktops it's the arena, 960×540. On phones the screen widens to the
 * phone's shape, so the picture fills it instead of sitting between black bars: the arena stays
 * 960×540 in the middle, and the strips beside it hold the touch controls (see TouchControls).
 * Every scene keeps drawing at 0..960; centreArena() moves its camera so that lands in the middle.
 */

/** Phones (and ?phone): the screen follows the device's shape. */
const followsDevice = coarse() || URL_OPTIONS.phone;

/** How wide the screen should be now (the height is always 540). Portrait: just the arena. */
export function screenWidth(): number {
  if (!followsDevice) return GAME_WIDTH;
  const wanted = Math.round((GAME_HEIGHT * window.innerWidth) / window.innerHeight / 2) * 2;
  return Phaser.Math.Clamp(wanted, GAME_WIDTH, SCREEN.maxWidth);
}

/** Width of each strip beside the arena (0 on desktops). */
export function stripWidth(scene: Phaser.Scene): number {
  return (scene.scale.width - GAME_WIDTH) / 2;
}

/** Call in each scene's create(): the arena lands in the middle of the screen, now and after a resize. */
export function centreArena(scene: Phaser.Scene): void {
  const apply = () => {
    scene.cameras.main.setSize(scene.scale.width, scene.scale.height).setScroll(-stripWidth(scene), 0);
  };
  apply();
  scene.scale.on('resize', apply);
  scene.events.once('shutdown', () => scene.scale.off('resize', apply));
}

/** Call once with the game: the screen follows the phone when it turns or the browser bars change. */
export function followScreenShape(game: Phaser.Game): void {
  if (!followsDevice) return;
  window.addEventListener('resize', () => {
    const w = screenWidth();
    if (w !== game.scale.gameSize.width) game.scale.setGameSize(w, GAME_HEIGHT);
  });
}
