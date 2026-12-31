"use client";

import { AppToast } from "@/components/layout/ToastViewport";
import { RefetchProgressBar, TrendsSkeleton } from "@/components/loading";
import { SegmentedControl } from "@/components/nutrition";
import { CalorieBarChart } from "./components/charts/CalorieBarChart";
import { GhostTrendsCard } from "./components/charts/GhostTrendsCard";
import { MacroConsistencyCard } from "./components/charts/MacroConsistencyCard";
import { WeightTrendCard } from "./components/charts/WeightTrendCard";
import { LogWeightSheet } from "./components/insights/LogWeightSheet";
import { SmartInsightsCard } from "./components/insights/SmartInsightsCard";
import { useTrends } from "./hooks/useTrends";

export function Trends() {
  const {
    isHydrated,
    isInitialLoading,
    isRefetching,
    isLoggingWeight,
    range,
    setRange,
    isUnlocked,
    totalLoggedDays,
    dailyCalorieTarget,
    caloriePoints,
    averageCalories,
    averageDelta,
    loggedDaysInRange,
    proteinHitDays,
    macroAverages,
    weightPoints,
    latestWeight,
    weightDelta,
    insights,
    isLogWeightOpen,
    openLogWeight,
    closeLogWeight,
    handleLogWeight,
    toastMessage,
  } = useTrends();

  if (isInitialLoading) {
    return <TrendsSkeleton />;
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pb-3 pt-safe backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 pt-1">
          <h1 className="shrink-0 whitespace-nowrap text-[26px] leading-[32px] font-bold tracking-[-0.4px] text-[#0F172A]">
            Xu hướng
          </h1>

          <SegmentedControl
            ariaLabel="Khoảng thời gian"
            variant="emerald"
            size="sm"
            value={range}
            onChange={setRange}
            options={[
              { value: "7d", label: "7 ngày" },
              { value: "30d", label: "30 ngày" },
              { value: "90d", label: "90 ngày" },
            ]}
          />
        </div>
      </header>
      <RefetchProgressBar active={isRefetching} />

      <div className="flex flex-1 flex-col gap-5 px-4 pt-4">
        {isHydrated && isUnlocked ? (
          <>
            <CalorieBarChart
              points={caloriePoints}
              averageCalories={averageCalories}
              averageDelta={averageDelta}
              dailyTarget={dailyCalorieTarget}
              range={range}
            />

            <MacroConsistencyCard
              macroAverages={macroAverages}
              proteinHitDays={proteinHitDays}
              loggedDaysInRange={loggedDaysInRange}
            />
          </>
        ) : (
          <GhostTrendsCard
            loggedDays={totalLoggedDays}
            dailyTarget={dailyCalorieTarget}
          />
        )}

        <WeightTrendCard
          points={weightPoints}
          latestWeight={latestWeight}
          weightDelta={weightDelta}
          range={range}
          onOpenLogWeight={openLogWeight}
        />

        {isHydrated && isUnlocked ? (
          <SmartInsightsCard insights={insights} />
        ) : null}
      </div>

      {toastMessage ? (
        <AppToast variant="success" message={toastMessage} />
      ) : null}

      <LogWeightSheet
        isOpen={isLogWeightOpen}
        currentWeight={latestWeight}
        isSaving={isLoggingWeight}
        onClose={closeLogWeight}
        onSave={handleLogWeight}
      />
    </div>
  );
}
