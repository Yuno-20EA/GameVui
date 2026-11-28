import type { AnchoredQuestion } from '@ielts-quest/shared';
import type { JSX } from 'react';
import { GapFillInteraction } from './GapFillInteraction.js';
import { MapLabelInteraction } from './MapLabelInteraction.js';
import { MatchHeadingInteraction } from './MatchHeadingInteraction.js';
import { MatchInfoInteraction } from './MatchInfoInteraction.js';
import { McqInteraction } from './McqInteraction.js';
import { ShortAnswerInteraction } from './ShortAnswerInteraction.js';
import { TfngInteraction } from './TfngInteraction.js';

/**
 * Pluggable QuestionRegistry mapping every QuestionType to its isolated interaction module.
 * Adding an 8th question type requires adding 1 module here without modifying the game loop.
 */
export function renderQuestionInteraction(
  question: AnchoredQuestion,
  disabled: boolean,
  onSubmit: (answer: unknown) => void
): JSX.Element {
  switch (question.type) {
    case 'tfng':
      return TfngInteraction.render({ question, disabled, onSubmit });
    case 'mcq':
      return McqInteraction.render({ question, disabled, onSubmit });
    case 'gap_fill':
      return GapFillInteraction.render({ question, disabled, onSubmit });
    case 'match_heading':
      return MatchHeadingInteraction.render({ question, disabled, onSubmit });
    case 'match_info':
      return MatchInfoInteraction.render({ question, disabled, onSubmit });
    case 'map_label':
      return MapLabelInteraction.render({ question, disabled, onSubmit });
    case 'short_answer':
      return ShortAnswerInteraction.render({ question, disabled, onSubmit });
  }
}
