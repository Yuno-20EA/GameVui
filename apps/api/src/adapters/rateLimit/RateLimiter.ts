import type { Redis } from 'ioredis';
import { AppDatabaseError } from '../../errors/index.js';
import { makeRateLimitKey } from '../cache/CacheStore.js';

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
}

export interface IRateLimiter {
  consume(ipHash: string): Promise<RateLimitResult>;
}

interface Bucket {
  count: number;
  resetAtMs: number;
}

export class MemoryRateLimiter implements IRateLimiter {
  private readonly maxPerMinute: number;
  private readonly buckets = new Map<string, Bucket>();

  public constructor(maxPerMinute: number) {
    this.maxPerMinute = maxPerMinute;
  }

  public consume(ipHash: string): Promise<RateLimitResult> {
    const key = makeRateLimitKey(ipHash);
    const now = Date.now();
    const current = this.buckets.get(key);

    if (!current || now >= current.resetAtMs) {
      this.buckets.set(key, { count: 1, resetAtMs: now + 60_000 });
      return Promise.resolve({
        allowed: true,
        remaining: Math.max(0, this.maxPerMinute - 1),
      });
    }

    if (current.count >= this.maxPerMinute) {
      return Promise.resolve({ allowed: false, remaining: 0 });
    }

    current.count += 1;
    return Promise.resolve({
      allowed: true,
      remaining: Math.max(0, this.maxPerMinute - current.count),
    });
  }
}

export class RedisRateLimiter implements IRateLimiter {
  private readonly redis: Redis;
  private readonly maxPerMinute: number;

  public constructor(redis: Redis, maxPerMinute: number) {
    this.redis = redis;
    this.maxPerMinute = maxPerMinute;
  }

  public async consume(ipHash: string): Promise<RateLimitResult> {
    const key = makeRateLimitKey(ipHash);
    try {
      const count = await this.redis.incr(key);
      if (count === 1) {
        await this.redis.expire(key, 60);
      }
      return {
        allowed: count <= this.maxPerMinute,
        remaining: Math.max(0, this.maxPerMinute - count),
      };
    } catch (err: unknown) {
      throw new AppDatabaseError('CACHE_ERROR', 'Redis rate limit error', err);
    }
  }
}
