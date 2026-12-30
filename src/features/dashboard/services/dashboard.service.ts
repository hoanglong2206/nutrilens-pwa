import { apiClient } from "@/lib/axios/client";
import type { MealRecord } from "@/stores";

export interface DashboardApiSummary {
  meals: MealRecord[];
}

/**
 * Khung service gọi API cho màn Dashboard (sẽ nối vào Backend Prisma ở Đợt 5).
 */
export const dashboardService = {
  async fetchTodayMeals(dateKey: string): Promise<MealRecord[]> {
    const response = await apiClient.get<DashboardApiSummary>("/meals", {
      params: { date: dateKey },
    });
    return response.data.meals;
  },

  async createMeal(meal: MealRecord): Promise<MealRecord> {
    const response = await apiClient.post<MealRecord>("/meals", meal);
    return response.data;
  },

  async deleteMeal(mealId: string): Promise<void> {
    await apiClient.delete(`/meals/${encodeURIComponent(mealId)}`);
  },
};
