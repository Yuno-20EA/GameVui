import * as Phaser from 'phaser';
import type { InputFocusManager } from '../managers/InputFocusManager.js';
import { ArenaScene } from './scenes/ArenaScene.js';
import { BootScene } from './scenes/BootScene.js';

export function mountPhaserGame(
  parentElement: HTMLElement,
  focusManager: InputFocusManager
): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: parentElement,
    width: parentElement.clientWidth || 1280,
    height: parentElement.clientHeight || 720,
    backgroundColor: '#0f172a',
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [new BootScene(), new ArenaScene(focusManager)],
  };

  return new Phaser.Game(config);
}
