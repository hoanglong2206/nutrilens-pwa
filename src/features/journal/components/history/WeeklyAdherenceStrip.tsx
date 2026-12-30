"use client";

import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { JournalWeekDay } from "../../types";

interface WeeklyAdherenceStripProps {
  weekDays: readonly JournalWeekDay[];
  selectedDateKey: string;
  selectedDateLabel: string;
  selectedDateCalories: number;
  dailyCalorieTarget: number;
  onSelectDate: (dateKey: string) => void;
  onShiftWeek: (delta: -1 | 1) => void;
}

export function WeeklyAdherenceStrip({
  weekDays,
  selectedDateKey,
  selectedDateLabel,
  selectedDateCalories,
  dailyCalorieTarget,
  onSelectDate,
  onShiftWeek,
}: WeeklyAdherenceStripProps) {
  const isSelectedOnGoal =
    selectedDateCalories > 0 &&
    selectedDateCalories <= dailyCalorieTarget * 1.05;
  const isSelectedOver = selectedDateCalories > dailyCalorieTarget * 1.05;

  return (
    <section aria-label="Theo dõi tuần">
      <article className="flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            aria-label="Tuần trước"
            onClick={() => onShiftWeek(-1)}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>

          <div className="grid flex-1 grid-cols-7 gap-1 text-center">
            {weekDays.map((day) => {
              const isSelected = day.dateKey === selectedDateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectDate(day.dateKey)}
                  className={cn(
                    "flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-full py-1.5 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none",
                    isSelected
                      ? "bg-[#ECFDF5] text-[#006C49] ring-1 ring-[#10B981]/60"
                      : day.isFuture
                        ? "text-[#64748B]/60 hover:bg-[#F1F5F9]/60"
                        : "text-[#64748B] hover:bg-[#F1F5F9]",
                  )}
                >
                  <span
                    className={cn(
                      "text-[11px] leading-[14px]",
                      isSelected || day.isToday
                        ? "font-semibold text-[#0F172A]"
                        : "font-medium",
                    )}
                  >
                    {day.weekdayShort}
                  </span>

                  <span
                    className={cn(
                      "text-[13px] leading-4 tabular-nums",
                      isSelected
                        ? "font-bold text-[#006C49]"
                        : day.isToday
                          ? "border-b-2 border-[#10B981] font-semibold text-[#0F172A]"
                          : day.isFuture
                            ? "font-medium text-[#64748B]/70"
                            : "font-semibold text-[#0F172A]",
                    )}
                  >
                    {day.dayNumber}
                  </span>

                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      day.status === "on-goal"
                        ? "bg-[#10B981]"
                        : day.status === "over-goal"
                          ? "bg-[#F43F5E]"
                          : day.isFuture
                            ? "bg-transparent"
                            : "bg-[#E2E8F0]",
                    )}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Tuần sau"
            onClick={() => onShiftWeek(1)}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECEF] pt-3">
          <span className="text-[12px] leading-4 text-[#64748B] tabular-nums">
            {selectedDateLabel} •{" "}
            {selectedDateCalories > 0 ? (
              <>
                <strong className="font-semibold text-[#0F172A]">
                  {selectedDateCalories.toLocaleString("en-US")}
                </strong>{" "}
                / {dailyCalorieTarget.toLocaleString("en-US")} kcal
              </>
            ) : (
              <span>Chưa có dữ liệu</span>
            )}
          </span>

          {isSelectedOnGoal ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49]">
              <CheckCircle2
                className="size-3 text-[#10B981]"
                strokeWidth={2.4}
                aria-hidden="true"
              />
              <span>Đạt mục tiêu</span>
            </span>
          ) : isSelectedOver ? (
            <span className="inline-flex shrink-0 items-center rounded-full bg-[#FFECEC] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#40000D]">
              Vượt mục tiêu
            </span>
          ) : null}
        </div>
      </article>
    </section>
  );
}
