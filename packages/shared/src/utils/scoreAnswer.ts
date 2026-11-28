import type { QuestionInput } from '../schemas/levelSpec.js';

export interface ScoreAnswerResult {
  readonly isCorrect: boolean;
  readonly normalizedUserAnswer: string | readonly string[];
  readonly reason?: string;
}

function normalizeToken(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

function scoreStringChoices(
  userInput: unknown,
  expected: string | readonly string[]
): ScoreAnswerResult {
  if (typeof expected === 'string') {
    if (typeof userInput !== 'string') {
      return {
        isCorrect: false,
        normalizedUserAnswer: '',
        reason: 'Expected string answer',
      };
    }

    const normalizedUser = normalizeToken(userInput);
    return {
      isCorrect: normalizedUser === normalizeToken(expected),
      normalizedUserAnswer: normalizedUser,
    };
  }

  if (!Array.isArray(userInput)) {
    return {
      isCorrect: false,
      normalizedUserAnswer: typeof userInput === 'string' ? normalizeToken(userInput) : '',
      reason: 'Expected multiple selections',
    };
  }
  const userSet = new Set(
    userInput
      .filter((item): item is string => typeof item === 'string')
      .map(normalizeToken)
  );
  const expectedSet = new Set(expected.map(normalizeToken));
  const isCorrect =
    userSet.size === expectedSet.size &&
    [...expectedSet].every((ans) => userSet.has(ans));

  return {
    isCorrect,
    normalizedUserAnswer: [...userSet].sort(),
  };
}

function scoreTextWithWordLimit(
  userInput: unknown,
  primaryAnswer: string,
  acceptedAnswers: readonly string[] | undefined,
  maxWords: number
): ScoreAnswerResult {
  if (typeof userInput !== 'string') {
    return {
      isCorrect: false,
      normalizedUserAnswer: '',
      reason: 'Expected text input',
    };
  }

  const normalizedUser = normalizeToken(userInput);
  if (normalizedUser.length === 0) {
    return {
      isCorrect: false,
      normalizedUserAnswer: normalizedUser,
      reason: 'Empty answer',
    };
  }

  if (countWords(normalizedUser) > maxWords) {
    return {
      isCorrect: false,
      normalizedUserAnswer: normalizedUser,
      reason: `Exceeded word limit of ${String(maxWords)}`,
    };
  }

  const validAnswers = [primaryAnswer, ...(acceptedAnswers ?? [])].map(normalizeToken);
  return {
    isCorrect: validAnswers.includes(normalizedUser),
    normalizedUserAnswer: normalizedUser,
  };
}

/**
 * Deterministically grades a user's answer against a validated question specification.
 */
export function scoreAnswer(
  question: QuestionInput,
  userAnswer: unknown
): ScoreAnswerResult {
  switch (question.type) {
    case 'tfng':
    case 'match_heading':
    case 'match_info':
    case 'map_label':
      return scoreStringChoices(userAnswer, question.answer);
    case 'mcq':
      return scoreStringChoices(userAnswer, question.answer);
    case 'gap_fill':
    case 'short_answer':
      return scoreTextWithWordLimit(
        userAnswer,
        question.answer,
        question.acceptedAnswers,
        question.maxWords
      );
  }
}
