export {
  TARGET_BANDS,
  BAND_ACCURACY_THRESHOLDS,
  getBandAccuracy,
  type TargetBand,
} from './config/bandAccuracy.js';

export {
  CURRENT_LEVEL_SPEC_SCHEMA_VERSION,
  SkillSchema,
  QuestionTypeSchema,
  EvidenceInputSchema,
  AnchoredEvidenceSchema,
  TfngQuestionInputSchema,
  McqQuestionInputSchema,
  GapFillQuestionInputSchema,
  MatchHeadingQuestionInputSchema,
  MatchInfoQuestionInputSchema,
  MapLabelQuestionInputSchema,
  ShortAnswerQuestionInputSchema,
  QuestionInputSchema,
  LevelSpecInputSchema,
  LevelSpecSchema,
  WritingGradeResultSchema,
  SpeakingGradeResultSchema,
  type Skill,
  type QuestionType,
  type EvidenceInput,
  type AnchoredEvidence,
  type QuestionInput,
  type AnchoredQuestion,
  type LevelSpecInput,
  type LevelSpec,
  type WritingGradeResult,
  type SpeakingGradeResult,
} from './schemas/levelSpec.js';

export {
  CreateLevelRequestSchema,
  CacheTierSchema,
  CreateLevelResponseSchema,
  PublicSampleSummarySchema,
  PublicSamplesResponseSchema,
  WritingTaskTypeSchema,
  GradeWritingRequestSchema,
  GradeWritingResponseSchema,
  SpeakingPartSchema,
  SpeakingTurnRequestSchema,
  SpeakingTurnResponseSchema,
  ApiErrorResponseSchema,
  HealthResponseSchema,
  type CreateLevelRequest,
  type CacheTier,
  type CreateLevelResponse,
  type PublicSampleSummary,
  type PublicSamplesResponse,
  type WritingTaskType,
  type GradeWritingRequest,
  type GradeWritingResponse,
  type SpeakingPart,
  type SpeakingTurnRequest,
  type SpeakingTurnResponse,
  type ApiErrorResponse,
  type HealthResponse,
} from './schemas/apiContracts.js';

export { normalizeSourceText } from './utils/normalizeSourceText.js';
export { sha256Hex, computeSourceHash } from './utils/sha256.js';
export { computeHpMax } from './utils/computeHpMax.js';
export {
  validateSpec,
  type SpecValidationError,
  type ValidateSpecResult,
} from './utils/validateSpec.js';
export { scoreAnswer, type ScoreAnswerResult } from './utils/scoreAnswer.js';
