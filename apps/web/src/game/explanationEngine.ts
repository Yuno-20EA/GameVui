import {
  scoreAnswer,
  type AnchoredQuestion,
  type LevelSpec,
  type QuestionType,
} from '@ielts-quest/shared';
import type { AttemptRecord } from '../stores/useGameStore.js';

export interface ExplanationStep {
  readonly stepNumber: 1 | 2 | 3;
  readonly title: string;
  readonly detail: string;
  readonly badge: string;
  readonly tone: 'neutral' | 'evidence' | 'correct' | 'error';
}

export interface AnimatedExplanation {
  readonly questionId: string;
  readonly isCorrect: boolean;
  readonly headline: string;
  readonly summaryReason: string;
  readonly mistakeAnalysis: string | null;
  readonly userAnswerDisplay: string;
  readonly expectedAnswerDisplay: string;
  readonly evidenceRef: string;
  readonly exactQuote: string;
  readonly steps: readonly [ExplanationStep, ExplanationStep, ExplanationStep];
}

export interface FocusBatchResult {
  readonly attempts: readonly AttemptRecord[];
  readonly correctCount: number;
  readonly totalCount: number;
  readonly hpRemaining: number;
  readonly explanationsByQuestionId: Readonly<Record<string, AnimatedExplanation>>;
}

function formatAnswerValue(val: unknown, questionType?: QuestionType): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.length === 0) {
      return '(chưa trả lời)';
    }
    if (questionType === 'tfng') {
      return trimmed.toUpperCase().replace(/\s+/g, '_');
    }
    return trimmed;
  }
  if (Array.isArray(val)) {
    const cleaned = val.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    return cleaned.length > 0 ? cleaned.join(', ') : '(chưa trả lời)';
  }
  return '(chưa trả lời)';
}

function diagnoseTypeMistake(
  type: QuestionType,
  userDisplay: string,
  expectedDisplay: string,
  reason?: string
): string {
  if (reason && reason.toLowerCase().includes('word limit')) {
    return `Bạn đã nhập quá số từ cho phép (${reason}). Trong IELTS Gap Fill / Short Answer, chỉ cần điền đúng từ khóa giới hạn, không viết cả cụm dài.`;
  }
  if (userDisplay === '(chưa trả lời)') {
    return `Câu này chưa có đáp án. Dựa vào bằng chứng trong bài, đáp án chính xác là "${expectedDisplay}".`;
  }

  switch (type) {
    case 'tfng': {
      const u = userDisplay.toUpperCase();
      const e = expectedDisplay.toUpperCase();
      if ((u === 'TRUE' && e === 'FALSE') || (u === 'FALSE' && e === 'TRUE')) {
        return `Nhầm lẫn giữa TRUE và FALSE: thông tin trong câu hỏi trái ngược trực tiếp với nội dung nguyên văn ở bài đọc (đáp án đúng là ${expectedDisplay}).`;
      }
      if (u === 'NOT_GIVEN' || e === 'NOT_GIVEN') {
        return `Nhầm lẫn giữa ${u} và ${e}: chỉ chọn NOT_GIVEN khi bài không hề đề cập hoặc không đủ dữ kiện kết luận; còn khi bài khẳng định hoặc phủ nhận trực tiếp thì phải chọn TRUE/FALSE.`;
      }
      return `Đối chiếu mệnh đề chưa khớp với câu bằng chứng; đáp án đúng là ${expectedDisplay}.`;
    }
    case 'gap_fill':
    case 'short_answer':
      return `Bạn điền "${userDisplay}" nhưng từ khóa chính xác xuất hiện trong bằng chứng (đúng ngữ pháp và giới hạn từ) là "${expectedDisplay}".`;
    case 'match_heading':
      return `Bạn chọn "${userDisplay}", thường là một chi tiết nhỏ hoặc ý của đoạn khác. Ý bao trùm toàn đoạn phải là "${expectedDisplay}".`;
    case 'match_info':
      return `Thông tin được hỏi không nằm ở "${userDisplay}" mà xuất hiện trực tiếp tại "${expectedDisplay}".`;
    case 'map_label':
      return `Lệch mốc định hướng không gian: kiểm tra lại điểm xuất phát và giới từ chỉ hướng trong bản ghi để chọn đúng "${expectedDisplay}".`;
    case 'mcq':
      return `Phương án "${userDisplay}" là bẫy đánh lạc hướng (distractor) bóp méo chi tiết. Đối chiếu câu gốc cho thấy "${expectedDisplay}" mới chính xác.`;
  }
}

function synthesizeCorrectReason(
  question: AnchoredQuestion,
  expectedDisplay: string
): string {
  if (question.explanation) {
    return question.explanation;
  }

  switch (question.type) {
    case 'tfng':
      return `Chính xác (${expectedDisplay}): Đối chiếu trực tiếp câu hỏi với [${question.evidence.ref}] cho thấy nội dung khớp hoàn toàn với kết luận ${expectedDisplay}.`;
    case 'gap_fill':
    case 'short_answer':
      return `Chính xác: Từ "${expectedDisplay}" vừa khớp ngữ nghĩa với câu gốc tại [${question.evidence.ref}], vừa đảm bảo đúng cấu trúc ngữ pháp và giới hạn từ.`;
    case 'match_heading':
      return `Chính xác: "${expectedDisplay}" khái quát trọn vẹn luận điểm chính của ${question.paragraphRef}.`;
    case 'match_info':
      return `Chính xác: Chi tiết câu hỏi nêu ra nằm trực tiếp trong [${question.evidence.ref}].`;
    case 'map_label':
      return `Chính xác: Theo chỉ dẫn vị trí trong [${question.evidence.ref}], khu vực này là "${expectedDisplay}".`;
    case 'mcq':
      return `Chính xác: "${expectedDisplay}" phản ánh đúng nội dung của [${question.evidence.ref}], loại bỏ được các phương án gây nhiễu.`;
  }
}

/**
 * Builds a structured animated explanation explaining why an answer is right or diagnosing exact mistakes when wrong.
 */
export function buildAnswerExplanation(
  question: AnchoredQuestion,
  rawUserAnswer: unknown,
  isCorrect: boolean,
  reason?: string
): AnimatedExplanation {
  const userAnswerDisplay = formatAnswerValue(rawUserAnswer, question.type);
  const expectedAnswerDisplay = formatAnswerValue(question.answer, question.type);
  const shortQuote =
    question.evidence.exactQuote.length > 130
      ? `${question.evidence.exactQuote.slice(0, 127).trim()}...`
      : question.evidence.exactQuote;

  if (isCorrect) {
    const summaryReason = synthesizeCorrectReason(question, expectedAnswerDisplay);
    return {
      questionId: question.id,
      isCorrect: true,
      headline: `Chính xác! Đáp án "${expectedAnswerDisplay}" được xác thực`,
      summaryReason,
      mistakeAnalysis: null,
      userAnswerDisplay,
      expectedAnswerDisplay,
      evidenceRef: question.evidence.ref,
      exactQuote: question.evidence.exactQuote,
      steps: [
        {
          stepNumber: 1,
          title: 'Xác định yêu cầu câu hỏi',
          detail: question.prompt,
          badge: question.type.toUpperCase(),
          tone: 'neutral',
        },
        {
          stepNumber: 2,
          title: `Khớp bằng chứng [${question.evidence.ref}]`,
          detail: `"${shortQuote}"`,
          badge: 'EVIDENCE LOCK',
          tone: 'evidence',
        },
        {
          stepNumber: 3,
          title: `Lý do đúng: ${expectedAnswerDisplay}`,
          detail: summaryReason,
          badge: 'VERIFIED HIT',
          tone: 'correct',
        },
      ],
    };
  }

  const baseDiagnosis = diagnoseTypeMistake(
    question.type,
    userAnswerDisplay,
    expectedAnswerDisplay,
    reason
  );
  const mistakeAnalysis = question.mistakeTip
    ? `${baseDiagnosis} Lưu ý bẫy: ${question.mistakeTip}`
    : baseDiagnosis;
  const summaryReason = question.explanation
    ? `${mistakeAnalysis} — Giải thích chuẩn: ${question.explanation}`
    : mistakeAnalysis;

  return {
    questionId: question.id,
    isCorrect: false,
    headline: `Chưa đúng — Bạn chọn "${userAnswerDisplay}", đáp án đúng là "${expectedAnswerDisplay}"`,
    summaryReason,
    mistakeAnalysis,
    userAnswerDisplay,
    expectedAnswerDisplay,
    evidenceRef: question.evidence.ref,
    exactQuote: question.evidence.exactQuote,
    steps: [
      {
        stepNumber: 1,
        title: `Lỗi ở lựa chọn: "${userAnswerDisplay}"`,
        detail: mistakeAnalysis,
        badge: 'MISTAKE DETECTED',
        tone: 'error',
      },
      {
        stepNumber: 2,
        title: `Đối chiếu [${question.evidence.ref}]`,
        detail: `"${shortQuote}"`,
        badge: 'CHECK QUOTE',
        tone: 'evidence',
      },
      {
        stepNumber: 3,
        title: `Sửa lại đúng: "${expectedAnswerDisplay}"`,
        detail: question.explanation ?? `Theo dẫn chứng trên, đáp án chính xác phải là "${expectedAnswerDisplay}".`,
        badge: 'CORRECTION',
        tone: 'correct',
      },
    ],
  };
}

/**
 * Grades an entire Focus Mode draft answer sheet in one batch for deferred answer checking.
 */
export function gradeFocusBatch(
  spec: LevelSpec,
  draftAnswers: Readonly<Record<string, string | readonly string[]>>,
  mode: 'exam' | 'practice',
  hpMax: number
): FocusBatchResult {
  const attempts: AttemptRecord[] = [];
  const explanations: Record<string, AnimatedExplanation> = {};
  let correctCount = 0;
  let wrongCount = 0;

  for (const question of spec.questions) {
    const draft = draftAnswers[question.id] ?? '';
    const graded = scoreAnswer(question, draft);
    if (graded.isCorrect) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
    attempts.push({
      questionId: question.id,
      isCorrect: graded.isCorrect,
      userAnswer: graded.normalizedUserAnswer,
    });
    explanations[question.id] = buildAnswerExplanation(
      question,
      draft,
      graded.isCorrect,
      graded.reason
    );
  }

  const hpRemaining =
    mode === 'practice' ? hpMax : Math.max(0, hpMax - wrongCount);

  return {
    attempts,
    correctCount,
    totalCount: spec.questions.length,
    hpRemaining,
    explanationsByQuestionId: explanations,
  };
}
