import type { AnchoredQuestion, QuestionType } from '@ielts-quest/shared';
import type { JSX } from 'react';

export interface QuestionComponentProps<TQuestion extends AnchoredQuestion = AnchoredQuestion> {
  readonly question: TQuestion;
  readonly disabled: boolean;
  readonly onSubmit: (answer: unknown) => void;
}

export interface QuestionInteraction<
  TQuestion extends AnchoredQuestion = AnchoredQuestion,
  TAnswer = unknown,
> {
  readonly type: QuestionType;
  render(props: QuestionComponentProps<TQuestion>): JSX.Element;
  validateInput(rawInput: unknown): TAnswer;
  isComplete(currentInput: TAnswer): boolean;
}
