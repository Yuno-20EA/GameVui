import { useEffect, useRef, type JSX } from 'react';
import type * as Phaser from 'phaser';
import { mountPhaserGame } from '../game/config.js';
import { InputFocusManager } from '../managers/InputFocusManager.js';
import { OverlayRoot } from '../ui/layout/OverlayRoot.js';

export function GameShell(): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);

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
