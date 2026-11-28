import type { AnchoredQuestion } from '@ielts-quest/shared';
import type { JSX } from 'react';
import type { QuestionComponentProps, QuestionInteraction } from './types.js';

type TfngQuestion = Extract<AnchoredQuestion, { type: 'tfng' }>;

function TfngComponent({
  question,
  disabled,
  onSubmit,
}: QuestionComponentProps<TfngQuestion>): JSX.Element {
  const isYesNo = question.answer === 'YES' || question.answer === 'NO';
  const choices: readonly { value: string; label: string }[] = isYesNo
    ? [
        { value: 'YES', label: 'YES' },
        { value: 'NO', label: 'NO' },
        { value: 'NOT_GIVEN', label: 'NOT GIVEN' },
      ]
    : [
        { value: 'TRUE', label: 'TRUE' },
        { value: 'FALSE', label: 'FALSE' },
        { value: 'NOT_GIVEN', label: 'NOT GIVEN' },
      ];

  return (
    <div className="grid grid-cols-3 gap-2.5">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          disabled={disabled}
          onClick={() => {
            onSubmit(choice.value);
          }}
          className="px-3 py-2.5 rounded-lg border border-slate-600/80 bg-slate-800/80 text-slate-100 text-xs sm:text-sm font-semibold tracking-wide transition hover:border-cyan-400 hover:bg-cyan-500/15 hover:shadow-[0_0_14px_rgba(56,189,248,0.3)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

export const TfngInteraction: QuestionInteraction<TfngQuestion, string> = {
  type: 'tfng',
  render: (props) => <TfngComponent {...props} />,
  validateInput: (raw) => (typeof raw === 'string' ? raw.trim().toUpperCase() : ''),
  isComplete: (ans) => ans.length > 0,
};
