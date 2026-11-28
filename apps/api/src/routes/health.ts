import type { HealthResponse } from '@ielts-quest/shared';
import { Hono } from 'hono';

export interface HealthRouteConfig {
  readonly llmMode: 'fixture' | 'live';
  readonly llmProvider: 'gemini' | 'anthropic';
  readonly storage: 'postgres' | 'memory';
  readonly cache: 'redis' | 'memory';
}

export function createHealthRoute(config: HealthRouteConfig): Hono {
  const router = new Hono();

  router.get('/', (c) => {
    const payload: HealthResponse = {
      status: 'ok',
      llmMode: config.llmMode,
      llmProvider: config.llmProvider,
      storage: config.storage,
      cache: config.cache,
    };
    return c.json(payload, 200);
  });

  return router;
}
