import type {
  LevelSpec,
  QuestionType,
  Skill,
  SpeakingGradeResult,
  WritingGradeResult,
} from '@ielts-quest/shared';
import type { HeroId } from '../managers/EventBus.js';

export type GuardianSpriteId = 'imp' | 'golem' | 'phantom' | 'titan';
export type BandTierFilter = 'all' | '4.5' | '5.5' | '6.5' | '7.5';

export interface AttemptLike {
  readonly questionId: string;
  readonly isCorrect: boolean;
  readonly userAnswer: string | readonly string[];
}

export interface MistakeItem {
  readonly questionId: string;
  readonly prompt: string;
  readonly userAnswer: string;
  readonly expectedAnswer: string;
  readonly evidenceRef: string;
  readonly exactQuote: string;
}

export interface VocabHighlight {
  readonly word: string;
  readonly contextSnippet: string;
}

export interface OutcomeAnalytics {
  readonly isVictory: boolean;
  readonly stars: 0 | 1 | 2 | 3;
  readonly points: number;
  readonly correctCount: number;
  readonly totalCount: number;
  readonly accuracyPercent: number;
  readonly estimatedBand: number;
  readonly uncertainty: number;
  readonly mistakes: readonly MistakeItem[];
  readonly focusAreas: readonly string[];
  readonly vocabulary: readonly VocabHighlight[];
}

export function resolveGuardianId(guardianName: string): GuardianSpriteId {
  const lower = guardianName.toLowerCase();
  if (lower.includes('imp')) return 'imp';
  if (lower.includes('golem')) return 'golem';
  if (lower.includes('void') || lower.includes('phantom') || lower.includes('arbiter')) {
    return 'phantom';
  }
  return 'titan';
}

export function getHeroPortraitPath(heroId: HeroId): string {
  return `/assets/portraits/${heroId}.png`;
}

export function getGuardianPortraitPath(guardianName: string): string {
  return `/assets/portraits/${resolveGuardianId(guardianName)}.png`;
}

export function getBandTierKey(targetBand: number): Exclude<BandTierFilter, 'all'> {
  if (targetBand >= 7.5) return '7.5';
  if (targetBand >= 6.5) return '6.5';
  if (targetBand >= 5.5) return '5.5';
  return '4.5';
}

export function filterQuests<
  T extends { readonly spec: { readonly skill: Skill; readonly targetBand: number } },
>(quests: readonly T[], skillFilter: Skill | 'all', bandFilter: BandTierFilter): readonly T[] {
  return quests.filter((item) => {
    const skillMatch = skillFilter === 'all' || item.spec.skill === skillFilter;
    const bandMatch = bandFilter === 'all' || getBandTierKey(item.spec.targetBand) === bandFilter;
    return skillMatch && bandMatch;
  });
}

export function formatExamTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeBossHpRatio(totalQuestions: number, currentQuestionIndex: number): number {
  if (totalQuestions <= 0) return 1;
  const remaining = Math.max(0, totalQuestions - currentQuestionIndex);
  return Math.max(0, Math.min(1, remaining / totalQuestions));
}

export function clampFrameDeltaMs(rawDeltaMs: number): number {
  if (!Number.isFinite(rawDeltaMs) || rawDeltaMs <= 0) return 0;
  return Math.min(rawDeltaMs, 50);
}

/**
 * Computes the hero's world X position as each correct hit advances the hero closer to the exit portal.
 */
export function computeHeroStepX(
  startX: number,
  portalX: number,
  hitsCount: number,
  totalSteps: number
): number {
  const thresholdX = Math.max(startX, portalX - 88);
  if (totalSteps <= 0 || hitsCount <= 0) {
    return Math.round(startX);
  }
  const progress = Math.max(0, Math.min(1, hitsCount / totalSteps));
  return Math.round(startX + (thresholdX - startX) * progress);
}

const VOCAB_STOPWORDS = new Set<string>([
  'another',
  'because',
  'between',
  'building',
  'buildings',
  'certain',
  'changes',
  'cities',
  'compared',
  'complete',
  'continue',
  'countries',
  'current',
  'despite',
  'different',
  'during',
  'earlier',
  'evening',
  'everyone',
  'example',
  'examples',
  'finding',
  'findings',
  'general',
  'getting',
  'greater',
  'growing',
  'however',
  'important',
  'include',
  'including',
  'instead',
  'largest',
  'learning',
  'looking',
  'modern',
  'morning',
  'natural',
  'neither',
  'nothing',
  'numbers',
  'obvious',
  'outside',
  'overall',
  'paragraph',
  'passage',
  'people',
  'perhaps',
  'playing',
  'possible',
  'present',
  'problem',
  'problems',
  'process',
  'provide',
  'provides',
  'question',
  'questions',
  'quickly',
  'reading',
  'recently',
  'remains',
  'require',
  'required',
  'results',
  'several',
  'showing',
  'similar',
  'smaller',
  'someone',
  'something',
  'speaker',
  'students',
  'studies',
  'support',
  'systems',
  'talking',
  'teacher',
  'teaching',
  'through',
  'together',
  'towards',
  'usually',
  'various',
  'whether',
  'without',
  'working',
  'writing',
]);

function findSnippetForWord(sentences: readonly string[], wordLower: string): string {
  const pattern = new RegExp(`\\b${wordLower}\\b`, 'i');
  const match = sentences.find((s) => pattern.test(s));
  if (!match) return '';
  const cleaned = match.replace(/^\[[A-Z]\]\s*/, '').trim();
  return cleaned.length > 110 ? `${cleaned.slice(0, 107).trim()}...` : cleaned;
}

export function extractAcademicVocabulary(
  spec: LevelSpec,
  maxItems = 5
): readonly VocabHighlight[] {
  const sentences = spec.sourceText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const prioritizedText = `${spec.questions.map((q) => q.evidence.exactQuote).join(' ')} ${spec.sourceText}`;
  const rawTokens = prioritizedText.match(/\b[a-zA-Z]{7,}\b/g) ?? [];

  const seenWords = new Set<string>();
  const usedSnippets = new Set<string>();
  const primary: VocabHighlight[] = [];
  const fallback: VocabHighlight[] = [];

  for (const token of rawTokens) {
    const lower = token.toLowerCase();
    if (VOCAB_STOPWORDS.has(lower) || seenWords.has(lower)) {
      continue;
    }
    seenWords.add(lower);
    const snippet = findSnippetForWord(sentences, lower) || spec.title;
    const entry: VocabHighlight = { word: lower, contextSnippet: snippet };

    if (!usedSnippets.has(snippet)) {
      usedSnippets.add(snippet);
      primary.push(entry);
    } else {
      fallback.push(entry);
    }
  }

  return [...primary, ...fallback].slice(0, maxItems);
}

const QUESTION_TYPE_FOCUS: Readonly<Record<QuestionType, string>> = {
  tfng: 'Phân biệt FALSE (trái nghĩa) và NOT GIVEN (không đề cập) bằng đối chiếu mệnh đề.',
  gap_fill: 'Chú ý giới hạn số từ (Max words), ngữ pháp và collocation quanh chỗ trống.',
  short_answer: 'Bắt từ khóa chính xác trong bài đọc và giữ nguyên dạng từ phù hợp.',
  match_heading: 'Tóm tắt ý chủ đạo của cả đoạn thay vì bị đánh lừa bởi một chi tiết nhỏ.',
  match_info: 'Dùng kỹ thuật scanning theo danh từ riêng, số liệu và thuật ngữ chuyên ngành.',
  mcq: 'Loại trừ đáp án bẫy (distractor) bằng cách kiểm tra từ phủ định hoặc mức độ tuyệt đối.',
  map_label: 'Theo dõi sát các mốc không gian (North/South, opposite, adjacent, next to).',
};

export function computeOutcomeAnalytics(input: {
  readonly spec: LevelSpec;
  readonly attempts: readonly AttemptLike[];
  readonly hpCurrent: number;
  readonly hpMax: number;
  readonly mode: 'exam' | 'practice';
  readonly writingGrade: WritingGradeResult | null;
  readonly speakingTurnGrade: SpeakingGradeResult | null;
}): OutcomeAnalytics {
  const { spec, attempts, hpCurrent, hpMax, mode, writingGrade, speakingTurnGrade } = input;
  const isVictory = hpCurrent > 0;
  const totalCount = spec.questions.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalCount > 0 ? correctCount / totalCount : 0;
  const accuracyPercent = Math.round(accuracy * 100);

  const estimatedBand =
    spec.skill === 'writing' && writingGrade
      ? writingGrade.estimatedBand
      : spec.skill === 'speaking' && speakingTurnGrade
        ? speakingTurnGrade.estimatedBand
        : Math.max(4.0, Math.min(9.0, Math.round((4.0 + accuracy * 4.5) * 2) / 2));

  const uncertainty =
    spec.skill === 'writing' && writingGrade
      ? writingGrade.bandUncertainty
      : spec.skill === 'speaking' && speakingTurnGrade
        ? speakingTurnGrade.bandUncertainty
        : 0.5;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (isVictory) {
    if (spec.skill === 'writing' || spec.skill === 'speaking') {
      stars =
        estimatedBand >= spec.targetBand + 0.5
          ? 3
          : estimatedBand >= spec.targetBand
            ? 2
            : 1;
    } else if (accuracy >= 0.85 && hpCurrent >= hpMax) {
      stars = 3;
    } else if (accuracy >= 0.6 || hpCurrent >= Math.ceil(hpMax / 2)) {
      stars = 2;
    } else {
      stars = 1;
    }
  }

  const points =
    spec.skill === 'writing' || spec.skill === 'speaking'
      ? Math.round(estimatedBand * 120) + hpCurrent * 80
      : correctCount * 150 +
        hpCurrent * 75 +
        (mode === 'exam' ? 100 : 0) +
        Math.round(spec.targetBand * 20);

  const mistakes: MistakeItem[] = [];
  const focusSet = new Set<string>();

  if (spec.skill === 'writing' && writingGrade) {
    const pairs: readonly (readonly [string, number])[] = [
      ['Task Response', writingGrade.criteria.taskResponse],
      ['Coherence & Cohesion', writingGrade.criteria.coherenceAndCohesion],
      ['Lexical Resource', writingGrade.criteria.lexicalResource],
      ['Grammatical Range & Accuracy', writingGrade.criteria.grammaticalRangeAndAccuracy],
    ];
    for (const [label, score] of pairs) {
      if (score < spec.targetBand) {
        mistakes.push({
          questionId: label,
          prompt: `Tiêu chí ${label}`,
          userAnswer: `Band ${score.toFixed(1)}`,
          expectedAnswer: `Mục tiêu Band ${spec.targetBand.toFixed(1)}+`,
          evidenceRef: 'Writing Rubric',
          exactQuote: writingGrade.feedback,
        });
        focusSet.add(`Nâng cấp ${label} (hiện tại ${score.toFixed(1)} / mục tiêu ${spec.targetBand.toFixed(1)}).`);
      }
    }
  } else if (spec.skill === 'speaking' && speakingTurnGrade) {
    const pairs: readonly (readonly [string, number])[] = [
      ['Fluency & Coherence', speakingTurnGrade.criteria.fluencyAndCoherence],
      ['Lexical Resource', speakingTurnGrade.criteria.lexicalResource],
      ['Grammatical Range & Accuracy', speakingTurnGrade.criteria.grammaticalRangeAndAccuracy],
    ];
    for (const [label, score] of pairs) {
      if (score < spec.targetBand) {
        mistakes.push({
          questionId: label,
          prompt: `Tiêu chí ${label}`,
          userAnswer: `Band ${score.toFixed(1)}`,
          expectedAnswer: `Mục tiêu Band ${spec.targetBand.toFixed(1)}+`,
          evidenceRef: 'Speaking Rubric',
          exactQuote: speakingTurnGrade.feedback,
        });
        focusSet.add(`Tăng phản xạ & từ nối cho ${label} (hiện tại ${score.toFixed(1)}).`);
      }
    }
  } else {
    for (const q of spec.questions) {
      const attempt = attempts.find((a) => a.questionId === q.id);
      if (attempt && !attempt.isCorrect) {
        const expected =
          typeof q.answer === 'string' ? q.answer : q.answer.join(', ');
        const userAns =
          typeof attempt.userAnswer === 'string'
            ? attempt.userAnswer
            : attempt.userAnswer.join(', ');
        mistakes.push({
          questionId: q.id,
          prompt: q.prompt,
          userAnswer: userAns || '(trống)',
          expectedAnswer: expected,
          evidenceRef: q.evidence.ref,
          exactQuote: q.evidence.exactQuote,
        });
        focusSet.add(QUESTION_TYPE_FOCUS[q.type]);
      }
    }
  }

  if (focusSet.size === 0) {
    focusSet.add(
      spec.skill === 'writing' || spec.skill === 'speaking'
        ? 'Giữ vững cấu trúc lập luận học thuật và thử thách ở Band cao hơn.'
        : 'Độ chính xác xuất sắc! Tiếp tục tăng tốc độ xử lý đề ở mức Band kế tiếp.'
    );
  }

  return {
    isVictory,
    stars,
    points,
    correctCount,
    totalCount,
    accuracyPercent,
    estimatedBand,
    uncertainty,
    mistakes,
    focusAreas: [...focusSet],
    vocabulary: extractAcademicVocabulary(spec, 5),
  };
}
