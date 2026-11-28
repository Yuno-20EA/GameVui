import type { AnchoredQuestion } from '@ielts-quest/shared';
import type { JSX } from 'react';
import type { QuestionComponentProps, QuestionInteraction } from './types.js';

type MatchInfoQuestion = Extract<AnchoredQuestion, { type: 'match_info' }>;

function MatchInfoComponent({
  question,
  disabled,
  onSubmit,
}: QuestionComponentProps<MatchInfoQuestion>): JSX.Element {
  return (
    <div className="flex flex-wrap gap-2">
      {question.paragraphLabels.map((label) => (
        <button
          key={label}
          type="button"
          disabled={disabled}
          onClick={() => {
            onSubmit(label);
          }}
          className="px-4 py-2 rounded-lg border border-slate-600/80 bg-slate-800/80 text-slate-100 text-xs sm:text-sm font-semibold transition hover:border-cyan-400 hover:bg-cyan-500/15 disabled:opacity-50 cursor-pointer"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export const MatchInfoInteraction: QuestionInteraction<MatchInfoQuestion, string> = {
  type: 'match_info',
  render: (props) => <MatchInfoComponent {...props} />,
  validateInput: (raw) => (typeof raw === 'string' ? raw.trim() : ''),
  isComplete: (ans) => ans.length > 0,
};
