import { describe, expect, it } from 'vitest';
import { getValidatedBuiltInQuests } from '../adapters/FixtureCatalog.js';
import { getDimensionChapterForSpec, resolveDimensionProgress } from './dimensionStory.js';
import { classifyTopicContext, type TopicContextId } from './topicContext.js';

describe('dimensionStory engine', () => {
  it('maps every built-in reading & listening quest to a rich dimensional chapter with hero role, boss, and sequential phases', () => {
    const quests = getValidatedBuiltInQuests();
    for (const quest of quests) {
      const chapter = getDimensionChapterForSpec(quest.spec);
      expect(chapter.towerDimensionTitle.length).toBeGreaterThan(5);
      expect(chapter.heroRoleTitle.length).toBeGreaterThan(5);
      expect(chapter.bossPersonaTitle.length).toBeGreaterThan(3);
      expect(chapter.phases.length).toBeGreaterThanOrEqual(2);
      for (const phase of chapter.phases) {
        expect(phase.phenomenonProblem.length).toBeGreaterThan(10);
        expect(phase.phenomenonExplanation.length).toBeGreaterThan(15);
      }
    }
  });

  it('steps sequentially through all 4 Shinkansen engineering phases from FSW welding to LSM Maglev propulsion', () => {
    const shinkansen = getValidatedBuiltInQuests('reading').find(
      (q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV'
    );
    expect(shinkansen).toBeDefined();
    if (!shinkansen) return;

    const p0 = resolveDimensionProgress(shinkansen.spec, 'lexi', 0, []);
    expect(p0.activePhaseIndex).toBe(0);
    expect(p0.activePhase.id).toBe('shinkansen-fsw');
    expect(p0.activePhase.simStageIndex).toBe(0);

    const p3 = resolveDimensionProgress(shinkansen.spec, 'lexi', 3, [
      { questionId: 'q1', isCorrect: true },
    ]);
    expect(p3.activePhaseIndex).toBe(1);
    expect(p3.activePhase.id).toBe('shinkansen-kingfisher');
    expect(p3.resolvedPhaseIds).toContain('shinkansen-fsw');

    const p6 = resolveDimensionProgress(shinkansen.spec, 'lexi', 6, [
      { questionId: 'q1', isCorrect: true },
      { questionId: 'q4', isCorrect: true },
    ]);
    expect(p6.activePhaseIndex).toBe(2);
    expect(p6.activePhase.id).toBe('shinkansen-levitation');
    expect(p6.activePhase.simStageIndex).toBe(1);

    const p9 = resolveDimensionProgress(shinkansen.spec, 'lexi', 9, [
      { questionId: 'q1', isCorrect: true },
      { questionId: 'q4', isCorrect: true },
      { questionId: 'q7', isCorrect: true },
    ]);
    expect(p9.activePhaseIndex).toBe(3);
    expect(p9.activePhase.id).toBe('shinkansen-lsm');
    expect(p9.resolvedPhaseCount).toBe(3);
  });

  it('classifies marine microplastics and laser interferometry into dedicated dimensional contexts', () => {
    const marine = classifyTopicContext({
      schemaVersion: 1,
      skill: 'listening',
      targetBand: 6.5,
      title: 'Marine Microplastics Field Research Seminar',
      sourceText:
        'Particulate polymers under five millimeters were retrieved using specialized neuston manta nets. High-density polyethylene fragments dominated estuarine samples.',
      sourceHash: 'a'.repeat(64),
      questions: [],
    });
    expect(marine.id satisfies TopicContextId).toBe('marine_microplastics');

    const laser = classifyTopicContext({
      schemaVersion: 1,
      skill: 'listening',
      targetBand: 7.5,
      title: 'Precision Laser Interferometry Colloquium',
      sourceText:
        'Modern optical interferometers detect spatial strains using cryogenic sapphire mirror suspensions and squeezed-light injection.',
      sourceHash: 'b'.repeat(64),
      questions: [],
    });
    expect(laser.id satisfies TopicContextId).toBe('laser_interferometry');
  });
});
