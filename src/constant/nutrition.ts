export type MacroType = "protein" | "carbs" | "fat";

export interface MacroVisualMeta {
  key: MacroType;
  label: string;
  unit: "g";
  color: string;
  softColor: string;
  inkColor: string;
}

export const MACRO_CONFIG: Record<MacroType, MacroVisualMeta> = {
  protein: {
    key: "protein",
    label: "Đạm",
    unit: "g",
    color: "#4F46E5",
    softColor: "#F2EFFF",
    inkColor: "#0F0069",
  },
  carbs: {
    key: "carbs",
    label: "Tinh bột",
    unit: "g",
    color: "#F59E0B",
    softColor: "#FFEEDE",
    inkColor: "#2A1700",
  },
  fat: {
    key: "fat",
    label: "Chất béo",
    unit: "g",
    color: "#F43F5E",
    softColor: "#FFECEC",
    inkColor: "#40000D",
  },
} as const;

export const DEFAULT_PORTION_MULTIPLIERS = [0.5, 0.75, 1, 1.25, 1.5] as const;

export const DEFAULT_DAILY_GOALS = {
  calories: 2200,
  protein: 160,
  carbs: 220,
  fat: 70,
} as const;
