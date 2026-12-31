export type TrendRangeKey = "7d" | "30d" | "90d";

export interface CalorieChartPoint {
  dateKey: string;
  label: string;
  fullDateLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  isOverGoal: boolean;
  hasData: boolean;
}

export interface MacroAverageItem {
  key: "protein" | "carbs" | "fat";
  label: string;
  averageGrams: number;
  targetGrams: number;
  percentage: number;
}

export interface WeightChartPoint {
  dateKey: string;
  label: string;
  fullDateLabel: string;
  weightKg: number;
  movingAvg7d: number;
  isLatest: boolean;
}

export interface SmartInsightItem {
  id: string;
  text: string;
  highlight?: string;
  suffix?: string;
}
