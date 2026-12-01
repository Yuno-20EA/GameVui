import {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  type GradeWritingRequest,
  type SpeakingTurnRequest,
} from '@ielts-quest/shared';
import type {
  GenerateLevelPromptInput,
  LlmClient,
  LlmGenerationResult,
} from './LlmClient.js';

/**
 * Deterministic offline LlmClient (default LLM_MODE=fixture, $0 API cost).
 */
export class FixtureLlmClient implements LlmClient {
  public readonly mode = 'fixture' as const;

  public generateLevelSpec(input: GenerateLevelPromptInput): Promise<LlmGenerationResult> {
    const sentences = input.normalizedSourceText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 16);

    const first =
      sentences[0] ??
      input.normalizedSourceText.slice(0, Math.min(input.normalizedSourceText.length, 140));
    const second = sentences[1] ?? first;
    const keywordMatch = /[a-zA-Z]{5,}/.exec(second);
    const gapWord = keywordMatch?.[0] ?? 'evidence';
    const masked = second.replace(gapWord, '_____');

    const rawPayload = {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: input.skill,
      targetBand: input.targetBand,
      title: input.title ?? 'Academic Quest Passage',
      sourceText: input.normalizedSourceText,
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: `Based on the passage, this claim holds true: "${first}"`,
          answer: 'TRUE',
          evidence: {
            ref: 'Section 1',
            exactQuote: first,
          },
        },
        {
          id: 'q2',
          type: 'gap_fill',
          prompt: `Complete the statement from the source: ${masked}`,
          maxWords: 1,
          answer: gapWord,
          evidence: {
            ref: 'Section 2',
            exactQuote: second,
          },
        },
      ],
    };

    return Promise.resolve({
      rawPayload,
      model: 'fixture-deterministic-v1',
      inputTokens: 0,
      outputTokens: 0,
      costUsd: '0.000000',
    });
  }

  public gradeWriting(input: GradeWritingRequest): Promise<LlmGenerationResult> {
    const wordCount = input.essay.trim().split(/\s+/).filter(Boolean).length;
    const isTask1 = input.taskType === 'task1';
    const baseBand = isTask1
      ? wordCount >= 150
        ? 6.5
        : wordCount >= 85
          ? 5.5
          : 4.5
      : wordCount >= 250
        ? 6.5
        : wordCount >= 120
          ? 5.5
          : 4.5;

    const taskTip = isTask1
      ? 'Ensure a clear Overview summarizing key trends alongside exact data comparisons.'
      : 'Expand supporting examples and complex clauses to strengthen your argument.';

    return Promise.resolve({
      rawPayload: {
        isEstimate: true,
        estimatedBand: baseBand,
        bandUncertainty: 0.5,
        criteria: {
          taskResponse: baseBand,
          coherenceAndCohesion: baseBand,
          lexicalResource: baseBand,
          grammaticalRangeAndAccuracy: baseBand,
        },
        feedback: `Fixture ${isTask1 ? 'Task 1' : 'Task 2'} evaluation (${String(wordCount)} words). ${taskTip} Target Band ${Math.min(9.0, baseBand + 1.0).toFixed(1)}.`,
      },
      model: 'fixture-writing-grader-v1',
      inputTokens: 0,
      outputTokens: 0,
      costUsd: '0.000000',
    });
  }

  public generateSpeakingTurn(input: SpeakingTurnRequest): Promise<LlmGenerationResult> {
    const words = input.transcript.trim().split(/\s+/).filter(Boolean).length;
    const band = words >= 30 ? 6.5 : 5.5;

    return Promise.resolve({
      rawPayload: {
        examinerReply: `Thank you for sharing your perspective on ${input.topic}. Could you elaborate on a concrete example from daily life?`,
        grade: {
          isEstimate: true,
          estimatedBand: band,
          bandUncertainty: 0.5,
          criteria: {
            fluencyAndCoherence: band,
            lexicalResource: band,
            grammaticalRangeAndAccuracy: band,
            pronunciation: 'not_evaluated',
          },
          feedback:
            'Fixture estimate only. Pronunciation is explicitly not_evaluated in v1.',
        },
      },
      model: 'fixture-speaking-v1',
      inputTokens: 0,
      outputTokens: 0,
      costUsd: '0.000000',
    });
  }
}
