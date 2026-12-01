import {
  LevelSpecInputSchema,
  type AnchoredEvidence,
  type AnchoredQuestion,
  type EvidenceInput,
  type LevelSpec,
} from '../schemas/levelSpec.js';
import { normalizeSourceText } from './normalizeSourceText.js';
import { computeSourceHash } from './sha256.js';

export interface SpecValidationError {
  readonly code: 'INVALID_SCHEMA' | 'EVIDENCE_NOT_FOUND';
  readonly message: string;
  readonly questionId?: string;
}

export type ValidateSpecResult =
  | { readonly ok: true; readonly spec: LevelSpec }
  | { readonly ok: false; readonly errors: readonly SpecValidationError[] };

interface SpanMatch {
  readonly start: number;
  readonly end: number;
}

function findWhitespaceFlexibleSpan(source: string, quote: string): SpanMatch | null {
  const tokens = quote.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return null;
  }
  const escaped = tokens.map((token) =>
    token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const pattern = new RegExp(escaped.join('\\s+'), 'i');
  const match = pattern.exec(source);
  if (match === null) {
    return null;
  }
  return {
    start: match.index,
    end: match.index + match[0].length,
  };
}

function findExactOrFuzzySpan(normalizedSource: string, rawQuote: string): SpanMatch | null {
  const normalizedQuote = normalizeSourceText(rawQuote);
  if (normalizedQuote.length === 0) {
    return null;
  }

  // 1. Exact case-sensitive substring match
  const exactIdx = normalizedSource.indexOf(normalizedQuote);
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + normalizedQuote.length };
  }

  // 2. Case-insensitive exact match
  const lowerSource = normalizedSource.toLowerCase();
  const lowerQuote = normalizedQuote.toLowerCase();
  const ciIdx = lowerSource.indexOf(lowerQuote);
  if (ciIdx !== -1) {
    return { start: ciIdx, end: ciIdx + normalizedQuote.length };
  }

  // 3. Whitespace/newline flexible match
  const flexMatch = findWhitespaceFlexibleSpan(normalizedSource, normalizedQuote);
  if (flexMatch !== null) {
    return flexMatch;
  }

  // 4. Trimmed punctuation boundary fallback (e.g. trailing quote punctuation mismatch)
  const strippedQuote = normalizedQuote.replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '');
  if (strippedQuote.length >= 8) {
    return findWhitespaceFlexibleSpan(normalizedSource, strippedQuote);
  }

  return null;
}

function anchorEvidence(
  normalizedSource: string,
  evidence: EvidenceInput
): AnchoredEvidence | null {
  const span = findExactOrFuzzySpan(normalizedSource, evidence.exactQuote);
  if (span === null) {
    return null;
  }

  return {
    ref: evidence.ref,
    exactQuote: normalizedSource.slice(span.start, span.end),
    start: span.start,
    end: span.end,
  };
}

/**
 * Validates unknown LLM/fixture payload via Zod and computes deterministic { start, end }
 * evidence indices against normalized source text. Never trusts LLM-supplied offsets.
 */
export function validateSpec(rawSpec: unknown): ValidateSpecResult {
  const parsed = LevelSpecInputSchema.safeParse(rawSpec);
  if (!parsed.success) {
    const errors: SpecValidationError[] = parsed.error.issues.map((issue) => ({
      code: 'INVALID_SCHEMA',
      message: `${issue.path.join('.') || 'root'}: ${issue.message}`,
    }));
    return { ok: false, errors };
  }

  const normalizedSource = normalizeSourceText(parsed.data.sourceText);
  const sourceHash = computeSourceHash(normalizedSource);
  const anchoredQuestions: AnchoredQuestion[] = [];
  const evidenceErrors: SpecValidationError[] = [];

  for (const question of parsed.data.questions) {
    const anchored = anchorEvidence(normalizedSource, question.evidence);
    if (anchored === null) {
      evidenceErrors.push({
        code: 'EVIDENCE_NOT_FOUND',
        questionId: question.id,
        message: `Could not anchor exactQuote for question "${question.id}" in sourceText.`,
      });
      continue;
    }

    anchoredQuestions.push({
      ...question,
      evidence: anchored,
    });
  }

  if (evidenceErrors.length > 0) {
    return { ok: false, errors: evidenceErrors };
  }

  const spec: LevelSpec = {
    schemaVersion: parsed.data.schemaVersion,
    skill: parsed.data.skill,
    targetBand: parsed.data.targetBand,
    title: parsed.data.title,
    ...(parsed.data.topicSummary !== undefined
      ? { topicSummary: parsed.data.topicSummary }
      : {}),
    ...(parsed.data.writingTaskType !== undefined
      ? { writingTaskType: parsed.data.writingTaskType }
      : {}),
    sourceText: normalizedSource,
    sourceHash,
    questions: anchoredQuestions,
  };

  return { ok: true, spec };
}
