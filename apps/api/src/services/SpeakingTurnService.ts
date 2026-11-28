import {
  SpeakingTurnResponseSchema,
  type SpeakingTurnRequest,
  type SpeakingTurnResponse,
} from '@ielts-quest/shared';
import type { LlmClient } from '../adapters/index.js';
import { generateUuidV7 } from '../db/client.js';
import { ValidationHttpError } from '../errors/index.js';
import type { ITelemetryRepository } from '../repositories/index.js';

export class SpeakingTurnService {
  private readonly llm: LlmClient;
  private readonly telemetry: ITelemetryRepository;

  public constructor(deps: {
    readonly llm: LlmClient;
    readonly telemetry: ITelemetryRepository;
  }) {
    this.llm = deps.llm;
    this.telemetry = deps.telemetry;
  }

  public async processTurn(
    input: SpeakingTurnRequest,
    meta: { readonly requestId: string; readonly ipHash: string }
  ): Promise<SpeakingTurnResponse> {
    const startMs = Date.now();
    const result = await this.llm.generateSpeakingTurn(input);

    const candidatePayload =
      typeof result.rawPayload === 'object' && result.rawPayload !== null
        ? { ...result.rawPayload, model: result.model }
        : result.rawPayload;

    const parsed = SpeakingTurnResponseSchema.safeParse(candidatePayload);

    await this.telemetry.record({
      id: generateUuidV7(),
      requestId: meta.requestId,
      endpoint: '/api/speaking/turn',
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costUsd: result.costUsd,
      latencyMs: Date.now() - startMs,
      cacheHit: false,
      ipHash: meta.ipHash,
    });

    if (!parsed.success) {
      throw new ValidationHttpError(
        'Speaking turn response failed schema verification (pronunciation must be not_evaluated in v1).',
        parsed.error.issues.map((i) => i.message)
      );
    }

    return parsed.data;
  }
}
