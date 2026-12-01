import { CheckCircle2, RotateCw, Sparkles, XCircle } from 'lucide-react';
import { useState, type JSX } from 'react';
import type { AnimatedExplanation } from '../../game/explanationEngine.js';

export interface PhenomenonInsight {
  readonly phaseTitle: string;
  readonly explanation: string;
  readonly isResolved: boolean;
}

interface ExplanationAnimatorProps {
  readonly explanation: AnimatedExplanation;
  readonly compact?: boolean;
  readonly phenomenonInsight?: PhenomenonInsight;
}

export function ExplanationAnimator({
  explanation,
  compact = false,
  phenomenonInsight,
}: ExplanationAnimatorProps): JSX.Element {
  const [replaySeed, setReplaySeed] = useState(0);

  const isCorrect = explanation.isCorrect;

  return (
    <div
      key={`${explanation.questionId}-${String(replaySeed)}`}
      data-testid="explanation-animator"
      className={`rounded-xl border p-3.5 space-y-3 ${
        isCorrect
          ? 'bg-emerald-950/45 border-emerald-500/45 text-emerald-50'
          : 'bg-rose-950/45 border-rose-500/45 text-rose-50'
      }`}
    >
      {/* Header + Animated Causal Chain Badge + Replay */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {isCorrect ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold leading-snug">{explanation.headline}</div>
            <p className="text-xs text-slate-200 mt-1 leading-relaxed">
              {explanation.summaryReason}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setReplaySeed((n) => n + 1);
          }}
          aria-label="Replay Explanation Animation"
          title="Xem lại hiệu ứng giải thích"
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900/90 hover:border-cyan-400 text-[11px] font-semibold text-cyan-200 transition cursor-pointer"
        >
          <RotateCw className="w-3 h-3" />
          Xem lại
        </button>
      </div>

      {/* Animated SVG Logic Signal Bar */}
      <div className="rounded-lg bg-slate-950/75 border border-slate-800/90 px-3 py-2">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          <span className="text-slate-300 truncate">
            {isCorrect ? '1. Claim' : `1. Chọn: ${explanation.userAnswerDisplay}`}
          </span>
          <span
            aria-hidden="true"
            className={`animate-explain-arrow font-bold ${
              isCorrect ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            ──▶
          </span>
          <span className="text-cyan-300 truncate">{`2. ${explanation.evidenceRef}`}</span>
          <span
            aria-hidden="true"
            className={`animate-explain-arrow font-bold ${
              isCorrect ? 'text-emerald-400' : 'text-emerald-300'
            }`}
          >
            ──▶
          </span>
          <span
            className={`inline-flex items-center gap-1 font-bold truncate ${
              isCorrect ? 'text-emerald-300' : 'text-emerald-300'
            }`}
          >
            <Sparkles className="w-3 h-3 shrink-0" />
            {`3. ${explanation.expectedAnswerDisplay}`}
          </span>
        </div>
      </div>

      {/* 3-Step Staggered Animated Breakdown */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-3'} gap-2`}>
        {explanation.steps.map((step, idx) => {
          const toneStyle =
            step.tone === 'correct'
              ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-100'
              : step.tone === 'error'
                ? 'border-rose-500/45 bg-rose-950/40 text-rose-100'
                : step.tone === 'evidence'
                  ? 'border-cyan-500/40 bg-cyan-950/30 text-cyan-100'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-200';

          const badgeColor =
            step.tone === 'correct'
              ? 'text-emerald-300'
              : step.tone === 'error'
                ? 'text-rose-300'
                : step.tone === 'evidence'
                  ? 'text-cyan-300'
                  : 'text-slate-400';

          return (
            <div
              key={step.stepNumber}
              style={{ animationDelay: `${String(idx * 170)}ms` }}
              className={`animate-explain-step rounded-lg border p-2.5 text-xs space-y-1 ${toneStyle}`}
            >
              <div className={`text-[10px] font-mono font-bold tracking-wider ${badgeColor}`}>
                {`0${String(step.stepNumber)} · ${step.badge}`}
              </div>
              <div className="font-semibold leading-snug">{step.title}</div>
              <div className="text-[11px] text-slate-300 leading-relaxed">
                {step.detail}
              </div>
            </div>
          );
        })}
      </div>

      {phenomenonInsight ? (
        <div
          data-testid="phenomenon-insight"
          className="rounded-lg border border-cyan-500/35 bg-slate-950/75 px-3 py-2 text-[11px] space-y-0.5"
        >
          <div className="font-mono font-bold uppercase tracking-wider text-[10px] text-cyan-300">
            {`Hiện tượng trong không gian · ${phenomenonInsight.phaseTitle}`}
          </div>
          <p className="text-slate-200 leading-relaxed">{phenomenonInsight.explanation}</p>
        </div>
      ) : null}
    </div>
  );
}
