import type { Profile } from "@prisma/client";
import type { z } from "zod";
import type { updateProfileRequestSchema } from "@/server/application/schemas/api.schemas";
import { prisma } from "../db/prisma";

export type UpdateProfileDto = z.infer<typeof updateProfileRequestSchema>;

export interface ProfileResponseDto {
  id: string;
  displayName: string;
  gender: Profile["gender"];
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Profile["goal"];
  activityLevel: Profile["activityLevel"];
  eatingHabit: Profile["eatingHabit"];
  dailyTarget: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  bmr: number;
  tdee: number;
  autoHiddenCalorie: boolean;
  workoutDayBoost: boolean;
  hasCompletedOnboarding: boolean;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
}

export function mapProfileToDto(profile: Profile): ProfileResponseDto {
  return {
    id: profile.id,
    displayName: profile.displayName,
    gender: profile.gender,
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    goal: profile.goal,
    activityLevel: profile.activityLevel,
    eatingHabit: profile.eatingHabit,
    dailyTarget: {
      calories: profile.targetCalories,
      protein: profile.targetProteinG,
      carbs: profile.targetCarbsG,
      fat: profile.targetFatG,
    },
    bmr: profile.bmr,
    tdee: profile.tdee,
    autoHiddenCalorie: profile.autoHiddenCalorie,
    workoutDayBoost: profile.workoutDayBoost,
    hasCompletedOnboarding: profile.hasCompletedOnboarding,
    aiCreditsUsed: profile.aiCreditsUsed,
    aiCreditsLimit: profile.aiCreditsLimit,
  };
}

export const profileRepository = {
  async findById(profileId: string): Promise<Profile | null> {
    return prisma.profile.findUnique({ where: { id: profileId } });
  },

  async update(
    profileId: string,
    patch: UpdateProfileDto,
  ): Promise<Profile> {
    return prisma.profile.update({
      where: { id: profileId },
      data: {
        ...(patch.displayName !== undefined
          ? { displayName: patch.displayName }
          : {}),
        ...(patch.gender !== undefined ? { gender: patch.gender } : {}),
        ...(patch.age !== undefined ? { age: patch.age } : {}),
        ...(patch.heightCm !== undefined ? { heightCm: patch.heightCm } : {}),
        ...(patch.weightKg !== undefined ? { weightKg: patch.weightKg } : {}),
        ...(patch.goal !== undefined ? { goal: patch.goal } : {}),
        ...(patch.activityLevel !== undefined
          ? { activityLevel: patch.activityLevel }
          : {}),
        ...(patch.eatingHabit !== undefined
          ? { eatingHabit: patch.eatingHabit }
          : {}),
        ...(patch.dailyTarget !== undefined
          ? {
              targetCalories: Math.round(patch.dailyTarget.calories),
              targetProteinG: Math.round(patch.dailyTarget.protein),
              targetCarbsG: Math.round(patch.dailyTarget.carbs),
              targetFatG: Math.round(patch.dailyTarget.fat),
            }
          : {}),
        ...(patch.bmr !== undefined ? { bmr: patch.bmr } : {}),
        ...(patch.tdee !== undefined ? { tdee: patch.tdee } : {}),
        ...(patch.autoHiddenCalorie !== undefined
          ? { autoHiddenCalorie: patch.autoHiddenCalorie }
          : {}),
        ...(patch.workoutDayBoost !== undefined
          ? { workoutDayBoost: patch.workoutDayBoost }
          : {}),
        ...(patch.hasCompletedOnboarding !== undefined
          ? { hasCompletedOnboarding: patch.hasCompletedOnboarding }
          : {}),
      },
    });
  },

  async incrementAiCredits(profileId: string): Promise<Profile> {
    return prisma.profile.update({
      where: { id: profileId },
      data: {
        aiCreditsUsed: { increment: 1 },
      },
    });
  },
};
