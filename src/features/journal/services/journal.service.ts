import { apiClient } from "@/lib/axios/client";
import type { MealPreset, MealRecord } from "@/stores";

/**
 * Khung service gọi API cho màn Nhật ký (Lịch sử & Món quen) — nối Backend ở Đợt 5.
 */
export const journalService = {
  async fetchMealsByRange(
    startDateKey: string,
    endDateKey: string,
  ): Promise<MealRecord[]> {
    const response = await apiClient.get<{ meals: MealRecord[] }>("/meals", {
      params: { startDate: startDateKey, endDate: endDateKey },
    });
    return response.data.meals;
  },

  async fetchPresets(): Promise<MealPreset[]> {
    const response = await apiClient.get<{ presets: MealPreset[] }>("/presets");
    return response.data.presets;
  },

  async createPreset(preset: MealPreset): Promise<MealPreset> {
    const response = await apiClient.post<MealPreset>("/presets", preset);
    return response.data;
  },
};
