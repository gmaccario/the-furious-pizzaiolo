import Phaser from 'phaser';
import { setupAudioUnlock } from './audio';
import { setupTouch } from './touch';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from './scenes/BootScene';
import { StoryScene } from './scenes/StoryScene';
import { EndScene } from './scenes/EndScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';

setupAudioUnlock(); // sound starts on the first click / key press
setupTouch(); // phones: thumbsticks, full screen

/** Load the pixel font first, so the first screen never flashes the fallback font. */
async function loadFont(): Promise<void> {
  try {
    const font = new FontFace('Press Start 2P', `url(${import.meta.env.BASE_URL}fonts/PressStart2P-Regular.ttf)`);
    document.fonts.add(await font.load());
  } catch {
    // Font missing or blocked: the game still runs with the monospace fallback
  }
}

loadFont().then(startGame);

function startGame(): Phaser.Game {
  return new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#c9a66b',
  pixelArt: true,
  input: { activePointers: 3 }, // two thumbs (and a spare) on a phone
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, StoryScene, GameScene, PauseScene, GameOverScene, EndScene],
  });
}
