import {
  BookOpen,
  Clock,
  Flame,
  LogOut,
  Shield,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState, type JSX } from 'react';
import { formatExamTimer } from '../../game/combatUtils.js';
import { isInteractiveFocusElement } from '../../managers/InputFocusManager.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function TopHudBar(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const screen = useGameStore((s) => s.screen);
  const hpMax = useGameStore((s) => s.hpMax);
  const hpCurrent = useGameStore((s) => s.hpCurrent);
  const mode = useGameStore((s) => s.mode);
  const realmName = useGameStore((s) => s.realmName);
  const currentIndex = useGameStore((s) => s.currentQuestionIndex);
  const codexOpen = useGameStore((s) => s.codexOpen);
  const focusMode = useGameStore((s) => s.focusMode);
  const soundMuted = useGameStore((s) => s.soundMuted);
  const comboCount = useGameStore((s) => s.comboCount);
  const customForgeOpen = useGameStore((s) => s.customForgeOpen);
  const contextSimExpanded = useGameStore((s) => s.contextSimExpanded);
  const readingPhase = useGameStore((s) => s.readingPhase);
  const storySceneIndex = useGameStore((s) => s.storySceneIndex);

  const toggleCodex = useGameStore((s) => s.toggleCodex);
  const toggleFocusMode = useGameStore((s) => s.toggleFocusMode);
  const toggleSoundMuted = useGameStore((s) => s.toggleSoundMuted);
  const setScreen = useGameStore((s) => s.setScreen);

  const initialSeconds = activeSpec?.skill === 'listening' ? 15 * 60 : 20 * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    setSecondsLeft(activeSpec?.skill === 'listening' ? 15 * 60 : 20 * 60);
  }, [activeSpec]);

  useEffect(() => {
    if (!activeSpec || mode !== 'exam') return;
    if (activeSpec.skill === 'writing' || activeSpec.skill === 'speaking') return;

    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [activeSpec, mode]);

  const supportsFocusMode =
    activeSpec !== null &&
    (activeSpec.skill === 'reading' || activeSpec.skill === 'listening');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (screen !== 'arena' || customForgeOpen || contextSimExpanded) {
        return;
      }
      const target = e.target as Element | null;
      if (
        isInteractiveFocusElement(target) ||
        isInteractiveFocusElement(document.activeElement)
      ) {
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        toggleSoundMuted();
      } else if ((e.key === 'f' || e.key === 'F') && supportsFocusMode) {
        toggleFocusMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    screen,
    customForgeOpen,
    contextSimExpanded,
    supportsFocusMode,
    toggleSoundMuted,
    toggleFocusMode,
  ]);

  if (!activeSpec) {
    return null;
  }

  const hpRatio = hpCurrent / Math.max(1, hpMax);
  const hpColorClass =
    hpRatio > 0.6
      ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.55)]'
      : hpRatio > 0.3
        ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.55)]'
        : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.55)]';

  const showTopTimer =
    mode === 'exam' && (activeSpec.skill === 'reading' || activeSpec.skill === 'listening');

  return (
    <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-950/90 border-b border-cyan-500/25">
      {/* Left: HP Segmented Crystal Bar & Live Combo Streak */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold tracking-wider text-slate-300">HP</span>
          <div className="flex items-center gap-1 ml-1">
            {Array.from({ length: hpMax }).map((_, idx) => {
              const filled = idx < hpCurrent;
              return (
                <div
                  key={idx}
                  className={`h-3 w-5 rounded-sm transition-all ${
                    filled ? hpColorClass : 'bg-slate-800 border border-slate-700'
                  }`}
                />
              );
            })}
          </div>
          <span className="ml-1.5 text-xs font-mono tabular-nums text-slate-200">
            {mode === 'practice' ? '∞' : `${String(hpCurrent)}/${String(hpMax)}`}
          </span>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-900 border border-slate-700 text-cyan-300">
          <Sparkles className="w-3.5 h-3.5" />
          {mode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
        </span>

        {comboCount >= 2 && !focusMode ? (
          <span
            data-testid="combo-badge"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-amber-500/20 border border-amber-400/60 text-amber-200 tabular-nums"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            {`COMBO x${String(comboCount)}`}
          </span>
        ) : null}
      </div>

      {/* Center: Trial / Story Progress */}
      <div className="px-4 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/30 text-xs sm:text-sm font-semibold text-slate-100 tabular-nums">
        {activeSpec.skill === 'reading' && readingPhase === 'story' && !focusMode
          ? `Story Quest Act ${String(storySceneIndex + 1)} — Band ${activeSpec.targetBand.toFixed(1)} ${realmName}`
          : `Trial ${String(currentIndex + 1)} / ${String(activeSpec.questions.length)} — Band ${activeSpec.targetBand.toFixed(1)} ${realmName}`}
      </div>

      {/* Right: Exam Timer, Focus Mode, Mute, Codex & Exit Controls */}
      <div className="flex items-center gap-2">
        {showTopTimer ? (
          <div
            data-testid="exam-timer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold tabular-nums ${
              secondsLeft <= 120
                ? 'border-rose-500/70 bg-rose-950/80 text-rose-200'
                : 'border-slate-700 bg-slate-900 text-slate-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            {formatExamTimer(secondsLeft)}
          </div>
        ) : null}

        {supportsFocusMode ? (
          <button
            type="button"
            tabIndex={-1}
            aria-pressed={focusMode}
            title="Chế độ Focus Mode (Phím F)"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleFocusMode();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              focusMode
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-400/60'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Focus Mode
          </button>
        ) : null}

        <button
          type="button"
          tabIndex={-1}
          aria-label={soundMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
          title={soundMuted ? 'Unmute SFX (M)' : 'Mute SFX (M)'}
          onClick={(e) => {
            e.currentTarget.blur();
            toggleSoundMuted();
          }}
          className="p-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-cyan-200 transition cursor-pointer"
        >
          {soundMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        {!focusMode ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              toggleCodex();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              codexOpen
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Codex
          </button>
        ) : null}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            setScreen('title');
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-300 hover:border-rose-400/60 hover:text-rose-200 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Exit
        </button>
      </div>
    </header>
  );
}
