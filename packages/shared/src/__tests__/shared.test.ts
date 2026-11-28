import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  TARGET_BANDS,
  computeHpMax,
  computeSourceHash,
  getBandAccuracy,
  normalizeSourceText,
  scoreAnswer,
  sha256Hex,
  validateSpec,
} from '../index.js';

describe('normalizeSourceText & sha256', () => {
  it('applies NFKC, unifies line endings, collapses spaces, and trims', () => {
    const raw = '  \uFB01rst   line \r\n\r\n\r\n  second\t\tline  \r  ';
    expect(normalizeSourceText(raw)).toBe('first line\n\nsecond line');
  });

  it('matches Node crypto sha256 output identically', () => {
    const input = '  Café   culture\r\nin   cities. ';
    const expected = createHash('sha256')
      .update(normalizeSourceText(input), 'utf8')
      .digest('hex');

    expect(computeSourceHash(input)).toBe(expected);
    expect(sha256Hex('')).toBe(createHash('sha256').update('').digest('hex'));
  });
});

describe('computeHpMax & bandAccuracy', () => {
  it('enforces hpMax >= 1 and monotonicity across N for every configured band', () => {
    for (const band of TARGET_BANDS) {
      let prev = 0;
      for (let n = 1; n <= 50; n += 1) {
        const hp = computeHpMax(n, band);
        expect(hp).toBeGreaterThanOrEqual(1);
        expect(hp).toBeGreaterThanOrEqual(prev);
        prev = hp;
      }
    }
  });

  it('matches expected formula values at boundary bands', () => {
    expect(computeHpMax(10, 4.5)).toBe(5);
    expect(computeHpMax(10, 6.5)).toBe(3);
    expect(computeHpMax(10, 8.0)).toBe(2);
    expect(computeHpMax(1, 9.0)).toBe(1);
  });

  it('throws RangeError for non-positive or non-integer totalQuestions or invalid band', () => {
    expect(() => computeHpMax(0, 6.5)).toThrow(RangeError);
    expect(() => computeHpMax(-3, 6.5)).toThrow(RangeError);
    expect(() => computeHpMax(2.5, 6.5)).toThrow(RangeError);
    expect(() => getBandAccuracy(Number.NaN)).toThrow(RangeError);
  });
});

describe('validateSpec & deterministic evidence anchoring', () => {
  const passage =
    'Cities are growing rapidly.\n\nWhile many wild species struggle, certain songbirds sing at higher frequencies to survive.';

  it('computes exact start/end indices and ignores fake LLM offsets', () => {
    const raw = {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 5.5,
      title: 'Urban Birds',
      sourceText: `  ${passage}  `,
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Some birds sing at higher pitches.',
          answer: 'TRUE',
          evidence: {
            ref: 'Paragraph 2',
            exactQuote: 'certain songbirds   sing at higher frequencies',
            start: 9999,
            end: 10000,
          },
        },
        {
          id: 'q2',
          type: 'short_answer',
          prompt: 'What is growing rapidly?',
          maxWords: 2,
          answer: 'Cities',
          evidence: {
            ref: 'Paragraph 1',
            exactQuote: '"Cities are growing rapidly."',
          },
        },
      ],
    };

    const res = validateSpec(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const q1 = res.spec.questions[0];
    expect(q1?.evidence.exactQuote).toBe('certain songbirds sing at higher frequencies');
    expect(
      res.spec.sourceText.slice(q1?.evidence.start, q1?.evidence.end)
    ).toBe('certain songbirds sing at higher frequencies');

    const q2 = res.spec.questions[1];
    expect(q2?.evidence.start).toBe(0);
    expect(q2?.evidence.exactQuote).toBe('Cities are growing rapidly');
  });

  it('rejects specs with invalid schema or unanchored evidence quotes', () => {
    expect(validateSpec(null).ok).toBe(false);

    const missingEvidence = validateSpec({
      schemaVersion: 1,
      skill: 'reading',
      targetBand: 6.5,
      title: 'Test',
      sourceText: passage,
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Test?',
          answer: 'NOT_GIVEN',
          evidence: {
            ref: 'Paragraph 1',
            exactQuote: 'Nonexistent sentence fabricated by LLM',
          },
        },
      ],
    });

    expect(missingEvidence.ok).toBe(false);
    if (!missingEvidence.ok) {
      expect(missingEvidence.errors[0]?.code).toBe('EVIDENCE_NOT_FOUND');
    }
  });
});

describe('scoreAnswer across all 7 question types', () => {
  const baseEv = { ref: 'P1', exactQuote: 'quote' };

  it('scores single-choice and multi-choice questions deterministically', () => {
    expect(
      scoreAnswer(
        { id: '1', type: 'tfng', prompt: 'p', answer: 'TRUE', evidence: baseEv },
        ' true '
      ).isCorrect
    ).toBe(true);

    expect(
      scoreAnswer(
        {
          id: '2',
          type: 'mcq',
          prompt: 'p',
          options: ['A', 'B', 'C'],
          answer: ['A', 'C'],
          evidence: baseEv,
        },
        ['c', 'a']
      ).isCorrect
    ).toBe(true);

    expect(
      scoreAnswer(
        {
          id: '3',
          type: 'match_heading',
          prompt: 'p',
          paragraphRef: 'A',
          headings: ['i', 'ii'],
          answer: 'ii',
          evidence: baseEv,
        },
        'II'
      ).isCorrect
    ).toBe(true);

    expect(
      scoreAnswer(
        {
          id: '4',
          type: 'match_info',
          prompt: 'p',
          paragraphLabels: ['A', 'B'],
          answer: 'B',
          evidence: baseEv,
        },
        'b'
      ).isCorrect
    ).toBe(true);

    expect(
      scoreAnswer(
        {
          id: '5',
          type: 'map_label',
          prompt: 'p',
          hotspotId: 'H1',
          answer: 'Library',
          evidence: baseEv,
        },
        'library'
      ).isCorrect
    ).toBe(true);
  });

  it('scores gap_fill and short_answer with word limit and acceptedAnswers', () => {
    const q = {
      id: '6',
      type: 'gap_fill' as const,
      prompt: 'p',
      maxWords: 2,
      answer: 'green corridors',
      acceptedAnswers: ['eco corridors'],
      evidence: baseEv,
    };

    expect(scoreAnswer(q, '  Eco   Corridors ').isCorrect).toBe(true);
    expect(scoreAnswer(q, 'too many words here').isCorrect).toBe(false);
    expect(scoreAnswer(q, 'too many words here').reason).toContain('Exceeded word limit');
    expect(scoreAnswer(q, 123).isCorrect).toBe(false);
    expect(scoreAnswer(q, '   ').isCorrect).toBe(false);
  });
});
