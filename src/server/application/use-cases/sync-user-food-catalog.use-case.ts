import { isPhysicallyValidForCatalog } from "@/domain/atwater-validator";
import type {
  CookingMethod,
  FoodGroup,
  GroundingSource,
} from "@/domain/nutrition";
import { embedTextsBatch } from "@/server/infrastructure/ai/gemini-embedding.adapter";
import {
  isUserCatalogLearningEnabled,
  userFoodCatalogRepository,
} from "@/server/infrastructure/repositories/user-food-catalog.repository";

export interface SyncUserFoodItemInput {
  name: string;
  amountLabel?: string;
  estimatedGrams?: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  cookingMethod?: CookingMethod | null;
  foodGroup?: FoodGroup | null;
  groundingSource?: GroundingSource | null;
  foodCatalogId?: string | null;
  isHiddenFat?: boolean;
}

const SYNC_EMBEDDING_TIMEOUT_MS = 8_000;

/**
 * Cấp 3 Feedback Loop — Tự động học món ngoài `FoodCatalog` vào `UserFoodCatalog`
 * kèm embedding vector(768).
 * BẮT BUỘC gọi bên trong `after()` của `next/server` trong Route Handler.
 */
export async function syncUserFoodCatalogUseCase(
  profileId: string,
  items: readonly SyncUserFoodItemInput[],
): Promise<number> {
  if (!isUserCatalogLearningEnabled() || items.length === 0) return 0;

  const eligible = items.filter((item) => {
    if (item.isHiddenFat) return false;
    if (item.foodCatalogId) return false;
    const grams = item.estimatedGrams ?? 0;
    if (!Number.isFinite(grams) || grams < 5) return false;
    if (
      item.groundingSource &&
      item.groundingSource !== "ai_raw" &&
      item.groundingSource !== "ai_atwater_checked" &&
      item.groundingSource !== "manual"
    ) {
      return false;
    }

    const ratio = 100 / grams;
    const group: FoodGroup = item.foodGroup ?? "composite";
    return isPhysicallyValidForCatalog(
      {
        kcalPer100g: item.calories * ratio,
        proteinPer100g: item.protein * ratio,
        carbsPer100g: item.carbs * ratio,
        fatPer100g: item.fat * ratio,
      },
      group,
      item.cookingMethod,
    );
  });

  if (eligible.length === 0) return 0;

  // Batch embedding 1 request duy nhất trong post-response `after()`
  const embeddings = await embedTextsBatch(
    eligible.map((item) => item.name),
    { timeoutMs: SYNC_EMBEDDING_TIMEOUT_MS },
  );

  let upsertedCount = 0;
  for (let i = 0; i < eligible.length; i += 1) {
    const item = eligible[i];
    const grams = Math.max(5, item.estimatedGrams ?? 100);
    const ratio = 100 / grams;
    const id = await userFoodCatalogRepository.upsertVerifiedEntry(profileId, {
      nameVi: item.name,
      foodGroup: item.foodGroup ?? "composite",
      cookingMethod: item.cookingMethod ?? null,
      defaultGrams: grams,
      kcalPer100g: item.calories * ratio,
      proteinPer100g: item.protein * ratio,
      carbsPer100g: item.carbs * ratio,
      fatPer100g: item.fat * ratio,
      isHiddenFat: false,
      source: item.groundingSource === "manual" ? "user_manual" : "ai_verified",
      embedding: embeddings?.[i] ?? null,
    });
    if (id) upsertedCount += 1;
  }

  return upsertedCount;
}

