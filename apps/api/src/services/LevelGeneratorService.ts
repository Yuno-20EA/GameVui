import {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  computeSourceHash,
  normalizeSourceText,
  validateSpec,
  type CreateLevelResponse,
  type Skill,
} from '@ielts-quest/shared';
import type { CacheStore, LlmClient } from '../adapters/index.js';
import { generateUuidV7 } from '../db/client.js';
import {
  BudgetExceededError,
  ValidationHttpError,
} from '../errors/index.js';
import type { ITelemetryRepository } from '../repositories/index.js';

export interface GenerateLevelParams {
  readonly skill: Skill;
  readonly rawText: string;
  readonly targetBand: number;
  readonly title?: string;
  readonly requestId: string;
  readonly ipHash: string;
  readonly endpoint: string;
}

export class LevelGeneratorService {
  private readonly cache: CacheStore;
  private readonly llm: LlmClient;
  private readonly telemetry: ITelemetryRepository;
  private readonly dailyBudgetUsd: number;

  public constructor(deps: {
    readonly cache: CacheStore;
    readonly llm: LlmClient;
    readonly telemetry: ITelemetryRepository;
    readonly dailyBudgetUsd: number;
  }) {
    this.cache = deps.cache;
    this.llm = deps.llm;
    this.telemetry = deps.telemetry;
    this.dailyBudgetUsd = deps.dailyBudgetUsd;
  }

  public async generateOrGet(params: GenerateLevelParams): Promise<CreateLevelResponse> {
    const startMs = Date.now();
    const normalizedText = normalizeSourceText(params.rawText);
    const sourceHash = computeSourceHash(normalizedText);

    // 1. Check L1 (Redis/Memory) -> L2 (PostgreSQL/Memory) Cache
    const cached = await this.cache.getSpec(sourceHash, CURRENT_LEVEL_SPEC_SCHEMA_VERSION);
    if (cached.hit && cached.spec !== null) {
      await this.telemetry.record({
        id: generateUuidV7(),
        requestId: params.requestId,
        endpoint: params.endpoint,
        model: 'cache',
        inputTokens: 0,
        outputTokens: 0,
        costUsd: '0.000000',
        latencyMs: Date.now() - startMs,
        cacheHit: true,
        ipHash: params.ipHash,
      });

      return {
        spec: cached.spec,
        cacheHit: true,
        tier: cached.tier === 'l1' ? 'l1' : 'l2',
      };
    }

    // 2. Enforce daily budget cap only when live LLM calls might be incurred
    if (this.llm.mode === 'live') {
      const startOfUtcDay = new Date();
      startOfUtcDay.setUTCHours(0, 0, 0, 0);
      const spentToday = await this.telemetry.getDailyCostUsd(startOfUtcDay);
      if (spentToday >= this.dailyBudgetUsd) {
        throw new BudgetExceededError();
      }
    }

    // 3. Acquire dedup lock while calling LLM (max 1 retry on schema/evidence failure)
    await this.cache.acquireDedupLock(sourceHash);
    try {
      const attempt1 = await this.llm.generateLevelSpec({
        skill: params.skill,
        normalizedSourceText: normalizedText,
        targetBand: params.targetBand,
        ...(params.title !== undefined ? { title: params.title } : {}),
      });

      let totalInputTokens = attempt1.inputTokens;
      let totalOutputTokens = attempt1.outputTokens;
      let totalCost = Number(attempt1.costUsd);
      let validated = validateSpec(attempt1.rawPayload);

      if (!validated.ok) {
        const retryFeedback = validated.errors.map((e) => e.message).join('; ');
        const attempt2 = await this.llm.generateLevelSpec({
          skill: params.skill,
          normalizedSourceText: normalizedText,
          targetBand: params.targetBand,
          ...(params.title !== undefined ? { title: params.title } : {}),
          retryFeedback,
        });

        totalInputTokens += attempt2.inputTokens;
        totalOutputTokens += attempt2.outputTokens;
        totalCost += Number(attempt2.costUsd);
        validated = validateSpec(attempt2.rawPayload);

        if (!validated.ok) {
          await this.telemetry.record({
            id: generateUuidV7(),
            requestId: params.requestId,
            endpoint: params.endpoint,
            model: attempt2.model,
            inputTokens: totalInputTokens,
            outputTokens: totalOutputTokens,
            costUsd: totalCost.toFixed(6),
            latencyMs: Date.now() - startMs,
            cacheHit: false,
            ipHash: params.ipHash,
          });

          throw new ValidationHttpError(
            'Generated level failed schema or evidence verification after retry.',
            validated.errors.map((e) => e.message)
          );
        }
      }

      const validSpec = validated.spec;
      await this.cache.putSpec({
        id: generateUuidV7(),
        sourceHash: validSpec.sourceHash,
        schemaVersion: validSpec.schemaVersion,
        skill: validSpec.skill,
        targetBand: validSpec.targetBand.toFixed(1),
        specJson: validSpec,
        isPublicSample: false,
      });

      await this.telemetry.record({
        id: generateUuidV7(),
        requestId: params.requestId,
        endpoint: params.endpoint,
        model: attempt1.model,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        costUsd: totalCost.toFixed(6),
        latencyMs: Date.now() - startMs,
        cacheHit: false,
        ipHash: params.ipHash,
      });

      return {
        spec: validSpec,
        cacheHit: false,
        tier: this.llm.mode === 'live' ? 'llm' : 'fixture',
      };
    } finally {
      await this.cache.releaseDedupLock(sourceHash);
    }
  }
}
