import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { CacheStore, IRateLimiter, LlmClient } from './adapters/index.js';
import { globalErrorHandler } from './middleware/errorHandler.js';
import { createGuestSessionMiddleware } from './middleware/guestSession.js';
import { createRateLimitMiddleware } from './middleware/rateLimit.js';
import type {
  ILevelSpecRepository,
  ISessionRepository,
  ITelemetryRepository,
} from './repositories/index.js';
import { createHealthRoute, type HealthRouteConfig } from './routes/health.js';
import { createLevelsRoute } from './routes/levels.js';
import { createSpeakingRoute } from './routes/speaking.js';
import { createWritingRoute } from './routes/writing.js';
import { LevelGeneratorService } from './services/LevelGeneratorService.js';
import { SpeakingTurnService } from './services/SpeakingTurnService.js';
import { WritingGraderService } from './services/WritingGraderService.js';

export interface AppDependencies {
  readonly corsOrigin: string;
  readonly ipHashSalt: string;
  readonly dailyBudgetUsd: number;
  readonly health: HealthRouteConfig;
  readonly levelRepo: ILevelSpecRepository;
  readonly sessionRepo: ISessionRepository;
  readonly telemetryRepo: ITelemetryRepository;
  readonly cacheStore: CacheStore;
  readonly llmClient: LlmClient;
  readonly rateLimiter: IRateLimiter;
}

export function createApp(deps: AppDependencies): Hono {
  const app = new Hono();

  app.onError(globalErrorHandler);

  app.use(
    '/api/*',
    cors({
      origin: deps.corsOrigin,
      allowHeaders: ['Content-Type', 'X-Guest-Id', 'X-Request-Id'],
      exposeHeaders: ['X-Guest-Id', 'X-RateLimit-Remaining'],
      allowMethods: ['GET', 'POST', 'OPTIONS'],
    })
  );

  // Health probe remains lightweight without consuming rate limit quota
  app.route('/api/health', createHealthRoute(deps.health));

  const api = new Hono();
  api.use('*', createGuestSessionMiddleware(deps.sessionRepo));
  api.use('*', createRateLimitMiddleware(deps.rateLimiter, deps.ipHashSalt));

  const levelGenerator = new LevelGeneratorService({
    cache: deps.cacheStore,
    llm: deps.llmClient,
    telemetry: deps.telemetryRepo,
    dailyBudgetUsd: deps.dailyBudgetUsd,
  });

  const writingGrader = new WritingGraderService({
    llm: deps.llmClient,
    telemetry: deps.telemetryRepo,
  });

  const speakingService = new SpeakingTurnService({
    llm: deps.llmClient,
    telemetry: deps.telemetryRepo,
  });

  api.route('/levels', createLevelsRoute({ levelRepo: deps.levelRepo, generator: levelGenerator }));
  api.route('/grade/writing', createWritingRoute(writingGrader));
  api.route('/speaking', createSpeakingRoute(speakingService));

  app.route('/api', api);

  return app;
}
