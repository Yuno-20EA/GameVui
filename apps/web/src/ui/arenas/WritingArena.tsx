import { useEffect, useState, type ChangeEvent, type JSX } from 'react';
import { useGameStore } from '../../stores/useGameStore.js';

export function WritingArena(): JSX.Element {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const writingGrade = useGameStore((s) => s.writingGrade);
  const isGrading = useGameStore((s) => s.isGrading);
  const gradingError = useGameStore((s) => s.gradingError);
  const submitWritingEssay = useGameStore((s) => s.submitWritingEssay);
  const finishSkillTrial = useGameStore((s) => s.finishSkillTrial);
  const clearSkillResults = useGameStore((s) => s.clearSkillResults);

  const [essay, setEssay] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(40 * 60);
  const [timerActive, setTimerActive] = useState(true);

  useEffect(() => {
    if (!timerActive || secondsRemaining <= 0) {
      return;
    }
    const intervalId = window.setInterval(() => {
      setSecondsRemaining((s) => Math.max(0, s - 1));
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [timerActive, secondsRemaining]);

  if (!activeSpec) {
    return <div />;
  }

  const words = essay.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const isWordTargetMet = wordCount >= 250;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const handleEssayChange = (e: ChangeEvent<HTMLTextAreaElement>): void => {
    setEssay(e.target.value);
  };

  const handleSubmit = async (): Promise<void> => {
    if (wordCount < 20 || isGrading) {
      return;
    }
    setTimerActive(false);
    await submitWritingEssay(essay);
  };

  const handleRevise = (): void => {
    clearSkillResults();
    setTimerActive(true);
  };

  const remainingWords = Math.max(0, 250 - wordCount);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 pointer-events-auto">
      {/* Top Combat Bar for Writing */}
      <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-slate-100">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Task 2 Essay Challenge
          </span>
          <h2 className="text-lg font-bold text-white">{activeSpec.title}</h2>
        </div>

        <div className="flex items-center gap-3">
          {/* Word Count Meter */}
          <div
            data-testid="writing-word-counter"
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              isWordTargetMet
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                : wordCount >= 150
                  ? 'bg-amber-950/80 border-amber-500/60 text-amber-300'
                  : 'bg-rose-950/80 border-rose-500/60 text-rose-300'
            }`}
          >
            {`${String(wordCount)} / 250 Words${isWordTargetMet ? ' ✓' : ''}`}
          </div>

          {/* Combat Timer */}
          <div
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold ${
              secondsRemaining < 300
                ? 'bg-rose-950/90 border-rose-500 text-rose-300 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {`⏱ ${timeDisplay}`}
          </div>
        </div>
      </div>

      {/* Task Prompt Display */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-md backdrop-blur-sm text-slate-200 text-sm leading-relaxed">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide block mb-1">
          Writing Prompt
        </span>
        {activeSpec.sourceText}
      </div>

      {/* Evaluation Results Card */}
      {writingGrade ? (
        <div className="bg-slate-900/95 border border-indigo-500/50 rounded-xl p-5 shadow-2xl backdrop-blur-md flex flex-col gap-4 text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs uppercase text-indigo-400 font-bold">
                Examiner AI Assessment (Estimated Band)
              </span>
              <div className="text-2xl font-black text-amber-400">
                {`Band ${writingGrade.estimatedBand.toFixed(1)} `}
                <span className="text-xs text-slate-400 font-normal">
                  {`(±${writingGrade.bandUncertainty.toFixed(1)} estimate)`}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRevise}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Refine Essay
              </button>
              <button
                type="button"
                onClick={finishSkillTrial}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition-colors shadow-lg cursor-pointer"
              >
                Complete Quest
              </button>
            </div>
          </div>

          {/* 4 Criteria Bars */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
              <span className="text-xs text-slate-400 block mb-1">Task Response</span>
              <span className="text-lg font-bold text-emerald-400">
                {writingGrade.criteria.taskResponse.toFixed(1)}
              </span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
              <span className="text-xs text-slate-400 block mb-1">Coherence &amp; Cohesion</span>
              <span className="text-lg font-bold text-sky-400">
                {writingGrade.criteria.coherenceAndCohesion.toFixed(1)}
              </span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
              <span className="text-xs text-slate-400 block mb-1">Lexical Resource</span>
              <span className="text-lg font-bold text-amber-400">
                {writingGrade.criteria.lexicalResource.toFixed(1)}
              </span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
              <span className="text-xs text-slate-400 block mb-1">Grammar &amp; Accuracy</span>
              <span className="text-lg font-bold text-purple-400">
                {writingGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Feedback */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3 text-xs leading-relaxed text-slate-300">
            <span className="font-semibold text-indigo-300 block mb-1">Examiner Notes:</span>
            {writingGrade.feedback}
          </div>
        </div>
      ) : (
        /* Essay Editor Area */
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-xl backdrop-blur-md flex flex-col gap-3">
          <label htmlFor="essay-input" className="text-xs font-semibold text-slate-400">
            Compose Your Academic Response:
          </label>
          <textarea
            id="essay-input"
            rows={10}
            value={essay}
            onChange={handleEssayChange}
            placeholder="Type your essay response here... (Write at least 250 words to avoid length penalties)"
            className="dom-overlay-interactive w-full bg-slate-950/90 border border-slate-700 focus:border-amber-500 rounded-lg p-3 text-slate-100 text-sm font-sans focus:outline-none focus:ring-1 focus:ring-amber-500 resize-y leading-relaxed"
          />

          {gradingError ? (
            <div className="p-3 bg-rose-950/80 border border-rose-500/50 rounded-lg text-xs text-rose-300">
              {gradingError}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <span className="text-xs text-slate-400">
              {wordCount < 250
                ? `Need ${String(remainingWords)} more words to unlock full strike power`
                : 'Full power strike unlocked!'}
            </span>

            <button
              type="button"
              disabled={wordCount < 20 || isGrading}
              onClick={() => {
                void handleSubmit();
              }}
              className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all shadow-lg flex items-center gap-2 ${
                wordCount < 20 || isGrading
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 shadow-amber-500/20 cursor-pointer'
              }`}
            >
              {isGrading ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  Evaluating Rubric...
                </>
              ) : (
                '⚔️ Strike Boss (Submit Essay)'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

