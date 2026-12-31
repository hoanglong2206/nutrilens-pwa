import { apiClient } from "@/lib/axios/client";
import type { MealPreset, MealRecord, UserProfile } from "@/stores";

export interface DashboardMealsResponse {
  meals: MealRecord[];
}

export const dashboardService = {
  async fetchProfile(): Promise<UserProfile> {
    const response = await apiClient.get<UserProfile>("/profile");
    return response.data;
  },

  async fetchTodayMeals(dateKey: string): Promise<MealRecord[]> {
    const response = await apiClient.get<DashboardMealsResponse>("/meals", {
      params: { date: dateKey },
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

  async deleteMeal(mealId: string): Promise<void> {
    await apiClient.delete(`/meals/${encodeURIComponent(mealId)}`);
  },
};
