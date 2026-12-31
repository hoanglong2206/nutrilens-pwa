import {
  type AtwaterValidationResult,
  validateDensityPer100g,
} from "./atwater-validator";
import {
  type CookingMethod,
  type FoodGroup,
  normalizeVietnameseFoodKey,
} from "./nutrition";

export const FOOD_GROUP_LABELS_VI: Record<FoodGroup, string> = {
  carb: "Tinh bột",
  protein: "Đạm động vật",
  vegetable: "Rau củ",
  fat_sauce: "Calo ẩn",
  beverage: "Sữa & Đồ uống",
  fruit: "Trái cây",
  composite: "Món hỗn hợp",
};

export interface CatalogPromotionCandidate {
  nameVi: string;
  foodGroup: FoodGroup;
  cookingMethod?: CookingMethod | null;
  unitLabel?: string;
  defaultGrams?: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isHiddenFat?: boolean;
}

export interface PreparedCatalogPromotion {
  nameVi: string;
  normalizedKey: string;
  category: string;
  foodGroup: FoodGroup;
  unitLabel: string;
  defaultGrams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isHiddenFat: boolean;
  validation: AtwaterValidationResult;
}

/**
 * Chuẩn hóa dữ liệu món từ `UserFoodCatalog` sang `FoodCatalog` chuẩn
 * qua kiểm định Atwater & trần vật lý trước khi promote hoặc thêm mới.
 */
export function prepareCatalogPromotion(
  input: CatalogPromotionCandidate,
): PreparedCatalogPromotion {
  const nameVi = input.nameVi.trim();
  const normalizedKey = normalizeVietnameseFoodKey(nameVi);
  if (!nameVi || !normalizedKey) {
    throw new Error("Tên món ăn không được để trống.");
  }

  const validation = validateDensityPer100g({
    kcalPer100g: input.kcalPer100g,
    proteinPer100g: input.proteinPer100g,
    carbsPer100g: input.carbsPer100g,
    fatPer100g: input.fatPer100g,
    foodGroup: input.foodGroup,
    cookingMethod: input.cookingMethod,
  });

  if (!validation.isSafeForUserCatalog) {
    throw new Error(
      `Dữ liệu dinh dưỡng /100g của "${nameVi}" vượt ngưỡng vật lý hoặc sai lệch Atwater quá lớn.`,
    );
  }

  const safeGrams =
    typeof input.defaultGrams === "number" &&
    Number.isFinite(input.defaultGrams) &&
    input.defaultGrams > 0
      ? Math.round(input.defaultGrams)
      : 100;

  return {
    nameVi,
    normalizedKey,
    category: FOOD_GROUP_LABELS_VI[input.foodGroup] ?? "Món hỗn hợp",
    foodGroup: input.foodGroup,
    unitLabel: input.unitLabel?.trim() || "100g",
    defaultGrams: safeGrams,
    kcalPer100g: validation.kcalPer100g,
    proteinPer100g: validation.proteinPer100g,
    carbsPer100g: validation.carbsPer100g,
    fatPer100g: validation.fatPer100g,
    isHiddenFat:
      Boolean(input.isHiddenFat) || input.foodGroup === "fat_sauce",
    validation,
  };
}
