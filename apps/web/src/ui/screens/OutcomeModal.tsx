import { Award, Home, RotateCcw, ShieldAlert } from 'lucide-react';
import type { JSX } from 'react';
import { useGameStore } from '../../stores/useGameStore.js';

export function OutcomeModal(): JSX.Element | null {
  const screen = useGameStore((s) => s.screen);
  const activeSpec = useGameStore((s) => s.activeSpec);
  const attempts = useGameStore((s) => s.attempts);
  const writingGrade = useGameStore((s) => s.writingGrade);
  const speakingTurnGrade = useGameStore((s) => s.speakingTurnGrade);
  const hpCurrent = useGameStore((s) => s.hpCurrent);
  const hpMax = useGameStore((s) => s.hpMax);
  const retryCurrentQuest = useGameStore((s) => s.retryCurrentQuest);
  const setScreen = useGameStore((s) => s.setScreen);

  if (screen !== 'outcome' || !activeSpec) {
    return null;
  }

  const total = activeSpec.questions.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const isVictory = hpCurrent > 0;
  const accuracy = total > 0 ? correctCount / total : 0;

  const estimatedBand =
    activeSpec.skill === 'writing' && writingGrade
      ? writingGrade.estimatedBand
      : activeSpec.skill === 'speaking' && speakingTurnGrade
        ? speakingTurnGrade.estimatedBand
        : Math.max(4.0, Math.min(9.0, Math.round((4.0 + accuracy * 4.5) * 2) / 2));

  const uncertainty =
    activeSpec.skill === 'writing' && writingGrade
      ? writingGrade.bandUncertainty
      : activeSpec.skill === 'speaking' && speakingTurnGrade
        ? speakingTurnGrade.bandUncertainty
        : 0.5;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isVictory ? (
              <Award className="w-8 h-8 text-amber-400" />
            ) : (
              <ShieldAlert className="w-8 h-8 text-rose-400" />
            )}
            <div>
              <h2 className="text-xl font-bold text-slate-100">
                {isVictory ? 'Quest Cleared!' : 'Out of HP — Defeated'}
              </h2>
              <p className="text-xs text-slate-400">{activeSpec.title}</p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-sm font-bold text-cyan-300">
              {`Estimate: Band ${estimatedBand.toFixed(1)} (±${uncertainty.toFixed(1)})`}
            </div>
            <div className="text-xs text-slate-400">
              {activeSpec.skill === 'writing' || activeSpec.skill === 'speaking'
                ? `HP ${String(hpCurrent)}/${String(hpMax)}`
                : `Score ${String(correctCount)}/${String(total)} • HP ${String(hpCurrent)}/${String(hpMax)}`}
            </div>
          </div>
        </div>

        <div className="p-5 overflow-y-auto codex-scroll space-y-3">
          {activeSpec.skill === 'writing' && writingGrade ? (
            <div className="space-y-3 text-xs text-slate-200">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Writing Task 2 Rubric Summary
              </div>
              <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/20 p-3 space-y-2">
                <div>{`Task Response: ${writingGrade.criteria.taskResponse.toFixed(1)} | Coherence: ${writingGrade.criteria.coherenceAndCohesion.toFixed(1)} | Lexical: ${writingGrade.criteria.lexicalResource.toFixed(1)} | Grammar: ${writingGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)}`}</div>
                <div className="text-slate-300">{writingGrade.feedback}</div>
              </div>
            </div>
          ) : activeSpec.skill === 'speaking' && speakingTurnGrade ? (
            <div className="space-y-3 text-xs text-slate-200">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Speaking Oral Assessment Summary
              </div>
              <div className="rounded-lg border border-teal-500/30 bg-teal-950/20 p-3 space-y-2">
                <div>{`Fluency: ${speakingTurnGrade.criteria.fluencyAndCoherence.toFixed(1)} | Lexical: ${speakingTurnGrade.criteria.lexicalResource.toFixed(1)} | Grammar: ${speakingTurnGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)} | Pronunciation: Not Evaluated (v1)`}</div>
                <div className="text-slate-300">{speakingTurnGrade.feedback}</div>
              </div>
            </div>
          ) : (
            <>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Evidence Review
              </div>
              {activeSpec.questions.map((q, idx) => {
                const attempt = attempts.find((a) => a.questionId === q.id);
                const ok = attempt?.isCorrect ?? false;
                return (
                  <div
                    key={q.id}
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      ok
                        ? 'border-emerald-500/30 bg-emerald-950/30'
                        : 'border-rose-500/30 bg-rose-950/30'
                    }`}
                  >
                    <div className="font-semibold text-slate-100">
                      {`Q${String(idx + 1)}: ${q.prompt}`}
                    </div>
                    <div className="text-slate-300 italic">
                      {`[${q.evidence.ref}] "${q.evidence.exactQuote}"`}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 flex justify-end gap-2 bg-slate-950/60">
          <button
            type="button"
            onClick={() => {
              setScreen('title');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            Realm Map
          </button>
          <button
            type="button"
            onClick={() => {
              retryCurrentQuest();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry Quest
          </button>
        </div>
      </div>
    </div>
  );
}
