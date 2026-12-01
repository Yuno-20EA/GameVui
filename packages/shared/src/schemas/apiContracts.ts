import { z } from 'zod';
import {
  LevelSpecSchema,
  SkillSchema,
  SpeakingGradeResultSchema,
  WritingGradeResultSchema,
} from './levelSpec.js';

export const CreateLevelRequestSchema = z.object({
  rawText: z.string().min(30, 'Passage or transcript must be at least 30 characters.'),
  targetBand: z.number().min(4.5).max(9.0),
  title: z.string().trim().min(1).max(160).optional(),
});
export type CreateLevelRequest = z.infer<typeof CreateLevelRequestSchema>;

export const CacheTierSchema = z.enum(['l1', 'l2', 'llm', 'fixture']);
export type CacheTier = z.infer<typeof CacheTierSchema>;

export const CreateLevelResponseSchema = z.object({
  spec: LevelSpecSchema,
  cacheHit: z.boolean(),
  tier: CacheTierSchema,
});
export type CreateLevelResponse = z.infer<typeof CreateLevelResponseSchema>;

export const PublicSampleSummarySchema = z.object({
  id: z.string().uuid(),
  skill: SkillSchema,
  targetBand: z.number(),
  spec: LevelSpecSchema,
});
export type PublicSampleSummary = z.infer<typeof PublicSampleSummarySchema>;

export const PublicSamplesResponseSchema = z.object({
  samples: z.array(PublicSampleSummarySchema),
});
export type PublicSamplesResponse = z.infer<typeof PublicSamplesResponseSchema>;

export const WritingTaskTypeSchema = z.enum(['task1', 'task2']);
export type WritingTaskType = z.infer<typeof WritingTaskTypeSchema>;

export const GradeWritingRequestSchema = z.object({
  prompt: z.string().min(10),
  essay: z.string().min(20),
  targetBand: z.number().min(4.5).max(9.0).default(6.5),
  taskType: WritingTaskTypeSchema.optional().default('task2'),
});
export type GradeWritingRequest = z.infer<typeof GradeWritingRequestSchema>;

export const GradeWritingResponseSchema = z.object({
  grade: WritingGradeResultSchema,
  model: z.string(),
});
export type GradeWritingResponse = z.infer<typeof GradeWritingResponseSchema>;

export const SpeakingPartSchema = z.enum(['part1', 'part2', 'part3']);
export type SpeakingPart = z.infer<typeof SpeakingPartSchema>;

export const SpeakingTurnRequestSchema = z.object({
  part: SpeakingPartSchema,
  topic: z.string().min(3),
  transcript: z.string().min(5),
  wpm: z.number().nonnegative().optional(),
  targetBand: z.number().min(4.5).max(9.0).default(6.5),
});
export type SpeakingTurnRequest = z.infer<typeof SpeakingTurnRequestSchema>;

export const SpeakingTurnResponseSchema = z.object({
  examinerReply: z.string().min(1),
  grade: SpeakingGradeResultSchema,
  model: z.string(),
});
export type SpeakingTurnResponse = z.infer<typeof SpeakingTurnResponseSchema>;

export const ApiErrorResponseSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.array(z.string()).optional(),
});
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  llmMode: z.enum(['fixture', 'live']),
  llmProvider: z.enum(['gemini', 'anthropic']),
  storage: z.enum(['postgres', 'memory']),
  cache: z.enum(['redis', 'memory']),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
