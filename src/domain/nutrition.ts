export const COOKING_METHODS = [
  "boiled",
  "steamed",
  "grilled",
  "stir_fried",
  "deep_fried",
  "raw",
  "broth",
  "baked",
] as const;

export type CookingMethod = (typeof COOKING_METHODS)[number];

export const FOOD_GROUPS = [
  "carb",
  "protein",
  "vegetable",
  "fat_sauce",
  "beverage",
  "fruit",
  "composite",
] as const;

export type FoodGroup = (typeof FOOD_GROUPS)[number];

export const GROUNDING_SOURCES = [
  "catalog",
  "user_catalog",
  "ai_raw",
  "ai_atwater_checked",
  "manual",
] as const;

export type GroundingSource = (typeof GROUNDING_SOURCES)[number];

export interface NutritionMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealIngredientItem extends NutritionMacros {
  id: string;
  name: string;
  amountLabel: string;
  confidence?: number;
  isHiddenFat?: boolean;
  foodCatalogId?: string;
  userFoodCatalogId?: string;
  estimatedGrams?: number;
  /** Khối lượng THÔ từ Gemini Vision TRƯỚC khi nhân biasFactorApplied (chống cộng dồn bias). */
  aiEstimatedGrams?: number;
  minGrams?: number;
  maxGrams?: number;
  cookingMethod?: CookingMethod;
  foodGroup?: FoodGroup;
  groundingSource?: GroundingSource;
  biasFactorApplied?: number;
}

export function normalizeVietnameseFoodKey(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const PORTION_MULTIPLIERS = [0.5, 0.75, 1, 1.25, 1.5] as const;

export type PortionMultiplierValue = (typeof PORTION_MULTIPLIERS)[number];

/**
 * Tính động tổng Calo và 3 nhóm chất đa lượng (Đạm, Tinh bột, Chất béo)
 * trực tiếp từ danh sách nguyên liệu (`items`) và hệ số khẩu phần (`multiplier`).
 */
export function calculateNutritionFromItems(
  items: readonly NutritionMacros[],
  multiplier = 1,
): NutritionMacros {
  const safeMultiplier = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;

  const raw = items.reduce<NutritionMacros>(
    (acc, item) => ({
      calories: acc.calories + item.calories,
      protein: acc.protein + item.protein,
      carbs: acc.carbs + item.carbs,
      fat: acc.fat + item.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  return {
    calories: Math.round(raw.calories * safeMultiplier),
    protein: Math.round(raw.protein * safeMultiplier),
    carbs: Math.round(raw.carbs * safeMultiplier),
    fat: Math.round(raw.fat * safeMultiplier),
  };
}
