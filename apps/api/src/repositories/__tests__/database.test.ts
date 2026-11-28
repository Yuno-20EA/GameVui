import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateSpec } from '@ielts-quest/shared';
import {
  MemoryL1Cache,
  TwoTierCacheStore,
  makeSpecCacheKey,
} from '../../adapters/index.js';
import { generateUuidV7 } from '../../db/client.js';
import { seedFromDirectories } from '../../db/seedRunner.js';
import { ConflictError } from '../../errors/index.js';
import {
  MemoryLevelSpecStore,
  MemorySessionStore,
  MemoryTelemetryStore,
} from '../index.js';

const testDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(testDir, '../../../../..');

describe('Database Repositories & CacheStore Contracts', () => {
  it('generates monotonic time-ordered UUIDv7 identifiers', () => {
    const id1 = generateUuidV7();
    const id2 = generateUuidV7();
    expect(id1).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(id2 >= id1).toBe(true);
  });

  it('enforces unique (sourceHash, schemaVersion) on LevelSpec repository', async () => {
    const repo = new MemoryLevelSpecStore();
    const validated = validateSpec({
      schemaVersion: 1,
      skill: 'reading',
      targetBand: 6.5,
      title: 'Sample',
      sourceText: 'The sun rises in the east every morning.',
      questions: [
        {
          id: 'q1',
          type: 'tfng',
          prompt: 'Sun rises in the east.',
          answer: 'TRUE',
          evidence: { ref: 'P1', exactQuote: 'The sun rises in the east' },
        },
      ],
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const entry = {
      id: generateUuidV7(),
      sourceHash: validated.spec.sourceHash,
      schemaVersion: validated.spec.schemaVersion,
      skill: validated.spec.skill,
      targetBand: '6.5',
      specJson: validated.spec,
      isPublicSample: false,
    };

    const saved = await repo.save(entry);
    expect(saved.hitCount).toBe(1);

    await expect(
      repo.save({ ...entry, id: generateUuidV7() })
    ).rejects.toThrow(ConflictError);

    await repo.upsert({ ...entry, isPublicSample: true });
    const samples = await repo.listPublicSamples('reading');
    expect(samples).toHaveLength(1);
    expect(samples[0]?.isPublicSample).toBe(true);
  });

  it('coordinates L1 and L2 cache misses, warms L1, and ignores corrupted L1 entries', async () => {
    const l1 = new MemoryL1Cache();
    const l2 = new MemoryLevelSpecStore();
    const cache = new TwoTierCacheStore(l1, l2, 3600);

    const validated = validateSpec({
      schemaVersion: 1,
      skill: 'listening',
      targetBand: 5.5,
      title: 'Campus Tour',
      sourceText: 'Welcome to the university main library open until midnight.',
      questions: [
        {
          id: 'q1',
          type: 'short_answer',
          prompt: 'When does the library close?',
          maxWords: 2,
          answer: 'midnight',
          evidence: { ref: 'Audio 1', exactQuote: 'open until midnight' },
        },
      ],
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const miss = await cache.getSpec(validated.spec.sourceHash, 1);
    expect(miss).toEqual({ hit: false, tier: 'miss', spec: null });

    await l2.save({
      id: generateUuidV7(),
      sourceHash: validated.spec.sourceHash,
      schemaVersion: 1,
      skill: 'listening',
      targetBand: '5.5',
      specJson: validated.spec,
      isPublicSample: true,
    });

    // First lookup hits L2 and warms L1 + increments hitCount
    const l2Hit = await cache.getSpec(validated.spec.sourceHash, 1);
    expect(l2Hit.hit).toBe(true);
    expect(l2Hit.tier).toBe('l2');

    // Second lookup hits L1 directly
    const l1Hit = await cache.getSpec(validated.spec.sourceHash, 1);
    expect(l1Hit.hit).toBe(true);
    expect(l1Hit.tier).toBe('l1');

    // Corrupt L1 JSON -> safely falls back to L2 without crashing
    const key = makeSpecCacheKey(validated.spec.sourceHash, 1);
    await l1.set(key, '{bad-json', 60);
    const fallbackHit = await cache.getSpec(validated.spec.sourceHash, 1);
    expect(fallbackHit.hit).toBe(true);
    expect(fallbackHit.tier).toBe('l2');
  });

  it('tracks guest sessions and LLM telemetry records', async () => {
    const sessions = new MemorySessionStore();
    const telemetry = new MemoryTelemetryStore();

    const guestId = generateUuidV7();
    const created = await sessions.ensureGuestSession(guestId);
    expect(created.guestId).toBe(guestId);
    expect(created.migratedUserId).toBeNull();

    const found = await sessions.findByGuestId(guestId);
    expect(found?.guestId).toBe(guestId);

    await telemetry.record({
      id: generateUuidV7(),
      requestId: 'req-123',
      endpoint: '/api/levels/reading',
      model: 'claude-sonnet-4',
      inputTokens: 1200,
      outputTokens: 600,
      costUsd: '0.012600',
      latencyMs: 840,
      cacheHit: false,
      ipHash: 'a'.repeat(64),
    });
    expect(telemetry.getAll()).toHaveLength(1);
  });

  it('seeds and validates fixture passages and all 4 skill corpus directories deterministically without cold-start failures', async () => {
    const repo = new MemoryLevelSpecStore();
    const dirs = [
      resolve(repoRoot, 'fixtures/passages'),
      resolve(repoRoot, 'corpus/reading'),
      resolve(repoRoot, 'corpus/listening'),
      resolve(repoRoot, 'corpus/writing'),
      resolve(repoRoot, 'corpus/speaking'),
    ];
    const summary = await seedFromDirectories(repo, dirs);

    expect(summary.scannedFiles).toBeGreaterThanOrEqual(19);
    expect(summary.seededCount).toBeGreaterThanOrEqual(19);
    expect(summary.skippedFiles).toHaveLength(0);
    expect(repo.size()).toBeGreaterThanOrEqual(19);

    const readingSamples = await repo.listPublicSamples('reading');
    const listeningSamples = await repo.listPublicSamples('listening');
    const writingSamples = await repo.listPublicSamples('writing');
    const speakingSamples = await repo.listPublicSamples('speaking');
    expect(readingSamples.length).toBeGreaterThanOrEqual(4);
    expect(listeningSamples.length).toBeGreaterThanOrEqual(4);
    expect(writingSamples.length).toBeGreaterThanOrEqual(4);
    expect(speakingSamples.length).toBeGreaterThanOrEqual(4);

    // Running seed again is idempotent via upsert
    const secondRun = await seedFromDirectories(repo, dirs);
    expect(secondRun.seededCount).toBe(summary.seededCount);
    expect(repo.size()).toBeGreaterThanOrEqual(19);
  });
});
