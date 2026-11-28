import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { JSX } from 'react';
import { renderQuestionInteraction } from '../../interactions/QuestionRegistry.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function QuestionDock(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const currentIndex = useGameStore((s) => s.currentQuestionIndex);
  const lastReveal = useGameStore((s) => s.lastReveal);
  const guardianName = useGameStore((s) => s.guardianName);
  const submitAnswer = useGameStore((s) => s.submitAnswer);
  const advanceQuestion = useGameStore((s) => s.advanceQuestion);

  if (!activeSpec) {
    return null;
  }

  const question = activeSpec.questions[currentIndex];
  if (!question) {
    return null;
  }

  return (
    <section className="pointer-events-auto w-full md:w-[540px] rounded-xl bg-slate-900/90 backdrop-blur-md border border-cyan-500/35 shadow-2xl p-4 space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-wider text-amber-300">
          Guardian: {guardianName}
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 uppercase font-mono text-[11px] text-cyan-300">
          {question.type}
        </span>
      </div>

      <p className="text-sm sm:text-base font-medium text-slate-100 leading-snug">
        Q{String(currentIndex + 1)}: {question.prompt}
      </p>

      {renderQuestionInteraction(question, lastReveal !== null, submitAnswer)}

      {lastReveal ? (
        <div
          className={`rounded-lg border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            lastReveal.isCorrect
              ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-100'
              : 'bg-rose-950/60 border-rose-500/50 text-rose-100'
          }`}
        >
          <div className="flex items-start gap-2 text-xs">
            {lastReveal.isCorrect ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">
                {lastReveal.isCorrect
                  ? 'Critical Hit! Evidence anchored in Codex.'
                  : 'Counterattack! Review highlighted evidence in Codex.'}
              </div>
              <div className="text-slate-300 mt-0.5 italic">
                &ldquo;{lastReveal.exactQuote}&rdquo;
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              advanceQuestion();
            }}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer"
          >
            Continue
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
