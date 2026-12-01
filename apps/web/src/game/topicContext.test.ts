import { validateSpec } from '@ielts-quest/shared';
import { describe, expect, it } from 'vitest';
import { classifyTopicContext, computeTopicTelemetry } from './topicContext.js';

describe('topicContext classification & telemetry', () => {
  it('identifies Shinkansen Maglev passages accurately', () => {
    const validated = validateSpec({
      schemaVersion: 1,
      skill: 'reading',
      targetBand: 6.5,
      title: "Japan's Shinkansen & SCMaglev Propulsion",
      sourceText:
        'Japanese engineers shaped the aerodynamic Shinkansen nose and built superconducting magnetic levitation coils.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Japanese engineers designed an aerodynamic nose for the Shinkansen.',
          answer: 'TRUE',
          evidence: {
            ref: 'Paragraph A',
            exactQuote: 'Japanese engineers shaped the aerodynamic Shinkansen nose',
          },
        },
      ],
    });

    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const profile = classifyTopicContext(validated.spec);
    expect(profile.id).toBe('shinkansen_maglev');
    expect(profile.stages.length).toBe(2);
    expect(profile.stages[0]?.id).toBe('manufacturing');
    expect(profile.stages[1]?.id).toBe('maglev');
  });

  it('switches Shinkansen telemetry from wheel launch to active Maglev at 150 km/h', () => {
    const rolling = computeTopicTelemetry('shinkansen_maglev', 110);
    expect(rolling.primaryMetricValue).toBe('0 mm (Bánh lăn)');

    const flying = computeTopicTelemetry('shinkansen_maglev', 420);
    expect(flying.primaryMetricValue).toContain('mm (Nâng nổi)');
    expect(flying.statusLabel).toContain('MAGLEV ACTIVE');
  });

  it('falls back cleanly to general_academic for unrelated custom topics', () => {
    const validated = validateSpec({
      schemaVersion: 1,
      skill: 'reading',
      targetBand: 6.0,
      title: 'Renaissance Pottery Techniques',
      sourceText:
        'Artisans in northern Italy glazed ceramic bowls using mineral pigments during the sixteenth century.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Italian artisans used mineral pigments on ceramic bowls.',
          answer: 'TRUE',
          evidence: {
            ref: 'Paragraph A',
            exactQuote: 'Artisans in northern Italy glazed ceramic bowls using mineral pigments',
          },
        },
      ],
    });

    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const profile = classifyTopicContext(validated.spec);
    expect(profile.id).toBe('general_academic');
    expect(profile.dynamicConcepts.length).toBeGreaterThanOrEqual(1);
  });
});
