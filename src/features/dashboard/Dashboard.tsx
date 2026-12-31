"use client";

import { DashboardSkeleton, RefetchProgressBar } from "@/components/loading";
import { DashboardEmptyState } from "./components/meals/DashboardEmptyState";
import { TodayMealList } from "./components/meals/TodayMealList";
import { DailyEnergyCard } from "./components/summary/DailyEnergyCard";
import { DashboardHeader } from "./components/summary/DashboardHeader";
import { QuickLogStrip } from "./components/summary/QuickLogStrip";
import { useDashboard } from "./hooks/useDashboard";

export function Dashboard() {
  const {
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
  } = useDashboard();

  if (isInitialLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="flex flex-1 flex-col">
      <DashboardHeader todayLabel={todayLabel} streakDays={streakDays} />
      <RefetchProgressBar active={isRefetching} />

      <div className="flex flex-1 flex-col gap-5 px-4 pt-4">
        <DailyEnergyCard
          consumed={consumed}
          target={dailyTarget}
          remainingCalories={remainingCalories}
          goalPercentage={goalPercentage}
        />

        <QuickLogStrip
          presets={quickPresets}
          pendingItemId={pendingQuickLogId}
          toast={toast}
          onQuickLog={handleQuickLog}
          onUndo={handleUndoQuickLog}
        />

        {todayMeals.length > 0 ? (
          <TodayMealList meals={todayMeals} onSelectMeal={openMealDetail} />
        ) : (
          <DashboardEmptyState />
        )}
      </div>
    </div>
  );
}
