import type { JSX } from 'react';
import { useGameStore } from '../../stores/useGameStore.js';
import { SpeakingArena } from '../arenas/SpeakingArena.js';
import { WritingArena } from '../arenas/WritingArena.js';
import { FocusArenaSheet } from '../hud/FocusArenaSheet.js';
import { ListeningAudioPlayer } from '../hud/ListeningAudioPlayer.js';
import { PassageCodex } from '../hud/PassageCodex.js';
import { QuestionDock } from '../hud/QuestionDock.js';
import { ReadingSituationOverlay } from '../hud/ReadingSituationOverlay.js';
import { TopHudBar } from '../hud/TopHudBar.js';
import { TopicContextSimulator } from '../hud/TopicContextSimulator.js';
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
  const focusMode = useGameStore((s) => s.focusMode);
  const readingPhase = useGameStore((s) => s.readingPhase);

  const isFocusExercise =
    focusMode &&
    activeSpec !== null &&
    (activeSpec.skill === 'reading' || activeSpec.skill === 'listening');

  const isReadingStoryGate =
    !isFocusExercise &&
    activeSpec?.skill === 'reading' &&
    readingPhase === 'story';

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-20 flex flex-col justify-between ${
        screen === 'arena' && isFocusExercise ? 'bg-slate-950/98' : ''
      }`}
    >
      {screen === 'arena' ? (
        isReadingStoryGate ? (
          <ReadingSituationOverlay />
        ) : (
          <>
            <TopHudBar />
            {activeSpec?.skill === 'writing' ? (
              <div className="flex-1 flex flex-col md:flex-row items-center md:items-end justify-center md:justify-between gap-4 p-4 overflow-hidden">
                <WritingArena />
              </div>
            ) : activeSpec?.skill === 'speaking' ? (
              <div className="flex-1 flex flex-col md:flex-row items-center md:items-end justify-center md:justify-between gap-4 p-4 overflow-hidden">
                <SpeakingArena />
              </div>
            ) : isFocusExercise ? (
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 overflow-hidden max-w-[1440px] w-full mx-auto">
                <div className="flex flex-col gap-3 min-h-0 overflow-hidden">
                  {activeSpec.skill === 'listening' ? (
                    <ListeningAudioPlayer
                      transcript={activeSpec.sourceText}
                      title={activeSpec.title}
                    />
                  ) : null}
                  <PassageCodex />
                </div>
                <FocusArenaSheet />
              </div>
            ) : (
              <div className="flex-1 flex flex-col md:flex-row items-center md:items-end justify-center md:justify-between gap-4 p-4 overflow-hidden">
                <div className="flex flex-col gap-2 w-full md:w-[370px] lg:w-[395px] max-h-full overflow-hidden">
                  <TopicContextSimulator />
                  {activeSpec?.skill === 'listening' ? (
                    <ListeningAudioPlayer
                      transcript={activeSpec.sourceText}
                      title={activeSpec.title}
                    />
                  ) : null}
                  <PassageCodex />
                </div>
                <QuestionDock />
              </div>
            )}
          </>
        )
      ) : null}

      <TitleScreen />
      <CustomForgeModal />
      <OutcomeModal />
    </div>
  );
}
