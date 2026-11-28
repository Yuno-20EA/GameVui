import type { LevelSpec, Skill } from '@ielts-quest/shared';
import type { AnonymousSessionRow } from '../db/schema/sessions.js';

export interface StoredLevelSpec {
  readonly id: string;
  readonly sourceHash: string;
  readonly schemaVersion: number;
  readonly skill: Skill;
  readonly targetBand: string;
  readonly specJson: LevelSpec;
  readonly isPublicSample: boolean;
  readonly hitCount: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface SaveLevelSpecInput {
  readonly id: string;
  readonly sourceHash: string;
  readonly schemaVersion: number;
  readonly skill: Skill;
  readonly targetBand: string;
  readonly specJson: LevelSpec;
  readonly isPublicSample: boolean;
}

export interface ILevelSpecRepository {
  findBySourceHash(
    sourceHash: string,
    schemaVersion: number
  ): Promise<StoredLevelSpec | null>;
  save(entry: SaveLevelSpecInput): Promise<StoredLevelSpec>;
  upsert(entry: SaveLevelSpecInput): Promise<StoredLevelSpec>;
  incrementHitCount(id: string): Promise<void>;
  listPublicSamples(skill?: Skill): Promise<readonly StoredLevelSpec[]>;
}

export interface LogLlmUsageInput {
  readonly id: string;
  readonly requestId: string;
  readonly endpoint: string;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: string;
  readonly latencyMs: number;
  readonly cacheHit: boolean;
  readonly ipHash: string;
}

export interface ITelemetryRepository {
  record(entry: LogLlmUsageInput): Promise<void>;
  getDailyCostUsd(since: Date): Promise<number>;
}

export interface ISessionRepository {
  ensureGuestSession(guestId: string): Promise<AnonymousSessionRow>;
  findByGuestId(guestId: string): Promise<AnonymousSessionRow | null>;
}
