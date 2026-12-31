import type { NutritionMacros } from "@/domain/nutrition";
import { apiClient } from "@/lib/axios/client";
import type { WeightLog } from "@/stores";
import type { TrendRangeKey } from "../types";

export interface TrendsDailyPointDto {
  dateKey: string;
  hasData: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  hiddenCalories: number;
  isOverGoal: boolean;
}

export interface TrendsApiPayload {
  range: TrendRangeKey;
  dailyTarget: NutritionMacros;
  totalLoggedDays: number;
  averageCalories: number;
  averageMacros: NutritionMacros;
  proteinHitDays: number;
  dailySeries: TrendsDailyPointDto[];
  weightLogs: WeightLog[];
}

export const trendsService = {
  async fetchTrends(range: TrendRangeKey): Promise<TrendsApiPayload> {
    const response = await apiClient.get<TrendsApiPayload>("/trends", {
      params: { range },
    });
    return response.data;
  },

  async fetchWeightLogs(): Promise<WeightLog[]> {
    const response = await apiClient.get<{ weightLogs: WeightLog[] }>(
      "/weight",
    );
    return response.data.weightLogs;
  },

  async logWeight(
    entry: Pick<WeightLog, "dateIso" | "weightKg">,
  ): Promise<WeightLog> {
    const response = await apiClient.post<WeightLog>("/weight", entry);
    return response.data;
  },
};
