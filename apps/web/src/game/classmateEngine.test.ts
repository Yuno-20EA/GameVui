import { describe, expect, it } from 'vitest';
import { getValidatedBuiltInQuests } from '../adapters/FixtureCatalog.js';
import {
  buildListeningCinematicCues,
  buildReadingStoryScenes,
  evaluateSpeakingTurnCombo,
  evaluateTranslationTokens,
  findCinematicCueAtProgress,
  getSpeakingDuelProfile,
  getWritingTaskConfig,
  resolveWritingTaskType,
} from './classmateEngine.js';

describe('classmateEngine 4-skill game logic', () => {
  it('builds sequential Story Vocab scenes for every Reading quest before IELTS exam unlock', () => {
    const readingQuests = getValidatedBuiltInQuests('reading');
    expect(readingQuests.length).toBeGreaterThanOrEqual(4);

    for (const q of readingQuests) {
      const scenes = buildReadingStoryScenes(q.spec);
      expect(scenes.length).toBeGreaterThanOrEqual(2);
      for (const scene of scenes) {
        expect(scene.vocabWord.length).toBeGreaterThan(2);
        expect(scene.options).toContain(scene.correctOption);
      }
    }

    const shinkansen = readingQuests.find((q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV');
    expect(shinkansen).toBeDefined();
    if (!shinkansen) return;
    const scenes = buildReadingStoryScenes(shinkansen.spec);
    expect(scenes).toHaveLength(4);
    expect(scenes[0]?.vocabWord).toBe('friction stir welding');
    expect(scenes[1]?.vocabWord).toBe('biomimicry');
  });

  it('builds multi-speaker Cinematic Dialogue acts & zone cues for Listening quests', () => {
    const listeningQuests = getValidatedBuiltInQuests('listening');
    expect(listeningQuests.length).toBeGreaterThanOrEqual(2);

    const maglevAudio = listeningQuests.find((q) => q.meta.id === 'B60_LISTENING_MAGLEV_LAB');
    expect(maglevAudio).toBeDefined();
    if (!maglevAudio) return;

    const cues = buildListeningCinematicCues(maglevAudio.spec);
    expect(cues.length).toBeGreaterThanOrEqual(5);
    expect(cues[0]?.zoneLabel).toBe('NORTH BAY');
    expect(cues[2]?.speakerSide).toBe('left');
    expect(cues[4]?.zoneLabel).toBe('EAST WALL');

    const midCue = findCinematicCueAtProgress(cues, 52);
    expect(midCue).not.toBeNull();
    expect(midCue?.actIndex).toBe(1);
  });

  it('supports both Task 1 (SVG chart + 150w) and Task 2 (250w) with 3-round translation mini-game', () => {
    const writingQuests = getValidatedBuiltInQuests('writing');
    const task1 = writingQuests.find((q) => q.meta.id === 'B65_WRITING_RENEWABLE_CHART');
    const task2 = writingQuests.find((q) => q.meta.id === 'B60_WRITING_AUTOMATION');

    expect(task1).toBeDefined();
    expect(task2).toBeDefined();
    if (!task1 || !task2) return;

    expect(resolveWritingTaskType(task1.spec)).toBe('task1');
    expect(resolveWritingTaskType(task2.spec)).toBe('task2');

    const t1Config = getWritingTaskConfig(task1.spec);
    expect(t1Config.minWords).toBe(150);
    expect(t1Config.chartSpec).not.toBeNull();
    expect(t1Config.chartSpec?.series.length).toBe(3);
    expect(t1Config.translationRounds).toHaveLength(3);
    expect(t1Config.ideaCards).toHaveLength(3);

    const round1 = t1Config.translationRounds[0];
    expect(round1).toBeDefined();
    if (!round1) return;
    expect(evaluateTranslationTokens(round1.expectedTokens, round1.expectedTokens).isCorrect).toBe(
      true
    );
    expect(evaluateTranslationTokens(['Overall,'], round1.expectedTokens).isCorrect).toBe(false);

    const t2Config = getWritingTaskConfig(task2.spec);
    expect(t2Config.minWords).toBe(250);
    expect(t2Config.chartSpec).toBeNull();
    expect(t2Config.translationRounds).toHaveLength(3);
  });

  it('computes Speaking RPG Duel combos and detects lexical power-ups', () => {
    const speaking = getValidatedBuiltInQuests('speaking')[0];
    expect(speaking).toBeDefined();
    if (!speaking) return;

    const duel = getSpeakingDuelProfile(speaking.spec);
    expect(duel.parts).toHaveLength(3);
    const part1 = duel.parts[0];
    expect(part1).toBeDefined();
    if (!part1) return;

    const crit = evaluateSpeakingTurnCombo({
      transcript:
        'In my neighborhood, we organized a grassroots initiative to plant trees with a tangible impact.',
      currentCombo: 1,
      estimatedBand: 6.5,
      targetBand: 6.5,
      powerUps: part1.powerUps,
    });
    expect(crit.isCritical).toBe(true);
    expect(crit.nextCombo).toBe(3);
    expect(crit.matchedBoosters).toContain('grassroots initiative');
    expect(crit.damageToComposure).toBeGreaterThan(25);

    const weak = evaluateSpeakingTurnCombo({
      transcript: 'Yes I like parks.',
      currentCombo: 3,
      estimatedBand: 5.0,
      targetBand: 6.5,
      powerUps: part1.powerUps,
    });
    expect(weak.nextCombo).toBe(0);
    expect(weak.isCritical).toBe(false);
  });
});
