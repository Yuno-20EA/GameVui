import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent, type JSX } from 'react';
import {
  evaluateTranslationTokens,
  getWritingTaskConfig,
} from '../../game/classmateEngine.js';
import { useGameStore } from '../../stores/useGameStore.js';
import { WritingTask1Chart } from './WritingTask1Chart.js';

export function WritingArena(): JSX.Element {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const writingPhase = useGameStore((s) => s.writingPhase);
  const writingMiniGameScore = useGameStore((s) => s.writingMiniGameScore);
  const writingGrade = useGameStore((s) => s.writingGrade);
  const isGrading = useGameStore((s) => s.isGrading);
  const gradingError = useGameStore((s) => s.gradingError);
  const setWritingPhase = useGameStore((s) => s.setWritingPhase);
  const recordTranslationSuccess = useGameStore((s) => s.recordTranslationSuccess);
  const submitWritingEssay = useGameStore((s) => s.submitWritingEssay);
  const finishSkillTrial = useGameStore((s) => s.finishSkillTrial);
  const clearSkillResults = useGameStore((s) => s.clearSkillResults);

  const taskConfig = useMemo(
    () => (activeSpec ? getWritingTaskConfig(activeSpec) : null),
    [activeSpec]
  );

  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [roundStatus, setRoundStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [clearedRoundIds, setClearedRoundIds] = useState<string[]>([]);
  const [showIdeaDeck, setShowIdeaDeck] = useState(true);

  const [essay, setEssay] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(
    taskConfig?.timerSeconds ?? 40 * 60
  );
  const [timerActive, setTimerActive] = useState(true);

  useEffect(() => {
    setRoundIdx(0);
    setSelectedTokens([]);
    setRoundStatus('idle');
    setClearedRoundIds([]);
    setEssay('');
    setSecondsRemaining(taskConfig?.timerSeconds ?? 40 * 60);
    setTimerActive(true);
  }, [activeSpec, taskConfig?.timerSeconds]);

  useEffect(() => {
    if (!timerActive || secondsRemaining <= 0 || writingPhase !== 'essay') {
      return;
    }
    const intervalId = window.setInterval(() => {
      setSecondsRemaining((s) => Math.max(0, s - 1));
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [timerActive, secondsRemaining, writingPhase]);

  if (!activeSpec || !taskConfig) {
    return <div />;
  }

  const minWords = taskConfig.minWords;
  const isTask1 = taskConfig.taskType === 'task1';
  const words = essay.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const isWordTargetMet = wordCount >= minWords;

  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const rounds = taskConfig.translationRounds;
  const currentRound = rounds[roundIdx] ?? rounds[0];

  const handleToggleToken = (token: string): void => {
    if (roundStatus === 'correct') return;
    setRoundStatus('idle');
    setSelectedTokens((prev) =>
      prev.includes(token) ? prev.filter((t) => t !== token) : [...prev, token]
    );
  };

  const handleCheckTranslation = (): void => {
    if (!currentRound) return;
    const result = evaluateTranslationTokens(selectedTokens, currentRound.expectedTokens);
    if (result.isCorrect) {
      setRoundStatus('correct');
      if (!clearedRoundIds.includes(currentRound.id)) {
        setClearedRoundIds((prev) => [...prev, currentRound.id]);
        recordTranslationSuccess(currentRound.id);
      }
    } else {
      setRoundStatus('wrong');
    }
  };

  const handleNextRoundOrEssay = (): void => {
    if (roundIdx + 1 < rounds.length) {
      setRoundIdx((i) => i + 1);
      setSelectedTokens([]);
      setRoundStatus('idle');
    } else {
      setWritingPhase('essay');
    }
  };

  const handleInsertSynonym = (phrase: string): void => {
    setEssay((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed.length === 0 ? `${phrase} ` : `${trimmed} ${phrase} `;
    });
  };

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

  const remainingWords = Math.max(0, minWords - wordCount);

  return (
    <div className="w-full max-w-5xl mx-auto max-h-[86vh] overflow-y-auto codex-scroll flex flex-col gap-2.5 pointer-events-auto pr-1">
      {/* Top Bar: Task 1 / Task 2 + Phase Switcher + Word Target + Timer */}
      <div className="bg-slate-950/95 border border-amber-500/40 rounded-xl p-2.5 px-3.5 shadow-xl flex flex-wrap items-center justify-between gap-2 text-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <span>{isTask1 ? 'Academic Task 1 · Chart Report' : 'Task 2 Essay Challenge'}</span>
            <span className="text-slate-500">•</span>
            <span className="text-cyan-300">
              {`Mini-Game Charge: ${String(writingMiniGameScore)}/${String(rounds.length)}`}
            </span>
          </div>
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            {activeSpec.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => {
                setWritingPhase('warmup');
              }}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer whitespace-nowrap ${
                writingPhase === 'warmup'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              1. Dịch Câu &amp; Ý Tưởng
            </button>
            <button
              type="button"
              onClick={() => {
                setWritingPhase('essay');
              }}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer whitespace-nowrap ${
                writingPhase === 'essay'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              2. Viết Bài &amp; Chấm AI
            </button>
          </div>

          <div
            data-testid="writing-word-counter"
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold whitespace-nowrap ${
              isWordTargetMet
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                : wordCount >= Math.round(minWords * 0.6)
                  ? 'bg-amber-950/80 border-amber-500/60 text-amber-300'
                  : 'bg-rose-950/80 border-rose-500/60 text-rose-300'
            }`}
          >
            {`${String(wordCount)} / ${String(minWords)} Words${isWordTargetMet ? ' ✓' : ''}`}
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold whitespace-nowrap ${
              secondsRemaining < 300
                ? 'bg-rose-950/90 border-rose-500 text-rose-300'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            {timeDisplay}
          </div>
        </div>
      </div>

      {/* Task Prompt + Interactive SVG Chart (for Task 1) */}
      <div className="bg-slate-950/95 border border-slate-800 rounded-xl p-2.5 px-3.5 shadow-md text-slate-200 text-xs sm:text-sm leading-relaxed space-y-2">
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide block mb-0.5">
            {isTask1 ? 'IELTS Writing Task 1 Prompt' : 'IELTS Writing Task 2 Prompt'}
          </span>
          <p>{activeSpec.sourceText}</p>
        </div>
        {taskConfig.chartSpec ? <WritingTask1Chart chartSpec={taskConfig.chartSpec} /> : null}
      </div>

      {/* PHASE 1: Academic Sentence Translation Mini-Game + Idea Scaffolding */}
      {writingPhase === 'warmup' && currentRound ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-2.5">
          {/* Left 3 cols: Sentence Translation Mini-Game */}
          <div
            data-testid="writing-translation-minigame"
            className="lg:col-span-3 bg-slate-950/95 border border-cyan-500/40 rounded-xl p-3 shadow-xl space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>{`Mini-Game Dịch Câu Học Thuật · ${currentRound.label}`}</span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {`${String(roundIdx + 1)}/${String(rounds.length)}`}
              </span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3 text-xs text-slate-200">
              <span className="text-[10.5px] uppercase font-bold text-amber-300 block mb-1">
                Ghép cụm từ tiếng Anh tương ứng với ý tiếng Việt:
              </span>
              <p className="text-sm font-semibold text-white">{currentRound.vietnamesePrompt}</p>
            </div>

            {/* Assembled Sentence Tray */}
            <div className="min-h-14 rounded-lg border border-dashed border-slate-700 bg-slate-900/75 p-2.5 flex flex-wrap items-center gap-1.5">
              {selectedTokens.length === 0 ? (
                <span className="text-xs text-slate-400">
                  Nhấn vào các mảnh cụm từ bên dưới theo đúng thứ tự ngữ pháp...
                </span>
              ) : (
                selectedTokens.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => {
                      handleToggleToken(tok);
                    }}
                    className="px-2.5 py-1 rounded-md border border-cyan-400/60 bg-cyan-950/60 text-xs font-semibold text-cyan-100 cursor-pointer"
                  >
                    {tok}
                  </button>
                ))
              )}
            </div>

            {/* Choice Tokens */}
            <div className="flex flex-wrap gap-2">
              {currentRound.choiceTokens.map((tok) => {
                const picked = selectedTokens.includes(tok);
                return (
                  <button
                    key={tok}
                    type="button"
                    disabled={picked}
                    onClick={() => {
                      handleToggleToken(tok);
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                      picked
                        ? 'border-slate-800 bg-slate-900/40 text-slate-600 cursor-default'
                        : 'border-slate-700 bg-slate-900 hover:border-amber-400 text-slate-100'
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>

            {roundStatus === 'correct' ? (
              <div className="rounded-lg border border-emerald-500/45 bg-emerald-950/40 p-2.5 text-xs text-emerald-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Chính xác! +1 Combo Charge cho bài viết</span>
                </div>
                <p>{currentRound.grammarTip}</p>
              </div>
            ) : roundStatus === 'wrong' ? (
              <div className="rounded-lg border border-rose-500/45 bg-rose-950/40 p-2.5 text-xs text-rose-200">
                Thứ tự hoặc cụm từ chưa khớp hoàn toàn (cẩn thận cụm bẫy!). Hãy thử điều chỉnh lại.
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedTokens([]);
                  setRoundStatus('idle');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xếp lại
              </button>

              <div className="flex items-center gap-2">
                {roundStatus !== 'correct' ? (
                  <button
                    type="button"
                    disabled={selectedTokens.length === 0}
                    onClick={handleCheckTranslation}
                    className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      selectedTokens.length === 0
                        ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    Kiểm Tra Câu
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextRoundOrEssay}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer"
                  >
                    {roundIdx + 1 < rounds.length ? 'Câu Tiếp Theo' : 'Vào Viết Bài'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  data-testid="skip-to-essay-btn"
                  onClick={() => {
                    setWritingPhase('essay');
                  }}
                  className="px-3 py-2 rounded-lg border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-bold text-amber-200 cursor-pointer whitespace-nowrap"
                >
                  Viết Bài Ngay →
                </button>
              </div>
            </div>
          </div>

          {/* Right 2 cols: Idea & Synonym Deck Preview */}
          <div className="lg:col-span-2 bg-slate-950/95 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span>Gợi Ý Dàn Ý &amp; Từ Vựng Band 7.5+</span>
            </div>
            <div className="space-y-2">
              {taskConfig.ideaCards.map((card) => (
                <div
                  key={card.id}
                  className="rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 text-xs space-y-1.5"
                >
                  <div className="font-bold text-cyan-300">{card.section}</div>
                  <p className="text-slate-300 leading-relaxed">{card.outlinePoint}</p>
                  <div className="flex flex-wrap gap-1">
                    {card.c1Synonyms.map((syn) => (
                      <span
                        key={syn}
                        className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-amber-200 font-medium"
                      >
                        {syn}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : writingGrade ? (
        /* Evaluation Results Card */
        <div className="bg-slate-950/95 border border-indigo-500/50 rounded-xl p-5 shadow-2xl flex flex-col gap-4 text-slate-100">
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

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">
                {isTask1 ? 'Task Achievement' : 'Task Response'}
              </span>
              <span className="text-lg font-bold text-emerald-400">
                {writingGrade.criteria.taskResponse.toFixed(1)}
              </span>
            </div>
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">Coherence &amp; Cohesion</span>
              <span className="text-lg font-bold text-sky-400">
                {writingGrade.criteria.coherenceAndCohesion.toFixed(1)}
              </span>
            </div>
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">Lexical Resource</span>
              <span className="text-lg font-bold text-amber-400">
                {writingGrade.criteria.lexicalResource.toFixed(1)}
              </span>
            </div>
            <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
              <span className="text-xs text-slate-400 block mb-1">Grammar &amp; Accuracy</span>
              <span className="text-lg font-bold text-purple-400">
                {writingGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs leading-relaxed text-slate-300">
            <span className="font-semibold text-indigo-300 block mb-1">Examiner Notes:</span>
            {writingGrade.feedback}
          </div>
        </div>
      ) : (
        /* PHASE 2: Essay Editor + Clickable Idea/Synonym Scaffolding */
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3.5">
          <div
            className={`${
              showIdeaDeck ? 'lg:col-span-3' : 'lg:col-span-5'
            } bg-slate-950/95 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col gap-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="essay-input" className="text-xs font-semibold text-slate-300">
                {isTask1
                  ? 'Compose Your Task 1 Report (Min 150 Words):'
                  : 'Compose Your Academic Response (Min 250 Words):'}
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowIdeaDeck((v) => !v);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 text-[11px] font-semibold text-amber-300 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3 h-3" />
                {showIdeaDeck ? 'Ẩn Gợi Ý' : 'Hiện Gợi Ý & Từ Đồng Nghĩa'}
              </button>
            </div>

            <textarea
              id="essay-input"
              rows={9}
              value={essay}
              onChange={handleEssayChange}
              placeholder={
                isTask1
                  ? 'Type your Task 1 chart report here... (Write at least 150 words including an Overview)'
                  : 'Type your essay response here... (Write at least 250 words to avoid length penalties)'
              }
              className="dom-overlay-interactive w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-lg p-3 text-slate-100 text-sm font-sans focus:outline-none focus:ring-1 focus:ring-amber-500 resize-y leading-relaxed"
            />

            {gradingError ? (
              <div className="p-3 bg-rose-950/80 border border-rose-500/50 rounded-lg text-xs text-rose-300">
                {gradingError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-400">
                {wordCount < minWords
                  ? `Need ${String(remainingWords)} more words to unlock full strike power`
                  : 'Full power strike unlocked!'}
              </span>

              <button
                type="button"
                disabled={wordCount < 20 || isGrading}
                onClick={() => {
                  void handleSubmit();
                }}
                className={`px-5 py-2.5 rounded-lg font-bold text-xs sm:text-sm transition-all shadow-lg flex items-center gap-2 ${
                  wordCount < 20 || isGrading
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                }`}
              >
                {isGrading ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    Evaluating Rubric...
                  </>
                ) : (
                  <>
                    <Swords className="w-4 h-4" />
                    Strike Boss (Submit Essay)
                  </>
                )}
              </button>
            </div>
          </div>

          {showIdeaDeck ? (
            <div className="lg:col-span-2 bg-slate-950/95 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span>Chèn Nhanh Cụm Từ &amp; Dàn Ý</span>
              </div>
              <div className="space-y-2">
                {taskConfig.ideaCards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-lg border border-slate-800 bg-slate-900 p-2.5 text-xs space-y-1.5"
                  >
                    <div className="font-bold text-cyan-300">{card.section}</div>
                    <p className="text-slate-300">{card.outlinePoint}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {card.c1Synonyms.map((syn) => (
                        <button
                          key={syn}
                          type="button"
                          onClick={() => {
                            handleInsertSynonym(syn);
                          }}
                          title="Nhấn để chèn cụm từ này vào bài viết"
                          className="px-2 py-0.5 rounded bg-slate-950 border border-amber-500/40 hover:border-amber-400 text-[10.5px] font-semibold text-amber-200 cursor-pointer"
                        >
                          {`+ ${syn}`}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
