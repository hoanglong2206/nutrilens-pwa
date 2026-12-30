import type { NutritionMacros } from "./nutrition";

export type Gender = "male" | "female";

export type GoalType = "lose" | "maintain" | "gain";

export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";

export type EatingHabit = "home" | "eating_out" | "mixed";

export interface BodyMetricsInput {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
}

export interface CalculatedNutritionPlan {
  bmr: number;
  tdee: number;
  targetCalories: number;
  macros: NutritionMacros;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

const GOAL_CALORIE_DELTAS: Record<GoalType, number> = {
  lose: -450,
  maintain: 0,
  gain: 350,
};

/**
 * Tính BMR theo công thức Mifflin-St Jeor.
 */
export function calculateBmr(
  gender: Gender,
  weightKg: number,
  heightCm: number,
  age: number,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(gender === "male" ? base + 5 : base - 161);
}

/**
 * Tính TDEE từ BMR và mức độ vận động hằng ngày.
 */
export function calculateTdee(
  bmr: number,
  activityLevel: ActivityLevel,
): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

/**
 * Điều chỉnh lượng calo mục tiêu theo định hướng cân nặng.
 */
export function adjustCaloriesForGoal(
  tdee: number,
  goal: GoalType,
  gender: Gender,
): number {
  const minSafeCalories = gender === "male" ? 1400 : 1200;
  const adjusted = tdee + GOAL_CALORIE_DELTAS[goal];
  return Math.max(minSafeCalories, Math.round(adjusted / 10) * 10);
}

/**
 * Chia gram Đạm / Tinh bột / Chất béo tự động từ mục tiêu Calo, cân nặng và mục tiêu.
 * - Ưu tiên Đạm cao khi giảm mỡ (2.0g/kg) hoặc tăng cơ (2.0g/kg), giữ cân (1.8g/kg).
 * - Chất béo ~25%–27% tổng calo (tối thiểu 0.6g/kg để đảm bảo nội tiết).
 * - Tinh bột nhận phần năng lượng còn lại.
 */
export function splitMacrosFromCalories(
  targetCalories: number,
  weightKg: number,
  goal: GoalType,
): NutritionMacros {
  const proteinPerKg = goal === "maintain" ? 1.8 : 2.0;
  const maxProteinCalories = targetCalories * 0.4;
  const proteinGrams = Math.min(
    Math.round(weightKg * proteinPerKg),
    Math.floor(maxProteinCalories / 4),
  );

  const fatRatio = goal === "lose" ? 0.25 : 0.27;
  const minFatGrams = Math.round(weightKg * 0.6);
  const targetFatGrams = Math.max(
    minFatGrams,
    Math.round((targetCalories * fatRatio) / 9),
  );
  const maxFatCalories = Math.max(0, targetCalories - proteinGrams * 4 - 200);
  const fatGrams = Math.min(
    targetFatGrams,
    Math.floor(maxFatCalories / 9),
  );

  const remainingCalories = Math.max(
    0,
    targetCalories - proteinGrams * 4 - fatGrams * 9,
  );
  const carbsGrams = Math.round(remainingCalories / 4);

  return {
    calories: targetCalories,
    protein: proteinGrams,
    carbs: carbsGrams,
    fat: fatGrams,
  };
}

/**
 * Tính trọn bộ kế hoạch BMR, TDEE, Calo mục tiêu và Macro hằng ngày.
 */
export function calculateNutritionPlan(
  input: BodyMetricsInput,
): CalculatedNutritionPlan {
  const bmr = calculateBmr(
    input.gender,
    input.weightKg,
    input.heightCm,
    input.age,
  );
  const tdee = calculateTdee(bmr, input.activityLevel);
  const targetCalories = adjustCaloriesForGoal(tdee, input.goal, input.gender);
  const macros = splitMacrosFromCalories(
    targetCalories,
    input.weightKg,
    input.goal,
  );

  return {
    bmr,
    tdee,
    targetCalories,
    macros,
  };
}

/**
 * Tính lại tổng Calo từ 3 chỉ số gram Đạm / Tinh bột / Chất béo.
 */
export function calculateCaloriesFromMacroGrams(
  protein: number,
  carbs: number,
  fat: number,
): number {
  return Math.max(0, Math.round(protein * 4 + carbs * 4 + fat * 9));
}
