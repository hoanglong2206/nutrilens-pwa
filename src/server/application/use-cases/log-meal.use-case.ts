import {
  mapMealsWithMetadataToDtos,
  mealRepository,
  type CreateMealDto,
  type MealResponseDto,
} from "@/server/infrastructure/repositories/meal.repository";

export async function logMealUseCase(
  profileId: string,
  input: CreateMealDto,
): Promise<MealResponseDto> {
  const created = await mealRepository.create(profileId, input);
  const [dto] = await mapMealsWithMetadataToDtos([created]);
  return dto;
}
