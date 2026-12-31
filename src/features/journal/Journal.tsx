"use client";

import { CalendarDays } from "lucide-react";
import { AppToast } from "@/components/layout/ToastViewport";
import { JournalSkeleton, RefetchProgressBar } from "@/components/loading";
import { SegmentedControl } from "@/components/nutrition";
import { HistoryFilterBar } from "./components/history/HistoryFilterBar";
import { HistoryMealList } from "./components/history/HistoryMealList";
import { JournalEmptyState } from "./components/history/JournalEmptyState";
import { MonthPickerSheet } from "./components/history/MonthPickerSheet";
import { WeeklyAdherenceStrip } from "./components/history/WeeklyAdherenceStrip";
import { PresetEmptyState } from "./components/presets/PresetEmptyState";
import { PresetFilterBar } from "./components/presets/PresetFilterBar";
import { PresetList } from "./components/presets/PresetList";
import { useJournal } from "./hooks/useJournal";
import type { JournalTabMode } from "./types";

interface JournalProps {
  initialTab?: JournalTabMode;
}

export function Journal({ initialTab = "history" }: JournalProps) {
  const {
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
    selectedDateKey,
    setSelectedDateKey,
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
    totalPresetsCount,
    isMonthPickerOpen,
    openMonthPicker,
    closeMonthPicker,
    handleRepeatMeal,
    handleQuickLogPreset,
    handleRemovePreset,
    toast,
    handleUndoLog,
    openMealDetail,
    handleStartScan,
  } = useJournal(initialTab);

  if (isInitialLoading) {
    return <JournalSkeleton />;
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pb-3 pt-safe backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 pt-1">
          <h1 className="text-[26px] leading-[32px] font-bold tracking-[-0.4px] text-[#0F172A]">
            Nhật ký
          </h1>

          {tab === "history" ? (
            <button
              type="button"
              onClick={openMonthPicker}
              aria-label={`Chọn tháng lịch, hiện tại ${monthYearLabel}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white px-3 py-1.5 text-[12px] leading-4 font-semibold text-[#0F172A] shadow-card tabular-nums transition-colors hover:border-[#10B981]/50 hover:bg-[#ECFDF5] active:scale-95"
            >
              <CalendarDays
                className="size-3.5 text-[#006C49]"
                aria-hidden="true"
              />
              <span>{monthYearLabel}</span>
            </button>
          ) : null}
        </div>
      </header>
      <RefetchProgressBar active={isRefetching} />

      <div className="flex flex-1 flex-col gap-4 px-4 pt-4">
        <SegmentedControl
          ariaLabel="Chế độ xem nhật ký"
          value={tab}
          onChange={setTab}
          options={[
            { value: "history", label: "Lịch sử" },
            { value: "presets", label: "Món quen" },
          ]}
        />

        {toast ? (
          toast.kind === "logged" ? (
            <AppToast
              variant="undo"
              message={
                <>
                  Đã ghi <strong>{toast.title}</strong> (+{toast.calories} kcal)
                </>
              }
              onAction={handleUndoLog}
            />
          ) : (
            <AppToast variant="success" message={toast.message ?? ""} />
          )
        ) : null}

        {tab === "history" ? (
          <>
            <WeeklyAdherenceStrip
              weekDays={weekDays}
              selectedDateKey={selectedDateKey}
              selectedDateLabel={selectedDateLabel}
              selectedDateCalories={selectedDateCalories}
              dailyCalorieTarget={dailyCalorieTarget}
              onSelectDate={setSelectedDateKey}
              onShiftWeek={shiftWeek}
            />

            {totalMealsOnSelectedDate > 0 ? (
              <>
                <HistoryFilterBar
                  search={historySearch}
                  activeFilter={historyFilter}
                  onSearchChange={setHistorySearch}
                  onFilterChange={setHistoryFilter}
                />

                <HistoryMealList
                  meals={dayHistoryMeals}
                  pendingRepeatId={pendingRepeatId}
                  onSelectMeal={openMealDetail}
                  onRepeatMeal={handleRepeatMeal}
                />
              </>
            ) : (
              <JournalEmptyState
                onSwitchToPresets={() => setTab("presets")}
              />
            )}
          </>
        ) : totalPresetsCount > 0 ? (
          <>
            <PresetFilterBar
              search={presetSearch}
              activeFilter={presetFilter}
              onSearchChange={setPresetSearch}
              onFilterChange={setPresetFilter}
            />
            <PresetList
              presets={filteredPresets}
              pendingLogId={pendingQuickLogId}
              pendingRemoveId={pendingRemovePresetId}
              onQuickLog={handleQuickLogPreset}
              onRemovePreset={handleRemovePreset}
            />
          </>
        ) : (
          <PresetEmptyState onStartScan={handleStartScan} />
        )}
      </div>

      <MonthPickerSheet
        isOpen={isMonthPickerOpen}
        selectedDateKey={selectedDateKey}
        dayStatusMap={dayStatusMap}
        onClose={closeMonthPicker}
        onSelectDate={handleSelectDateFromCalendar}
      />
    </div>
  );
}
