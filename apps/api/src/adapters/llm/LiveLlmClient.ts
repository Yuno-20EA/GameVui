import { GoogleGenAI } from '@google/genai';
import type {
  GradeWritingRequest,
  SpeakingTurnRequest,
} from '@ielts-quest/shared';
import { z } from 'zod';
import { LlmProviderError } from '../../errors/index.js';
import type {
  GenerateLevelPromptInput,
  LlmClient,
  LlmGenerationResult,
} from './LlmClient.js';

export interface LiveLlmConfig {
  readonly provider: 'gemini' | 'anthropic';
  readonly geminiApiKey?: string;
  readonly geminiModel: string;
  readonly anthropicApiKey?: string;
  readonly anthropicModel: string;
}

const AnthropicResponseSchema = z.object({
  content: z
    .array(
      z.object({
        type: z.string(),
        text: z.string().optional(),
      })
    )
    .min(1),
  usage: z
    .object({
      input_tokens: z.number().int().nonnegative().optional(),
      output_tokens: z.number().int().nonnegative().optional(),
    })
    .optional(),
});

function estimateCostUsd(
  provider: 'gemini' | 'anthropic',
  inputTokens: number,
  outputTokens: number
): string {
  // Approximate blended rates per 1M tokens
  const inRate = provider === 'gemini' ? 0.15 : 3.0;
  const outRate = provider === 'gemini' ? 0.6 : 15.0;
  const cost = (inputTokens * inRate + outputTokens * outRate) / 1_000_000;
  return cost.toFixed(6);
}

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    throw new LlmProviderError('LLM response did not contain valid JSON.');
  }
}

function buildLevelPrompt(input: GenerateLevelPromptInput): string {
  const retryClause = input.retryFeedback
    ? `\nPREVIOUS ATTEMPT FAILED VALIDATION: ${input.retryFeedback}\nFix these issues strictly and ensure every exactQuote matches verbatim text in sourceText.`
    : '';

  return `You are an IELTS content generator returning STRICT JSON only (no markdown fences).
Generate a LevelSpec JSON object:
- schemaVersion: 1
- skill: "${input.skill}"
- targetBand: ${String(input.targetBand)}
- title: "${input.title ?? 'IELTS Quest Challenge'}"
- topicSummary: "<1-2 concise sentences summarizing the scientific/technical mechanism of this topic>"
- sourceText: exact source text below
- questions: 6 to 8 authentic IELTS questions using diverse types from ['tfng','mcq','gap_fill','match_heading','match_info','short_answer'].
  Each question MUST include:
  - "explanation": "<why the correct answer matches the passage>"
  - "mistakeTip": "<common IELTS trap or why incorrect options fail>"
CRITICAL INVARIANT: Every question MUST include "evidence": { "ref": "<paragraph>", "exactQuote": "<VERBATIM substring copied from sourceText>" }.
${retryClause}

SOURCE TEXT:
${input.normalizedSourceText}`;
}

/**
 * Dual-provider live LLM client supporting both Gemini and Anthropic via LLM_PROVIDER.
 */
export class LiveLlmClient implements LlmClient {
  public readonly mode = 'live' as const;
  private readonly config: LiveLlmConfig;

  public constructor(config: LiveLlmConfig) {
    this.config = config;
  }

  public generateLevelSpec(input: GenerateLevelPromptInput): Promise<LlmGenerationResult> {
    return this.invokeJsonPrompt(buildLevelPrompt(input));
  }

  public gradeWriting(input: GradeWritingRequest): Promise<LlmGenerationResult> {
    const taskLabel =
      input.taskType === 'task1'
        ? 'IELTS Academic Writing Task 1 report (evaluate Task Achievement, clear Overview, and accurate data comparisons; min 150 words)'
        : 'IELTS Writing Task 2 essay (evaluate Task Response, argument depth, and examples; min 250 words)';
    const prompt = `Evaluate this ${taskLabel} (Target Band ${String(input.targetBand)}).
Return STRICT JSON matching:
{
  "isEstimate": true,
  "estimatedBand": <number 0-9>,
  "bandUncertainty": 0.5,
  "criteria": {
    "taskResponse": <number>,
    "coherenceAndCohesion": <number>,
    "lexicalResource": <number>,
    "grammaticalRangeAndAccuracy": <number>
  },
  "feedback": "<concise constructive feedback>"
}
PROMPT: ${input.prompt}
ESSAY: ${input.essay}`;
    return this.invokeJsonPrompt(prompt);
  }

  public generateSpeakingTurn(input: SpeakingTurnRequest): Promise<LlmGenerationResult> {
    const prompt = `Respond as an encouraging IELTS Speaking Examiner (${input.part}) for topic "${input.topic}".
Return STRICT JSON:
{
  "examinerReply": "<1-2 concise follow-up sentences>",
  "grade": {
    "isEstimate": true,
    "estimatedBand": <number 0-9>,
    "bandUncertainty": 0.5,
    "criteria": {
      "fluencyAndCoherence": <number>,
      "lexicalResource": <number>,
      "grammaticalRangeAndAccuracy": <number>,
      "pronunciation": "not_evaluated"
    },
    "feedback": "<short note>"
  }
}
TRANSCRIPT: ${input.transcript}`;
    return this.invokeJsonPrompt(prompt);
  }

  private async invokeJsonPrompt(prompt: string): Promise<LlmGenerationResult> {
    if (this.config.provider === 'anthropic') {
      return this.callAnthropic(prompt);
    }
    return this.callGemini(prompt);
  }

  private async callGemini(prompt: string): Promise<LlmGenerationResult> {
    const apiKey = this.config.geminiApiKey;
    if (!apiKey) {
      throw new LlmProviderError(
        'GEMINI_API_KEY is required when LLM_MODE=live and LLM_PROVIDER=gemini.'
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    try {
      const response = await ai.models.generateContent({
        model: this.config.geminiModel,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const text = response.text ?? '';
      if (text.trim().length === 0) {
        throw new LlmProviderError('Gemini API returned an empty JSON payload.');
      }

      const inputTokens = response.usageMetadata?.promptTokenCount ?? 0;
      const outputTokens = response.usageMetadata?.candidatesTokenCount ?? 0;

      return {
        rawPayload: extractJsonObject(text),
        model: this.config.geminiModel,
        inputTokens,
        outputTokens,
        costUsd: estimateCostUsd('gemini', inputTokens, outputTokens),
      };
    } catch (err: unknown) {
      if (err instanceof LlmProviderError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : 'Unknown Gemini SDK error';
      throw new LlmProviderError(`Gemini API request failed: ${message}`);
    }
  }

  private async callAnthropic(prompt: string): Promise<LlmGenerationResult> {
    const apiKey = this.config.anthropicApiKey;
    if (!apiKey) {
      throw new LlmProviderError('ANTHROPIC_API_KEY is required when LLM_MODE=live and LLM_PROVIDER=anthropic.');
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      signal: AbortSignal.timeout(25_000),
      body: JSON.stringify({
        model: this.config.anthropicModel,
        max_tokens: 2048,
        temperature: 0.2,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      throw new LlmProviderError(`Anthropic API returned status ${String(response.status)}`);
    }

    const body: unknown = await response.json();
    const parsed = AnthropicResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new LlmProviderError('Unexpected Anthropic API response structure.');
    }

    const textBlock = parsed.data.content.find((b) => b.type === 'text');
    const text = textBlock?.text ?? '';
    const inputTokens = parsed.data.usage?.input_tokens ?? 0;
    const outputTokens = parsed.data.usage?.output_tokens ?? 0;

    return {
      rawPayload: extractJsonObject(text),
      model: this.config.anthropicModel,
      inputTokens,
      outputTokens,
      costUsd: estimateCostUsd('anthropic', inputTokens, outputTokens),
    };
  }
}
