import type { JSX } from 'react';
import { useGameStore } from '../../stores/useGameStore.js';
import { SpeakingArena } from '../arenas/SpeakingArena.js';
import { WritingArena } from '../arenas/WritingArena.js';
import { ListeningAudioPlayer } from '../hud/ListeningAudioPlayer.js';
import { PassageCodex } from '../hud/PassageCodex.js';
import { QuestionDock } from '../hud/QuestionDock.js';
import { TopHudBar } from '../hud/TopHudBar.js';
import { CustomForgeModal } from '../screens/CustomForgeModal.js';
import { OutcomeModal } from '../screens/OutcomeModal.js';
import { TitleScreen } from '../screens/TitleScreen.js';

/**
 * Root Tailwind DOM Overlay strictly adhering to pointer-events-none on the container
 * and pointer-events-auto on interactive panels so Phaser canvas remains unobstructed.
 */
export function OverlayRoot(): JSX.Element {
  const screen = useGameStore((s) => s.screen);
  const activeSpec = useGameStore((s) => s.activeSpec);

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between">
      {screen === 'arena' ? (
        <>
          <TopHudBar />
          <div className="flex-1 flex flex-col md:flex-row items-center md:items-end justify-center md:justify-between gap-4 p-4 overflow-hidden">
            {activeSpec?.skill === 'writing' ? (
              <WritingArena />
            ) : activeSpec?.skill === 'speaking' ? (
              <SpeakingArena />
            ) : (
              <>
                <div className="flex flex-col gap-2 max-w-lg w-full">
                  {activeSpec?.skill === 'listening' ? (
                    <ListeningAudioPlayer
                      transcript={activeSpec.sourceText}
                      title={activeSpec.title}
                    />
                  ) : null}
                  <PassageCodex />
                </div>
                <QuestionDock />
              </>
            )}
          </div>
        </>
      ) : null}

      <TitleScreen />
      <CustomForgeModal />
      <OutcomeModal />
    </div>
  );
}
