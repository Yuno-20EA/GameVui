import { CURRENT_LEVEL_SPEC_SCHEMA_VERSION, validateSpec } from '@ielts-quest/shared';
import { describe, expect, it } from 'vitest';
import { getValidatedBuiltInQuests } from '../adapters/FixtureCatalog.js';
import {
  areAllSwitchesMatched,
  areAllWiresConnected,
  buildReadingScenarioPlan,
  computeTraceProjectionProgress,
  isDialInTargetRange,
  isPointWithinDropZone,
} from './readingSituations.js';

describe('readingSituations full-canvas scenario engine', () => {
  it('builds bespoke multi-stage Canvas scenarios for every built-in Reading quest', () => {
    const readingQuests = getValidatedBuiltInQuests('reading');
    expect(readingQuests.length).toBeGreaterThanOrEqual(6);

    for (const quest of readingQuests) {
      const plan = buildReadingScenarioPlan(quest.spec);
      expect(plan.stages.length).toBeGreaterThanOrEqual(3);
      expect(plan.openingBeat.subtitle.en.length).toBeGreaterThan(20);
      expect(plan.openingBeat.subtitle.vi.length).toBeGreaterThan(20);

      for (const stage of plan.stages) {
        expect(stage.instructionBanner.length).toBeGreaterThan(8);
        expect(stage.introSubtitle.en.length).toBeGreaterThan(15);
        expect(stage.introSubtitle.vi.length).toBeGreaterThan(15);
        expect(stage.solvedSubtitle.en.length).toBeGreaterThan(15);
        expect(stage.solvedSubtitle.vi.length).toBeGreaterThan(15);
        expect(stage.vocabUnlocked.word.length).toBeGreaterThan(2);

        // Ensure all interactive Canvas controls stay inside the unobstructed workbench zone
        if (stage.snapConfig) {
          for (const part of stage.snapConfig.parts) {
            expect(part.startY).toBeGreaterThanOrEqual(160);
            expect(part.startY).toBeLessThanOrEqual(515);
          }
          for (const target of stage.snapConfig.targets) {
            expect(target.y).toBeGreaterThanOrEqual(160);
            expect(target.y).toBeLessThanOrEqual(515);
          }
        }
        if (stage.dialConfig) {
          expect(stage.dialConfig.y).toBeGreaterThanOrEqual(160);
          expect(stage.dialConfig.y).toBeLessThanOrEqual(515);
        }
        if (stage.switchConfig) {
          for (const sw of stage.switchConfig.switches) {
            expect(sw.y).toBeGreaterThanOrEqual(160);
            expect(sw.y).toBeLessThanOrEqual(515);
          }
        }
      }
    }
  });

  it('builds distinct Shinkansen 4-stage manufacturing & Maglev scenario', () => {
    const shinkansen = getValidatedBuiltInQuests('reading').find(
      (q) => q.meta.id === 'B65_SHINKANSEN_MAGLEV'
    );
    expect(shinkansen).toBeDefined();
    if (!shinkansen) return;

    const plan = buildReadingScenarioPlan(shinkansen.spec);
    expect(plan.stages).toHaveLength(4);
    expect(plan.stages[0]?.mechanicType).toBe('drag_trace');
    expect(plan.stages[1]?.mechanicType).toBe('drag_snap');
    expect(plan.stages[2]?.mechanicType).toBe('dial_calibrate');
    expect(plan.stages[3]?.mechanicType).toBe('toggle_switch');
  });

  it('validates custom pasted Reading passages with 3 tactile Canvas stages', () => {
    const validated = validateSpec({
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: 'reading',
      targetBand: 6.0,
      title: 'Deep Ocean Hydrothermal Vents',
      sourceText:
        'Hydrothermal vents discharge mineral-rich fluids near tectonic ridges. Chemosynthetic bacteria convert hydrogen sulfide into organic nutrients sustaining blind shrimp.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Chemosynthetic bacteria use hydrogen sulfide to produce nutrients.',
          answer: 'TRUE',
          evidence: {
            ref: 'Paragraph 1',
            exactQuote: 'Chemosynthetic bacteria convert hydrogen sulfide into organic nutrients',
          },
        },
      ],
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const plan = buildReadingScenarioPlan(validated.spec);
    expect(plan.stages).toHaveLength(3);
    expect(plan.stages[0]?.mechanicType).toBe('drag_snap');
    expect(plan.stages[1]?.mechanicType).toBe('wire_connect');
    expect(plan.stages[2]?.mechanicType).toBe('dial_calibrate');
  });

  it('accurately computes snap, trace, dial, switch, and wire completion predicates', () => {
    expect(
      isPointWithinDropZone(740, 310, {
        id: 't1',
        label: 'TARGET',
        x: 742,
        y: 312,
        width: 170,
        height: 76,
        acceptPartId: 'p1',
      })
    ).toBe(true);

    expect(
      isPointWithinDropZone(300, 450, {
        id: 't1',
        label: 'TARGET',
        x: 742,
        y: 312,
        width: 170,
        height: 76,
        acceptPartId: 'p1',
      })
    ).toBe(false);

    const traceProgress = computeTraceProjectionProgress(830, 320, {
      startX: 430,
      startY: 318,
      endX: 850,
      endY: 318,
      handleLabel: 'FSW',
      seamLabel: 'SEAM',
      sparkColorHex: 0xfbbf24,
    });
    expect(traceProgress).toBeGreaterThan(0.92);

    expect(
      isDialInTargetRange(175, {
        label: 'SPEED',
        unit: 'km/h',
        min: 40,
        max: 240,
        initialValue: 80,
        targetMin: 155,
        targetMax: 225,
        targetLabel: 'LIFT',
        x: 640,
        y: 468,
        width: 480,
        accentHex: 0x38bdf8,
      })
    ).toBe(true);

    expect(
      areAllSwitchesMatched(
        { a: true, b: false },
        [
          {
            id: 'a',
            label: 'A',
            onText: 'ON',
            offText: 'OFF',
            x: 400,
            y: 450,
            initialOn: false,
            targetOn: true,
          },
          {
            id: 'b',
            label: 'B',
            onText: 'ON',
            offText: 'OFF',
            x: 600,
            y: 450,
            initialOn: true,
            targetOn: false,
          },
        ]
      )
    ).toBe(true);

    expect(
      areAllWiresConnected(['w1', 'w2'], [
        {
          id: 'w1',
          fromLabel: 'A',
          fromX: 300,
          fromY: 280,
          toLabel: 'B',
          toX: 600,
          toY: 280,
          colorHex: 0x38bdf8,
        },
        {
          id: 'w2',
          fromLabel: 'B',
          fromX: 600,
          fromY: 280,
          toLabel: 'C',
          toX: 900,
          toY: 280,
          colorHex: 0x10b981,
        },
      ])
    ).toBe(true);
  });
});
