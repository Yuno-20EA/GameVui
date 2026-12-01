import {
  ApiErrorResponseSchema,
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  CreateLevelResponseSchema,
  GradeWritingResponseSchema,
  HealthResponseSchema,
  PublicSamplesResponseSchema,
  SpeakingTurnResponseSchema,
  normalizeSourceText,
  validateSpec,
  type CacheTier,
  type GradeWritingRequest,
  type GradeWritingResponse,
  type HealthResponse,
  type LevelSpec,
  type PublicSampleSummary,
  type Skill,
  type SpeakingTurnRequest,
  type SpeakingTurnResponse,
} from '@ielts-quest/shared';
import { getValidatedBuiltInQuests } from './FixtureCatalog.js';

export class ClientApiError extends Error {
  public readonly statusCode: number;
  public readonly code?: string;

  public constructor(message: string, statusCode = 500, code?: string) {
    super(message);
    this.name = 'ClientApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface CreateCustomQuestRequest {
  readonly rawText: string;
  readonly targetBand: number;
  readonly skill: Skill;
  readonly title: string;
  readonly guestId: string;
}

export interface CreateCustomQuestResult {
  readonly spec: LevelSpec;
  readonly cacheHit: boolean;
  readonly tier: CacheTier;
}

export interface SpeakingTurnOptions {
  readonly onSentence?: (sentence: string) => void;
}

export interface LevelClient {
  readonly mode: 'fixture' | 'live';
  fetchHealth(): Promise<HealthResponse>;
  createCustomQuest(req: CreateCustomQuestRequest): Promise<CreateCustomQuestResult>;
  fetchPublicSamples(skill?: Skill): Promise<readonly PublicSampleSummary[]>;
  gradeWriting(req: GradeWritingRequest, guestId: string): Promise<GradeWritingResponse>;
  speakingTurn(
    req: SpeakingTurnRequest,
    guestId: string,
    options?: SpeakingTurnOptions
  ): Promise<SpeakingTurnResponse>;
}

/**
 * Deterministic offline fixture client (default LLM_MODE=fixture)
 * so developers and E2E tests can forge valid playable levels at 0 API cost.
 */
export class FixtureLevelClient implements LevelClient {
  public readonly mode = 'fixture' as const;

  public fetchHealth(): Promise<HealthResponse> {
    return Promise.resolve({
      status: 'ok',
      llmMode: 'fixture',
      llmProvider: 'gemini',
      storage: 'memory',
      cache: 'memory',
    });
  }

  public createCustomQuest(
    req: CreateCustomQuestRequest
  ): Promise<CreateCustomQuestResult> {
    const normalized = normalizeSourceText(req.rawText);
    if (normalized.length < 30) {
      return Promise.reject(
        new ClientApiError(
          'Please provide at least 30 characters of English passage text.',
          400,
          'BAD_REQUEST'
        )
      );
    }

    const sentences = normalized
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 20);

    const firstSentence = sentences[0] ?? normalized.slice(0, Math.min(normalized.length, 120));
    const secondSentence = sentences[1] ?? firstSentence;
    const keywordMatch = /[a-zA-Z]{5,}/.exec(secondSentence);
    const gapWord = keywordMatch?.[0] ?? 'evidence';
    const maskedSentence = secondSentence.replace(gapWord, '_____');

    const candidateSpec = {
      schemaVersion: CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
      skill: req.skill,
      targetBand: req.targetBand,
      title: req.title.trim() || 'Custom Scholar Trial',
      sourceText: normalized,
      questions: [
        {
          id: 'custom-q1',
          type: 'tfng',
          prompt: `The passage explicitly supports the statement: "${firstSentence}"`,
          answer: 'TRUE',
          evidence: {
            ref: 'Custom Passage',
            exactQuote: firstSentence,
          },
        },
        {
          id: 'custom-q2',
          type: 'gap_fill',
          prompt: `Complete the sentence from the text: ${maskedSentence}`,
          maxWords: 1,
          answer: gapWord,
          evidence: {
            ref: 'Custom Passage',
            exactQuote: secondSentence,
          },
        },
      ],
    };

    const validated = validateSpec(candidateSpec);
    if (!validated.ok) {
      return Promise.reject(
        new ClientApiError('Unable to anchor evidence in provided text.', 422, 'VALIDATION_FAILED')
      );
    }
    return Promise.resolve({
      spec: validated.spec,
      cacheHit: false,
      tier: 'fixture',
    });
  }

  public fetchPublicSamples(skill?: Skill): Promise<readonly PublicSampleSummary[]> {
    const items = getValidatedBuiltInQuests(skill);
    return Promise.resolve(
      items.map((item, idx) => ({
        id: `00000000-0000-7000-8000-00000000000${String(idx + 1)}`,
        skill: item.spec.skill,
        targetBand: item.spec.targetBand,
        spec: item.spec,
      }))
    );
  }

  public gradeWriting(
    req: GradeWritingRequest,
    guestId: string
  ): Promise<GradeWritingResponse> {
    if (guestId.trim().length === 0) {
      return Promise.reject(new ClientApiError('Missing guest session ID.', 400, 'BAD_REQUEST'));
    }

    const words = req.essay.trim().split(/\s+/).filter(Boolean).length;
    const isTask1 = req.taskType === 'task1';
    const baseBand = isTask1
      ? words >= 150
        ? 6.5
        : words >= 85
          ? 5.5
          : 4.5
      : words >= 250
        ? 6.5
        : words >= 120
          ? 5.5
          : 4.5;

    const tip = isTask1
      ? 'Include a concise Overview highlighting dominant trends and accurate figure comparisons.'
      : 'Expand supporting examples and subordinate clauses.';

    return Promise.resolve({
      grade: {
        isEstimate: true,
        estimatedBand: baseBand,
        bandUncertainty: 0.5,
        criteria: {
          taskResponse: baseBand,
          coherenceAndCohesion: baseBand,
          lexicalResource: baseBand,
          grammaticalRangeAndAccuracy: baseBand,
        },
        feedback: `Fixture ${isTask1 ? 'Task 1' : 'Task 2'} evaluation (${String(words)} words). ${tip} Target Band ${Math.min(9.0, baseBand + 1.0).toFixed(1)}.`,
      },
      model: 'fixture-writing-grader-v1',
    });
  }

  public speakingTurn(
    req: SpeakingTurnRequest,
    guestId: string,
    options?: SpeakingTurnOptions
  ): Promise<SpeakingTurnResponse> {
    if (guestId.trim().length === 0) {
      return Promise.reject(new ClientApiError('Missing guest session ID.', 400, 'BAD_REQUEST'));
    }

    const words = req.transcript.trim().split(/\s+/).filter(Boolean).length;
    const band = words >= 25 ? 6.5 : 5.5;
    const reply = `Thank you for sharing your perspective on ${req.topic}. How might long-term policies influence this issue over the next decade?`;

    if (options?.onSentence) {
      const sentences = reply.split(/(?<=[.!?])\s+/).filter(Boolean);
      for (const sentence of sentences) {
        options.onSentence(sentence);
      }
    }

    return Promise.resolve({
      examinerReply: reply,
      grade: {
        isEstimate: true,
        estimatedBand: band,
        bandUncertainty: 0.5,
        criteria: {
          fluencyAndCoherence: band,
          lexicalResource: band,
          grammaticalRangeAndAccuracy: band,
          pronunciation: 'not_evaluated',
        },
        feedback: `Fixture speaking estimate (${String(words)} words delivered). Support your viewpoint with concrete examples and signposting transitions.`,
      },
      model: 'fixture-speaking-examiner-v1',
    });
  }
}

export class HttpLevelApiClient implements LevelClient {
  public readonly mode = 'live' as const;
  private readonly baseUrl: string;

  public constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
  }

  public async fetchHealth(): Promise<HealthResponse> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/health`);
    } catch {
      throw new ClientApiError('Unable to reach IELTS Quest API.', 503, 'NETWORK_ERROR');
    }
    if (!response.ok) {
      throw new ClientApiError(`Health check failed (${String(response.status)})`, response.status);
    }
    const payload = (await response.json().catch(() => null)) as unknown;
    const parsed = HealthResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ClientApiError('Malformed health payload from API.', 502, 'BAD_GATEWAY');
    }
    return parsed.data;
  }

  public async createCustomQuest(
    req: CreateCustomQuestRequest
  ): Promise<CreateCustomQuestResult> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/levels/${req.skill}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-Id': req.guestId,
        },
        body: JSON.stringify({
          rawText: req.rawText,
          targetBand: req.targetBand,
          title: req.title,
        }),
      });
    } catch {
      throw new ClientApiError(
        'Network error while connecting to IELTS Quest API.',
        503,
        'NETWORK_ERROR'
      );
    }

    const payload = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      throw this.toHttpError(payload, response.status);
    }

    const parsed = CreateLevelResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ClientApiError('Received malformed LevelSpec payload from API.', 502, 'BAD_GATEWAY');
    }

    return parsed.data;
  }

  public async fetchPublicSamples(skill?: Skill): Promise<readonly PublicSampleSummary[]> {
    const query = skill ? `?skill=${encodeURIComponent(skill)}` : '';
    const response = await fetch(`${this.baseUrl}/levels/samples${query}`);
    if (!response.ok) {
      throw new ClientApiError(
        `Failed to fetch samples (status ${String(response.status)})`,
        response.status
      );
    }

    const payload = (await response.json()) as unknown;
    const parsed = PublicSamplesResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ClientApiError('Malformed samples response from API.', 502);
    }
    return parsed.data.samples;
  }

  public async gradeWriting(
    req: GradeWritingRequest,
    guestId: string
  ): Promise<GradeWritingResponse> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/grade/writing`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Guest-Id': guestId,
        },
        body: JSON.stringify(req),
      });
    } catch {
      throw new ClientApiError('Network error connecting to Writing Grader.', 503, 'NETWORK_ERROR');
    }

    const payload = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) {
      throw this.toHttpError(payload, response.status);
    }

    const parsed = GradeWritingResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ClientApiError('Malformed response from Writing Grader.', 502, 'BAD_GATEWAY');
    }
    return parsed.data;
  }

  public async speakingTurn(
    req: SpeakingTurnRequest,
    guestId: string,
    options?: SpeakingTurnOptions
  ): Promise<SpeakingTurnResponse> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/speaking/turn`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
          'X-Guest-Id': guestId,
        },
        body: JSON.stringify(req),
      });
    } catch {
      throw new ClientApiError(
        'Network error connecting to Speaking Examiner.',
        503,
        'NETWORK_ERROR'
      );
    }

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as unknown;
      throw this.toHttpError(payload, response.status);
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('text/event-stream') && response.body) {
      return this.consumeSpeakingSse(response.body, options?.onSentence);
    }

    const payload = (await response.json().catch(() => null)) as unknown;
    const parsed = SpeakingTurnResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ClientApiError('Malformed response from Speaking Examiner.', 502, 'BAD_GATEWAY');
    }
    return parsed.data;
  }

  private async consumeSpeakingSse(
    body: ReadableStream<Uint8Array>,
    onSentence?: (sentence: string) => void
  ): Promise<SpeakingTurnResponse> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalPayload: SpeakingTurnResponse | null = null;

    let readResult = await reader.read();
    while (!readResult.done) {
      buffer += decoder.decode(readResult.value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        finalPayload = this.handleSseBlock(block, onSentence) ?? finalPayload;
      }
      readResult = await reader.read();
    }

    if (buffer.trim().length > 0) {
      finalPayload = this.handleSseBlock(buffer, onSentence) ?? finalPayload;
    }

    if (!finalPayload) {
      throw new ClientApiError('Speaking SSE stream ended without completion payload.', 502);
    }
    return finalPayload;
  }

  private handleSseBlock(
    block: string,
    onSentence?: (sentence: string) => void
  ): SpeakingTurnResponse | null {
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const rawLine of block.split('\n')) {
      const line = rawLine.trimEnd();
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) {
      return null;
    }

    const rawJson = dataLines.join('\n');
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson) as unknown;
    } catch {
      return null;
    }

    if (eventName === 'sentence' && onSentence) {
      if (
        typeof parsedJson === 'object' &&
        parsedJson !== null &&
        'text' in parsedJson &&
        typeof (parsedJson as { readonly text: unknown }).text === 'string'
      ) {
        onSentence((parsedJson as { readonly text: string }).text);
      }
      return null;
    }

    if (eventName === 'complete') {
      const parsedComplete = SpeakingTurnResponseSchema.safeParse(parsedJson);
      if (parsedComplete.success) {
        return parsedComplete.data;
      }
    }

    return null;
  }

  private toHttpError(payload: unknown, statusCode: number): ClientApiError {
    const errParsed = ApiErrorResponseSchema.safeParse(payload);
    const message = errParsed.success
      ? errParsed.data.message
      : `API failed with status ${String(statusCode)}`;
    const code = errParsed.success ? errParsed.data.code : 'API_ERROR';
    return new ClientApiError(message, statusCode, code);
  }
}

export function createDefaultLevelClient(): LevelClient {
  const forceFixture =
    import.meta.env.VITE_USE_API === 'false' || import.meta.env.MODE === 'test';
  if (forceFixture) {
    return new FixtureLevelClient();
  }
  return new HttpLevelApiClient('/api');
}

export { getValidatedBuiltInQuests };
