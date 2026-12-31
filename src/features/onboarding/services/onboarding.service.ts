import { apiClient } from "@/lib/axios/client";
import type { UserProfile } from "@/stores";

export const onboardingService = {
  async saveOnboardingProfile(
    profile: UserProfile,
  ): Promise<UserProfile> {
    const response = await apiClient.patch<UserProfile>("/profile", profile);
    return response.data;
  },
};
