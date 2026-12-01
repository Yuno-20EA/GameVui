import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { JSX } from 'react';
import type { AnchoredQuestion } from '@ielts-quest/shared';
import { useGameStore } from '../../stores/useGameStore.js';
import { ExplanationAnimator } from './ExplanationAnimator.js';

function FocusQuestionControl({
  question,
  draftValue,
  disabled,
  onChange,
}: {
  readonly question: AnchoredQuestion;
  readonly draftValue: string | readonly string[] | undefined;
  readonly disabled: boolean;
  readonly onChange: (val: string | readonly string[]) => void;
}): JSX.Element {
  const stringVal = typeof draftValue === 'string' ? draftValue : '';

  switch (question.type) {
    case 'tfng': {
      const options =
        question.answer === 'YES' || question.answer === 'NO'
          ? (['YES', 'NO', 'NOT_GIVEN'] as const)
          : (['TRUE', 'FALSE', 'NOT_GIVEN'] as const);
      return (
        <div className="grid grid-cols-3 gap-2">
          {options.map((opt) => {
            const active = stringVal === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(opt);
                }}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'border-cyan-400 bg-cyan-600 text-white'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {opt.replace('_', ' ')}
              </button>
            );
          })}
        </div>
      );
    }

    case 'mcq': {
      const isMulti = Array.isArray(question.answer);
      const selectedArr: readonly string[] = Array.isArray(draftValue)
        ? draftValue.filter((item): item is string => typeof item === 'string')
        : [];
      return (
        <div className="space-y-1.5">
          {question.options.map((opt) => {
            const active = isMulti ? selectedArr.includes(opt) : stringVal === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (isMulti) {
                    const next = active
                      ? selectedArr.filter((item) => item !== opt)
                      : [...selectedArr, opt];
                    onChange(next);
                  } else {
                    onChange(opt);
                  }
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'border-cyan-400 bg-cyan-600/25 text-cyan-100'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }

    case 'match_heading':
      return (
        <div className="space-y-1.5">
          {question.headings.map((heading) => {
            const active = stringVal === heading;
            return (
              <button
                key={heading}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(heading);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'border-cyan-400 bg-cyan-600/25 text-cyan-100'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {heading}
              </button>
            );
          })}
        </div>
      );

    case 'match_info':
      return (
        <div className="flex flex-wrap gap-2">
          {question.paragraphLabels.map((label) => {
            const active = stringVal === label;
            return (
              <button
                key={label}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(label);
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                  active
                    ? 'border-cyan-400 bg-cyan-600 text-white'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      );

    case 'map_label': {
      const choices = question.options ?? [];
      if (choices.length > 0) {
        return (
          <div className="flex flex-wrap gap-2">
            {choices.map((opt) => {
              const active = stringVal === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(opt);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                    active
                      ? 'border-cyan-400 bg-cyan-600 text-white'
                      : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        );
      }
      return (
        <input
          type="text"
          value={stringVal}
          disabled={disabled}
          onChange={(e) => {
            onChange(e.target.value);
          }}
          placeholder="Nhập tên vị trí..."
          className="dom-overlay-interactive w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
        />
      );
    }

    case 'gap_fill':
    case 'short_answer': {
      const words = stringVal.trim() ? stringVal.trim().split(/\s+/).length : 0;
      const overLimit = words > question.maxWords;
      return (
        <div className="space-y-1">
          <input
            type="text"
            value={stringVal}
            disabled={disabled}
            onChange={(e) => {
              onChange(e.target.value);
            }}
            placeholder={
              question.type === 'gap_fill'
                ? `Điền tối đa ${String(question.maxWords)} từ...`
                : `Trả lời ngắn (tối đa ${String(question.maxWords)} từ)...`
            }
            className={`dom-overlay-interactive w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-slate-100 focus:outline-none ${
              overLimit
                ? 'border-rose-500 focus:border-rose-400'
                : 'border-slate-700 focus:border-cyan-400'
            }`}
          />
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className={overLimit ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
              {`${String(words)} / ${String(question.maxWords)} words`}
            </span>
          </div>
        </div>
      );
    }
  }
}

export function FocusArenaSheet(): JSX.Element | null {
  const activeSpec = useGameStore((s) => s.activeSpec);
  const focusDraftAnswers = useGameStore((s) => s.focusDraftAnswers);
  const focusSubmitted = useGameStore((s) => s.focusSubmitted);
  const focusExplanations = useGameStore((s) => s.focusExplanations);
  const focusSelectedReviewId = useGameStore((s) => s.focusSelectedReviewId);
  const attempts = useGameStore((s) => s.attempts);
  const setFocusDraftAnswer = useGameStore((s) => s.setFocusDraftAnswer);
  const submitFocusSheet = useGameStore((s) => s.submitFocusSheet);
  const selectFocusReviewQuestion = useGameStore((s) => s.selectFocusReviewQuestion);
  const finishSkillTrial = useGameStore((s) => s.finishSkillTrial);
  const retryCurrentQuest = useGameStore((s) => s.retryCurrentQuest);

  if (!activeSpec) {
    return null;
  }

  const totalCount = activeSpec.questions.length;
  const answeredCount = activeSpec.questions.filter((q) => {
    const val = focusDraftAnswers[q.id];
    if (typeof val === 'string') return val.trim().length > 0;
    if (Array.isArray(val)) return val.length > 0;
    return false;
  }).length;

  const correctCount = attempts.filter((a) => a.isCorrect).length;

  return (
    <section
      data-testid="focus-arena-sheet"
      className="pointer-events-auto flex-1 h-full max-h-[calc(100vh-88px)] flex flex-col rounded-xl bg-slate-900/95 border border-cyan-500/35 shadow-2xl overflow-hidden"
    >
      {/* Focus Header */}
      <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
            Focus Mode · Tập trung Làm bài & Check đáp án sau
          </div>
          <h2 className="text-sm sm:text-base font-bold text-white mt-0.5">
            {`${activeSpec.title} (${String(totalCount)} câu hỏi)`}
          </h2>
        </div>

        {/* Question Status Navigator */}
        <div className="flex flex-wrap items-center gap-1.5">
          {activeSpec.questions.map((q, idx) => {
            const draft = focusDraftAnswers[q.id];
            const hasDraft =
              typeof draft === 'string'
                ? draft.trim().length > 0
                : Array.isArray(draft) && draft.length > 0;
            const exp = focusExplanations[q.id];

            let pillStyle = 'border-slate-700 bg-slate-900 text-slate-400';
            if (focusSubmitted && exp) {
              pillStyle = exp.isCorrect
                ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                : 'border-rose-500/60 bg-rose-950/60 text-rose-300';
            } else if (hasDraft) {
              pillStyle = 'border-cyan-400/70 bg-cyan-950/60 text-cyan-200';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  if (focusSubmitted) {
                    selectFocusReviewQuestion(q.id);
                  }
                  const el = document.getElementById(`focus-q-${q.id}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className={`w-7 h-7 rounded-md border text-[11px] font-mono font-bold transition cursor-pointer ${pillStyle} ${
                  focusSelectedReviewId === q.id ? 'ring-2 ring-amber-400' : ''
                }`}
              >
                {String(idx + 1)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-Submit Summary Banner */}
      {focusSubmitted ? (
        <div className="px-5 py-3 bg-slate-950/75 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Award className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold text-white text-sm tabular-nums">
                {`Kết quả: ${String(correctCount)}/${String(totalCount)} câu đúng `}
              </span>
              <span className="text-slate-300">
                — Bấm vào từng câu bên dưới để xem giải thích Animation và soi bằng chứng trong bài đọc.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                retryCurrentQuest();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm lại
            </button>
            <button
              type="button"
              onClick={() => {
                finishSkillTrial();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
            >
              Xem Tổng Kết Màn
            </button>
          </div>
        </div>
      ) : null}

      {/* Scrollable IELTS Question List */}
      <div className="flex-1 overflow-y-auto codex-scroll p-5 space-y-4">
        {activeSpec.questions.map((question, idx) => {
          const explanation = focusExplanations[question.id];
          const isSelectedForReview = focusSelectedReviewId === question.id;

          return (
            <div
              key={question.id}
              id={`focus-q-${question.id}`}
              className={`rounded-xl border p-4 space-y-3 transition ${
                focusSubmitted && explanation
                  ? explanation.isCorrect
                    ? 'border-emerald-500/40 bg-slate-950/60'
                    : 'border-rose-500/45 bg-slate-950/60'
                  : 'border-slate-800 bg-slate-950/55'
              } ${isSelectedForReview ? 'ring-1 ring-cyan-400/70' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                    {`Câu ${String(idx + 1)} · ${question.type.replace('_', ' ')}`}
                  </div>
                  <p className="text-sm font-medium text-slate-100 leading-snug">
                    {question.prompt}
                  </p>
                </div>

                {focusSubmitted && explanation ? (
                  <button
                    type="button"
                    onClick={() => {
                      selectFocusReviewQuestion(question.id);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                      explanation.isCorrect
                        ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-300'
                        : 'border-rose-500/50 bg-rose-950/50 text-rose-300'
                    }`}
                  >
                    {explanation.isCorrect ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <Eye className="w-3 h-3 ml-0.5" />
                    {explanation.isCorrect ? 'Đúng · Soi bài' : 'Sai · Xem sửa lỗi'}
                  </button>
                ) : null}
              </div>

              <FocusQuestionControl
                question={question}
                draftValue={focusDraftAnswers[question.id]}
                disabled={focusSubmitted}
                onChange={(val) => {
                  setFocusDraftAnswer(question.id, val);
                }}
              />

              {focusSubmitted && explanation && isSelectedForReview ? (
                <ExplanationAnimator explanation={explanation} compact />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Bottom Submit & Check Footer */}
      {!focusSubmitted ? (
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/85 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-300 tabular-nums">
            {`Đã điền `}
            <span className="font-bold text-cyan-300">{String(answeredCount)}</span>
            {` / ${String(totalCount)} câu — Đáp án sẽ được chấm một lượt khi bạn nộp bài.`}
          </div>

          <button
            type="button"
            onClick={() => {
              submitFocusSheet();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shadow-lg transition cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            Nộp bài & Check Đáp Án
          </button>
        </div>
      ) : null}
    </section>
  );
}
