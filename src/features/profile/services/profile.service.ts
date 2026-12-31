import { apiClient } from "@/lib/axios/client";
import type { UserProfile, WeightLog } from "@/stores";

export const profileService = {
  async fetchProfile(): Promise<UserProfile> {
    const response = await apiClient.get<UserProfile>("/profile");
    return response.data;
  },

  async updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
    const response = await apiClient.patch<UserProfile>("/profile", patch);
    return response.data;
  },

  async logWeight(
    entry: Pick<WeightLog, "dateIso" | "weightKg">,
  ): Promise<WeightLog> {
    const response = await apiClient.post<WeightLog>("/weight", entry);
    return response.data;
  },
};
