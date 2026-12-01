import { ArrowRight } from 'lucide-react';
import { useEffect, type JSX } from 'react';
import type { AnchoredQuestion } from '@ielts-quest/shared';
import { buildAnswerExplanation } from '../../game/explanationEngine.js';
import { resolveDimensionProgress } from '../../game/dimensionStory.js';
import { renderQuestionInteraction } from '../../interactions/QuestionRegistry.js';
import { isInteractiveFocusElement } from '../../managers/InputFocusManager.js';
import { useGameStore } from '../../stores/useGameStore.js';
import { ExplanationAnimator } from './ExplanationAnimator.js';

function getQuickSelectOptions(question: AnchoredQuestion): readonly string[] | null {
  switch (question.type) {
    case 'tfng':
      return ['TRUE', 'FALSE', 'NOT GIVEN'];
    case 'mcq':
      return question.options;
    case 'match_heading':
      return question.headings;
    case 'match_info':
      return question.paragraphLabels;
    case 'map_label':
      return question.options ?? null;
    default:
      return null;
  }
}

export function QuestionDock(): JSX.Element | null {
  const screen = useGameStore((s) => s.screen);
  const selectedHero = useGameStore((s) => s.selectedHero);
  const activeSpec = useGameStore((s) => s.activeSpec);
  const currentIndex = useGameStore((s) => s.currentQuestionIndex);
  const attempts = useGameStore((s) => s.attempts);
  const lastReveal = useGameStore((s) => s.lastReveal);
  const guardianName = useGameStore((s) => s.guardianName);
  const focusMode = useGameStore((s) => s.focusMode);
  const customForgeOpen = useGameStore((s) => s.customForgeOpen);
  const contextSimExpanded = useGameStore((s) => s.contextSimExpanded);
  const submitAnswer = useGameStore((s) => s.submitAnswer);
  const advanceQuestion = useGameStore((s) => s.advanceQuestion);

  const question = activeSpec?.questions[currentIndex] ?? null;

  useEffect(() => {
    if (
      screen !== 'arena' ||
      !question ||
      focusMode ||
      customForgeOpen ||
      contextSimExpanded
    ) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as Element | null;
      if (
        isInteractiveFocusElement(target) ||
        isInteractiveFocusElement(document.activeElement)
      ) {
        return;
      }

      if (lastReveal !== null) {
        if (e.key === 'Enter' && target?.tagName !== 'BUTTON') {
          e.preventDefault();
          advanceQuestion();
        }
        return;
      }

      const quickOpts = getQuickSelectOptions(question);
      if (!quickOpts) {
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        const idx = Number(e.key) - 1;
        const chosen = quickOpts[idx];
        if (chosen !== undefined) {
          e.preventDefault();
          submitAnswer(chosen);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    screen,
    question,
    focusMode,
    customForgeOpen,
    contextSimExpanded,
    lastReveal,
    submitAnswer,
    advanceQuestion,
  ]);

  if (!activeSpec || !question) {
    return null;
  }

  const latestAttempt = attempts.find((a) => a.questionId === question.id);
  const explanation = lastReveal
    ? buildAnswerExplanation(
        question,
        latestAttempt?.userAnswer ?? '',
        lastReveal.isCorrect,
        lastReveal.reason
      )
    : null;
  const dimProgress = resolveDimensionProgress(activeSpec, selectedHero, currentIndex, attempts);

  const hasQuickOptions = getQuickSelectOptions(question) !== null;

  return (
    <section className="pointer-events-auto w-full md:w-[540px] max-h-[48vh] overflow-y-auto codex-scroll rounded-xl bg-slate-900/95 border border-cyan-500/35 shadow-2xl p-4 space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-wider text-amber-300 truncate">
          {`Guardian: ${guardianName} · ${dimProgress.activePhase.title}`}
        </span>
        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 uppercase font-mono text-[11px] text-cyan-300 shrink-0">
          {question.type}
        </span>
      </div>

      <p className="text-sm sm:text-base font-medium text-slate-100 leading-snug">
        Q{String(currentIndex + 1)}: {question.prompt}
      </p>

      {renderQuestionInteraction(question, lastReveal !== null, submitAnswer)}

      {explanation ? (
        <div className="space-y-2.5 pt-1">
          <ExplanationAnimator
            explanation={explanation}
            phenomenonInsight={{
              phaseTitle: dimProgress.activePhase.title,
              explanation: dimProgress.activePhase.phenomenonExplanation,
              isResolved: lastReveal?.isCorrect ?? false,
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-400">
              [Enter] Tiếp tục · [E] Mô phỏng
            </span>
            <button
              type="button"
              onClick={() => {
                advanceQuestion();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition cursor-pointer"
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="pt-0.5 text-[11px] font-mono text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
          {hasQuickOptions ? <span>[1–4] Chọn nhanh</span> : null}
          <span>[E] Kích mô phỏng</span>
          <span>[F] Focus Mode</span>
          <span>[M] Âm thanh</span>
        </div>
      )}
    </section>
  );
}
