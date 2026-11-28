import type { AnchoredQuestion } from '@ielts-quest/shared';
import type { JSX } from 'react';
import type { QuestionComponentProps, QuestionInteraction } from './types.js';

type MatchHeadingQuestion = Extract<AnchoredQuestion, { type: 'match_heading' }>;

function MatchHeadingComponent({
  question,
  disabled,
  onSubmit,
}: QuestionComponentProps<MatchHeadingQuestion>): JSX.Element {
  return (
    <div className="space-y-2">
      <div className="text-xs font-medium text-amber-300">
        Target Seal: {question.paragraphRef}
      </div>
      <div className="space-y-1.5 max-h-40 overflow-y-auto codex-scroll pr-1">
        {question.headings.map((heading) => (
          <button
            key={heading}
            type="button"
            disabled={disabled}
            onClick={() => {
              onSubmit(heading);
            }}
            className="w-full text-left px-3 py-2 rounded-lg border border-slate-600/80 bg-slate-800/80 text-slate-100 text-xs sm:text-sm transition hover:border-cyan-400 hover:bg-cyan-500/15 disabled:opacity-50 cursor-pointer"
          >
            {heading}
          </button>
        ))}
      </div>
    </div>
  );
}

export const MatchHeadingInteraction: QuestionInteraction<MatchHeadingQuestion, string> = {
  type: 'match_heading',
  render: (props) => <MatchHeadingComponent {...props} />,
  validateInput: (raw) => (typeof raw === 'string' ? raw.trim() : ''),
  isComplete: (ans) => ans.length > 0,
};
