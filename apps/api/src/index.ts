import { existsSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Redis } from 'ioredis';
import {
  FixtureLlmClient,
  LiveLlmClient,
  MemoryL1Cache,
  MemoryRateLimiter,
  RedisL1Cache,
  RedisRateLimiter,
  TwoTierCacheStore,
  type IL1Cache,
  type IRateLimiter,
  type LlmClient,
} from './adapters/index.js';
import { createApp } from './app.js';
import { loadEnv, loadRootEnvIfPresent } from './config/env.js';
import { createDbConnection } from './db/client.js';
import { seedFromDirectories } from './db/seedRunner.js';
import {
  MemoryLevelSpecStore,
  MemorySessionStore,
  MemoryTelemetryStore,
  PostgresLevelSpecRepository,
  PostgresSessionRepository,
  PostgresTelemetryRepository,
  type ILevelSpecRepository,
  type ISessionRepository,
  type ITelemetryRepository,
} from './repositories/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, '../../../');

async function initRepositories(databaseUrl: string | undefined): Promise<{
  readonly levelRepo: ILevelSpecRepository;
  readonly sessionRepo: ISessionRepository;
  readonly telemetryRepo: ITelemetryRepository;
  readonly storageKind: 'postgres' | 'memory';
}> {
  if (databaseUrl && databaseUrl.length > 0) {
    const conn = createDbConnection(databaseUrl);
    try {
      await conn.sql`SELECT 1`;
      return {
        levelRepo: new PostgresLevelSpecRepository(conn.db),
        sessionRepo: new PostgresSessionRepository(conn.db),
        telemetryRepo: new PostgresTelemetryRepository(conn.db),
        storageKind: 'postgres',
      };
    } catch (err: unknown) {
      await conn.close().catch((closeErr: unknown) => {
        console.warn('Failed to close unreachable PostgreSQL connection:', closeErr);
      });
      if (process.env['NODE_ENV'] === 'production') {
        throw err;
      }
      const message = err instanceof Error ? err.message : 'Unknown database connection error';
      console.warn(
        `[IELTS Quest API] PostgreSQL unreachable (${message}); falling back to seeded In-Memory store.`
      );
    }
  }

  const levelRepo = new MemoryLevelSpecStore();
  await seedFromDirectories(levelRepo, [
    resolve(repoRoot, 'fixtures/passages'),
    resolve(repoRoot, 'corpus/reading'),
    resolve(repoRoot, 'corpus/listening'),
    resolve(repoRoot, 'corpus/writing'),
    resolve(repoRoot, 'corpus/speaking'),
  ]);

  return {
    levelRepo,
    sessionRepo: new MemorySessionStore(),
    telemetryRepo: new MemoryTelemetryStore(),
    storageKind: 'memory',
  };
}

async function initCacheAndLimiter(
  redisUrl: string | undefined,
  rateLimitMaxPerMin: number
): Promise<{
  readonly l1Cache: IL1Cache;
  readonly rateLimiter: IRateLimiter;
  readonly cacheKind: 'redis' | 'memory';
}> {
  if (redisUrl && redisUrl.length > 0) {
    const redis = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    redis.on('error', (err: unknown) => {
      if (process.env['NODE_ENV'] === 'production') {
        console.error('[IELTS Quest API] Redis error:', err);
      }
    });

    try {
      await redis.connect();
      await redis.ping();
      return {
        l1Cache: new RedisL1Cache(redis),
        rateLimiter: new RedisRateLimiter(redis, rateLimitMaxPerMin),
        cacheKind: 'redis',
      };
    } catch (err: unknown) {
      redis.disconnect();
      if (process.env['NODE_ENV'] === 'production') {
        throw err;
      }
      const message = err instanceof Error ? err.message : 'Unknown Redis error';
      console.warn(
        `[IELTS Quest API] Redis unreachable (${message}); falling back to In-Memory cache & rate limiter.`
      );
    }
  }

  return {
    l1Cache: new MemoryL1Cache(),
    rateLimiter: new MemoryRateLimiter(rateLimitMaxPerMin),
    cacheKind: 'memory',
  };
}

async function bootstrap(): Promise<void> {
  loadRootEnvIfPresent(repoRoot);
  const env = loadEnv();

  const { levelRepo, sessionRepo, telemetryRepo, storageKind } = await initRepositories(
    env.DATABASE_URL
  );
  const { l1Cache, rateLimiter, cacheKind } = await initCacheAndLimiter(
    env.REDIS_URL,
    env.RATE_LIMIT_MAX_PER_MIN
  );

  const cacheStore = new TwoTierCacheStore(l1Cache, levelRepo);
  const llmClient: LlmClient =
    env.LLM_MODE === 'live'
      ? new LiveLlmClient({
          provider: env.LLM_PROVIDER,
          ...(env.GEMINI_API_KEY !== undefined ? { geminiApiKey: env.GEMINI_API_KEY } : {}),
          geminiModel: env.GEMINI_MODEL,
          ...(env.ANTHROPIC_API_KEY !== undefined
            ? { anthropicApiKey: env.ANTHROPIC_API_KEY }
            : {}),
          anthropicModel: env.ANTHROPIC_MODEL,
        })
      : new FixtureLlmClient();

  const app = createApp({
    corsOrigin: env.CORS_ORIGIN,
    ipHashSalt: env.IP_HASH_SALT,
    dailyBudgetUsd: env.DAILY_BUDGET_USD,
    health: {
      llmMode: env.LLM_MODE,
      llmProvider: env.LLM_PROVIDER,
      storage: storageKind,
      cache: cacheKind,
    },
    levelRepo,
    sessionRepo,
    telemetryRepo,
    cacheStore,
    llmClient,
    rateLimiter,
  });

  if (process.env['NODE_ENV'] === 'production') {
    const webDistDir = resolve(repoRoot, 'apps/web/dist');
    if (existsSync(webDistDir)) {
      const relRoot = relative(process.cwd(), webDistDir) || '.';
      const relIndex = relative(process.cwd(), resolve(webDistDir, 'index.html'));
      app.use('*', serveStatic({ root: relRoot }));
      app.get('*', (c, next) => {
        if (c.req.path.startsWith('/api')) {
          return next();
        }
        return serveStatic({ path: relIndex })(c, next);
      });
    }
  }

  serve({ fetch: app.fetch, port: env.PORT, hostname: '0.0.0.0' }, (info) => {
    console.log(
      `IELTS Quest API listening on http://0.0.0.0:${String(info.port)} [llm=${env.LLM_MODE}/${env.LLM_PROVIDER}, db=${storageKind}, cache=${cacheKind}]`
    );
  });
}

bootstrap().catch((err: unknown) => {
  console.error('Failed to start IELTS Quest API:', err);
  process.exitCode = 1;
});
