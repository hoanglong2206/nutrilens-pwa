import {
  type CookingMethod,
  normalizeVietnameseFoodKey,
} from "./nutrition";

export interface HiddenCalorieCandidate {
  name: string;
  amountLabel: string;
  estimatedGrams?: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidence: number;
  defaultSelected?: boolean;
}

export interface HiddenCalorieRuleInput {
  aiSuggested: readonly HiddenCalorieCandidate[];
  items: ReadonlyArray<{
    name: string;
    cookingMethod?: CookingMethod;
  }>;
  contextTags: readonly string[];
  autoHiddenCalorie: boolean;
}

interface DeterministicRule {
  matchKey: string;
  keywords: readonly string[];
  name: string;
  amountLabel: string;
  estimatedGrams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidence: number;
  scalesWithOilyTag: boolean;
  defaultWhenAutoEnabled: boolean;
}

const OIL_RULE: DeterministicRule = {
  matchKey: "stir_fried_oil",
  keywords: ["dau an", "dau xao", "dau thuc vat", "dau chao"],
  name: "Dầu ăn xào (dầu thực vật)",
  amountLabel: "10g",
  estimatedGrams: 10,
  kcal: 88,
  proteinG: 0,
  carbsG: 0,
  fatG: 10,
  confidence: 78,
  scalesWithOilyTag: true,
  defaultWhenAutoEnabled: true,
};

const DEEP_FRY_OIL_RULE: DeterministicRule = {
  matchKey: "deep_fried_oil",
  keywords: ["dau chien", "dau bam", "dau an"],
  name: "Dầu chiên bám bề mặt",
  amountLabel: "8g",
  estimatedGrams: 8,
  kcal: 71,
  proteinG: 0,
  carbsG: 0,
  fatG: 8,
  confidence: 76,
  scalesWithOilyTag: true,
  defaultWhenAutoEnabled: true,
};

const SCALLION_OIL_RULE: DeterministicRule = {
  matchKey: "scallion_oil",
  keywords: ["mo hanh", "dau phet", "dau hanh"],
  name: "Mỡ hành & dầu phết",
  amountLabel: "8g",
  estimatedGrams: 8,
  kcal: 63,
  proteinG: 0,
  carbsG: 1,
  fatG: 7,
  confidence: 75,
  scalesWithOilyTag: true,
  defaultWhenAutoEnabled: true,
};

const SAUCE_RULE: DeterministicRule = {
  matchKey: "sweet_fish_sauce",
  keywords: ["nuoc mam", "nuoc sot", "nuoc cham", "sot"],
  name: "Nước mắm pha / nước sốt",
  amountLabel: "20g",
  estimatedGrams: 20,
  kcal: 27,
  proteinG: 1,
  carbsG: 6,
  fatG: 0,
  confidence: 74,
  scalesWithOilyTag: false,
  defaultWhenAutoEnabled: true,
};

const BROTH_RULE: DeterministicRule = {
  matchKey: "broth_fat",
  keywords: ["nuoc dung", "nuoc leo", "nuoc canh", "vang beo"],
  name: "Nước dùng (váng béo)",
  amountLabel: "180ml",
  estimatedGrams: 180,
  kcal: 30,
  proteinG: 1,
  carbsG: 3,
  fatG: 1,
  confidence: 72,
  scalesWithOilyTag: false,
  defaultWhenAutoEnabled: false,
};

function hasMatchingItem(
  existingNormalizedNames: readonly string[],
  keywords: readonly string[],
): boolean {
  return existingNormalizedNames.some((name) =>
    keywords.some((kw) => name.includes(kw)),
  );
}

/**
 * Hợp nhất gợi ý calo ẩn từ Gemini Vision với bộ quy tắc xác định
 * dựa trên `cookingMethod`, `contextTags` và cờ `autoHiddenCalorie` của hồ sơ.
 * Tránh nhân đôi trùng lặp bằng so khớp từ khóa tiếng Việt không dấu.
 */
export function resolveHiddenCalories(
  input: HiddenCalorieRuleInput,
): HiddenCalorieCandidate[] {
  const normalizedTags = input.contextTags.map(normalizeVietnameseFoodKey);
  const isEatingOut = normalizedTags.some((t) => t.includes("ngoai quan"));
  const isOilyOrFried = normalizedTags.some(
    (t) => t.includes("nhieu dau") || t.includes("chien"),
  );
  const hasSauceTag = normalizedTags.some(
    (t) => t.includes("nuoc sot") || t.includes("sot"),
  );

  const cookingSet = new Set(
    input.items
      .map((item) => item.cookingMethod)
      .filter((m): m is CookingMethod => Boolean(m)),
  );
  const normalizedItemNames = input.items.map((item) =>
    normalizeVietnameseFoodKey(item.name),
  );
  const hasGrilledRiceDish =
    cookingSet.has("grilled") &&
    normalizedItemNames.some(
      (n) =>
        n.includes("suon") ||
        n.includes("thit") ||
        n.includes("com") ||
        n.includes("bun"),
    );

  // Giữ nguyên mục AI nhưng ép lại defaultSelected theo hồ sơ + ngữ cảnh
  const oilMultiplier = isOilyOrFried ? 1.3 : 1;
  const result: HiddenCalorieCandidate[] = input.aiSuggested.map((item) => {
    const key = normalizeVietnameseFoodKey(item.name);
    const isBroth = BROTH_RULE.keywords.some((kw) => key.includes(kw));
    const isOil =
      OIL_RULE.keywords.some((kw) => key.includes(kw)) ||
      SCALLION_OIL_RULE.keywords.some((kw) => key.includes(kw));

    const scale = isOil && isOilyOrFried ? oilMultiplier : 1;
    const defaultSelected = isBroth
      ? false
      : input.autoHiddenCalorie && (isEatingOut || isOilyOrFried || Boolean(item.defaultSelected));

    return {
      ...item,
      estimatedGrams: item.estimatedGrams
        ? Math.round(item.estimatedGrams * scale)
        : undefined,
      kcal: Math.round(item.kcal * scale),
      proteinG: Math.round(item.proteinG * scale),
      carbsG: Math.round(item.carbsG * scale),
      fatG: Math.round(item.fatG * scale),
      defaultSelected,
    };
  });

  const existingNormalized = result.map((item) =>
    normalizeVietnameseFoodKey(item.name),
  );

  const rulesToCheck: DeterministicRule[] = [];
  if (cookingSet.has("stir_fried") && isEatingOut) {
    rulesToCheck.push(OIL_RULE);
  }
  if (cookingSet.has("deep_fried") || isOilyOrFried) {
    rulesToCheck.push(DEEP_FRY_OIL_RULE);
  }
  if (hasGrilledRiceDish && isEatingOut) {
    rulesToCheck.push(SCALLION_OIL_RULE);
  }
  if (hasSauceTag) {
    rulesToCheck.push(SAUCE_RULE);
  }
  if (cookingSet.has("broth")) {
    rulesToCheck.push(BROTH_RULE);
  }

  for (const rule of rulesToCheck) {
    if (hasMatchingItem(existingNormalized, rule.keywords)) continue;
    const scale = rule.scalesWithOilyTag && isOilyOrFried ? oilMultiplier : 1;
    const scaledGrams = Math.round(rule.estimatedGrams * scale);
    const amountLabel = rule.amountLabel.endsWith("ml")
      ? `${scaledGrams}ml`
      : `${scaledGrams}g`;

    result.push({
      name: rule.name,
      amountLabel,
      estimatedGrams: scaledGrams,
      kcal: Math.round(rule.kcal * scale),
      proteinG: Math.round(rule.proteinG * scale),
      carbsG: Math.round(rule.carbsG * scale),
      fatG: Math.round(rule.fatG * scale),
      confidence: rule.confidence,
      defaultSelected: input.autoHiddenCalorie && rule.defaultWhenAutoEnabled,
    });
    existingNormalized.push(normalizeVietnameseFoodKey(rule.name));
  }

  return result;
}

