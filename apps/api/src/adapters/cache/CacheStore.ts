import { LevelSpecSchema, type LevelSpec } from '@ielts-quest/shared';
import type { Redis } from 'ioredis';
import { AppDatabaseError } from '../../errors/index.js';
import type {
  ILevelSpecRepository,
  SaveLevelSpecInput,
} from '../../repositories/index.js';

const DEFAULT_CACHE_TTL_SECONDS = 86_400;

export function makeSpecCacheKey(sourceHash: string, schemaVersion: number): string {
  return `cache:spec:${sourceHash}:${String(schemaVersion)}`;
}

export function makeDedupLockKey(sourceHash: string): string {
  return `dedup:hash:${sourceHash}`;
}

export function makeRateLimitKey(ipHash: string): string {
  return `rl:ip:${ipHash}`;
}

export interface IL1Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  acquireLock(key: string, ttlSeconds: number): Promise<boolean>;
  releaseLock(key: string): Promise<void>;
}

interface MemoryEntry {
  readonly value: string;
  readonly expiresAtMs: number;
}

export class MemoryL1Cache implements IL1Cache {
  private readonly store = new Map<string, MemoryEntry>();

  public get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) {
      return Promise.resolve(null);
    }
    if (Date.now() > entry.expiresAtMs) {
      this.store.delete(key);
      return Promise.resolve(null);
    }
    return Promise.resolve(entry.value);
  }

  public set(key: string, value: string, ttlSeconds: number): Promise<void> {
    this.store.set(key, {
      value,
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    });
    return Promise.resolve();
  }

  public async acquireLock(key: string, ttlSeconds: number): Promise<boolean> {
    const existing = await this.get(key);
    if (existing !== null) {
      return false;
    }
    await this.set(key, '1', ttlSeconds);
    return true;
  }

  public releaseLock(key: string): Promise<void> {
    this.store.delete(key);
    return Promise.resolve();
  }
}

export class RedisL1Cache implements IL1Cache {
  private readonly redis: Redis;

  public constructor(redis: Redis) {
    this.redis = redis;
  }

  public async get(key: string): Promise<string | null> {
    try {
      return await this.redis.get(key);
    } catch (err: unknown) {
      throw new AppDatabaseError('CACHE_ERROR', `Redis GET failed for ${key}`, err);
    }
  }

  public async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set(key, value, 'EX', ttlSeconds);
    } catch (err: unknown) {
      throw new AppDatabaseError('CACHE_ERROR', `Redis SET failed for ${key}`, err);
    }
  }

  public async acquireLock(key: string, ttlSeconds: number): Promise<boolean> {
    try {
      const result = await this.redis.set(key, '1', 'EX', ttlSeconds, 'NX');
      return result === 'OK';
    } catch (err: unknown) {
      throw new AppDatabaseError('CACHE_ERROR', `Redis lock failed for ${key}`, err);
    }
  }

  public async releaseLock(key: string): Promise<void> {
    try {
      await this.redis.del(key);
    } catch (err: unknown) {
      throw new AppDatabaseError('CACHE_ERROR', `Redis unlock failed for ${key}`, err);
    }
  }
}

export interface CacheLookupResult {
  readonly hit: boolean;
  readonly tier: 'l1' | 'l2' | 'miss';
  readonly spec: LevelSpec | null;
}

export interface CacheStore {
  getSpec(sourceHash: string, schemaVersion: number): Promise<CacheLookupResult>;
  putSpec(input: SaveLevelSpecInput): Promise<void>;
  acquireDedupLock(sourceHash: string): Promise<boolean>;
  releaseDedupLock(sourceHash: string): Promise<void>;
}

export class TwoTierCacheStore implements CacheStore {
  private readonly l1: IL1Cache;
  private readonly l2: ILevelSpecRepository;
  private readonly ttlSeconds: number;

  public constructor(
    l1: IL1Cache,
    l2: ILevelSpecRepository,
    ttlSeconds: number = DEFAULT_CACHE_TTL_SECONDS
  ) {
    this.l1 = l1;
    this.l2 = l2;
    this.ttlSeconds = ttlSeconds;
  }

  public async getSpec(
    sourceHash: string,
    schemaVersion: number
  ): Promise<CacheLookupResult> {
    const cacheKey = makeSpecCacheKey(sourceHash, schemaVersion);
    const cachedRaw = await this.l1.get(cacheKey);

    if (cachedRaw !== null) {
      const parsed = this.safeParseCachedJson(cachedRaw);
      if (parsed !== null) {
        return { hit: true, tier: 'l1', spec: parsed };
      }
    }

    const row = await this.l2.findBySourceHash(sourceHash, schemaVersion);
    if (row === null) {
      return { hit: false, tier: 'miss', spec: null };
    }

    await this.l1.set(cacheKey, JSON.stringify(row.specJson), this.ttlSeconds);
    await this.l2.incrementHitCount(row.id);

    return { hit: true, tier: 'l2', spec: row.specJson };
  }

  public async putSpec(input: SaveLevelSpecInput): Promise<void> {
    await this.l2.upsert(input);
    const cacheKey = makeSpecCacheKey(input.sourceHash, input.schemaVersion);
    await this.l1.set(cacheKey, JSON.stringify(input.specJson), this.ttlSeconds);
  }

  public acquireDedupLock(sourceHash: string): Promise<boolean> {
    return this.l1.acquireLock(makeDedupLockKey(sourceHash), 30);
  }

  public releaseDedupLock(sourceHash: string): Promise<void> {
    return this.l1.releaseLock(makeDedupLockKey(sourceHash));
  }

  private safeParseCachedJson(raw: string): LevelSpec | null {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
    const result = LevelSpecSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  }
}
