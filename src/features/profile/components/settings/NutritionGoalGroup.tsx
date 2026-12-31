"use client";

import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MacroSplitRatio } from "../../types";

interface NutritionGoalGroupProps {
  targetCalories: number;
  macroRatio: MacroSplitRatio;
  workoutDayBoost: boolean;
  isToggling?: boolean;
  onEditGoals: () => void;
  onToggleWorkoutDayBoost: () => void;
}

export function NutritionGoalGroup({
  targetCalories,
  macroRatio,
  workoutDayBoost,
  isToggling = false,
  onEditGoals,
  onToggleWorkoutDayBoost,
}: NutritionGoalGroupProps) {
  return (
    <section aria-label="Mục tiêu dinh dưỡng" className="flex flex-col gap-1.5">
      <h2 className="px-1 text-[12px] leading-4 font-semibold text-[#64748B]">
        Mục tiêu dinh dưỡng
      </h2>

      <div className="divide-y divide-[#EAECEF] overflow-hidden rounded-[20px] border border-[#EAECEF] bg-white shadow-card">
        <button
          type="button"
          onClick={onEditGoals}
          className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[#F1F5F9]/60"
        >
          <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
            Calo & Tỷ lệ Macro
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
              {targetCalories.toLocaleString("en-US")} kcal •{" "}
              {macroRatio.proteinPct}/{macroRatio.carbsPct}/{macroRatio.fatPct}
            </span>
            <ChevronRight
              className="size-4 text-[#64748B]"
              aria-hidden="true"
            />
          </span>
        </button>

        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
              Mục tiêu Ngày tập / Ngày nghỉ
            </span>
            <span className="text-[12px] leading-4 text-[#64748B]">
              Ngày tập +200 kcal, tăng Đạm
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={workoutDayBoost}
            aria-busy={isToggling || undefined}
            aria-label="Mục tiêu Ngày tập / Ngày nghỉ"
            disabled={isToggling}
            onClick={onToggleWorkoutDayBoost}
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none disabled:cursor-wait disabled:opacity-75",
              workoutDayBoost ? "bg-[#10B981]" : "bg-[#E2E8F0]",
            )}
          >
            <span
              className={cn(
                "pointer-events-none inline-block size-6 rounded-full bg-white shadow-sm transition-transform duration-200",
                workoutDayBoost ? "translate-x-5" : "translate-x-0",
              )}
            />
          </button>
        </div>
      </div>
    </section>
  );
}
