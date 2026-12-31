"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ENABLE_MOCK_DATA } from "@/constant/env";
import { QUERY_KEYS } from "@/constant/query-keys";
import { APP_ROUTES } from "@/constant/routes";
import {
  addDaysToDateKey,
  formatTimeHHmm,
  formatVietnameseFullDate,
  inferMealSlotByHour,
  toLocalDateKey,
} from "@/domain/date";
import { calculateNutritionFromItems } from "@/domain/nutrition";
import { useIsHydrated } from "@/hooks";
import {
  INITIAL_PROFILE,
  type MealPreset,
  type MealRecord,
  type MealSlot,
  useAppStore,
} from "@/stores";
import { dashboardService } from "../services/dashboard.service";
import type {
  DashboardMealItem,
  DashboardQuickPreset,
  QuickLogToastState,
} from "../types";

const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Sáng",
  lunch: "Trưa",
  dinner: "Tối",
  snack: "Ăn nhẹ",
};

function computeStreakDays(
  meals: readonly MealRecord[],
  todayKey: string,
): number {
  const daysWithMeals = new Set(
    meals.map((meal) => toLocalDateKey(new Date(meal.loggedAt))),
  );

  let streak = 0;
  let cursor = daysWithMeals.has(todayKey)
    ? todayKey
    : addDaysToDateKey(todayKey, -1);

  while (daysWithMeals.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  return streak;
}

export function useDashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isHydrated = useIsHydrated();

  const profile = useAppStore((state) => state.profile);
  const rawMeals = useAppStore((state) => state.meals);
  const rawPresets = useAppStore((state) => state.presets);
  const viewMode = useAppStore((state) => state.viewMode);
  const setViewMode = useAppStore((state) => state.setViewMode);
  const ensureSeeded = useAppStore((state) => state.ensureSeeded);
  const addMeal = useAppStore((state) => state.addMeal);
  const deleteMeal = useAppStore((state) => state.deleteMeal);

  const todayDateKey = isHydrated ? toLocalDateKey(new Date()) : "";
  const profileQuery = useQuery({
    queryKey: QUERY_KEYS.profile.detail(),
    queryFn: () => dashboardService.fetchProfile(),
    enabled: Boolean(isHydrated),
    retry: false,
    staleTime: 60_000,
  });

  const mealsQuery = useQuery({
    queryKey: QUERY_KEYS.meals.byDate(todayDateKey || "pending"),
    queryFn: () => dashboardService.fetchTodayMeals(todayDateKey),
    enabled: Boolean(isHydrated && todayDateKey && viewMode !== "empty"),
    retry: false,
    staleTime: 60_000,
  });

  const presetsQuery = useQuery({
    queryKey: QUERY_KEYS.presets.all(),
    queryFn: () => dashboardService.fetchPresets(),
    enabled: Boolean(isHydrated && viewMode !== "empty"),
    retry: false,
    staleTime: 60_000,
  });

  const createMealMutation = useMutation({
    mutationFn: (meal: MealRecord) => dashboardService.createMeal(meal),
    onMutate: (meal) => {
      addMeal(meal);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {
      if (!ENABLE_MOCK_DATA) {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      }
    },
  });

  const deleteMealMutation = useMutation({
    mutationFn: (mealId: string) => dashboardService.deleteMeal(mealId),
    onMutate: (mealId) => {
      deleteMeal(mealId);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {
      if (!ENABLE_MOCK_DATA) {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      }
    },
  });

  const [pendingQuickLogId, setPendingQuickLogId] = useState<string | null>(
    null,
  );
  const [toast, setToast] = useState<QuickLogToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (ENABLE_MOCK_DATA) {
      ensureSeeded();
    }
    const param = new URLSearchParams(window.location.search).get("viewMode");
    if (param === "empty" || param === "mock") {
      setViewMode(param);
    }
  }, [ensureSeeded, setViewMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const isEmptyMode = isHydrated && viewMode === "empty";
  const activeProfile = isHydrated
    ? (profileQuery.data ?? (ENABLE_MOCK_DATA ? profile : INITIAL_PROFILE))
    : INITIAL_PROFILE;
  const activeMeals = useMemo(() => {
    if (!isHydrated || isEmptyMode) return [];
    if (mealsQuery.data) return mealsQuery.data;
    return ENABLE_MOCK_DATA ? rawMeals : [];
  }, [isEmptyMode, isHydrated, mealsQuery.data, rawMeals]);
  const activePresets = useMemo(() => {
    if (!isHydrated || isEmptyMode) return [];
    if (presetsQuery.data) return presetsQuery.data;
    return ENABLE_MOCK_DATA ? rawPresets : [];
  }, [isEmptyMode, isHydrated, presetsQuery.data, rawPresets]);

  const todayKey = isHydrated ? toLocalDateKey(new Date()) : "";
  const todayLabel = isHydrated
    ? formatVietnameseFullDate(new Date())
    : "Hôm nay";

  const todayMeals: DashboardMealItem[] = useMemo(() => {
    if (!todayKey) return [];
    return activeMeals
      .filter((meal) => toLocalDateKey(new Date(meal.loggedAt)) === todayKey)
      .sort((a, b) => {
        const timeA = new Date(a.createdAt ?? a.loggedAt).getTime();
        const timeB = new Date(b.createdAt ?? b.loggedAt).getTime();
        return timeB - timeA;
      })
      .map((meal) => ({
        id: meal.id,
        title: meal.title,
        mealSlotLabel: MEAL_SLOT_LABELS[meal.mealSlot],
        timeLabel: formatTimeHHmm(meal.loggedAt),
        imageUrl: meal.imageUrl,
        confidence: meal.confidence,
        totals: calculateNutritionFromItems(meal.items, meal.portionMultiplier),
      }));
  }, [activeMeals, todayKey]);

  const consumed = useMemo(
    () => calculateNutritionFromItems(todayMeals.map((m) => m.totals)),
    [todayMeals],
  );

  const dailyTarget = activeProfile.dailyTarget;
  const remainingCalories = Math.max(
    0,
    dailyTarget.calories - consumed.calories,
  );
  const goalPercentage =
    dailyTarget.calories > 0
      ? Math.round((consumed.calories / dailyTarget.calories) * 100)
      : 0;

  const streakDays = useMemo(() => {
    if (!todayKey || isEmptyMode) return 0;
    return computeStreakDays(activeMeals, todayKey);
  }, [activeMeals, isEmptyMode, todayKey]);

  const quickPresets: DashboardQuickPreset[] = useMemo(
    () =>
      activePresets.map((preset) => ({
        id: preset.id,
        title: preset.title,
        calories: calculateNutritionFromItems(preset.items).calories,
        preset,
      })),
    [activePresets],
  );

  const handleQuickLog = (preset: MealPreset) => {
    const nowDate = new Date();
    const nowIso = nowDate.toISOString();
    const newId = `meal-${nowDate.getTime()}-${Math.random().toString(36).slice(2, 6)}`;
    const newMeal: MealRecord = {
      id: newId,
      title: preset.title,
      mealSlot: inferMealSlotByHour(nowDate.getHours()),
      loggedAt: nowIso,
      createdAt: nowIso,
      imageUrl: preset.imageUrl,
      contextTags: preset.placeTag ? [preset.placeTag] : ["Món quen"],
      portionMultiplier: 1,
      items: preset.items.map((item) => ({ ...item })),
    };

    setPendingQuickLogId(preset.id);
    createMealMutation.mutate(newMeal, {
      onSettled: () => {
        setPendingQuickLogId((prev) => (prev === preset.id ? null : prev));
      },
    });

    const addedTotals = calculateNutritionFromItems(newMeal.items);
    setToast({
      mealId: newId,
      title: newMeal.title,
      calories: addedTotals.calories,
    });

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 8000);
  };

  const handleUndoQuickLog = () => {
    if (!toast) return;
    deleteMealMutation.mutate(toast.mealId);
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
  };

  const openMealDetail = (mealId: string) => {
    router.push(APP_ROUTES.mealDetail(mealId));
  };

  const isInitialLoading =
    !isHydrated ||
    (!isEmptyMode &&
      !ENABLE_MOCK_DATA &&
      (mealsQuery.isLoading || profileQuery.isLoading));
  const isRefetching =
    !isEmptyMode &&
    ((mealsQuery.isFetching && !mealsQuery.isLoading) ||
      (profileQuery.isFetching && !profileQuery.isLoading) ||
      (presetsQuery.isFetching && !presetsQuery.isLoading));

  return {
    isInitialLoading,
    isRefetching,
    pendingQuickLogId,
    todayLabel,
    streakDays,
    dailyTarget,
    consumed,
    remainingCalories,
    goalPercentage,
    todayMeals,
    quickPresets,
    toast,
    handleQuickLog,
    handleUndoQuickLog,
    openMealDetail,
  };
}
