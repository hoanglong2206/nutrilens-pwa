import type { FoodGroup, GroundingSource } from "./nutrition";

export const PERSONAL_BIAS_MIN = 0.75;
export const PERSONAL_BIAS_MAX = 1.35;
export const PERSONAL_BIAS_MIN_SAMPLES = 3;
export const PERSONAL_BIAS_MAX_SAMPLES = 15;
export const UNCERTAINTY_RANGE_RATIO_THRESHOLD = 0.35;

export interface CalibrationSample {
  foodGroup: FoodGroup;
  aiEstimatedGrams: number;
  finalGrams: number;
  loggedAt?: Date | string;
}

export type PersonalBiasMap = Partial<Record<FoodGroup, number>>;

function computeMedian(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function clampBias(raw: number): number {
  return Math.min(PERSONAL_BIAS_MAX, Math.max(PERSONAL_BIAS_MIN, raw));
}

/**
 * Tính hệ số hiệu chỉnh khẩu phần cá nhân (Personal Bias Factor) theo từng `foodGroup`
 * dựa trên lịch sử `finalGrams / aiEstimatedGrams` gốc (chống cộng dồn bias).
 * Dùng median để kháng outlier, yêu cầu >= 3 mẫu và kẹp trong [0.75, 1.35].
 */
export function computePersonalBiasByGroup(
  samples: readonly CalibrationSample[],
): PersonalBiasMap {
  const grouped = new Map<FoodGroup, Array<{ ratio: number; ts: number }>>();

  for (const sample of samples) {
    if (
      !Number.isFinite(sample.aiEstimatedGrams) ||
      !Number.isFinite(sample.finalGrams) ||
      sample.aiEstimatedGrams < 10 ||
      sample.finalGrams <= 0
    ) {
      continue;
    }

    const ratio = sample.finalGrams / sample.aiEstimatedGrams;
    // Loại bỏ outlier quá cực đoan (ví dụ người dùng gõ nhầm 10x)
    if (ratio < 0.4 || ratio > 2.5) continue;

    const ts = sample.loggedAt
      ? new Date(sample.loggedAt).getTime()
      : 0;
    const list = grouped.get(sample.foodGroup) ?? [];
    list.push({ ratio, ts });
    grouped.set(sample.foodGroup, list);
  }

  const biasMap: PersonalBiasMap = {};
  for (const [group, entries] of grouped.entries()) {
    const recent = [...entries]
      .sort((a, b) => b.ts - a.ts)
      .slice(0, PERSONAL_BIAS_MAX_SAMPLES);

    if (recent.length < PERSONAL_BIAS_MIN_SAMPLES) continue;

    const medianRatio = computeMedian(recent.map((e) => e.ratio));
    biasMap[group] = Math.round(clampBias(medianRatio) * 100) / 100;
  }

  return biasMap;
}

export interface CalibratedPortionResult {
  calibratedGrams: number;
  calibratedMinGrams: number;
  calibratedMaxGrams: number;
  biasFactorApplied: number;
}

/**
 * Nhân hệ số hiệu chỉnh cá nhân lên khối lượng thô của Gemini (KHÔNG ghi đè `aiEstimatedGrams`).
 * Bỏ qua calibration cho nhóm `fat_sauce` / `isHiddenFat`.
 */
export function applyPortionBias(input: {
  estimatedGrams: number;
  minGrams?: number;
  maxGrams?: number;
  foodGroup: FoodGroup;
  isHiddenFat?: boolean;
  biasMap: PersonalBiasMap;
}): CalibratedPortionResult {
  const rawGrams = Math.max(1, input.estimatedGrams);
  const rawMin =
    input.minGrams && input.minGrams > 0
      ? Math.min(input.minGrams, rawGrams)
      : Math.max(1, Math.round(rawGrams * 0.85));
  const rawMax =
    input.maxGrams && input.maxGrams > 0
      ? Math.max(input.maxGrams, rawGrams)
      : Math.round(rawGrams * 1.15);

  const shouldSkip = input.isHiddenFat || input.foodGroup === "fat_sauce";
  const bias = shouldSkip ? 1 : (input.biasMap[input.foodGroup] ?? 1);
  const safeBias = clampBias(bias);

  const calibratedGrams = Math.max(1, Math.round(rawGrams * safeBias));
  const calibratedMinGrams = Math.max(
    1,
    Math.min(calibratedGrams, Math.round(rawMin * safeBias)),
  );
  const calibratedMaxGrams = Math.max(
    calibratedGrams,
    Math.round(rawMax * safeBias),
  );

  return {
    calibratedGrams,
    calibratedMinGrams,
    calibratedMaxGrams,
    biasFactorApplied: safeBias,
  };
}

export type UncertaintyReason = "new" | "wide-range" | null;

export function getIngredientUncertaintyReason(item: {
  groundingSource?: GroundingSource;
  estimatedGrams?: number;
  minGrams?: number;
  maxGrams?: number;
}): UncertaintyReason {
  if (
    item.groundingSource === "ai_raw" ||
    item.groundingSource === "ai_atwater_checked"
  ) {
    return "new";
  }

  if (
    item.minGrams !== undefined &&
    item.maxGrams !== undefined &&
    item.estimatedGrams !== undefined &&
    item.estimatedGrams > 0 &&
    (item.maxGrams - item.minGrams) / item.estimatedGrams >=
      UNCERTAINTY_RANGE_RATIO_THRESHOLD
  ) {
    return "wide-range";
  }

  return null;
}

export function isUncertainIngredient(item: {
  groundingSource?: GroundingSource;
  estimatedGrams?: number;
  minGrams?: number;
  maxGrams?: number;
}): boolean {
  return getIngredientUncertaintyReason(item) !== null;
}

/**
 * Độ tương đồng Jaccard giữa 2 tên tiếng Việt đã chuẩn hóa (dùng làm fallback
 * chặt chẽ khi Embedding API lỗi/timeout, tránh khớp nhầm 2 từ đầu).
 */
export function computeTokenJaccard(aNormalized: string, bNormalized: string): number {
  const tokensA = new Set(aNormalized.split(" ").filter((t) => t.length > 0));
  const tokensB = new Set(bNormalized.split(" ").filter((t) => t.length > 0));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection += 1;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

