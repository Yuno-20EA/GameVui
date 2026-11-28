import type { AnchoredQuestion } from '@ielts-quest/shared';
import { useState, type JSX } from 'react';
import type { QuestionComponentProps, QuestionInteraction } from './types.js';

type McqQuestion = Extract<AnchoredQuestion, { type: 'mcq' }>;

function McqComponent({
  question,
  disabled,
  onSubmit,
}: QuestionComponentProps<McqQuestion>): JSX.Element {
  const isMulti = Array.isArray(question.answer);
  const [selected, setSelected] = useState<string[]>([]);

  if (!isMulti) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={disabled}
            onClick={() => {
              onSubmit(option);
            }}
            className="text-left px-3 py-2 rounded-lg border border-slate-600/80 bg-slate-800/80 text-slate-100 text-xs sm:text-sm transition hover:border-cyan-400 hover:bg-cyan-500/15 disabled:opacity-50 cursor-pointer"
          >
            {option}
          </button>
        ))}
      </div>
    );
  }

  const toggle = (option: string): void => {
    setSelected((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {question.options.map((option) => {
          const active = selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              onClick={() => {
                toggle(option);
              }}
              className={`text-left px-3 py-2 rounded-lg border text-xs sm:text-sm transition cursor-pointer ${
                active
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-600/80 bg-slate-800/80 text-slate-200 hover:border-slate-400'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        disabled={disabled || selected.length === 0}
        onClick={() => {
          onSubmit(selected);
        }}
        className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
      >
        Cast Answer ({String(selected.length)} selected)
      </button>
    </div>
  );
}

export const McqInteraction: QuestionInteraction<McqQuestion, string | string[]> = {
  type: 'mcq',
  render: (props) => <McqComponent {...props} />,
  validateInput: (raw) => {
    if (Array.isArray(raw)) {
      return raw.filter((item): item is string => typeof item === 'string');
    }
    return typeof raw === 'string' ? raw : '';
  },
  isComplete: (ans) => (Array.isArray(ans) ? ans.length > 0 : ans.length > 0),
};
