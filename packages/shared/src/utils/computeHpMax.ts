import { getBandAccuracy } from '../config/bandAccuracy.js';

/**
 * Computes player hpMax for Listening / Exam Mode:
 *   hpMax(N, b) = max(1, ceil(N * (1 - alpha(b))))
 * Satisfies hpMax >= 1 and monotonicity in N: N1 <= N2 => hpMax(N1, b) <= hpMax(N2, b).
 */
export function computeHpMax(totalQuestions: number, targetBand: number): number {
  if (!Number.isInteger(totalQuestions) || totalQuestions < 1) {
    throw new RangeError(
      `totalQuestions must be a positive integer >= 1, received: ${String(totalQuestions)}`
    );
  }

  const alpha = getBandAccuracy(targetBand);
  const rawMax = Math.ceil(totalQuestions * (1 - alpha));
  return Math.max(1, rawMax);
}
