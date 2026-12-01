import { useEffect, useRef, type JSX } from 'react';
import type * as Phaser from 'phaser';
import { getValidatedBuiltInQuests } from '../adapters/FixtureCatalog.js';
import { mountPhaserGame } from '../game/config.js';
import { InputFocusManager } from '../managers/InputFocusManager.js';
import { useGameStore } from '../stores/useGameStore.js';
import { OverlayRoot } from '../ui/layout/OverlayRoot.js';

export function GameShell(): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const screen = useGameStore((s) => s.screen);

  useEffect(() => {
    const mappedState =
      screen === 'arena' ? 'playing' : screen === 'outcome' ? 'gameover' : 'title';
    document.body.dataset.state = mappedState;
  }, [screen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && useGameStore.getState().screen === 'title') {
      const firstQuest = getValidatedBuiltInQuests('reading')[0] ?? getValidatedBuiltInQuests()[0];
      if (firstQuest) {
        useGameStore.getState().startQuest(firstQuest.spec, {
          guardianName: firstQuest.meta.guardianName,
          realmName: firstQuest.meta.realmName,
        });
      }
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const focusManager = new InputFocusManager(document);
    let game: Phaser.Game | null = null;

    try {
      game = mountPhaserGame(container, focusManager);
    } catch (err: unknown) {
      console.error('Failed to mount Phaser 4 engine:', err);
    }

    return () => {
      focusManager.destroy();
      game?.destroy(true);
    };
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      <div ref={containerRef} className="fixed inset-0 z-0 pixelated" />
      <OverlayRoot />
    </main>
  );
}
