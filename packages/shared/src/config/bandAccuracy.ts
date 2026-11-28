export const TARGET_BANDS = [4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0] as const;

export type TargetBand = (typeof TARGET_BANDS)[number];

/**
 * Target accuracy threshold alpha(b) per IELTS band for HP calculation.
 * Higher target bands require higher accuracy, yielding fewer allowed mistakes (lower hpMax).
 */
export const BAND_ACCURACY_THRESHOLDS: Readonly<Record<TargetBand, number>> = {
  4.5: 0.5,
  5.0: 0.55,
  5.5: 0.65,
  6.0: 0.7,
  6.5: 0.75,
  7.0: 0.8,
  7.5: 0.85,
  8.0: 0.88,
  8.5: 0.92,
  9.0: 0.95,
} as const;

/**
 * Resolve accuracy threshold alpha(b) for a given IELTS band score.
 * Clamps arbitrary numeric bands to the nearest configured lower/matching tier.
 */
export function getBandAccuracy(band: number): number {
  if (!Number.isFinite(band)) {
    throw new RangeError(`Invalid target band: ${String(band)}`);
  }

  let selectedThreshold: number = BAND_ACCURACY_THRESHOLDS[4.5];
  for (const tier of TARGET_BANDS) {
    if (band >= tier) {
      selectedThreshold = BAND_ACCURACY_THRESHOLDS[tier];
    }
  }
  return selectedThreshold;
}
