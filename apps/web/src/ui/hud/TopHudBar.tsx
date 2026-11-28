import { BookOpen, LogOut, Shield, Sparkles } from 'lucide-react';
import type { JSX } from 'react';
import { useGameStore } from '../../stores/useGameStore.js';

export function TopHudBar(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const hpMax = useGameStore((s) => s.hpMax);
  const hpCurrent = useGameStore((s) => s.hpCurrent);
  const mode = useGameStore((s) => s.mode);
  const realmName = useGameStore((s) => s.realmName);
  const currentIndex = useGameStore((s) => s.currentQuestionIndex);
  const codexOpen = useGameStore((s) => s.codexOpen);
  const toggleCodex = useGameStore((s) => s.toggleCodex);
  const setScreen = useGameStore((s) => s.setScreen);

  if (!activeSpec) {
    return null;
  }

  const hpRatio = hpCurrent / Math.max(1, hpMax);
  const hpColorClass =
    hpRatio > 0.6
      ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]'
      : hpRatio > 0.3
        ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
        : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.6)]';

  return (
    <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-950/75 backdrop-blur-md border-b border-cyan-500/20">
      {/* Left: HP Segmented Crystal Bar */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700">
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
          <span className="ml-1.5 text-xs font-mono text-slate-200">
            {mode === 'practice' ? '∞' : `${String(hpCurrent)}/${String(hpMax)}`}
          </span>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-900/80 border border-slate-700 text-cyan-300">
          <Sparkles className="w-3.5 h-3.5" />
          {mode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
        </span>
      </div>

      {/* Center: Trial Progress Pill */}
      <div className="px-4 py-1.5 rounded-full bg-slate-900/90 border border-cyan-500/30 text-xs sm:text-sm font-semibold text-slate-100 shadow-inner">
        Trial {String(currentIndex + 1)} / {String(activeSpec.questions.length)} — Band{' '}
        {activeSpec.targetBand.toFixed(1)} {realmName}
      </div>

      {/* Right: Codex & Exit Controls */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            toggleCodex();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
            codexOpen
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
              : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-slate-500'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Codex
        </button>

        <button
          type="button"
          onClick={() => {
            setScreen('title');
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/90 text-xs font-semibold text-slate-300 hover:border-rose-400/60 hover:text-rose-200 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Exit
        </button>
      </div>
    </header>
  );
}
