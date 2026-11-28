import type { AnchoredQuestion } from '@ielts-quest/shared';
import { useState, type JSX, type SyntheticEvent } from 'react';
import type { QuestionComponentProps, QuestionInteraction } from './types.js';

type GapFillQuestion = Extract<AnchoredQuestion, { type: 'gap_fill' }>;

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

function GapFillComponent({
  question,
  disabled,
  onSubmit,
}: QuestionComponentProps<GapFillQuestion>): JSX.Element {
  const [value, setValue] = useState('');
  const words = countWords(value);
  const exceedsLimit = words > question.maxWords;

  const handleSubmit = (event: SyntheticEvent): void => {
    event.preventDefault();
    if (!disabled && words > 0 && !exceedsLimit) {
      onSubmit(value);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">
          Limit: NO MORE THAN {String(question.maxWords)} WORD(S)
        </span>
        <span className={exceedsLimit ? 'text-rose-400 font-semibold' : 'text-cyan-300'}>
          {String(words)} / {String(question.maxWords)} words
        </span>
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            setValue(e.target.value);
          }}
          placeholder="Type missing word(s)..."
          className="dom-overlay-interactive flex-1 rounded-lg bg-slate-800/90 border border-slate-600 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        />
        <button
          type="submit"
          disabled={disabled || words === 0 || exceedsLimit}
          className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
        >
          Cast
        </button>
      </div>
    </form>
  );
}

export const GapFillInteraction: QuestionInteraction<GapFillQuestion, string> = {
  type: 'gap_fill',
  render: (props) => <GapFillComponent {...props} />,
  validateInput: (raw) => (typeof raw === 'string' ? raw.trim() : ''),
  isComplete: (ans) => ans.length > 0,
};
