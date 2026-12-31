import type { MealIngredientItem } from "@/domain/nutrition";
import type { MealSlot } from "@/stores";

export type MealDetailMode = "create" | "edit";

export interface EditableIngredientItem extends MealIngredientItem {
  baseAmount: number;
  amountUnit: string;
  baseCalories: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
}

export interface EditableHiddenItem extends MealIngredientItem {
  isHiddenFat: true;
  selected: boolean;
}

export interface AddIngredientInput {
  name: string;
  amountLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  isHiddenFat: boolean;
}

export interface MealDetailToast {
  message: string;
  tone: "success" | "info";
}

export const MEAL_SLOT_OPTIONS: readonly { value: MealSlot; label: string }[] = [
  { value: "breakfast", label: "Bữa sáng" },
  { value: "lunch", label: "Bữa trưa" },
  { value: "dinner", label: "Bữa tối" },
  { value: "snack", label: "Bữa phụ" },
];

export const PORTION_LABELS: Record<number, string> = {
  0.5: "0.5x (Một nửa)",
  0.75: "0.75x (Nhẹ)",
  1: "1x (Chuẩn)",
  1.25: "1.25x (Nhiều)",
  1.5: "1.5x (Gấp rưỡi)",
};

export const QUICK_ADD_INGREDIENTS: readonly AddIngredientInput[] = [
  {
    name: "Trứng ốp la",
    amountLabel: "1 quả",
    calories: 95,
    protein: 6,
    carbs: 1,
    fat: 7,
    isHiddenFat: false,
  },
  {
    name: "Chả trứng",
    amountLabel: "60g",
    calories: 135,
    protein: 8,
    carbs: 6,
    fat: 9,
    isHiddenFat: false,
  },
  {
    name: "Bì heo trộn thính",
    amountLabel: "40g",
    calories: 85,
    protein: 6,
    carbs: 5,
    fat: 4,
    isHiddenFat: false,
  },
  {
    name: "Cơm thêm",
    amountLabel: "80g",
    calories: 104,
    protein: 2,
    carbs: 23,
    fat: 0,
    isHiddenFat: false,
  },
  {
    name: "Tóp mỡ",
    amountLabel: "15g",
    calories: 110,
    protein: 2,
    carbs: 0,
    fat: 11,
    isHiddenFat: true,
  },
  {
    name: "Sốt tương ớt ngọt",
    amountLabel: "1 thìa",
    calories: 35,
    protein: 0,
    carbs: 8,
    fat: 0,
    isHiddenFat: true,
  },
];
