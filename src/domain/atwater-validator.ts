import type { CookingMethod, FoodGroup, NutritionMacros } from "./nutrition";

export const ATWATER_MAX_DEVIATION = 0.15;

export const MAX_KCAL_PER_100G_BY_GROUP: Record<FoodGroup, number> = {
  carb: 420,
  protein: 420,
  vegetable: 180,
  fruit: 200,
  beverage: 180,
  fat_sauce: 900,
  composite: 500,
};

export interface DensityPer100g {
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

export interface AtwaterValidationResult extends DensityPer100g {
  atwaterKcalPer100g: number;
  deviationRatio: number;
  wasCorrected: boolean;
  isSafeForUserCatalog: boolean;
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function getMaxKcalPer100g(
  foodGroup: FoodGroup,
  cookingMethod?: CookingMethod | null,
): number {
  if (
    foodGroup === "vegetable" &&
    (cookingMethod === "stir_fried" || cookingMethod === "deep_fried")
  ) {
    return 260;
  }
  return MAX_KCAL_PER_100G_BY_GROUP[foodGroup];
}

export function computeAtwaterKcal(
  protein: number,
  carbs: number,
  fat: number,
): number {
  return (
    clampNonNegative(protein) * 4 +
    clampNonNegative(carbs) * 4 +
    clampNonNegative(fat) * 9
  );
}

/**
 * Kiểm định mật độ dinh dưỡng /100g theo định luật Atwater (kcal = 4P + 4C + 9F)
 * và trần vật lý (P + C + F <= 100g/100g, trần mật độ theo từng nhóm thực phẩm).
 */
export function validateDensityPer100g(input: {
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  foodGroup: FoodGroup;
  cookingMethod?: CookingMethod | null;
}): AtwaterValidationResult {
  let proteinPer100g = clampNonNegative(input.proteinPer100g);
  let carbsPer100g = clampNonNegative(input.carbsPer100g);
  let fatPer100g = clampNonNegative(input.fatPer100g);
  let kcalPer100g = clampNonNegative(input.kcalPer100g);
  let wasCorrected = false;

  // 1. Trần tổng khối lượng đa lượng: P + C + F <= 100g / 100g
  const macroMassSum = proteinPer100g + carbsPer100g + fatPer100g;
  if (macroMassSum > 100) {
    const scale = 100 / macroMassSum;
    proteinPer100g *= scale;
    carbsPer100g *= scale;
    fatPer100g *= scale;
    wasCorrected = true;
  }

  // 2. Trần năng lượng theo nhóm thực phẩm & phương pháp chế biến
  const maxGroupKcal = getMaxKcalPer100g(input.foodGroup, input.cookingMethod);
  let atwaterKcalPer100g = computeAtwaterKcal(
    proteinPer100g,
    carbsPer100g,
    fatPer100g,
  );
  if (atwaterKcalPer100g > maxGroupKcal && atwaterKcalPer100g > 0) {
    const scale = maxGroupKcal / atwaterKcalPer100g;
    proteinPer100g *= scale;
    carbsPer100g *= scale;
    fatPer100g *= scale;
    atwaterKcalPer100g = maxGroupKcal;
    kcalPer100g = maxGroupKcal;
    wasCorrected = true;
  }

  // 3. Kiểm định định luật Atwater (dung sai 15% cho chất xơ / alcohol / làm tròn)
  const deviationRatio =
    atwaterKcalPer100g > 0
      ? Math.abs(kcalPer100g - atwaterKcalPer100g) / atwaterKcalPer100g
      : kcalPer100g > 0
        ? 1
        : 0;

  if (deviationRatio > ATWATER_MAX_DEVIATION) {
    kcalPer100g = atwaterKcalPer100g;
    wasCorrected = true;
  }

  const rounded: DensityPer100g = {
    kcalPer100g: Math.round(kcalPer100g * 10) / 10,
    proteinPer100g: Math.round(proteinPer100g * 10) / 10,
    carbsPer100g: Math.round(carbsPer100g * 10) / 10,
    fatPer100g: Math.round(fatPer100g * 10) / 10,
  };

  return {
    ...rounded,
    atwaterKcalPer100g: Math.round(atwaterKcalPer100g * 10) / 10,
    deviationRatio: Math.round(deviationRatio * 1000) / 1000,
    wasCorrected,
    isSafeForUserCatalog: isPhysicallyValidForCatalog(
      rounded,
      input.foodGroup,
      input.cookingMethod,
    ),
  };
}

/**
 * Chốt chặn chống ô nhiễm UserFoodCatalog: từ chối dữ liệu phi vật lý rõ rệt.
 */
export function isPhysicallyValidForCatalog(
  density: DensityPer100g,
  foodGroup: FoodGroup,
  cookingMethod?: CookingMethod | null,
): boolean {
  const { kcalPer100g, proteinPer100g, carbsPer100g, fatPer100g } = density;
  if (
    !Number.isFinite(kcalPer100g) ||
    !Number.isFinite(proteinPer100g) ||
    !Number.isFinite(carbsPer100g) ||
    !Number.isFinite(fatPer100g)
  ) {
    return false;
  }

  if (kcalPer100g < 0 || proteinPer100g < 0 || carbsPer100g < 0 || fatPer100g < 0) {
    return false;
  }

  const macroSum = proteinPer100g + carbsPer100g + fatPer100g;
  if (macroSum > 100.5) return false;

  const maxKcal = getMaxKcalPer100g(foodGroup, cookingMethod);
  if (kcalPer100g > maxKcal * 1.05) return false;

  // Nhóm tinh bột, đạm, dầu mỡ, món chính không thể bằng 0 kcal/100g
  if (
    kcalPer100g < 5 &&
    (foodGroup === "carb" ||
      foodGroup === "protein" ||
      foodGroup === "fat_sauce" ||
      foodGroup === "composite")
  ) {
    return false;
  }

  const atwater = computeAtwaterKcal(proteinPer100g, carbsPer100g, fatPer100g);
  if (atwater > 10 && Math.abs(kcalPer100g - atwater) / atwater > 0.25) {
    return false;
  }

  return true;
}

export function validateMealItemMacros(input: {
  grams: number;
  macros: NutritionMacros;
  foodGroup: FoodGroup;
  cookingMethod?: CookingMethod | null;
}): {
  macros: NutritionMacros;
  density: AtwaterValidationResult;
} {
  const safeGrams = Math.max(1, input.grams);
  const ratioTo100 = 100 / safeGrams;

  const density = validateDensityPer100g({
    kcalPer100g: input.macros.calories * ratioTo100,
    proteinPer100g: input.macros.protein * ratioTo100,
    carbsPer100g: input.macros.carbs * ratioTo100,
    fatPer100g: input.macros.fat * ratioTo100,
    foodGroup: input.foodGroup,
    cookingMethod: input.cookingMethod,
  });

  const factor = safeGrams / 100;
  return {
    macros: {
      calories: Math.round(density.kcalPer100g * factor),
      protein: Math.round(density.proteinPer100g * factor),
      carbs: Math.round(density.carbsPer100g * factor),
      fat: Math.round(density.fatPer100g * factor),
    },
    density,
  };
}

