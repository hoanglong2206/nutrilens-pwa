import type { NutritionMacros } from "@/domain/nutrition";
import type { MealPreset, MealRecord } from "@/stores";

export type JournalTabMode = "history" | "presets";

export type HistoryFilterKey =
  | "all"
  | "eating-out"
  | "high-protein"
  | "hidden-cal";

export type PresetFilterKey = "all" | "frequent" | "breakfast" | "local";

export type DayAdherenceStatus = "on-goal" | "over-goal" | "empty";

export interface JournalWeekDay {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
  isFuture: boolean;
  totalCalories: number;
  status: DayAdherenceStatus;
}

export interface JournalHistoryMealItem {
  id: string;
  title: string;
  mealSlotLabel: string;
  timeLabel: string;
  imageUrl?: string;
  confidence?: number;
  totals: NutritionMacros;
  sourceMeal: MealRecord;
}

export interface JournalPresetViewItem {
  id: string;
  title: string;
  placeTag?: string;
  category: MealPreset["category"];
  imageUrl?: string;
  totals: NutritionMacros;
  sourcePreset: MealPreset;
}

export interface JournalToastState {
  mealId: string;
  title: string;
  calories: number;
}

export interface CreatePresetInput {
  title: string;
  placeTag?: string;
  category: MealPreset["category"];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}
