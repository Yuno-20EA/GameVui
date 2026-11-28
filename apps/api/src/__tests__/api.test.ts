import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  CreateLevelResponseSchema,
  GradeWritingResponseSchema,
  HealthResponseSchema,
  PublicSamplesResponseSchema,
  SpeakingTurnResponseSchema,
} from '@ielts-quest/shared';
import {
  FixtureLlmClient,
  MemoryL1Cache,
  MemoryRateLimiter,
  TwoTierCacheStore,
  type LlmClient,
} from '../adapters/index.js';
import { createApp } from '../app.js';
import { seedFromDirectories } from '../db/seedRunner.js';
import {
  MemoryLevelSpecStore,
  MemorySessionStore,
  MemoryTelemetryStore,
} from '../repositories/index.js';

const testDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(testDir, '../../../..');

function createTestHarness(overrides?: {
  readonly llmClient?: LlmClient;
  readonly maxPerMin?: number;
  readonly dailyBudgetUsd?: number;
}): {
  readonly app: ReturnType<typeof createApp>;
  readonly levelRepo: MemoryLevelSpecStore;
  readonly sessionRepo: MemorySessionStore;
  readonly telemetryRepo: MemoryTelemetryStore;
} {
  const levelRepo = new MemoryLevelSpecStore();
  const sessionRepo = new MemorySessionStore();
  const telemetryRepo = new MemoryTelemetryStore();
  const cacheStore = new TwoTierCacheStore(new MemoryL1Cache(), levelRepo);
  const llmClient = overrides?.llmClient ?? new FixtureLlmClient();
  const rateLimiter = new MemoryRateLimiter(overrides?.maxPerMin ?? 20);

  const app = createApp({
    corsOrigin: 'http://localhost:5173',
    ipHashSalt: 'test-salt',
    dailyBudgetUsd: overrides?.dailyBudgetUsd ?? 5.0,
    health: {
      llmMode: llmClient.mode,
      llmProvider: 'gemini',
      storage: 'memory',
      cache: 'memory',
    },
    levelRepo,
    sessionRepo,
    telemetryRepo,
    cacheStore,
    llmClient,
    rateLimiter,
  });

  return { app, levelRepo, sessionRepo, telemetryRepo };
}

describe('Hono API Contract Tests (LLM_MODE=fixture)', () => {
  it('returns health status and lists pre-seeded public samples', async () => {
    const { app, levelRepo } = createTestHarness();
    await seedFromDirectories(levelRepo, [resolve(repoRoot, 'fixtures/passages')]);

    const healthRes = await app.request('/api/health');
    expect(healthRes.status).toBe(200);
    const healthParsed = HealthResponseSchema.safeParse(await healthRes.json());
    expect(healthParsed.success).toBe(true);

    const samplesRes = await app.request('/api/levels/samples');
    expect(samplesRes.status).toBe(200);
    const samplesParsed = PublicSamplesResponseSchema.safeParse(await samplesRes.json());
    expect(samplesParsed.success).toBe(true);
    if (samplesParsed.success) {
      expect(samplesParsed.data.samples.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('caches generated levels by normalized sourceHash and logs telemetry', async () => {
    const { app, sessionRepo, telemetryRepo } = createTestHarness();
    const guestId = '01950000-0000-7000-8000-000000000001';
    const rawPassage =
      'Renewable solar microgrids reduce transmission losses across remote rural districts. Engineers combine battery storage with predictive demand scheduling.';

    const res1 = await app.request('/api/levels/reading', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Guest-Id': guestId,
      },
      body: JSON.stringify({
        rawText: rawPassage,
        targetBand: 6.5,
        title: 'Rural Solar Microgrids',
      }),
    });

    expect(res1.status).toBe(200);
    const parsed1 = CreateLevelResponseSchema.safeParse(await res1.json());
    expect(parsed1.success).toBe(true);
    if (!parsed1.success) return;
    expect(parsed1.data.cacheHit).toBe(false);
    expect(parsed1.data.tier).toBe('fixture');

    // Guest session recorded in DB
    const guest = await sessionRepo.findByGuestId(guestId);
    expect(guest?.guestId).toBe(guestId);

    // 2nd call with CRLF & extra whitespace hits L1 cache after normalization
    const res2 = await app.request('/api/levels/reading', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Guest-Id': guestId,
      },
      body: JSON.stringify({
        rawText: `  ${rawPassage.replace(' ', '   ')}\r\n`,
        targetBand: 6.5,
      }),
    });

    expect(res2.status).toBe(200);
    const parsed2 = CreateLevelResponseSchema.safeParse(await res2.json());
    expect(parsed2.success).toBe(true);
    if (parsed2.success) {
      expect(parsed2.data.cacheHit).toBe(true);
      expect(parsed2.data.tier).toBe('l1');
    }

    const logs = telemetryRepo.getAll();
    expect(logs).toHaveLength(2);
    expect(logs[0]?.cacheHit).toBe(false);
    expect(logs[1]?.cacheHit).toBe(true);
  });

  it('retries once when LLM fails evidence anchoring, and returns 422 if retry fails', async () => {
    const baseClient = new FixtureLlmClient();
    const flakySpy = vi
      .spyOn(baseClient, 'generateLevelSpec')
      .mockResolvedValueOnce({
        rawPayload: {
          schemaVersion: 1,
          skill: 'reading',
          targetBand: 6.5,
          title: 'Bad Evidence',
          sourceText: 'The ocean absorbs vast amounts of thermal energy every year.',
          questions: [
            {
              id: 'q1',
              type: 'tfng',
              prompt: 'Test?',
              answer: 'TRUE',
              evidence: { ref: 'P1', exactQuote: 'Hallucinated quote not in passage' },
            },
          ],
        },
        model: 'mock-llm',
        inputTokens: 100,
        outputTokens: 50,
        costUsd: '0.001000',
      });

    const { app } = createTestHarness({ llmClient: baseClient });
    const res = await app.request('/api/levels/reading', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rawText: 'The ocean absorbs vast amounts of thermal energy every single year across the globe.',
        targetBand: 6.5,
      }),
    });

    expect(res.status).toBe(200);
    expect(flakySpy).toHaveBeenCalledTimes(2);

    // Always fail both attempts -> 422 Unprocessable Entity
    const brokenClient: LlmClient = {
      mode: 'fixture',
      generateLevelSpec: () =>
        Promise.resolve({
          rawPayload: { invalid: true },
          model: 'broken',
          inputTokens: 10,
          outputTokens: 10,
          costUsd: '0.000000',
        }),
      gradeWriting: (i) => baseClient.gradeWriting(i),
      generateSpeakingTurn: (i) => baseClient.generateSpeakingTurn(i),
    };

    const brokenHarness = createTestHarness({ llmClient: brokenClient });
    const failRes = await brokenHarness.app.request('/api/levels/reading', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rawText: 'Valid text long enough to trigger generation pipeline in tests.',
        targetBand: 6.5,
      }),
    });
    expect(failRes.status).toBe(422);
  });

  it('enforces rate limiting with 429 status', async () => {
    const { app } = createTestHarness({ maxPerMin: 1 });
    const first = await app.request('/api/levels/samples');
    expect(first.status).toBe(200);

    const second = await app.request('/api/levels/samples');
    expect(second.status).toBe(429);
  });

  it('grades writing with uncertainty and handles speaking without audio storage or pronunciation score', async () => {
    const { app } = createTestHarness();

    const writeRes = await app.request('/api/grade/writing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Discuss the benefits and drawbacks of remote work in modern cities.',
        essay:
          'Remote work has transformed urban labor markets by reducing commuting time and carbon emissions while raising new challenges for team mentorship.',
        targetBand: 6.5,
      }),
    });
    expect(writeRes.status).toBe(200);
    const writeParsed = GradeWritingResponseSchema.safeParse(await writeRes.json());
    expect(writeParsed.success).toBe(true);
    if (writeParsed.success) {
      expect(writeParsed.data.grade.isEstimate).toBe(true);
      expect(writeParsed.data.grade.bandUncertainty).toBeGreaterThan(0);
    }

    const speakRes = await app.request('/api/speaking/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        part: 'part2',
        topic: 'Urban Green Spaces',
        transcript: 'I frequently visit a quiet botanical park near my neighborhood every weekend.',
        targetBand: 6.5,
      }),
    });
    expect(speakRes.status).toBe(200);
    const speakParsed = SpeakingTurnResponseSchema.safeParse(await speakRes.json());
    expect(speakParsed.success).toBe(true);
    if (speakParsed.success) {
      expect(speakParsed.data.grade.criteria.pronunciation).toBe('not_evaluated');
    }

    // Also verify SSE streaming format
    const sseRes = await app.request('/api/speaking/turn', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        part: 'part1',
        topic: 'Reading Habits',
        transcript: 'I prefer reading science articles in the morning.',
      }),
    });
    expect(sseRes.status).toBe(200);
    expect(sseRes.headers.get('content-type')).toContain('text/event-stream');
  });
});
