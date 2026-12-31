import { addDaysToDateKey, toLocalDateKey } from "@/domain/date";
import {
  calculateNutritionFromItems,
  type NutritionMacros,
} from "@/domain/nutrition";
import { mealRepository } from "@/server/infrastructure/repositories/meal.repository";
import { profileRepository } from "@/server/infrastructure/repositories/profile.repository";
import {
  mapWeightToDto,
  weightRepository,
  type WeightLogResponseDto,
} from "@/server/infrastructure/repositories/weight.repository";

export type TrendsRange = "7d" | "30d" | "90d";

const RANGE_DAYS: Record<TrendsRange, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

export interface TrendsResponseDto {
  range: TrendsRange;
  dailyTarget: NutritionMacros;
  totalLoggedDays: number;
  averageCalories: number;
  averageMacros: NutritionMacros;
  proteinHitDays: number;
  dailySeries: Array<{
    dateKey: string;
    hasData: boolean;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    hiddenCalories: number;
    isOverGoal: boolean;
  }>;
  weightLogs: WeightLogResponseDto[];
}

export async function getTrendsUseCase(
  profileId: string,
  range: TrendsRange,
): Promise<TrendsResponseDto> {
  const days = RANGE_DAYS[range];
  const todayKey = toLocalDateKey(new Date());
  const startDateKey = addDaysToDateKey(todayKey, -(days - 1));
  const [sy, sm, sd] = startDateKey.split("-").map((v) => Number.parseInt(v, 10));
  const startDate = new Date(sy, (sm || 1) - 1, sd || 1, 0, 0, 0, 0);

  const [profile, meals, weightLogs] = await Promise.all([
    profileRepository.findById(profileId),
    mealRepository.listByProfile(profileId, { startDate }),
    weightRepository.listByProfile(profileId),
  ]);

  const dailyTarget: NutritionMacros = {
    calories: profile?.targetCalories ?? 2300,
    protein: profile?.targetProteinG ?? 126,
    carbs: profile?.targetCarbsG ?? 305,
    fat: profile?.targetFatG ?? 64,
  };

  const map = new Map<
    string,
    { totals: NutritionMacros; hiddenCalories: number }
  >();

  for (const meal of meals) {
    const key = toLocalDateKey(meal.loggedAt);
    const mealTotals = calculateNutritionFromItems(
      meal.items,
      meal.portionMultiplier,
    );
    const hidden = meal.items
      .filter((item) => item.isHiddenFat)
      .reduce((sum, item) => sum + item.calories * meal.portionMultiplier, 0);

    const prev = map.get(key) ?? {
      totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      hiddenCalories: 0,
    };
    map.set(key, {
      totals: {
        calories: prev.totals.calories + mealTotals.calories,
        protein: prev.totals.protein + mealTotals.protein,
        carbs: prev.totals.carbs + mealTotals.carbs,
        fat: prev.totals.fat + mealTotals.fat,
      },
      hiddenCalories: prev.hiddenCalories + Math.round(hidden),
    });
  }

  const dailySeries = Array.from({ length: days }, (_, index) => {
    const dateKey = addDaysToDateKey(startDateKey, index);
    const entry = map.get(dateKey);
    const calories = entry?.totals.calories ?? 0;
    return {
      dateKey,
      hasData: Boolean(entry),
      calories,
      protein: entry?.totals.protein ?? 0,
      carbs: entry?.totals.carbs ?? 0,
      fat: entry?.totals.fat ?? 0,
      hiddenCalories: entry?.hiddenCalories ?? 0,
      isOverGoal: calories > dailyTarget.calories,
    };
  });

  const logged = dailySeries.filter((d) => d.hasData);
  const totalLoggedDays = logged.length;
  const averageCalories =
    totalLoggedDays > 0
      ? Math.round(
          logged.reduce((s, d) => s + d.calories, 0) / totalLoggedDays,
        )
      : 0;
  const averageMacros: NutritionMacros = {
    calories: averageCalories,
    protein:
      totalLoggedDays > 0
        ? Math.round(
            logged.reduce((s, d) => s + d.protein, 0) / totalLoggedDays,
          )
        : 0,
    carbs:
      totalLoggedDays > 0
        ? Math.round(logged.reduce((s, d) => s + d.carbs, 0) / totalLoggedDays)
        : 0,
    fat:
      totalLoggedDays > 0
        ? Math.round(logged.reduce((s, d) => s + d.fat, 0) / totalLoggedDays)
        : 0,
  };
  const proteinHitDays = logged.filter(
    (d) => d.protein >= dailyTarget.protein * 0.9,
  ).length;

  return {
    range,
    dailyTarget,
    totalLoggedDays,
    averageCalories,
    averageMacros,
    proteinHitDays,
    dailySeries,
    weightLogs: weightLogs.map(mapWeightToDto),
  };
}
