import { validateSpec, type LevelSpec } from '@ielts-quest/shared';
import { describe, expect, it } from 'vitest';
import {
  buildTopicStoryBeat,
  computeComboBonus,
  evaluateUnlockedBadges,
  mergeMistakeVault,
} from './progressionEngine.js';

function makeShinkansenSpec(): LevelSpec {
  const res = validateSpec({
    schemaVersion: 1,
    skill: 'reading',
    targetBand: 6.5,
    title: "High-Speed Rail: Japan's Shinkansen & Maglev Engineering",
    sourceText:
      '[A] Engineers employ friction stir welding (FSW) to fuse double-skin aluminum extrusions seamlessly. [B] Superconducting magnets lift the carriage ten centimeters off the guideway.',
    questions: [
      {
        id: 'q1',
        type: 'tfng',
        prompt: 'FSW fuses double-skin aluminum extrusions.',
        answer: 'TRUE',
        explanation: 'Đoạn A khẳng định kỹ sư dùng hàn FSW để nối đùn nhôm 2 lớp.',
        mistakeTip: 'Đừng nhầm với đinh tán truyền thống.',
        evidence: {
          ref: 'Paragraph A',
          exactQuote: 'Engineers employ friction stir welding (FSW) to fuse double-skin aluminum extrusions',
        },
      },
      {
        id: 'q2',
        type: 'gap_fill',
        prompt: 'Magnets raise the carriage _____ centimeters.',
        maxWords: 1,
        answer: 'ten',
        evidence: {
          ref: 'Paragraph B',
          exactQuote: 'Superconducting magnets lift the carriage ten centimeters off the guideway.',
        },
      },
    ],
  });
  if (!res.ok) {
    throw new Error('Invalid sample spec');
  }
  return res.spec;
}

describe('progressionEngine', () => {
  it('generates topic story beats and stage actions tailored to hero and simulation stage', () => {
    const stage1 = buildTopicStoryBeat('shinkansen_maglev', 'lexi', 0);
    const stage2 = buildTopicStoryBeat('shinkansen_maglev', 'lexi', 1);

    expect(stage1.introHook).toContain('Lexi');
    expect(stage1.activeStageAction).toContain('FSW');
    expect(stage2.activeStageAction).toContain('-269°C');
    expect(stage1.hitReactions.length).toBeGreaterThanOrEqual(2);
  });

  it('computes combo multipliers and bolt tints cleanly', () => {
    expect(computeComboBonus(1).multiplier).toBe(1);
    expect(computeComboBonus(2).label).toContain('x2');
    expect(computeComboBonus(3).multiplier).toBe(2);
    expect(computeComboBonus(5).multiplier).toBe(2.5);
    expect(computeComboBonus(5).label).toContain('OVERDRIVE');
  });

  it('evaluates newly unlocked badges deterministically without duplicates', () => {
    const spec = makeShinkansenSpec();
    const res = evaluateUnlockedBadges({
      existingBadges: ['first_clear'],
      completedQuestsCount: 2,
      clearedSkills: ['reading', 'listening'],
      isVictory: true,
      spec,
      maxCombo: 5,
      usedFocusMode: true,
      estimatedBand: 7.5,
    });

    expect(res.newlyUnlocked).not.toContain('first_clear');
    expect(res.newlyUnlocked).toContain('shinkansen_engineer');
    expect(res.newlyUnlocked).toContain('combo_master_5');
    expect(res.newlyUnlocked).toContain('focus_scholar');
    expect(res.newlyUnlocked).toContain('band_7_climber');
    expect(res.newlyUnlocked).toContain('multi_skill_adept');
  });

  it('logs wrong attempts in Mistake Vault and resolves them once answered correctly', () => {
    const spec = makeShinkansenSpec();
    const afterWrong = mergeMistakeVault([], spec, [
      { questionId: 'q1', isCorrect: false, userAnswer: 'false' },
      { questionId: 'q2', isCorrect: true, userAnswer: 'ten' },
    ]);

    expect(afterWrong.length).toBe(1);
    expect(afterWrong[0]?.userAnswer).toBe('FALSE');
    expect(afterWrong[0]?.expectedAnswer).toBe('TRUE');

    const afterFixed = mergeMistakeVault(afterWrong, spec, [
      { questionId: 'q1', isCorrect: true, userAnswer: 'true' },
    ]);
    expect(afterFixed.length).toBe(0);
  });
});
