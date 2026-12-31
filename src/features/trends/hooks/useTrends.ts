"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { ENABLE_MOCK_DATA } from "@/constant/env";
import { QUERY_KEYS } from "@/constant/query-keys";
import {
  addDaysToDateKey,
  formatVietnameseFullDate,
  parseLocalDateKey,
  toLocalDateKey,
} from "@/domain/date";
import {
  calculateNutritionFromItems,
  type NutritionMacros,
} from "@/domain/nutrition";
import { useIsHydrated } from "@/hooks";
import { INITIAL_PROFILE, useAppStore } from "@/stores";
import { trendsService } from "../services/trends.service";
import type {
  CalorieChartPoint,
  MacroAverageItem,
  SmartInsightItem,
  TrendRangeKey,
  WeightChartPoint,
} from "../types";

const RANGE_DAYS: Record<TrendRangeKey, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

const SHORT_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

function formatAxisLabel(dateKey: string, range: TrendRangeKey): string {
  const date = parseLocalDateKey(dateKey);
  if (range === "7d") {
    return SHORT_WEEKDAYS[date.getDay()];
  }
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

export function useTrends() {
  const queryClient = useQueryClient();
  const isHydrated = useIsHydrated();
  const profile = useAppStore((state) => state.profile);
  const rawMeals = useAppStore((state) => state.meals);
  const rawWeightLogs = useAppStore((state) => state.weightLogs);
  const viewMode = useAppStore((state) => state.viewMode);
  const setViewMode = useAppStore((state) => state.setViewMode);
  const ensureSeeded = useAppStore((state) => state.ensureSeeded);
  const addWeightLog = useAppStore((state) => state.addWeightLog);
  const updateProfile = useAppStore((state) => state.updateProfile);

  const [range, setRange] = useState<TrendRangeKey>("7d");
  const [isLogWeightOpen, setIsLogWeightOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trendsQuery = useQuery({
    queryKey: QUERY_KEYS.trends.byRange(range),
    queryFn: () => trendsService.fetchTrends(range),
    enabled: Boolean(isHydrated && viewMode !== "empty"),
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 60_000,
  });

  const logWeightMutation = useMutation({
    mutationFn: (entry: { dateIso: string; weightKg: number }) =>
      trendsService.logWeight(entry),
    onMutate: (entry) => {
      addWeightLog({
        id: `wl-${entry.dateIso}`,
        dateIso: entry.dateIso,
        weightKg: entry.weightKg,
      });
      updateProfile({ weightKg: entry.weightKg });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.weight.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile.all() });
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
  const remoteTrends = isEmptyMode ? undefined : trendsQuery.data;
  const activeProfile = isHydrated ? profile : INITIAL_PROFILE;
  const activeMeals = useMemo(() => {
    if (!isHydrated || isEmptyMode) return [];
    return ENABLE_MOCK_DATA ? rawMeals : [];
  }, [isEmptyMode, isHydrated, rawMeals]);

  const todayKey = isHydrated ? toLocalDateKey(new Date()) : "";
  const activeWeightLogs = useMemo(() => {
    if (!isHydrated) return [];
    if (isEmptyMode) {
      return [
        {
          id: "onboarding-baseline",
          dateIso: todayKey,
          weightKg: activeProfile.weightKg,
        },
      ];
    }
    if (remoteTrends && remoteTrends.weightLogs.length > 0) {
      return remoteTrends.weightLogs;
    }
    if (ENABLE_MOCK_DATA && rawWeightLogs.length > 0) {
      return rawWeightLogs;
    }
    return [
      {
        id: "onboarding-baseline",
        dateIso: todayKey,
        weightKg: activeProfile.weightKg,
      },
    ];
  }, [
    activeProfile.weightKg,
    isEmptyMode,
    isHydrated,
    rawWeightLogs,
    remoteTrends,
    todayKey,
  ]);

  const dailyTarget = remoteTrends?.dailyTarget ?? activeProfile.dailyTarget;

  // Tổng hợp dữ liệu dinh dưỡng theo từng ngày (ưu tiên API thật `/api/trends`, fallback mock chỉ khi bật `ENABLE_MOCK_DATA`)
  const dailyTotalsMap = useMemo(() => {
    const map = new Map<
      string,
      { totals: NutritionMacros; hiddenCalories: number; totalCalories: number }
    >();

    if (remoteTrends) {
      for (const point of remoteTrends.dailySeries) {
        if (!point.hasData) continue;
        map.set(point.dateKey, {
          totals: {
            calories: point.calories,
            protein: point.protein,
            carbs: point.carbs,
            fat: point.fat,
          },
          hiddenCalories: point.hiddenCalories,
          totalCalories: point.calories,
        });
      }
      return map;
    }

    for (const meal of activeMeals) {
      const dateKey = toLocalDateKey(new Date(meal.loggedAt));
      const mealTotals = calculateNutritionFromItems(
        meal.items,
        meal.portionMultiplier,
      );
      const mealHidden = meal.items
        .filter((item) => item.isHiddenFat)
        .reduce(
          (sum, item) => sum + item.calories * meal.portionMultiplier,
          0,
        );

      const prev = map.get(dateKey) ?? {
        totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
        hiddenCalories: 0,
        totalCalories: 0,
      };
      map.set(dateKey, {
        totals: {
          calories: prev.totals.calories + mealTotals.calories,
          protein: prev.totals.protein + mealTotals.protein,
          carbs: prev.totals.carbs + mealTotals.carbs,
          fat: prev.totals.fat + mealTotals.fat,
        },
        hiddenCalories: prev.hiddenCalories + Math.round(mealHidden),
        totalCalories: prev.totalCalories + mealTotals.calories,
      });
    }
    return map;
  }, [activeMeals, remoteTrends]);

  const totalLoggedDays = remoteTrends?.totalLoggedDays ?? dailyTotalsMap.size;
  const isUnlocked = totalLoggedDays >= 3;

  const caloriePoints: CalorieChartPoint[] = useMemo(() => {
    if (!todayKey) return [];
    const daysCount = RANGE_DAYS[range];
    const points: CalorieChartPoint[] = [];

    for (let offset = -(daysCount - 1); offset <= 0; offset += 1) {
      const dateKey = addDaysToDateKey(todayKey, offset);
      const bucket = dailyTotalsMap.get(dateKey);
      const totals = bucket?.totals ?? {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
      };
      points.push({
        dateKey,
        label: formatAxisLabel(dateKey, range),
        fullDateLabel: formatVietnameseFullDate(parseLocalDateKey(dateKey)),
        calories: totals.calories,
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat,
        isOverGoal: totals.calories > dailyTarget.calories * 1.05,
        hasData: totals.calories > 0,
      });
    }
    return points;
  }, [dailyTarget.calories, dailyTotalsMap, range, todayKey]);

  const loggedPointsInRange = useMemo(
    () => caloriePoints.filter((p) => p.hasData),
    [caloriePoints],
  );

  const averageCalories = useMemo(() => {
    if (loggedPointsInRange.length === 0) return 0;
    const sum = loggedPointsInRange.reduce((acc, p) => acc + p.calories, 0);
    return Math.round(sum / loggedPointsInRange.length);
  }, [loggedPointsInRange]);

  const averageDelta = averageCalories - dailyTarget.calories;

  const proteinHitDays = useMemo(
    () =>
      loggedPointsInRange.filter(
        (p) => p.protein >= dailyTarget.protein * 0.85,
      ).length,
    [dailyTarget.protein, loggedPointsInRange],
  );

  const macroAverages: MacroAverageItem[] = useMemo(() => {
    const count = loggedPointsInRange.length || 1;
    const avgP =
      loggedPointsInRange.length > 0
        ? Math.round(
            loggedPointsInRange.reduce((s, p) => s + p.protein, 0) / count,
          )
        : 0;
    const avgC =
      loggedPointsInRange.length > 0
        ? Math.round(
            loggedPointsInRange.reduce((s, p) => s + p.carbs, 0) / count,
          )
        : 0;
    const avgF =
      loggedPointsInRange.length > 0
        ? Math.round(loggedPointsInRange.reduce((s, p) => s + p.fat, 0) / count)
        : 0;

    return [
      {
        key: "protein",
        label: "Đạm",
        averageGrams: avgP,
        targetGrams: dailyTarget.protein,
        percentage:
          dailyTarget.protein > 0
            ? Math.round((avgP / dailyTarget.protein) * 100)
            : 0,
      },
      {
        key: "carbs",
        label: "Tinh bột",
        averageGrams: avgC,
        targetGrams: dailyTarget.carbs,
        percentage:
          dailyTarget.carbs > 0
            ? Math.round((avgC / dailyTarget.carbs) * 100)
            : 0,
      },
      {
        key: "fat",
        label: "Chất béo",
        averageGrams: avgF,
        targetGrams: dailyTarget.fat,
        percentage:
          dailyTarget.fat > 0
            ? Math.round((avgF / dailyTarget.fat) * 100)
            : 0,
      },
    ];
  }, [dailyTarget, loggedPointsInRange]);

  // Biểu đồ cân nặng + đường trung bình trượt 7 ngày
  const weightPoints: WeightChartPoint[] = useMemo(() => {
    const sorted = [...activeWeightLogs].sort((a, b) =>
      a.dateIso.localeCompare(b.dateIso),
    );
    const rangeStartKey = todayKey
      ? addDaysToDateKey(todayKey, -(RANGE_DAYS[range] - 1))
      : "";
    const filtered = sorted.filter((entry) => entry.dateIso >= rangeStartKey);
    const source = filtered.length > 0 ? filtered : sorted;

    return source.map((entry, idx) => {
      const windowStart = Math.max(0, idx - 6);
      const windowSlice = source.slice(windowStart, idx + 1);
      const movingAvg =
        windowSlice.reduce((sum, item) => sum + item.weightKg, 0) /
        windowSlice.length;

      const d = parseLocalDateKey(entry.dateIso);
      const label =
        range === "7d"
          ? SHORT_WEEKDAYS[d.getDay()]
          : `${d.getDate()}/${d.getMonth() + 1}`;

      return {
        dateKey: entry.dateIso,
        label,
        fullDateLabel: formatVietnameseFullDate(d),
        weightKg: Math.round(entry.weightKg * 10) / 10,
        movingAvg7d: Math.round(movingAvg * 10) / 10,
        isLatest: idx === source.length - 1,
      };
    });
  }, [activeWeightLogs, range, todayKey]);

  const latestWeight =
    weightPoints[weightPoints.length - 1]?.weightKg ?? activeProfile.weightKg;
  const weightDelta =
    weightPoints.length >= 2
      ? Math.round(
          (weightPoints[weightPoints.length - 1].weightKg -
            weightPoints[0].weightKg) *
            10,
        ) / 10
      : 0;

  // Nhận xét tự động từ dữ liệu thật
  const insights: SmartInsightItem[] = useMemo(() => {
    const items: SmartInsightItem[] = [];
    let totalRangeKcal = 0;
    let totalHiddenKcal = 0;
    for (const p of loggedPointsInRange) {
      const bucket = dailyTotalsMap.get(p.dateKey);
      if (bucket) {
        totalRangeKcal += bucket.totalCalories;
        totalHiddenKcal += bucket.hiddenCalories;
      }
    }

    if (totalRangeKcal > 0 && totalHiddenKcal > 0) {
      const pct = Math.round((totalHiddenKcal / totalRangeKcal) * 100);
      items.push({
        id: "hidden-cal",
        text: "Calo ẩn từ dầu/nước sốt khi ăn ngoài chiếm",
        highlight: `~${pct}%`,
        suffix: "tổng năng lượng ghi nhận.",
      });
    }

    const proteinAvg = macroAverages.find((m) => m.key === "protein");
    if (proteinAvg && proteinAvg.averageGrams < proteinAvg.targetGrams) {
      const gap = proteinAvg.targetGrams - proteinAvg.averageGrams;
      items.push({
        id: "protein-gap",
        text: "Lượng Đạm trung bình đang thiếu khoảng",
        highlight: `${gap}g/ngày`,
        suffix: "so với mục tiêu — ưu tiên thêm trứng, ức gà hoặc cá.",
      });
    } else if (proteinAvg) {
      items.push({
        id: "protein-good",
        text: "Bạn đang duy trì mức Đạm rất ổn định",
        highlight: `${proteinAvg.averageGrams}g/ngày`,
        suffix: "— giúp giữ cơ hiệu quả.",
      });
    }

    if (items.length === 0) {
      items.push({
        id: "general",
        text: "Tiếp tục chụp bữa ăn đều đặn để AI phân tích sâu hơn theo từng ngày tập.",
      });
    }

    return items;
  }, [dailyTotalsMap, loggedPointsInRange, macroAverages]);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleLogWeight = (weightKg: number) => {
    const safeWeight = Math.round(weightKg * 10) / 10;
    const dateIso = toLocalDateKey(new Date());
    logWeightMutation.mutate({ dateIso, weightKg: safeWeight });
    setIsLogWeightOpen(false);
    showToast(`Đã ghi nhận cân nặng ${safeWeight.toFixed(1)} kg hôm nay`);
  };

  const isInitialLoading =
    !isHydrated ||
    (!isEmptyMode &&
      !ENABLE_MOCK_DATA &&
      trendsQuery.isLoading &&
      !trendsQuery.data);
  const isRefetching =
    !isEmptyMode &&
    trendsQuery.isFetching &&
    (Boolean(trendsQuery.data) || trendsQuery.isPlaceholderData);

  return {
    isHydrated,
    isInitialLoading,
    isRefetching,
    isLoggingWeight: logWeightMutation.isPending,
    range,
    setRange,
    isUnlocked,
    totalLoggedDays,
    dailyCalorieTarget: dailyTarget.calories,
    caloriePoints,
    averageCalories,
    averageDelta,
    loggedDaysInRange: loggedPointsInRange.length,
    proteinHitDays,
    macroAverages,
    weightPoints,
    latestWeight,
    weightDelta,
    insights,
    isLogWeightOpen,
    openLogWeight: () => setIsLogWeightOpen(true),
    closeLogWeight: () => setIsLogWeightOpen(false),
    handleLogWeight,
    toastMessage,
  };
}
