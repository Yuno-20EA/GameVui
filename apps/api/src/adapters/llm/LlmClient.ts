import type {
  GradeWritingRequest,
  Skill,
  SpeakingTurnRequest,
} from '@ielts-quest/shared';

export interface GenerateLevelPromptInput {
  readonly skill: Skill;
  readonly normalizedSourceText: string;
  readonly targetBand: number;
  readonly title?: string;
  readonly retryFeedback?: string;
}

export interface LlmGenerationResult {
  readonly rawPayload: unknown;
  readonly model: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly costUsd: string;
}

export interface LlmClient {
  readonly mode: 'fixture' | 'live';
  generateLevelSpec(input: GenerateLevelPromptInput): Promise<LlmGenerationResult>;
  gradeWriting(input: GradeWritingRequest): Promise<LlmGenerationResult>;
  generateSpeakingTurn(input: SpeakingTurnRequest): Promise<LlmGenerationResult>;
}
