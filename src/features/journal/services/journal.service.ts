import { apiClient } from "@/lib/axios/client";
import type { MealPreset, MealRecord } from "@/stores";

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

  async createMeal(meal: MealRecord): Promise<MealRecord> {
    const response = await apiClient.post<MealRecord>("/meals", meal);
    return response.data;
  },

  async cloneMeal(sourceMealId: string): Promise<MealRecord> {
    const response = await apiClient.post<MealRecord>(
      `/meals/${encodeURIComponent(sourceMealId)}/clone`,
    );
    return response.data;
  },

  async deleteMeal(mealId: string): Promise<void> {
    await apiClient.delete(`/meals/${encodeURIComponent(mealId)}`);
  },

  async createPreset(preset: MealPreset): Promise<MealPreset> {
    const response = await apiClient.post<MealPreset>("/presets", preset);
    return response.data;
  },

  async deletePreset(presetId: string): Promise<void> {
    await apiClient.delete("/presets", { params: { id: presetId } });
  },
};
