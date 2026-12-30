"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { APP_ROUTES } from "@/constant/routes";
import {
  addDaysToDateKey,
  formatTimeHHmm,
  formatVietnameseFullDate,
  formatVietnameseMonthYear,
  getCalendarWeekDays,
  inferMealSlotByHour,
  parseLocalDateKey,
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
import type {
  CreatePresetInput,
  HistoryFilterKey,
  JournalHistoryMealItem,
  JournalPresetViewItem,
  JournalTabMode,
  JournalToastState,
  JournalWeekDay,
  PresetFilterKey,
} from "../types";

const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Sáng",
  lunch: "Trưa",
  dinner: "Tối",
  snack: "Ăn nhẹ",
};

function matchesHistoryFilter(
  meal: MealRecord,
  totalsProtein: number,
  filter: HistoryFilterKey,
): boolean {
  if (filter === "all") return true;
  if (filter === "eating-out") {
    return meal.contextTags.some((tag) =>
      tag.toLowerCase().includes("ngoài quán"),
    );
  }
  if (filter === "high-protein") {
    return (
      totalsProtein >= 35 ||
      meal.contextTags.some((tag) => tag.toLowerCase().includes("giàu đạm"))
    );
  }
  if (filter === "hidden-cal") {
    return (
      meal.items.some((item) => item.isHiddenFat) ||
      meal.contextTags.some((tag) => tag.toLowerCase().includes("calo ẩn"))
    );
  }
  return true;
}

export function useJournal() {
  const router = useRouter();
  const isHydrated = useIsHydrated();

  const profile = useAppStore((state) => state.profile);
  const rawMeals = useAppStore((state) => state.meals);
  const rawPresets = useAppStore((state) => state.presets);
  const viewMode = useAppStore((state) => state.viewMode);
  const setViewMode = useAppStore((state) => state.setViewMode);
  const ensureSeeded = useAppStore((state) => state.ensureSeeded);
  const addMeal = useAppStore((state) => state.addMeal);
  const deleteMeal = useAppStore((state) => state.deleteMeal);
  const addPreset = useAppStore((state) => state.addPreset);

  const [tab, setTab] = useState<JournalTabMode>("history");
  const [selectedDateOverride, setSelectedDateOverride] = useState<
    string | null
  >(null);
  const [weekAnchorOverride, setWeekAnchorOverride] = useState<string | null>(
    null,
  );
  const [historySearch, setHistorySearch] = useState("");
  const [historyFilter, setHistoryFilter] = useState<HistoryFilterKey>("all");
  const [presetSearch, setPresetSearch] = useState("");
  const [presetFilter, setPresetFilter] = useState<PresetFilterKey>("all");
  const [isCreatePresetOpen, setIsCreatePresetOpen] = useState(false);
  const [toast, setToast] = useState<JournalToastState | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    ensureSeeded();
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
  const activeProfile = isHydrated ? profile : INITIAL_PROFILE;
  const activeMeals = useMemo(() => {
    if (!isHydrated || isEmptyMode) return [];
    return rawMeals;
  }, [isEmptyMode, isHydrated, rawMeals]);
  const activePresets = useMemo(() => {
    if (!isHydrated || isEmptyMode) return [];
    return rawPresets;
  }, [isEmptyMode, isHydrated, rawPresets]);

  const todayKey = isHydrated ? toLocalDateKey(new Date()) : "";
  const yesterdayKey = todayKey ? addDaysToDateKey(todayKey, -1) : "";

  const effectiveSelectedDateKey = !todayKey
    ? ""
    : isEmptyMode
      ? todayKey
      : (selectedDateOverride ?? yesterdayKey);
  const effectiveWeekAnchorKey = !todayKey
    ? ""
    : (weekAnchorOverride ?? todayKey);

  const dailyCalorieTarget = activeProfile.dailyTarget.calories;

  // Tổng calo theo từng ngày tính động từ mảng items của các bữa ăn trong ngày
  const caloriesByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const meal of activeMeals) {
      const dateKey = toLocalDateKey(new Date(meal.loggedAt));
      const mealKcal = calculateNutritionFromItems(
        meal.items,
        meal.portionMultiplier,
      ).calories;
      map.set(dateKey, (map.get(dateKey) ?? 0) + mealKcal);
    }
    return map;
  }, [activeMeals]);

  const weekDays: JournalWeekDay[] = useMemo(() => {
    if (!effectiveWeekAnchorKey || !todayKey) return [];
    const rawWeek = getCalendarWeekDays(effectiveWeekAnchorKey, todayKey);
    return rawWeek.map((day) => {
      const totalCalories = caloriesByDate.get(day.dateKey) ?? 0;
      let status: JournalWeekDay["status"] = "empty";
      if (!day.isFuture && totalCalories > 0) {
        status =
          totalCalories > dailyCalorieTarget * 1.05 ? "over-goal" : "on-goal";
      }
      return {
        ...day,
        totalCalories,
        status,
      };
    });
  }, [caloriesByDate, dailyCalorieTarget, effectiveWeekAnchorKey, todayKey]);

  const selectedDateCalories = effectiveSelectedDateKey
    ? (caloriesByDate.get(effectiveSelectedDateKey) ?? 0)
    : 0;
  const selectedDateLabel = useMemo(() => {
    if (!effectiveSelectedDateKey) return "Đang tải...";
    return formatVietnameseFullDate(
      parseLocalDateKey(effectiveSelectedDateKey),
    );
  }, [effectiveSelectedDateKey]);
  const monthYearLabel = useMemo(() => {
    if (!effectiveWeekAnchorKey) return "Nhật ký";
    return formatVietnameseMonthYear(parseLocalDateKey(effectiveWeekAnchorKey));
  }, [effectiveWeekAnchorKey]);

  const dayHistoryMeals: JournalHistoryMealItem[] = useMemo(() => {
    if (!effectiveSelectedDateKey) return [];
    const q = historySearch.trim().toLowerCase();
    return activeMeals
      .filter(
        (meal) =>
          toLocalDateKey(new Date(meal.loggedAt)) === effectiveSelectedDateKey,
      )
      .sort(
        (a, b) =>
          new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime(),
      )
      .map((meal) => ({
        id: meal.id,
        title: meal.title,
        mealSlotLabel: MEAL_SLOT_LABELS[meal.mealSlot],
        timeLabel: formatTimeHHmm(meal.loggedAt),
        imageUrl: meal.imageUrl,
        confidence: meal.confidence,
        totals: calculateNutritionFromItems(meal.items, meal.portionMultiplier),
        sourceMeal: meal,
      }))
      .filter((entry) => {
        const matchQuery = !q || entry.title.toLowerCase().includes(q);
        const matchFilter = matchesHistoryFilter(
          entry.sourceMeal,
          entry.totals.protein,
          historyFilter,
        );
        return matchQuery && matchFilter;
      });
  }, [activeMeals, effectiveSelectedDateKey, historyFilter, historySearch]);

  const totalMealsOnSelectedDate = useMemo(() => {
    if (!effectiveSelectedDateKey) return 0;
    return activeMeals.filter(
      (meal) =>
        toLocalDateKey(new Date(meal.loggedAt)) === effectiveSelectedDateKey,
    ).length;
  }, [activeMeals, effectiveSelectedDateKey]);

  const filteredPresets: JournalPresetViewItem[] = useMemo(() => {
    const q = presetSearch.trim().toLowerCase();
    return activePresets
      .map((preset) => ({
        id: preset.id,
        title: preset.title,
        placeTag: preset.placeTag,
        category: preset.category,
        imageUrl: preset.imageUrl,
        totals: calculateNutritionFromItems(preset.items),
        sourcePreset: preset,
      }))
      .filter((entry) => {
        const matchQuery =
          !q ||
          entry.title.toLowerCase().includes(q) ||
          (entry.placeTag?.toLowerCase().includes(q) ?? false);
        const matchCategory =
          presetFilter === "all" || entry.category === presetFilter;
        return matchQuery && matchCategory;
      });
  }, [activePresets, presetFilter, presetSearch]);

  const showToast = (nextToast: JournalToastState) => {
    setToast(nextToast);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 8000);
  };

  const handleRepeatMeal = (meal: MealRecord) => {
    const nowDate = new Date();
    const nowIso = nowDate.toISOString();
    const newId = `meal-${nowDate.getTime()}-${Math.random().toString(36).slice(2, 6)}`;
    const clonedMeal: MealRecord = {
      ...meal,
      id: newId,
      mealSlot: inferMealSlotByHour(nowDate.getHours()),
      loggedAt: nowIso,
      createdAt: nowIso,
      items: meal.items.map((item) => ({ ...item })),
      contextTags: [...meal.contextTags],
    };

    addMeal(clonedMeal);
    const totals = calculateNutritionFromItems(
      clonedMeal.items,
      clonedMeal.portionMultiplier,
    );
    showToast({
      mealId: newId,
      title: clonedMeal.title,
      calories: totals.calories,
    });
  };

  const handleQuickLogPreset = (preset: MealPreset) => {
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

    addMeal(newMeal);
    const totals = calculateNutritionFromItems(newMeal.items);
    showToast({
      mealId: newId,
      title: newMeal.title,
      calories: totals.calories,
    });
  };

  const handleUndoLog = () => {
    if (!toast) return;
    deleteMeal(toast.mealId);
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
  };

  const handleCreatePreset = (input: CreatePresetInput) => {
    const nowMs = Date.now();
    const newPreset: MealPreset = {
      id: `preset-${nowMs}`,
      title: input.title.trim(),
      placeTag: input.placeTag?.trim() || undefined,
      category: input.category,
      items: [
        {
          id: `item-${nowMs}`,
          name: input.title.trim(),
          amountLabel: "1 phần",
          calories: Math.max(0, Math.round(input.calories)),
          protein: Math.max(0, Math.round(input.protein)),
          carbs: Math.max(0, Math.round(input.carbs)),
          fat: Math.max(0, Math.round(input.fat)),
        },
      ],
    };

    addPreset(newPreset);
    setIsCreatePresetOpen(false);
    setTab("presets");
  };

  const shiftWeek = (deltaWeeks: -1 | 1) => {
    if (!effectiveWeekAnchorKey) return;
    const nextAnchor = addDaysToDateKey(effectiveWeekAnchorKey, deltaWeeks * 7);
    setWeekAnchorOverride(nextAnchor);
    setSelectedDateOverride(nextAnchor);
  };

  const openMealDetail = (mealId: string) => {
    router.push(APP_ROUTES.mealDetail(mealId));
  };

  return {
    tab,
    setTab,
    monthYearLabel,
    weekDays,
    selectedDateKey: effectiveSelectedDateKey,
    setSelectedDateKey: setSelectedDateOverride,
    selectedDateLabel,
    selectedDateCalories,
    dailyCalorieTarget,
    shiftWeek,
    historySearch,
    setHistorySearch,
    historyFilter,
    setHistoryFilter,
    dayHistoryMeals,
    totalMealsOnSelectedDate,
    presetSearch,
    setPresetSearch,
    presetFilter,
    setPresetFilter,
    filteredPresets,
    totalPresetsCount: activePresets.length,
    isCreatePresetOpen,
    openCreatePreset: () => setIsCreatePresetOpen(true),
    closeCreatePreset: () => setIsCreatePresetOpen(false),
    handleCreatePreset,
    handleRepeatMeal,
    handleQuickLogPreset,
    toast,
    handleUndoLog,
    openMealDetail,
  };
}
