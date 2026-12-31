"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ENABLE_MOCK_DATA } from "@/constant/env";
import { QUERY_KEYS } from "@/constant/query-keys";
import { APP_ROUTES } from "@/constant/routes";
import { toLocalDateKey } from "@/domain/date";
import { calculateNutritionFromItems } from "@/domain/nutrition";
import {
  calculateNutritionPlan,
  type GoalType,
} from "@/domain/tdee-calculator";
import { useIsHydrated, useIsStandalonePwa } from "@/hooks";
import {
  DEFAULT_USER_PREFERENCES,
  INITIAL_PROFILE,
  useAppStore,
  type MealReminderPreferences,
  type UserPreferences,
  type UserProfile,
  type ViewMode,
} from "@/stores";
import { profileService } from "../services/profile.service";
import type {
  ExportFormat,
  MacroSplitRatio,
  ProfileEditFormInput,
} from "../types";

const GOAL_LABELS: Record<GoalType, string> = {
  lose: "Giảm mỡ & Siết dáng",
  maintain: "Giữ dáng & Cân bằng",
  gain: "Tăng cơ & Tăng cân",
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "NL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replaceAll('"', '""')}"`;
  }
  return raw;
}

function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ProfileToastState {
  message: string;
  variant: "success" | "error";
}

export function useProfile() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isHydrated = useIsHydrated();
  const { isStandalone } = useIsStandalonePwa();

  const rawProfile = useAppStore((state) => state.profile);
  const rawPreferences = useAppStore((state) => state.preferences);
  const updatePreferences = useAppStore((state) => state.updatePreferences);
  const meals = useAppStore((state) => state.meals);
  const presets = useAppStore((state) => state.presets);
  const weightLogs = useAppStore((state) => state.weightLogs);
  const viewMode = useAppStore((state) => state.viewMode);
  const setViewMode = useAppStore((state) => state.setViewMode);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const addWeightLog = useAppStore((state) => state.addWeightLog);
  const ensureSeeded = useAppStore((state) => state.ensureSeeded);
  const resetApp = useAppStore((state) => state.resetApp);

  const profileQuery = useQuery({
    queryKey: QUERY_KEYS.profile.detail(),
    queryFn: () => profileService.fetchProfile(),
    enabled: Boolean(isHydrated),
    retry: false,
    staleTime: 60_000,
  });

  const profile = isHydrated
    ? (profileQuery.data ?? (ENABLE_MOCK_DATA ? rawProfile : INITIAL_PROFILE))
    : INITIAL_PROFILE;

  const updateProfileMutation = useMutation({
    mutationFn: (patch: Partial<UserProfile>) =>
      profileService.updateProfile(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({
        queryKey: QUERY_KEYS.profile.detail(),
      });
      const previousQueryProfile = queryClient.getQueryData<UserProfile>(
        QUERY_KEYS.profile.detail(),
      );
      const previousStoreProfile = useAppStore.getState().profile;
      const previousProfile =
        previousQueryProfile ??
        (ENABLE_MOCK_DATA ? previousStoreProfile : INITIAL_PROFILE);

      const optimisticNext: UserProfile = {
        ...previousProfile,
        ...patch,
      };
      queryClient.setQueryData(QUERY_KEYS.profile.detail(), optimisticNext);
      updateProfile(patch);

      return { previousProfile, previousQueryProfile, previousStoreProfile };
    },
    onSuccess: (serverProfile) => {
      queryClient.setQueryData(QUERY_KEYS.profile.detail(), serverProfile);
      updateProfile(serverProfile);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: (_error, _patch, context) => {
      if (ENABLE_MOCK_DATA) return;
      if (context?.previousQueryProfile) {
        queryClient.setQueryData(
          QUERY_KEYS.profile.detail(),
          context.previousQueryProfile,
        );
      } else {
        queryClient.removeQueries({
          queryKey: QUERY_KEYS.profile.detail(),
          exact: true,
        });
      }
      if (context?.previousStoreProfile) {
        updateProfile(context.previousStoreProfile);
      }
      showToast("Không lưu được thay đổi. Vui lòng thử lại.", "error");
    },
  });

  const logWeightMutation = useMutation({
    mutationFn: (entry: { dateIso: string; weightKg: number }) =>
      profileService.logWeight(entry),
    onMutate: (entry) => {
      addWeightLog({
        id: `wl-${entry.dateIso}`,
        dateIso: entry.dateIso,
        weightKg: entry.weightKg,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.weight.all() });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.trends.all() });
    },
    onError: () => {},
  });

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPwaGuideOpen, setIsPwaGuideOpen] = useState(false);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [isLocaleOpen, setIsLocaleOpen] = useState(false);
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [pendingSwitchKey, setPendingSwitchKey] = useState<
    "workout" | "hiddenCal" | null
  >(null);
  const [toast, setToast] = useState<ProfileToastState | null>(null);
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

  const displayName = profile.displayName?.trim() || "Hoàng Long";
  const initials = useMemo(() => getInitials(displayName), [displayName]);
  const goalLabel = GOAL_LABELS[profile.goal];

  const macroRatio: MacroSplitRatio = useMemo(() => {
    const pCal = profile.dailyTarget.protein * 4;
    const cCal = profile.dailyTarget.carbs * 4;
    const fCal = profile.dailyTarget.fat * 9;
    const total = pCal + cCal + fCal || 1;
    const proteinPct = Math.round((pCal / total) * 100);
    const carbsPct = Math.round((cCal / total) * 100);
    const fatPct = Math.max(0, 100 - proteinPct - carbsPct);
    return { proteinPct, carbsPct, fatPct };
  }, [profile.dailyTarget]);

  const aiScansUsed = profile.aiCreditsUsed ?? 0;
  const aiScansLimit = profile.aiCreditsLimit ?? 100;

  const showToast = (
    message: string,
    variant: ProfileToastState["variant"] = "success",
  ) => {
    setToast({ message, variant });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const handleToggleWorkoutDayBoost = () => {
    if (pendingSwitchKey === "workout") return;
    const next = !profile.workoutDayBoost;
    setPendingSwitchKey("workout");
    updateProfileMutation.mutate(
      { workoutDayBoost: next },
      {
        onSuccess: () => {
          showToast(
            next
              ? "Đã bật mục tiêu Ngày tập (+200 kcal)"
              : "Đã chuyển về mục tiêu chuẩn",
          );
        },
        onSettled: () => {
          setPendingSwitchKey((prev) => (prev === "workout" ? null : prev));
        },
      },
    );
    if (ENABLE_MOCK_DATA) {
      showToast(
        next
          ? "Đã bật mục tiêu Ngày tập (+200 kcal)"
          : "Đã chuyển về mục tiêu chuẩn",
      );
    }
  };

  const handleToggleAutoHiddenCalorie = () => {
    if (pendingSwitchKey === "hiddenCal") return;
    const next = !profile.autoHiddenCalorie;
    setPendingSwitchKey("hiddenCal");
    updateProfileMutation.mutate(
      { autoHiddenCalorie: next },
      {
        onSuccess: () => {
          showToast(
            next
              ? "Đã bật tự nhắc Calo ẩn khi ăn ngoài"
              : "Đã tắt tự nhắc Calo ẩn",
          );
        },
        onSettled: () => {
          setPendingSwitchKey((prev) => (prev === "hiddenCal" ? null : prev));
        },
      },
    );
    if (ENABLE_MOCK_DATA) {
      showToast(
        next
          ? "Đã bật tự nhắc Calo ẩn khi ăn ngoài"
          : "Đã tắt tự nhắc Calo ẩn",
      );
    }
  };

  const handleSaveGoals = (input: ProfileEditFormInput) => {
    const safeWeight = Math.round(input.weightKg * 10) / 10;
    const safeHeight = Math.round(input.heightCm);
    const safeAge = Math.round(input.age);

    const plan = calculateNutritionPlan({
      gender: input.gender,
      age: safeAge,
      heightCm: safeHeight,
      weightKg: safeWeight,
      activityLevel: input.activityLevel,
      goal: input.goal,
    });

    updateProfileMutation.mutate(
      {
        displayName: input.displayName.trim() || "Hoàng Long",
        gender: input.gender,
        age: safeAge,
        heightCm: safeHeight,
        weightKg: safeWeight,
        goal: input.goal,
        activityLevel: input.activityLevel,
        bmr: plan.bmr,
        tdee: plan.tdee,
        dailyTarget: plan.macros,
      },
      {
        onSuccess: () => {
          showToast(
            `Đã cập nhật mục tiêu ${plan.targetCalories.toLocaleString("en-US")} kcal/ngày`,
          );
        },
      },
    );

    const todayIso = toLocalDateKey(new Date());
    logWeightMutation.mutate({
      dateIso: todayIso,
      weightKg: safeWeight,
    });

    setIsEditOpen(false);
    if (ENABLE_MOCK_DATA) {
      showToast(
        `Đã cập nhật mục tiêu ${plan.targetCalories.toLocaleString("en-US")} kcal/ngày`,
      );
    }
  };

  const handleExport = (format: ExportFormat) => {
    const dateStamp = toLocalDateKey(new Date());
    const activeMeals = viewMode === "empty" ? [] : meals;
    const activePresets = viewMode === "empty" ? [] : presets;
    const activeWeights = viewMode === "empty" ? [] : weightLogs;

    if (format === "json") {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: "NutriLens AI",
        profile,
        meals: activeMeals.map((meal) => ({
          ...meal,
          computedTotals: calculateNutritionFromItems(
            meal.items,
            meal.portionMultiplier,
          ),
        })),
        presets: activePresets.map((preset) => ({
          ...preset,
          computedTotals: calculateNutritionFromItems(preset.items),
        })),
        weightLogs: activeWeights,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      triggerFileDownload(blob, `nutrilens-data-${dateStamp}.json`);
      showToast("Đã tải xuống tệp JSON");
      return;
    }

    const header = [
      "Ngày giờ",
      "Bữa ăn",
      "Tên món",
      "Calo (kcal)",
      "Đạm (g)",
      "Tinh bột (g)",
      "Chất béo (g)",
      "Ghi chú ngữ cảnh",
    ];
    const rows = activeMeals.map((meal) => {
      const totals = calculateNutritionFromItems(
        meal.items,
        meal.portionMultiplier,
      );
      return [
        meal.loggedAt,
        meal.mealSlot,
        meal.title,
        totals.calories,
        totals.protein,
        totals.carbs,
        totals.fat,
        meal.contextTags.join(" | "),
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    // Thêm UTF-8 BOM để Microsoft Excel hiển thị đúng dấu tiếng Việt
    const csvContent = `\uFEFF${[header.map(escapeCsvCell).join(","), ...rows].join("\r\n")}`;
    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8",
    });
    triggerFileDownload(blob, `nutrilens-nhat-ky-${dateStamp}.csv`);
    showToast("Đã tải xuống tệp CSV");
  };

  const handleSetViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    showToast(
      mode === "empty"
        ? "Đã bật chế độ Trạng thái trống"
        : "Đã bật chế độ Dữ liệu mẫu",
    );
  };

  const preferences = isHydrated ? rawPreferences : DEFAULT_USER_PREFERENCES;

  const reminderSummary = useMemo(() => {
    const r = preferences.reminders;
    if (!r.enabled) return "Đã tắt";
    const times: string[] = [];
    if (r.breakfastEnabled) times.push(r.breakfastTime);
    if (r.lunchEnabled) times.push(r.lunchTime);
    if (r.dinnerEnabled) times.push(r.dinnerTime);
    return times.length > 0 ? times.join(", ") : "Chưa bật khung giờ";
  }, [preferences.reminders]);

  const localeSummary = `${
    preferences.language === "vi" ? "Tiếng Việt" : "English"
  } • ${preferences.weightUnit} / ${preferences.energyUnit}`;

  const handleSaveReminders = (next: MealReminderPreferences) => {
    updatePreferences({ reminders: next });
    setIsReminderOpen(false);
    showToast(
      next.enabled ? "Đã lưu lịch nhắc ghi bữa ăn" : "Đã tắt nhắc ghi bữa ăn",
    );
  };

  const handleSaveLocale = (
    patch: Pick<UserPreferences, "language" | "energyUnit" | "weightUnit">,
  ) => {
    updatePreferences(patch);
    setIsLocaleOpen(false);
    showToast("Đã cập nhật ngôn ngữ & đơn vị");
  };

  const handleLogout = () => {
    setIsLogoutDialogOpen(false);
    resetApp();
    router.push(APP_ROUTES.LOGIN);
  };

  const isInitialLoading =
    !isHydrated || (!ENABLE_MOCK_DATA && profileQuery.isLoading);
  const isRefetching = profileQuery.isFetching && !profileQuery.isLoading;

  return {
    isHydrated,
    isInitialLoading,
    isRefetching,
    isSavingGoals: updateProfileMutation.isPending,
    isTogglingWorkout: pendingSwitchKey === "workout",
    isTogglingHiddenCal: pendingSwitchKey === "hiddenCal",
    isStandalonePwa: isStandalone,
    profile,
    preferences,
    reminderSummary,
    localeSummary,
    displayName,
    initials,
    goalLabel,
    macroRatio,
    aiScansUsed,
    aiScansLimit,
    viewMode: isHydrated ? viewMode : "mock",
    isEditOpen,
    openEdit: () => setIsEditOpen(true),
    closeEdit: () => setIsEditOpen(false),
    isPwaGuideOpen,
    openPwaGuide: () => setIsPwaGuideOpen(true),
    closePwaGuide: () => setIsPwaGuideOpen(false),
    isReminderOpen,
    openReminder: () => setIsReminderOpen(true),
    closeReminder: () => setIsReminderOpen(false),
    isLocaleOpen,
    openLocale: () => setIsLocaleOpen(true),
    closeLocale: () => setIsLocaleOpen(false),
    isPaywallOpen,
    openPaywall: () => setIsPaywallOpen(true),
    closePaywall: () => setIsPaywallOpen(false),
    isLogoutDialogOpen,
    openLogoutDialog: () => setIsLogoutDialogOpen(true),
    closeLogoutDialog: () => setIsLogoutDialogOpen(false),
    handleSaveGoals,
    handleSaveReminders,
    handleSaveLocale,
    handleToggleWorkoutDayBoost,
    handleToggleAutoHiddenCalorie,
    handleExport,
    handleSetViewMode,
    handleLogout,
    toast,
    showToast,
  };
}
