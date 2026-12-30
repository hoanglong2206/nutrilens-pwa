import type { NutritionMacros } from "@/domain/nutrition";
import type { MealPreset } from "@/stores";

export interface DashboardMealItem {
  id: string;
  title: string;
  mealSlotLabel: string;
  timeLabel: string;
  imageUrl?: string;
  confidence?: number;
  totals: NutritionMacros;
}

export interface DashboardQuickPreset {
  id: string;
  title: string;
  calories: number;
  preset: MealPreset;
}

export interface QuickLogToastState {
  mealId: string;
  title: string;
  calories: number;
}
