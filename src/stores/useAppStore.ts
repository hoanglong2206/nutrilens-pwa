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
  displayName?: string;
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
  aiCreditsUsed?: number;
  aiCreditsLimit?: number;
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
  note?: string;
  visualReasoning?: string;
  portionMultiplier: number;
  items: MealIngredientItem[];
}

export interface MealPreset {
  id: string;
  title: string;
  normalizedKey?: string;
  placeTag?: string;
  category: "breakfast" | "local" | "frequent";
  imageUrl?: string;
  items: MealIngredientItem[];
  source?: "pinned" | "auto";
  frequencyCount?: number;
}

export interface WeightLog {
  id: string;
  dateIso: string;
  weightKg: number;
}

export interface MealReminderPreferences {
  enabled: boolean;
  breakfastEnabled: boolean;
  breakfastTime: string;
  lunchEnabled: boolean;
  lunchTime: string;
  dinnerEnabled: boolean;
  dinnerTime: string;
}

export interface UserPreferences {
  reminders: MealReminderPreferences;
  language: "vi" | "en";
  energyUnit: "kcal" | "kJ";
  weightUnit: "kg" | "lb";
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  reminders: {
    enabled: true,
    breakfastEnabled: true,
    breakfastTime: "08:00",
    lunchEnabled: true,
    lunchTime: "12:30",
    dinnerEnabled: true,
    dinnerTime: "19:00",
  },
  language: "vi",
  energyUnit: "kcal",
  weightUnit: "kg",
};

export interface AppState {
  profile: UserProfile;
  preferences: UserPreferences;
  meals: MealRecord[];
  presets: MealPreset[];
  hiddenAutoPresetKeys: string[];
  weightLogs: WeightLog[];
  viewMode: ViewMode;
  hasSeeded: boolean;
  ensureSeeded: () => void;
  setViewMode: (mode: ViewMode) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  completeOnboarding: (profile: UserProfile) => void;
  addMeal: (meal: MealRecord) => void;
  updateMeal: (id: string, patch: Partial<MealRecord>) => void;
  deleteMeal: (id: string) => void;
  addPreset: (preset: MealPreset) => void;
  removePreset: (id: string) => void;
  hideAutoPreset: (normalizedKey: string) => void;
  addWeightLog: (log: WeightLog) => void;
  resetApp: () => void;
}

export const INITIAL_PROFILE: UserProfile = {
  displayName: "Hoàng Long",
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
  aiCreditsUsed: 0,
  aiCreditsLimit: 100,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: INITIAL_PROFILE,
      preferences: DEFAULT_USER_PREFERENCES,
      meals: [],
      presets: [],
      hiddenAutoPresetKeys: [],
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

      updatePreferences: (patch) =>
        set((state) => ({
          preferences: {
            ...state.preferences,
            ...patch,
            reminders: patch.reminders
              ? { ...state.preferences.reminders, ...patch.reminders }
              : state.preferences.reminders,
          },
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
          hiddenAutoPresetKeys: preset.normalizedKey
            ? state.hiddenAutoPresetKeys.filter((k) => k !== preset.normalizedKey)
            : state.hiddenAutoPresetKeys,
          hasSeeded: true,
        })),

      removePreset: (id) =>
        set((state) => ({
          presets: state.presets.filter((preset) => preset.id !== id),
        })),

      hideAutoPreset: (normalizedKey) =>
        set((state) => ({
          hiddenAutoPresetKeys: state.hiddenAutoPresetKeys.includes(normalizedKey)
            ? state.hiddenAutoPresetKeys
            : [...state.hiddenAutoPresetKeys, normalizedKey],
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
          preferences: DEFAULT_USER_PREFERENCES,
          meals: freshSeed.meals,
          presets: freshSeed.presets,
          hiddenAutoPresetKeys: [],
          weightLogs: freshSeed.weightLogs,
          viewMode: "mock",
          hasSeeded: true,
        });
      },
    }),
    {
      name: "nutrilens-app-store",
      version: 5,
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
          preferences: state.preferences ?? DEFAULT_USER_PREFERENCES,
          meals: migratedMeals,
          presets: Array.isArray(state.presets) ? state.presets : [],
          hiddenAutoPresetKeys: Array.isArray(state.hiddenAutoPresetKeys)
            ? state.hiddenAutoPresetKeys
            : [],
          weightLogs: Array.isArray(state.weightLogs) ? state.weightLogs : [],
          viewMode: state.viewMode ?? "mock",
          hasSeeded: migratedMeals.length > 0,
        };
      },
      partialize: (state) => ({
        profile: state.profile,
        preferences: state.preferences,
        meals: state.meals,
        presets: state.presets,
        hiddenAutoPresetKeys: state.hiddenAutoPresetKeys,
        weightLogs: state.weightLogs,
        viewMode: state.viewMode,
        hasSeeded: state.hasSeeded,
      }),
    },
  ),
);
