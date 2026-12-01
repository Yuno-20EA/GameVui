import * as Phaser from 'phaser';
import type { InputFocusManager } from '../managers/InputFocusManager.js';
import { useGameStore } from '../stores/useGameStore.js';
import { ArenaScene } from './scenes/ArenaScene.js';
import { BootScene } from './scenes/BootScene.js';
import { ReadingSituationScene } from './scenes/ReadingSituationScene.js';

function resolveDesiredSceneKey(): 'ReadingSituationScene' | 'ArenaScene' {
  const state = useGameStore.getState();
  const isReadingSim =
    state.screen === 'arena' &&
    state.activeSpec?.skill === 'reading' &&
    state.readingPhase === 'story' &&
    !state.focusMode;
  return isReadingSim ? 'ReadingSituationScene' : 'ArenaScene';
}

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
    audio: {
      noAudio: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [new BootScene(), new ArenaScene(focusManager), new ReadingSituationScene()],
  };

  const game = new Phaser.Game(config);

  const syncScene = (): void => {
    if (game.scene.isActive('BootScene')) {
      return;
    }
    const targetKey = resolveDesiredSceneKey();
    const otherKey = targetKey === 'ReadingSituationScene' ? 'ArenaScene' : 'ReadingSituationScene';
    if (!game.scene.isActive(targetKey)) {
      if (game.scene.isActive(otherKey)) {
        game.scene.stop(otherKey);
      }
      game.scene.start(targetKey);
    }
  };

  const unsub = useGameStore.subscribe((next, prev) => {
    if (
      next.screen !== prev.screen ||
      next.activeSpec !== prev.activeSpec ||
      next.readingPhase !== prev.readingPhase ||
      next.focusMode !== prev.focusMode
    ) {
      syncScene();
    }
  });

  game.events.once(Phaser.Core.Events.DESTROY, () => {
    unsub();
  });

  return game;
}
