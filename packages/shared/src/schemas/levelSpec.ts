import { z } from 'zod';

export const CURRENT_LEVEL_SPEC_SCHEMA_VERSION = 1;

export const SkillSchema = z.enum(['reading', 'listening', 'writing', 'speaking']);
export type Skill = z.infer<typeof SkillSchema>;

export const QuestionTypeSchema = z.enum([
  'tfng',
  'mcq',
  'gap_fill',
  'match_heading',
  'match_info',
  'map_label',
  'short_answer',
]);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const EvidenceInputSchema = z.object({
  ref: z.string().min(1),
  exactQuote: z.string().min(1),
});
export type EvidenceInput = z.infer<typeof EvidenceInputSchema>;

export const AnchoredEvidenceSchema = z.object({
  ref: z.string().min(1),
  exactQuote: z.string().min(1),
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
});
export type AnchoredEvidence = z.infer<typeof AnchoredEvidenceSchema>;

const BaseQuestionFields = {
  id: z.string().min(1),
  prompt: z.string().min(1),
  explanation: z.string().min(1).optional(),
  mistakeTip: z.string().min(1).optional(),
  visualCue: z.string().min(1).optional(),
} as const;

export const TfngQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('tfng'),
  answer: z.enum(['TRUE', 'FALSE', 'NOT_GIVEN', 'YES', 'NO']),
  evidence: EvidenceInputSchema,
});

export const McqQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('mcq'),
  options: z.array(z.string().min(1)).min(2).max(6),
  answer: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  evidence: EvidenceInputSchema,
});

export const GapFillQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('gap_fill'),
  maxWords: z.number().int().positive().max(5).default(2),
  answer: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
  evidence: EvidenceInputSchema,
});

export const MatchHeadingQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('match_heading'),
  paragraphRef: z.string().min(1),
  headings: z.array(z.string().min(1)).min(2),
  answer: z.string().min(1),
  evidence: EvidenceInputSchema,
});

export const MatchInfoQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('match_info'),
  paragraphLabels: z.array(z.string().min(1)).min(2),
  answer: z.string().min(1),
  evidence: EvidenceInputSchema,
});

export const MapLabelQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('map_label'),
  hotspotId: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).optional(),
  answer: z.string().min(1),
  evidence: EvidenceInputSchema,
});

export const ShortAnswerQuestionInputSchema = z.object({
  ...BaseQuestionFields,
  type: z.literal('short_answer'),
  maxWords: z.number().int().positive().max(5).default(3),
  answer: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).optional(),
  evidence: EvidenceInputSchema,
});

export const QuestionInputSchema = z.discriminatedUnion('type', [
  TfngQuestionInputSchema,
  McqQuestionInputSchema,
  GapFillQuestionInputSchema,
  MatchHeadingQuestionInputSchema,
  MatchInfoQuestionInputSchema,
  MapLabelQuestionInputSchema,
  ShortAnswerQuestionInputSchema,
]);
export type QuestionInput = z.infer<typeof QuestionInputSchema>;

export type AnchoredQuestion = QuestionInput & {
  readonly evidence: AnchoredEvidence;
};

export const LevelSpecInputSchema = z.object({
  schemaVersion: z.literal(CURRENT_LEVEL_SPEC_SCHEMA_VERSION),
  skill: SkillSchema,
  targetBand: z.number().min(4.5).max(9.0),
  title: z.string().min(1),
  topicSummary: z.string().min(1).optional(),
  writingTaskType: z.enum(['task1', 'task2']).optional(),
  sourceText: z.string().min(1),
  questions: z.array(QuestionInputSchema).min(1),
});
export type LevelSpecInput = z.infer<typeof LevelSpecInputSchema>;

export const LevelSpecSchema = z.object({
  schemaVersion: z.literal(CURRENT_LEVEL_SPEC_SCHEMA_VERSION),
  skill: SkillSchema,
  targetBand: z.number().min(4.5).max(9.0),
  title: z.string().min(1),
  topicSummary: z.string().min(1).optional(),
  writingTaskType: z.enum(['task1', 'task2']).optional(),
  sourceText: z.string().min(1),
  sourceHash: z.string().length(64),
  questions: z
    .array(
      z.intersection(
        QuestionInputSchema,
        z.object({ evidence: AnchoredEvidenceSchema })
      )
    )
    .min(1),
});
export type LevelSpec = z.infer<typeof LevelSpecSchema>;

/**
 * Writing & Speaking grading schemas enforcing v1 uncertainty and pronunciation invariants.
 */
export const WritingGradeResultSchema = z.object({
  isEstimate: z.literal(true),
  estimatedBand: z.number().min(0).max(9),
  bandUncertainty: z.number().positive(),
  criteria: z.object({
    taskResponse: z.number().min(0).max(9),
    coherenceAndCohesion: z.number().min(0).max(9),
    lexicalResource: z.number().min(0).max(9),
    grammaticalRangeAndAccuracy: z.number().min(0).max(9),
  }),
  feedback: z.string().min(1),
});
export type WritingGradeResult = z.infer<typeof WritingGradeResultSchema>;

export const SpeakingGradeResultSchema = z.object({
  isEstimate: z.literal(true),
  estimatedBand: z.number().min(0).max(9),
  bandUncertainty: z.number().positive(),
  criteria: z.object({
    fluencyAndCoherence: z.number().min(0).max(9),
    lexicalResource: z.number().min(0).max(9),
    grammaticalRangeAndAccuracy: z.number().min(0).max(9),
    pronunciation: z.literal('not_evaluated'),
  }),
  feedback: z.string().min(1),
});
export type SpeakingGradeResult = z.infer<typeof SpeakingGradeResultSchema>;
