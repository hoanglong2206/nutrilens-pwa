"use client";

import { CalendarDays, Plus, RotateCcw } from "lucide-react";
import { SegmentedControl } from "@/components/nutrition";
import { HistoryFilterBar } from "./components/history/HistoryFilterBar";
import { HistoryMealList } from "./components/history/HistoryMealList";
import { JournalEmptyState } from "./components/history/JournalEmptyState";
import { WeeklyAdherenceStrip } from "./components/history/WeeklyAdherenceStrip";
import { CreatePresetSheet } from "./components/presets/CreatePresetSheet";
import { PresetEmptyState } from "./components/presets/PresetEmptyState";
import { PresetFilterBar } from "./components/presets/PresetFilterBar";
import { PresetList } from "./components/presets/PresetList";
import { useJournal } from "./hooks/useJournal";

export function Journal() {
  const {
    tab,
    setTab,
    monthYearLabel,
    weekDays,
    selectedDateKey,
    setSelectedDateKey,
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
    isCreatePresetOpen,
    openCreatePreset,
    closeCreatePreset,
    handleCreatePreset,
    handleRepeatMeal,
    handleQuickLogPreset,
    toast,
    handleUndoLog,
    openMealDetail,
  } = useJournal();

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pb-3 pt-safe backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 pt-1">
          <h1 className="text-[26px] leading-[32px] font-bold tracking-[-0.4px] text-[#0F172A]">
            Nhật ký
          </h1>

          {tab === "history" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white px-3 py-1.5 text-[12px] leading-4 font-semibold text-[#0F172A] shadow-card tabular-nums">
              <CalendarDays
                className="size-3.5 text-[#64748B]"
                aria-hidden="true"
              />
              <span>{monthYearLabel}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={openCreatePreset}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-[12px] leading-4 font-semibold text-[#006C49] transition-colors hover:bg-[#10B981] hover:text-white active:scale-95"
            >
              <Plus className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
              <span>Tạo món quen</span>
            </button>
          )}
        </div>
      </header>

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
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] left-1/2 z-40 flex w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2 items-center justify-between gap-2 rounded-[14px] border border-[#A7F3D0] bg-[#ECFDF5]/95 px-3.5 py-2.5 text-[12px] leading-4 text-[#006C49] shadow-lg backdrop-blur-md"
          >
            <span className="min-w-0 truncate font-medium tabular-nums">
              Đã ghi vào Hôm nay: <strong>{toast.title}</strong> (+
              {toast.calories} kcal)
            </span>
            <button
              type="button"
              onClick={handleUndoLog}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12px] leading-[14px] font-semibold text-[#006C49] shadow-xs transition-colors hover:bg-[#10B981] hover:text-white active:scale-95"
            >
              <RotateCcw
                className="size-3"
                strokeWidth={2.3}
                aria-hidden="true"
              />
              <span>Hoàn tác</span>
            </button>
          </div>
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
              onQuickLog={handleQuickLogPreset}
            />
          </>
        ) : (
          <PresetEmptyState onCreatePreset={openCreatePreset} />
        )}
      </div>

      <CreatePresetSheet
        isOpen={isCreatePresetOpen}
        onClose={closeCreatePreset}
        onSubmit={handleCreatePreset}
      />
    </div>
  );
}
