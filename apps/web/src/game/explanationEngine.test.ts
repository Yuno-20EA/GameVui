import { validateSpec, type LevelSpec } from '@ielts-quest/shared';
import { describe, expect, it } from 'vitest';
import { buildAnswerExplanation, gradeFocusBatch } from './explanationEngine.js';

function makeSampleSpec(): LevelSpec {
  const res = validateSpec({
    schemaVersion: 1,
    skill: 'reading',
    targetBand: 6.5,
    title: 'Shinkansen Aerodynamics & Maglev',
    sourceText:
      '[A] Engineers molded the Shinkansen nose like a kingfisher beak to prevent sonic booms inside narrow tunnels. [B] At speeds above 150 km/h, superconducting magnets lift the train ten centimeters off the track.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'The Shinkansen nose design was inspired by a bird to reduce tunnel noise.',
        answer: 'TRUE',
        explanation:
          'Đoạn A nêu rõ mũi tàu mô phỏng mỏ chim bói cá để ngăn tiếng nổ áp suất trong hầm.',
        mistakeTip: 'Chú ý cụm "like a kingfisher beak to prevent sonic booms".',
        evidence: {
          ref: 'Paragraph A',
          exactQuote:
            'Engineers molded the Shinkansen nose like a kingfisher beak to prevent sonic booms',
        },
      },
      {
        id: 'q2',
        type: 'gap_fill',
        prompt: 'Above 150 km/h, superconducting _____ raise the train ten centimeters.',
        maxWords: 1,
        answer: 'magnets',
        explanation:
          'Chỗ trống cần danh từ số nhiều khớp với động từ "raise" và nguyên văn "superconducting magnets".',
        mistakeTip: 'Không điền quá 1 từ hoặc chọn nhầm "track".',
        evidence: {
          ref: 'Paragraph B',
          exactQuote: 'superconducting magnets lift the train ten centimeters off the track',
        },
      },
    ],
  });
  if (!res.ok) {
    throw new Error('Invalid test fixture');
  }
  return res.spec;
}

describe('explanationEngine & Focus Mode batch grading', () => {
  it('describes reason when correct and pinpoints mistake when wrong', () => {
    const spec = makeSampleSpec();
    const q1 = spec.questions[0];
    const q2 = spec.questions[1];
    expect(q1).toBeDefined();
    expect(q2).toBeDefined();
    if (!q1 || !q2) return;

    const rightExp = buildAnswerExplanation(q1, 'TRUE', true);
    expect(rightExp.isCorrect).toBe(true);
    expect(rightExp.mistakeAnalysis).toBeNull();
    expect(rightExp.steps.length).toBe(3);
    expect(rightExp.steps[2].tone).toBe('correct');
    expect(rightExp.summaryReason).toContain('chim bói cá');

    const wrongTfng = buildAnswerExplanation(q1, 'false', false);
    expect(wrongTfng.userAnswerDisplay).toBe('FALSE');
    expect(wrongTfng.expectedAnswerDisplay).toBe('TRUE');
    expect(wrongTfng.mistakeAnalysis ?? '').toContain('TRUE và FALSE');

    const wrongExp = buildAnswerExplanation(
      q2,
      'superconducting magnets',
      false,
      'Exceeded word limit of 1'
    );
    expect(wrongExp.isCorrect).toBe(false);
    expect(wrongExp.mistakeAnalysis).not.toBeNull();
    expect(wrongExp.mistakeAnalysis ?? '').toContain('quá số từ cho phép');
    expect(wrongExp.steps[0].tone).toBe('error');
    expect(wrongExp.steps[2].tone).toBe('correct');
  });

  it('scores all draft answers together for deferred checking in Focus Mode', () => {
    const spec = makeSampleSpec();
    const result = gradeFocusBatch(
      spec,
      {
        q1: 'TRUE',
        q2: 'track',
      },
      'exam',
      2
    );

    expect(result.totalCount).toBe(2);
    expect(result.correctCount).toBe(1);
    expect(result.hpRemaining).toBe(1);
    expect(result.attempts[0]?.isCorrect).toBe(true);
    expect(result.attempts[1]?.isCorrect).toBe(false);
    expect(result.explanationsByQuestionId['q2']?.isCorrect).toBe(false);
    expect(result.explanationsByQuestionId['q2']?.mistakeAnalysis ?? '').toContain('track');
  });
});
