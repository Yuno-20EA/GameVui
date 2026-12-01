import {
  ArrowRight,
  CheckCircle2,
  Languages,
  LogOut,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { JSX } from 'react';
import { buildReadingScenarioPlan } from '../../game/readingSituations.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function ReadingSituationOverlay(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const readingSubState = useGameStore((s) => s.readingSubState);
  const readingSceneReady = useGameStore((s) => s.readingSceneReady);
  const readingSubtitleMode = useGameStore((s) => s.readingSubtitleMode);
  const storySceneIndex = useGameStore((s) => s.storySceneIndex);
  const storyClearedSceneIds = useGameStore((s) => s.storyClearedSceneIds);
  const soundMuted = useGameStore((s) => s.soundMuted);

  const beginReadingSimulation = useGameStore((s) => s.beginReadingSimulation);
  const nextReadingStage = useGameStore((s) => s.nextReadingStage);
  const jumpToReadingStoryScene = useGameStore((s) => s.jumpToReadingStoryScene);
  const cycleReadingSubtitleMode = useGameStore((s) => s.cycleReadingSubtitleMode);
  const toggleSoundMuted = useGameStore((s) => s.toggleSoundMuted);
  const setScreen = useGameStore((s) => s.setScreen);
  const unlockReadingExam = useGameStore((s) => s.unlockReadingExam);

  if (!activeSpec || activeSpec.skill !== 'reading') {
    return null;
  }

  const plan = buildReadingScenarioPlan(activeSpec);
  const activeStage = plan.stages[storySceneIndex] ?? plan.stages[0];
  if (!activeStage) {
    return null;
  }

  const totalStages = plan.stages.length;
  const clearedCount = storyClearedSceneIds.length;
  const allCleared = clearedCount >= totalStages;

  const activeSubtitle =
    readingSubState === 'intro'
      ? plan.openingBeat.subtitle
      : readingSubState === 'solved'
        ? activeStage.solvedSubtitle
        : activeStage.introSubtitle;

  const subtitleLabel =
    readingSubtitleMode === 'both'
      ? 'EN · VI'
      : readingSubtitleMode === 'en'
        ? 'EN'
        : 'VI';

  return (
    <div
      data-testid="reading-situation-hud"
      data-scene-ready={readingSceneReady ? 'true' : 'false'}
      className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-4"
    >
      {/* Minimal Top Floating Bar */}
      <header className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-cyan-500/35 bg-slate-950/85 px-3 py-1.5 shadow-lg">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="leading-tight">
            <div className="text-xs font-bold text-white truncate max-w-[240px] sm:max-w-[380px]">
              {plan.titleVi}
            </div>
            <div className="text-[11px] font-mono text-cyan-300 tabular-nums">
              {readingSubState === 'intro'
                ? `${plan.heroRoleVi} · Intro`
                : `${activeStage.titleEn} (${String(storySceneIndex + 1)}/${String(totalStages)})`}
            </div>
          </div>
        </div>

        {/* ClassMate-style Top-Right Controls: [EN·VI] [Sound] [Exit] */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="subtitle-mode-btn"
            aria-label={`Subtitle mode: ${subtitleLabel}`}
            onClick={(e) => {
              e.currentTarget.blur();
              cycleReadingSubtitleMode();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950/90 hover:border-cyan-400 text-xs font-mono font-bold text-cyan-200 transition cursor-pointer whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-cyan-400" />
            {subtitleLabel}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={soundMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            onClick={(e) => {
              e.currentTarget.blur();
              toggleSoundMuted();
            }}
            className="p-2 rounded-lg border border-slate-700 bg-slate-950/90 hover:border-cyan-400 text-slate-200 transition cursor-pointer"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-cyan-300" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Exit to Title"
            onClick={(e) => {
              e.currentTarget.blur();
              setScreen('title');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950/90 hover:border-rose-400/70 text-xs font-semibold text-slate-300 hover:text-rose-200 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Bottom Bilingual Subtitle & Progression Card */}
      <footer className="flex justify-center">
        <div
          className={`pointer-events-auto w-full max-w-3xl rounded-xl border px-4 py-3.5 shadow-2xl transition-colors ${
            readingSubState === 'solved'
              ? 'border-emerald-500/60 bg-slate-950/92'
              : 'border-slate-700/90 bg-slate-950/90'
          }`}
        >
          {/* Bilingual Subtitle Lines */}
          <div className="space-y-1">
            {readingSubtitleMode === 'both' || readingSubtitleMode === 'en' ? (
              <p
                data-testid="subtitle-en"
                className="text-sm sm:text-[15px] font-medium text-slate-50 leading-relaxed"
              >
                {activeSubtitle.en}
              </p>
            ) : null}

            {readingSubtitleMode === 'both' || readingSubtitleMode === 'vi' ? (
              <p
                data-testid="subtitle-vi"
                className={`leading-relaxed ${
                  readingSubtitleMode === 'vi'
                    ? 'text-sm sm:text-[15px] font-medium text-slate-100'
                    : 'text-xs sm:text-[13px] text-slate-300'
                }`}
              >
                {activeSubtitle.vi}
              </p>
            ) : null}
          </div>

          {/* Unlocked Academic Concept Strip on Stage Clear */}
          {readingSubState === 'solved' ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 text-xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-mono font-bold text-amber-300">
                {activeStage.vocabUnlocked.word}
              </span>
              <span className="text-emerald-100">{`— ${activeStage.vocabUnlocked.meaningVi}`}</span>
            </div>
          ) : null}

          {/* Step Pips (■ ■ □ □) + Context Action CTA */}
          <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex items-center gap-2"
              aria-label={`Situation progress ${String(clearedCount)} of ${String(totalStages)}`}
            >
              {plan.stages.map((stage, idx) => {
                const isSolved = storyClearedSceneIds.includes(stage.id);
                const isCurrent = readingSubState !== 'intro' && idx === storySceneIndex;
                const canJump = isSolved || idx <= clearedCount;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    disabled={!canJump}
                    title={stage.titleVi}
                    onClick={() => {
                      if (canJump) {
                        jumpToReadingStoryScene(idx);
                      }
                    }}
                    className={`h-3.5 w-6 rounded-sm border transition ${
                      isSolved
                        ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.5)] cursor-pointer'
                        : isCurrent
                          ? 'bg-amber-400 border-amber-200 cursor-pointer'
                          : 'bg-slate-800 border-slate-700 cursor-default'
                    }`}
                  />
                );
              })}
              <span className="ml-1 text-xs font-mono text-slate-400 tabular-nums">
                {`${String(clearedCount)}/${String(totalStages)}`}
              </span>
            </div>

            <div>
              {readingSubState === 'intro' ? (
                <button
                  type="button"
                  data-testid="begin-situation-btn"
                  onClick={() => {
                    beginReadingSimulation();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-lg transition cursor-pointer whitespace-nowrap"
                >
                  <span>{plan.openingBeat.ctaLabelVi}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : allCleared ? (
                <button
                  type="button"
                  data-testid="unlock-reading-exam-btn"
                  onClick={() => {
                    unlockReadingExam();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold shadow-[0_0_18px_rgba(16,185,129,0.45)] transition cursor-pointer whitespace-nowrap"
                >
                  <span>Vào Đề Thi IELTS Reading</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : readingSubState === 'solved' ? (
                <button
                  type="button"
                  data-testid="next-situation-btn"
                  onClick={() => {
                    nextReadingStage();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs sm:text-sm font-bold shadow-lg transition cursor-pointer whitespace-nowrap"
                >
                  <span>Tình huống tiếp theo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <span className="text-xs font-medium text-amber-300/95">
                  Thao tác trực tiếp trên màn hình Canvas phía trên
                </span>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
