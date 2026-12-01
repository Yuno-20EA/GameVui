import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Flame,
  Home,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import type { JSX } from 'react';
import { resolveWritingTaskType } from '../../game/classmateEngine.js';
import { computeOutcomeAnalytics, getHeroPortraitPath } from '../../game/combatUtils.js';
import { BADGE_CATALOG } from '../../game/progressionEngine.js';
import { useGameStore } from '../../stores/useGameStore.js';

export function OutcomeModal(): JSX.Element | null {
  const screen = useGameStore((s) => s.screen);
  const selectedHero = useGameStore((s) => s.selectedHero);
  const activeSpec = useGameStore((s) => s.activeSpec);
  const realmName = useGameStore((s) => s.realmName);
  const attempts = useGameStore((s) => s.attempts);
  const mode = useGameStore((s) => s.mode);
  const maxCombo = useGameStore((s) => s.maxCombo);
  const newlyUnlockedBadges = useGameStore((s) => s.newlyUnlockedBadges);
  const mistakeVault = useGameStore((s) => s.mistakeVault);
  const writingGrade = useGameStore((s) => s.writingGrade);
  const speakingTurnGrade = useGameStore((s) => s.speakingTurnGrade);
  const storyUnlockedVocab = useGameStore((s) => s.storyUnlockedVocab);
  const hpCurrent = useGameStore((s) => s.hpCurrent);
  const hpMax = useGameStore((s) => s.hpMax);
  const questCatalog = useGameStore((s) => s.questCatalog);
  const retryCurrentQuest = useGameStore((s) => s.retryCurrentQuest);
  const advanceToNextStage = useGameStore((s) => s.advanceToNextStage);
  const setScreen = useGameStore((s) => s.setScreen);
  const setTitleTab = useGameStore((s) => s.setTitleTab);

  if (screen !== 'outcome' || !activeSpec) {
    return null;
  }

  const analytics = computeOutcomeAnalytics({
    spec: activeSpec,
    attempts,
    hpCurrent,
    hpMax,
    mode,
    writingGrade,
    speakingTurnGrade,
  });

  const stageIdx = questCatalog.findIndex((q) => q.spec.sourceHash === activeSpec.sourceHash);
  const stageNumber = stageIdx >= 0 ? stageIdx + 1 : 1;
  const totalStages = Math.max(1, questCatalog.length);
  const unlockedBadgeDefs = BADGE_CATALOG.filter((b) => newlyUnlockedBadges.includes(b.id));

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-slate-900 border border-cyan-500/45 shadow-2xl overflow-hidden">
        {/* Victory / Defeat Header + Stars */}
        <div className="p-6 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/35 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={getHeroPortraitPath(selectedHero)}
              alt={selectedHero}
              className="w-14 h-14 rounded-xl border border-cyan-500/40 bg-slate-950 p-0.5 object-contain pixelated shrink-0"
            />
            {analytics.isVictory ? (
              <Award className="w-8 h-8 text-amber-400 shrink-0" />
            ) : (
              <ShieldAlert className="w-8 h-8 text-rose-400 shrink-0" />
            )}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-400">
                {`Màn ${String(stageNumber)} / ${String(totalStages)} • ${realmName}`}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {analytics.isVictory ? 'Quest Cleared!' : 'Out of HP — Defeated'}
              </h2>
              <p className="text-xs text-slate-300">{activeSpec.title}</p>
            </div>
          </div>

          {/* Star Rating & Points */}
          <div className="text-right space-y-1">
            <div
              className="flex items-center justify-end gap-1"
              aria-label={`${String(analytics.stars)} out of 3 stars`}
            >
              {[1, 2, 3].map((idx) => {
                const earned = idx <= analytics.stars;
                return (
                  <Star
                    key={idx}
                    className={`w-6 h-6 transition-transform ${
                      earned
                        ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                        : 'text-slate-700'
                    }`}
                  />
                );
              })}
            </div>
            <div className="text-sm font-bold text-cyan-300 tabular-nums">
              {`Estimate: Band ${analytics.estimatedBand.toFixed(1)} (±${analytics.uncertainty.toFixed(1)})`}
            </div>
            <div className="text-xs text-amber-300 font-mono font-bold tabular-nums">
              {`${analytics.points.toLocaleString()} PTS • `}
              <span className="text-slate-300 font-sans font-normal">
                {activeSpec.skill === 'writing' || activeSpec.skill === 'speaking'
                  ? `HP ${String(hpCurrent)}/${String(hpMax)}`
                  : `Score ${String(analytics.correctCount)}/${String(analytics.totalCount)} • HP ${String(hpCurrent)}/${String(hpMax)}`}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Diagnostic & Vocabulary Summary */}
        <div className="p-5 overflow-y-auto codex-scroll space-y-5">
          {/* Newly Unlocked Badges Celebration */}
          {unlockedBadgeDefs.length > 0 ? (
            <section
              data-testid="newly-unlocked-badges"
              className="rounded-xl border border-amber-400/50 bg-amber-950/30 p-3.5 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Huy Hiệu Mới Mở Khóa!</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {unlockedBadgeDefs.map((badge) => (
                  <div
                    key={badge.id}
                    className="rounded-lg bg-slate-950/80 border border-amber-500/35 px-3 py-2 text-xs"
                  >
                    <div className="font-bold text-amber-200">{badge.name}</div>
                    <div className="text-slate-300">{badge.description}</div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Quick Stat Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="rounded-lg bg-slate-950/75 border border-slate-800 p-3">
              <div className="text-slate-400 uppercase font-semibold">Số Màn</div>
              <div className="text-base font-bold text-white mt-0.5 tabular-nums">
                {`Stage ${String(stageNumber)}/${String(totalStages)}`}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/75 border border-slate-800 p-3">
              <div className="text-slate-400 uppercase font-semibold">Điểm Đạt Được</div>
              <div className="text-base font-bold text-amber-300 mt-0.5 tabular-nums">
                {`${analytics.points.toLocaleString()} PTS`}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/75 border border-slate-800 p-3">
              <div className="text-slate-400 uppercase font-semibold">Độ Chính Xác</div>
              <div className="text-base font-bold text-emerald-400 mt-0.5 tabular-nums">
                {activeSpec.skill === 'writing' || activeSpec.skill === 'speaking'
                  ? `Band ${analytics.estimatedBand.toFixed(1)}`
                  : `${String(analytics.accuracyPercent)}% (${String(analytics.correctCount)}/${String(analytics.totalCount)})`}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/75 border border-slate-800 p-3">
              <div className="text-slate-400 uppercase font-semibold">Max Combo</div>
              <div className="text-base font-bold text-amber-300 mt-0.5 tabular-nums inline-flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-400" />
                {`x${String(maxCombo)}`}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/75 border border-slate-800 p-3">
              <div className="text-slate-400 uppercase font-semibold">Mục Tiêu Band</div>
              <div className="text-base font-bold text-cyan-300 mt-0.5 tabular-nums">
                {`Band ${activeSpec.targetBand.toFixed(1)}`}
              </div>
            </div>
          </div>

          {/* Skill Rubric Summary (Writing / Speaking) */}
          {activeSpec.skill === 'writing' && writingGrade ? (
            <div className="space-y-2 text-xs text-slate-200">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {resolveWritingTaskType(activeSpec) === 'task1'
                  ? 'Writing Task 1 Rubric Summary'
                  : 'Writing Task 2 Rubric Summary'}
              </div>
              <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/20 p-3 space-y-2">
                <div>{`${
                  resolveWritingTaskType(activeSpec) === 'task1'
                    ? 'Task Achievement'
                    : 'Task Response'
                }: ${writingGrade.criteria.taskResponse.toFixed(1)} | Coherence: ${writingGrade.criteria.coherenceAndCohesion.toFixed(1)} | Lexical: ${writingGrade.criteria.lexicalResource.toFixed(1)} | Grammar: ${writingGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)}`}</div>
                <div className="text-slate-300">{writingGrade.feedback}</div>
              </div>
            </div>
          ) : activeSpec.skill === 'speaking' && speakingTurnGrade ? (
            <div className="space-y-2 text-xs text-slate-200">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Speaking Oral Assessment Summary
              </div>
              <div className="rounded-lg border border-teal-500/30 bg-teal-950/20 p-3 space-y-2">
                <div>{`Fluency: ${speakingTurnGrade.criteria.fluencyAndCoherence.toFixed(1)} | Lexical: ${speakingTurnGrade.criteria.lexicalResource.toFixed(1)} | Grammar: ${speakingTurnGrade.criteria.grammaticalRangeAndAccuracy.toFixed(1)} | Pronunciation: Not Evaluated (v1)`}</div>
                <div className="text-slate-300">{speakingTurnGrade.feedback}</div>
              </div>
            </div>
          ) : null}

          {/* 1. Lỗi sai cần sửa chữa */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Lỗi Sai Cần Sửa Chữa</span>
            </div>
            {analytics.mistakes.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-3 text-xs text-emerald-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Không có lỗi sai nào! Bạn đã nắm chắc toàn bộ dẫn chứng trong màn này.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {analytics.mistakes.map((m) => (
                  <div
                    key={m.questionId}
                    className="rounded-lg border border-rose-500/35 bg-rose-950/25 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-slate-100">{m.prompt}</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      <span className="text-rose-300">{`Bạn chọn: ${m.userAnswer}`}</span>
                      <span className="text-emerald-300 font-semibold">{`Đáp án đúng: ${m.expectedAnswer}`}</span>
                    </div>
                    <div className="text-slate-300 italic">{`[${m.evidenceRef}] "${m.exactQuote}"`}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Tập trung ôn luyện những gì */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Compass className="w-3.5 h-3.5" />
              <span>Trọng Tâm Cần Luyện</span>
            </div>
            <ul className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 space-y-1.5 text-xs text-slate-200">
              {analytics.focusAreas.map((item, i) => (
                <li key={String(i)} className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 3. Từ vựng mới nổi bật từ bài & cốt truyện */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Từ Vựng Học Thuật Đáng Chú Ý</span>
            </div>
            {storyUnlockedVocab.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {storyUnlockedVocab.map((v) => (
                  <div
                    key={`story-${v.word}`}
                    className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-2.5 text-xs space-y-0.5"
                  >
                    <div className="font-bold text-amber-300 capitalize">{v.word}</div>
                    <div className="text-slate-300">{v.meaningVi}</div>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {analytics.vocabulary.map((v) => (
                <div
                  key={v.word}
                  className="rounded-lg border border-slate-800 bg-slate-950/75 p-2.5 text-xs space-y-0.5"
                >
                  <div className="font-bold text-cyan-300 capitalize">{v.word}</div>
                  <div className="text-slate-400 line-clamp-2">{v.contextSnippet}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Evidence Review */}
          {activeSpec.skill !== 'writing' && activeSpec.skill !== 'speaking' ? (
            <section className="space-y-2">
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
            </section>
          ) : null}
        </div>

        {/* Action Footer */}
        <div className="p-4 border-t border-slate-800 flex flex-wrap justify-end gap-2 bg-slate-950/75">
          {mistakeVault.length > 0 || analytics.mistakes.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setTitleTab('vault');
                setScreen('title');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-500/40 bg-rose-950/30 hover:bg-rose-950/50 text-xs font-semibold text-rose-200 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Mở Kho Ôn Lỗi Sai
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setTitleTab('play');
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-cyan-500/40 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-cyan-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry Quest
          </button>
          {analytics.isVictory && questCatalog.length > 1 ? (
            <button
              type="button"
              onClick={() => {
                advanceToNextStage();
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 shadow-lg cursor-pointer"
            >
              Màn Tiếp Theo
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
