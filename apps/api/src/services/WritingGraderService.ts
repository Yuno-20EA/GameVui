import {
  WritingGradeResultSchema,
  type GradeWritingRequest,
  type GradeWritingResponse,
} from '@ielts-quest/shared';
import type { LlmClient } from '../adapters/index.js';
import { generateUuidV7 } from '../db/client.js';
import { ValidationHttpError } from '../errors/index.js';
import type { ITelemetryRepository } from '../repositories/index.js';

export class WritingGraderService {
  private readonly llm: LlmClient;
  private readonly telemetry: ITelemetryRepository;

  public constructor(deps: {
    readonly llm: LlmClient;
    readonly telemetry: ITelemetryRepository;
  }) {
    this.llm = deps.llm;
    this.telemetry = deps.telemetry;
  }

  public async grade(
    input: GradeWritingRequest,
    meta: { readonly requestId: string; readonly ipHash: string }
  ): Promise<GradeWritingResponse> {
    const startMs = Date.now();
    const result = await this.llm.gradeWriting(input);
    const parsed = WritingGradeResultSchema.safeParse(result.rawPayload);

    await this.telemetry.record({
      id: generateUuidV7(),
      requestId: meta.requestId,
      endpoint: '/api/grade/writing',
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
        'Writing evaluation payload failed schema verification.',
        parsed.error.issues.map((i) => i.message)
      );
    }

    return {
      grade: parsed.data,
      model: result.model,
    };
  }
}
