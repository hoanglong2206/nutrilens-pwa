"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_DAILY_GOALS } from "@/constant/nutrition";
import { toLocalDateKey } from "@/domain/date";
import type { MealIngredientItem, NutritionMacros } from "@/domain/nutrition";
import type {
  ActivityLevel,
  EatingHabit,
  Gender,
  GoalType,
} from "@/domain/tdee-calculator";
import { createSeedData } from "@/lib/mock/seed-data";

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export type ViewMode = "mock" | "empty";

export interface UserProfile {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: GoalType;
  activityLevel: ActivityLevel;
  eatingHabit: EatingHabit;
  dailyTarget: NutritionMacros;
  bmr: number;
  tdee: number;
  autoHiddenCalorie: boolean;
  workoutDayBoost: boolean;
  hasCompletedOnboarding: boolean;
}

export interface MealRecord {
  id: string;
  title: string;
  mealSlot: MealSlot;
  loggedAt: string;
  createdAt?: string;
  imageUrl?: string;
  confidence?: number;
  contextTags: string[];
  portionMultiplier: number;
  items: MealIngredientItem[];
}

export interface MealPreset {
  id: string;
  title: string;
  placeTag?: string;
  category: "breakfast" | "local" | "frequent";
  imageUrl?: string;
  items: MealIngredientItem[];
}

export interface WeightLog {
  id: string;
  dateIso: string;
  weightKg: number;
}

export interface AppState {
  profile: UserProfile;
  meals: MealRecord[];
  presets: MealPreset[];
  weightLogs: WeightLog[];
  viewMode: ViewMode;
  hasSeeded: boolean;
  ensureSeeded: () => void;
  setViewMode: (mode: ViewMode) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  completeOnboarding: (profile: UserProfile) => void;
  addMeal: (meal: MealRecord) => void;
  updateMeal: (id: string, patch: Partial<MealRecord>) => void;
  deleteMeal: (id: string) => void;
  addPreset: (preset: MealPreset) => void;
  addWeightLog: (log: WeightLog) => void;
  resetApp: () => void;
}

export const INITIAL_PROFILE: UserProfile = {
  gender: "male",
  age: 27,
  heightCm: 175,
  weightKg: 63,
  goal: "lose",
  activityLevel: "active",
  eatingHabit: "eating_out",
  dailyTarget: { ...DEFAULT_DAILY_GOALS },
  bmr: 1594,
  tdee: 2749,
  autoHiddenCalorie: true,
  workoutDayBoost: false,
  hasCompletedOnboarding: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: INITIAL_PROFILE,
      meals: [],
      presets: [],
      weightLogs: [],
      viewMode: "mock",
      hasSeeded: false,

      ensureSeeded: () => {
        const state = get();
        if (state.hasSeeded) return;
        const seed = createSeedData(new Date());
        set({
          meals: state.meals.length > 0 ? state.meals : seed.meals,
          presets: state.presets.length > 0 ? state.presets : seed.presets,
          weightLogs:
            state.weightLogs.length > 0 ? state.weightLogs : seed.weightLogs,
          hasSeeded: true,
        });
      },

      setViewMode: (viewMode) => set({ viewMode }),

      updateProfile: (patch) =>
        set((state) => ({
          profile: { ...state.profile, ...patch },
        })),

      completeOnboarding: (profile) =>
        set((state) => ({
          profile: { ...profile, hasCompletedOnboarding: true },
          weightLogs:
            state.weightLogs.length > 0
              ? state.weightLogs
              : [
                  {
                    id: "onboarding-initial",
                    dateIso: toLocalDateKey(new Date()),
                    weightKg: profile.weightKg,
                  },
                ],
        })),

      addMeal: (meal) =>
        set((state) => ({
          meals: [meal, ...state.meals],
          hasSeeded: true,
        })),

      updateMeal: (id, patch) =>
        set((state) => ({
          meals: state.meals.map((meal) =>
            meal.id === id ? { ...meal, ...patch } : meal,
          ),
        })),

      deleteMeal: (id) =>
        set((state) => ({
          meals: state.meals.filter((meal) => meal.id !== id),
        })),

      addPreset: (preset) =>
        set((state) => ({
          presets: [preset, ...state.presets],
          hasSeeded: true,
        })),

      addWeightLog: (log) =>
        set((state) => ({
          weightLogs: [
            log,
            ...state.weightLogs.filter((w) => w.dateIso !== log.dateIso),
          ],
        })),

      resetApp: () => {
        const freshSeed = createSeedData(new Date());
        set({
          profile: INITIAL_PROFILE,
          meals: freshSeed.meals,
          presets: freshSeed.presets,
          weightLogs: freshSeed.weightLogs,
          viewMode: "mock",
          hasSeeded: true,
        });
      },
    }),
    {
      name: "nutrilens-app-store",
      version: 4,
      storage: createJSONStorage(() => localStorage),
      migrate: (persistedState) => {
        const state = (persistedState ?? {}) as Partial<AppState>;
        const seed = createSeedData(new Date());
        const seedCreatedMap = new Map(
          seed.meals.map((m) => [m.id, m.createdAt]),
        );
        const migratedMeals = Array.isArray(state.meals)
          ? state.meals.map((m) => ({
              ...m,
              createdAt: m.createdAt ?? seedCreatedMap.get(m.id),
            }))
          : [];
        return {
          profile: state.profile ?? INITIAL_PROFILE,
          meals: migratedMeals,
          presets: Array.isArray(state.presets) ? state.presets : [],
          weightLogs: Array.isArray(state.weightLogs) ? state.weightLogs : [],
          viewMode: state.viewMode ?? "mock",
          hasSeeded: migratedMeals.length > 0,
        };
      },
      partialize: (state) => ({
        profile: state.profile,
        meals: state.meals,
        presets: state.presets,
        weightLogs: state.weightLogs,
        viewMode: state.viewMode,
        hasSeeded: state.hasSeeded,
      }),
    },
  ),
);
