import { validateSpec } from '@ielts-quest/shared';
import { describe, expect, it } from 'vitest';
import {
  clampFrameDeltaMs,
  computeBossHpRatio,
  computeHeroStepX,
  computeOutcomeAnalytics,
  extractAcademicVocabulary,
  filterQuests,
  formatExamTimer,
  getBandTierKey,
  getGuardianPortraitPath,
  getHeroPortraitPath,
  resolveGuardianId,
} from './combatUtils.js';

describe('combatUtils pure game logic', () => {
  it('resolves guardian sprite IDs and portrait asset paths deterministically', () => {
    expect(resolveGuardianId('Distractor Imp')).toBe('imp');
    expect(resolveGuardianId('Heading Golem')).toBe('golem');
    expect(resolveGuardianId('Void of Not Given')).toBe('phantom');
    expect(resolveGuardianId('Echo Arbiter')).toBe('phantom');
    expect(resolveGuardianId('Titan of Syntax')).toBe('titan');

    expect(getHeroPortraitPath('lexi')).toBe('/assets/portraits/lexi.png');
    expect(getGuardianPortraitPath('Heading Golem')).toBe('/assets/portraits/golem.png');
  });

  it('maps targetBand into canonical BandTierFilter keys', () => {
    expect(getBandTierKey(4.5)).toBe('4.5');
    expect(getBandTierKey(5.0)).toBe('4.5');
    expect(getBandTierKey(5.5)).toBe('5.5');
    expect(getBandTierKey(6.0)).toBe('5.5');
    expect(getBandTierKey(6.5)).toBe('6.5');
    expect(getBandTierKey(7.0)).toBe('6.5');
    expect(getBandTierKey(7.5)).toBe('7.5');
    expect(getBandTierKey(8.5)).toBe('7.5');
  });

  it('filters quests by skill and band tier', () => {
    const sample = [
      { id: '1', spec: { skill: 'reading' as const, targetBand: 4.5 } },
      { id: '2', spec: { skill: 'reading' as const, targetBand: 6.5 } },
      { id: '3', spec: { skill: 'listening' as const, targetBand: 6.5 } },
    ];

    expect(filterQuests(sample, 'all', 'all').length).toBe(3);
    expect(filterQuests(sample, 'reading', 'all').length).toBe(2);
    expect(filterQuests(sample, 'all', '6.5').length).toBe(2);
    expect(
      filterQuests(sample, 'reading', '6.5')
        .map((q) => q.id)
        .join(',')
    ).toBe('2');
  });

  it('formats exam timers, computes boss HP ratio, hero portal progression, and clamped delta', () => {
    expect(formatExamTimer(905)).toBe('15:05');
    expect(formatExamTimer(-10)).toBe('00:00');
    expect(computeBossHpRatio(4, 0)).toBe(1);
    expect(computeBossHpRatio(4, 2)).toBe(0.5);
    expect(computeBossHpRatio(4, 5)).toBe(0);
    expect(clampFrameDeltaMs(16.6)).toBe(16.6);
    expect(clampFrameDeltaMs(250)).toBe(50);
    expect(clampFrameDeltaMs(-5)).toBe(0);

    const step0 = computeHeroStepX(500, 1288, 0, 3);
    const step1 = computeHeroStepX(500, 1288, 1, 3);
    const step2 = computeHeroStepX(500, 1288, 2, 3);
    const step3 = computeHeroStepX(500, 1288, 3, 3);
    expect(step0).toBe(500);
    expect(step1).toBeGreaterThan(step0);
    expect(step2).toBeGreaterThan(step1);
    expect(step3).toBe(1200);
  });

  it('computes outcome stars, points, mistakes, focus areas, and vocabulary from passage', () => {
    const validated = validateSpec({
      schemaVersion: 1,
      skill: 'reading',
      targetBand: 6.5,
      title: 'Urban Biodiversity & Acoustic Adaptation',
      sourceText:
        'Metropolitan songbirds demonstrate remarkable resilience in concrete landscapes. Researchers observed heightened frequencies during nocturnal intervals to overcome ambient noise.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Songbirds fail to survive in urban centers.',
          answer: 'FALSE',
          evidence: {
            ref: 'Paragraph 1',
            exactQuote: 'Metropolitan songbirds demonstrate remarkable resilience in concrete landscapes.',
          },
        },
        {
          id: 'q2',
          type: 'gap_fill',
          prompt: 'Birds sing during _____ intervals.',
          maxWords: 1,
          answer: 'nocturnal',
          evidence: {
            ref: 'Paragraph 1',
            exactQuote: 'Researchers observed heightened frequencies during nocturnal intervals',
          },
        },
      ],
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const vocab = extractAcademicVocabulary(validated.spec, 4);
    expect(vocab.length).toBeGreaterThan(0);
    expect(vocab.some((v) => v.word === 'metropolitan' || v.word === 'resilience')).toBe(true);

    const perfect = computeOutcomeAnalytics({
      spec: validated.spec,
      attempts: [
        { questionId: 'q1', isCorrect: true, userAnswer: 'FALSE' },
        { questionId: 'q2', isCorrect: true, userAnswer: 'nocturnal' },
      ],
      hpCurrent: 2,
      hpMax: 2,
      mode: 'exam',
      writingGrade: null,
      speakingTurnGrade: null,
    });
    expect(perfect.stars).toBe(3);
    expect(perfect.mistakes.length).toBe(0);
    expect(perfect.points).toBeGreaterThan(400);

    const partial = computeOutcomeAnalytics({
      spec: validated.spec,
      attempts: [
        { questionId: 'q1', isCorrect: false, userAnswer: 'TRUE' },
        { questionId: 'q2', isCorrect: true, userAnswer: 'nocturnal' },
      ],
      hpCurrent: 1,
      hpMax: 2,
      mode: 'exam',
      writingGrade: null,
      speakingTurnGrade: null,
    });
    expect(partial.stars).toBe(2);
    expect(partial.mistakes.length).toBe(1);
    expect(partial.mistakes[0]?.expectedAnswer).toBe('FALSE');
    expect(partial.focusAreas[0]).toContain('FALSE');
  });
});
