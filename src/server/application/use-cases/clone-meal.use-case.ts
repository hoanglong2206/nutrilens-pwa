import { inferMealSlotByHour } from "@/domain/date";
import {
  mapMealToDto,
  mealRepository,
  type MealResponseDto,
} from "@/server/infrastructure/repositories/meal.repository";
import { AppDomainError } from "../http/api-response";

export async function cloneMealUseCase(
  profileId: string,
  sourceMealId: string,
): Promise<MealResponseDto> {
  const source = await mealRepository.findByIdForProfile(profileId, sourceMealId);
  if (!source) {
    throw new AppDomainError(
      "Không tìm thấy bữa ăn gốc để ghi lại.",
      404,
      "MEAL_NOT_FOUND",
    );
  }

  const now = new Date();
  const cloned = await mealRepository.create(profileId, {
    title: source.title,
    mealSlot: inferMealSlotByHour(now.getHours()),
    loggedAt: now.toISOString(),
    imageUrl: source.imageUrl,
    confidence: source.confidence,
    contextTags: source.contextTags,
    note: source.note,
    portionMultiplier: source.portionMultiplier,
    items: source.items.map((item) => ({
      foodCatalogId: item.foodCatalogId,
      name: item.name,
      amountLabel: item.amountLabel,
      estimatedGrams: item.estimatedGrams,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      confidence: item.confidence,
      isHiddenFat: item.isHiddenFat,
    })),
  });

  return mapMealToDto(cloned);
}
