"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useMemo, useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import { parseLocalDateKey, toLocalDateKey } from "@/domain/date";
import { cn } from "@/lib/utils";
import type { DayAdherenceStatus } from "../../types";

interface MonthPickerSheetProps {
  isOpen: boolean;
  selectedDateKey: string;
  dayStatusMap: ReadonlyMap<string, DayAdherenceStatus>;
  onClose: () => void;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

export function MonthPickerSheet({
  isOpen,
  selectedDateKey,
  dayStatusMap,
  onClose,
  onSelectDate,
}: MonthPickerSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="month-picker-title"
    >
      <MonthPickerSheetInner
        selectedDateKey={selectedDateKey}
        dayStatusMap={dayStatusMap}
        onClose={onClose}
        onSelectDate={onSelectDate}
      />
    </AnimatedBottomSheet>
  );
}

function MonthPickerSheetInner({
  selectedDateKey,
  dayStatusMap,
  onClose,
  onSelectDate,
}: Omit<MonthPickerSheetProps, "isOpen">) {
  const initialDate = selectedDateKey
    ? parseLocalDateKey(selectedDateKey)
    : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0..11

  const todayKey = toLocalDateKey(new Date());

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-based index (0 = Mon, 6 = Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;

    const list: Array<{
      dateKey: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonth, -i);
      list.push({
        dateKey: toLocalDateKey(d),
        day: d.getDate(),
        inCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(viewYear, viewMonth, day);
      list.push({
        dateKey: toLocalDateKey(d),
        day,
        inCurrentMonth: true,
      });
    }

    const remainder = list.length % 7;
    if (remainder !== 0) {
      for (let i = 1; i <= 7 - remainder; i += 1) {
        const d = new Date(viewYear, viewMonth + 1, i);
        list.push({
          dateKey: toLocalDateKey(d),
          day: d.getDate(),
          inCurrentMonth: false,
        });
      }
    }

    return list;
  }, [viewMonth, viewYear]);

  const shiftMonth = (delta: -1 | 1) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <>
        <div className="flex items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Tháng trước"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <h2
              id="month-picker-title"
              className="min-w-[126px] text-center text-[16px] leading-5 font-bold text-[#0F172A] tabular-nums"
            >
              Tháng {viewMonth + 1}, {viewYear}
            </h2>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Tháng sau"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 pb-2 text-center">
          {WEEKDAY_HEADERS.map((wd) => (
            <span
              key={wd}
              className="text-[11px] leading-[14px] font-semibold text-[#64748B]"
            >
              {wd}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isSelected = cell.dateKey === selectedDateKey;
            const isToday = cell.dateKey === todayKey;
            const status = dayStatusMap.get(cell.dateKey) ?? "empty";

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => {
                  onSelectDate(cell.dateKey);
                  onClose();
                }}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[12px] text-[13px] tabular-nums transition-colors active:scale-95",
                  !cell.inCurrentMonth && "text-[#94A3B8]",
                  cell.inCurrentMonth && !isSelected && "text-[#0F172A] hover:bg-[#F1F5F9]",
                  isSelected && "bg-[#10B981] font-bold text-white",
                  !isSelected && isToday && "border border-[#10B981] font-semibold text-[#006C49]",
                )}
              >
                <span>{cell.day}</span>
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    status === "on-goal" && (isSelected ? "bg-white" : "bg-[#10B981]"),
                    status === "over-goal" && (isSelected ? "bg-[#FFECEC]" : "bg-[#F43F5E]"),
                    status === "empty" && "bg-transparent",
                  )}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#EAECEF] pt-3">
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-[#10B981]" />
              Đạt mục tiêu
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2 rounded-full bg-[#F43F5E]" />
              Vượt mức
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectDate(todayKey);
              onClose();
            }}
            className="inline-flex min-h-[36px] shrink-0 items-center rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-[12px] font-semibold text-[#006C49] hover:bg-[#D1FAE5]"
          >
            Về hôm nay
          </button>
        </div>
    </>
  );
}
