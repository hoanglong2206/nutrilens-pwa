"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ENABLE_MOCK_DATA } from "@/constant/env";
import { QUERY_KEYS } from "@/constant/query-keys";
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
import {
  calculateNutritionFromItems,
  normalizeVietnameseFoodKey,
} from "@/domain/nutrition";
import {
  AUTO_PRESET_LOOKBACK_DAYS,
  mergeFrequentPresets,
} from "@/domain/presets";
import { useIsHydrated } from "@/hooks";
import {
  INITIAL_PROFILE,
  type MealPreset,
  type MealRecord,
  type MealSlot,
  useAppStore,
} from "@/stores";
import { journalService } from "../services/journal.service";
import type {
  DayAdherenceStatus,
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

export function useJournal(initialTab: JournalTabMode = "history") {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isHydrated = useIsHydrated();

  const profile = useAppStore((state) => state.profile);
  const rawMeals = useAppStore((state) => state.meals);
  const rawPresets = useAppStore((state) => state.presets);
  const hiddenAutoPresetKeys = useAppStore(
    (state) => state.hiddenAutoPresetKeys,
  );
  const viewMode = useAppStore((state) => state.viewMode);
  const setViewMode = useAppStore((state) => state.setViewMode);
  const ensureSeeded = useAppStore((state) => state.ensureSeeded);
  const addMeal = useAppStore((state) => state.addMeal);
  const deleteMeal = useAppStore((state) => state.deleteMeal);
  const removePreset = useAppStore((state) => state.removePreset);
  const hideAutoPreset = useAppStore((state) => state.hideAutoPreset);

  const [tab, setTab] = useState<JournalTabMode>(initialTab);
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
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [pendingRepeatId, setPendingRepeatId] = useState<string | null>(null);
  const [pendingQuickLogId, setPendingQuickLogId] = useState<string | null>(
    null,
  );
  const [pendingRemovePresetId, setPendingRemovePresetId] = useState<
    string | null
  >(null);
  const [toast, setToast] = useState<JournalToastState | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const todayKeyForQuery = isHydrated ? toLocalDateKey(new Date()) : "";
  const weekAnchorForQuery = weekAnchorOverride ?? todayKeyForQuery;
  const startDateKeyForQuery = weekAnchorForQuery
    ? addDaysToDateKey(weekAnchorForQuery, -45)
    : "";
  const endDateKeyForQuery = weekAnchorForQuery
    ? addDaysToDateKey(weekAnchorForQuery, 45)
    : "";

  const mealsQuery = useQuery({
    queryKey: QUERY_KEYS.meals.byDate(
      startDateKeyForQuery && endDateKeyForQuery
        ? `${startDateKeyForQuery}_${endDateKeyForQuery}`
        : "pending",
    ),
    queryFn: () =>
      journalService.fetchMealsByRange(
        startDateKeyForQuery,
        endDateKeyForQuery,
      ),
    enabled: Boolean(
      isHydrated &&
        startDateKeyForQuery &&
        endDateKeyForQuery &&
        viewMode !== "empty",
    ),
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 60_000,
  });

  const presetsQuery = useQuery({
    queryKey: QUERY_KEYS.presets.all(),
    queryFn: () => journalService.fetchPresets(),
    enabled: Boolean(isHydrated && viewMode !== "empty"),
    retry: false,
    staleTime: 60_000,
  });

  const createMealMutation = useMutation({
    mutationFn: (meal: MealRecord) => journalService.createMeal(meal),
    onMutate: (meal) => addMeal(meal),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.presets.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const cloneMealMutation = useMutation({
    mutationFn: (sourceMealId: string) => journalService.cloneMeal(sourceMealId),
    onSuccess: (cloned) => {
      addMeal(cloned);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.presets.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const deleteMealMutation = useMutation({
    mutationFn: (mealId: string) => journalService.deleteMeal(mealId),
    onMutate: (mealId) => deleteMeal(mealId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.meals.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.presets.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const deletePresetMutation = useMutation({
    mutationFn: (presetId: string) => journalService.deletePreset(presetId),
    onMutate: (presetId) => removePreset(presetId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.presets.all() });
    },
    onError: () => {},
  });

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
  const activeProfile = isHydrated ? profile : INITIAL_PROFILE;
  const activeMeals = useMemo(() => {
    if (!isHydrated || isEmptyMode) return [];
    if (mealsQuery.data) return mealsQuery.data;
    return ENABLE_MOCK_DATA ? rawMeals : [];
  }, [isEmptyMode, isHydrated, mealsQuery.data, rawMeals]);

  const todayKey = isHydrated ? toLocalDateKey(new Date()) : "";
  const yesterdayKey = todayKey ? addDaysToDateKey(todayKey, -1) : "";

  const mergedPresets = useMemo<JournalPresetViewItem[]>(() => {
    if (!isHydrated || isEmptyMode) return [];

    const hiddenSet = new Set(hiddenAutoPresetKeys);

    // Ưu tiên dữ liệu hợp nhất từ Backend GET /api/presets
    if (presetsQuery.data) {
      return presetsQuery.data
        .map((preset) => {
          const normalizedKey =
            preset.normalizedKey ?? normalizeVietnameseFoodKey(preset.title);
          const source = preset.source ?? "pinned";
          return {
            id: preset.id,
            title: preset.title,
            normalizedKey,
            placeTag: preset.placeTag,
            category: preset.category,
            imageUrl: preset.imageUrl,
            totals: calculateNutritionFromItems(preset.items),
            source,
            frequencyCount: preset.frequencyCount ?? 0,
            sourcePreset: preset,
          };
        })
        .filter(
          (entry) =>
            entry.source === "pinned" || !hiddenSet.has(entry.normalizedKey),
        );
    }

    if (!ENABLE_MOCK_DATA || !todayKey) return [];

    // Fallback chế độ mock: dùng chung helper mergeFrequentPresets() từ domain
    const cutoffKey = addDaysToDateKey(todayKey, -AUTO_PRESET_LOOKBACK_DAYS);
    const recentMeals = rawMeals.filter(
      (meal) => toLocalDateKey(new Date(meal.loggedAt)) >= cutoffKey,
    );
    return mergeFrequentPresets(rawPresets, recentMeals)
      .filter(
        (entry) =>
          entry.source === "pinned" || !hiddenSet.has(entry.normalizedKey),
      )
      .map((entry) => ({
        id: entry.id,
        title: entry.title,
        normalizedKey: entry.normalizedKey,
        placeTag: entry.placeTag,
        category: entry.category,
        imageUrl: entry.imageUrl,
        totals: calculateNutritionFromItems(entry.items),
        source: entry.source,
        frequencyCount: entry.frequencyCount,
        sourcePreset: {
          id: entry.id,
          title: entry.title,
          normalizedKey: entry.normalizedKey,
          placeTag: entry.placeTag,
          category: entry.category,
          imageUrl: entry.imageUrl,
          items: entry.items,
          source: entry.source,
          frequencyCount: entry.frequencyCount,
        },
      }));
  }, [
    hiddenAutoPresetKeys,
    isEmptyMode,
    isHydrated,
    presetsQuery.data,
    rawMeals,
    rawPresets,
    todayKey,
  ]);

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

  const dayStatusMap = useMemo(() => {
    const map = new Map<string, DayAdherenceStatus>();
    for (const [dateKey, totalCalories] of caloriesByDate.entries()) {
      if (totalCalories <= 0) continue;
      map.set(
        dateKey,
        totalCalories > dailyCalorieTarget * 1.05 ? "over-goal" : "on-goal",
      );
    }
    return map;
  }, [caloriesByDate, dailyCalorieTarget]);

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
    return mergedPresets.filter((entry) => {
      const matchQuery =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        (entry.placeTag?.toLowerCase().includes(q) ?? false);
      const matchCategory =
        presetFilter === "all" || entry.category === presetFilter;
      return matchQuery && matchCategory;
    });
  }, [mergedPresets, presetFilter, presetSearch]);

  const showToast = (nextToast: JournalToastState, durationMs = 8000) => {
    setToast(nextToast);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, durationMs);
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

    if (ENABLE_MOCK_DATA) {
      addMeal(clonedMeal);
    } else {
      setPendingRepeatId(meal.id);
      cloneMealMutation.mutate(meal.id, {
        onSettled: () => {
          setPendingRepeatId((prev) => (prev === meal.id ? null : prev));
        },
      });
    }
    const totals = calculateNutritionFromItems(
      clonedMeal.items,
      clonedMeal.portionMultiplier,
    );
    showToast({
      kind: "logged",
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

    setPendingQuickLogId(preset.id);
    createMealMutation.mutate(newMeal, {
      onSettled: () => {
        setPendingQuickLogId((prev) => (prev === preset.id ? null : prev));
      },
    });
    const totals = calculateNutritionFromItems(newMeal.items);
    showToast({
      kind: "logged",
      mealId: newId,
      title: newMeal.title,
      calories: totals.calories,
    });
  };

  const handleUndoLog = () => {
    if (!toast || !toast.mealId) return;
    deleteMealMutation.mutate(toast.mealId);
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
  };

  const handleRemovePreset = (item: JournalPresetViewItem) => {
    if (item.source === "pinned") {
      setPendingRemovePresetId(item.id);
      deletePresetMutation.mutate(item.id, {
        onSettled: () => {
          setPendingRemovePresetId((prev) => (prev === item.id ? null : prev));
        },
      });
      showToast(
        {
          kind: "info",
          title: item.title,
          message: `Đã bỏ ghim "${item.title}"`,
        },
        3200,
      );
      return;
    }

    hideAutoPreset(item.normalizedKey);
    showToast(
      {
        kind: "info",
        title: item.title,
        message: `Đã ẩn "${item.title}" khỏi Món quen`,
      },
      3200,
    );
  };

  const shiftWeek = (deltaWeeks: -1 | 1) => {
    if (!effectiveWeekAnchorKey) return;
    const nextAnchor = addDaysToDateKey(effectiveWeekAnchorKey, deltaWeeks * 7);
    setWeekAnchorOverride(nextAnchor);
    setSelectedDateOverride(nextAnchor);
  };

  const handleSelectDateFromCalendar = (dateKey: string) => {
    setSelectedDateOverride(dateKey);
    setWeekAnchorOverride(dateKey);
  };

  const openMealDetail = (mealId: string) => {
    router.push(APP_ROUTES.mealDetail(mealId));
  };

  const handleStartScan = () => {
    router.push(APP_ROUTES.SCAN);
  };

  const isInitialLoading =
    !isHydrated ||
    (!isEmptyMode &&
      !ENABLE_MOCK_DATA &&
      (tab === "history" ? mealsQuery.isLoading : presetsQuery.isLoading));
  const isRefetching =
    !isEmptyMode &&
    ((mealsQuery.isFetching && !mealsQuery.isLoading) ||
      (presetsQuery.isFetching && !presetsQuery.isLoading));

  return {
    isInitialLoading,
    isRefetching,
    pendingRepeatId,
    pendingQuickLogId,
    pendingRemovePresetId,
    tab,
    setTab,
    monthYearLabel,
    weekDays,
    dayStatusMap,
    selectedDateKey: effectiveSelectedDateKey,
    setSelectedDateKey: setSelectedDateOverride,
    handleSelectDateFromCalendar,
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
    totalPresetsCount: mergedPresets.length,
    isMonthPickerOpen,
    openMonthPicker: () => setIsMonthPickerOpen(true),
    closeMonthPicker: () => setIsMonthPickerOpen(false),
    handleRepeatMeal,
    handleQuickLogPreset,
    handleRemovePreset,
    toast,
    handleUndoLog,
    openMealDetail,
    handleStartScan,
  };
}
