import { apiClient } from "@/lib/axios/client";
import type { MealPreset, MealRecord } from "@/stores";

export const mealDetailService = {
  async fetchMealById(id: string): Promise<MealRecord> {
    const response = await apiClient.get<MealRecord>(
      `/meals/${encodeURIComponent(id)}`,
    );
    return response.data;
  },

  async createMeal(meal: MealRecord): Promise<MealRecord> {
    const response = await apiClient.post<MealRecord>("/meals", meal);
    return response.data;
  },

  async updateMeal(
    id: string,
    patch: Partial<MealRecord>,
  ): Promise<MealRecord> {
    const response = await apiClient.patch<MealRecord>(
      `/meals/${encodeURIComponent(id)}`,
      patch,
    );
    return response.data;
  },

  async deleteMeal(id: string): Promise<void> {
    await apiClient.delete(`/meals/${encodeURIComponent(id)}`);
  },

  async cloneMeal(id: string): Promise<MealRecord> {
    const response = await apiClient.post<MealRecord>(
      `/meals/${encodeURIComponent(id)}/clone`,
    );
    return response.data;
  },

  async savePreset(preset: MealPreset): Promise<MealPreset> {
    const response = await apiClient.post<MealPreset>("/presets", preset);
    return response.data;
  },
};
