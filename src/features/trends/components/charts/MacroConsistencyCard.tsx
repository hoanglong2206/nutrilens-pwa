"use client";

import { cn } from "@/lib/utils";
import type { MacroAverageItem } from "../../types";

interface MacroConsistencyCardProps {
  macroAverages: readonly MacroAverageItem[];
  proteinHitDays: number;
  loggedDaysInRange: number;
}

const MACRO_STYLES: Record<
  MacroAverageItem["key"],
  { dot: string; bar: string; track: string; pctText: string }
> = {
  protein: {
    dot: "bg-[#4F46E5]",
    bar: "bg-[#4F46E5]",
    track: "bg-[#F2EFFF]",
    pctText: "text-[#4F46E5]",
  },
  carbs: {
    dot: "bg-[#F59E0B]",
    bar: "bg-[#F59E0B]",
    track: "bg-[#FFEEDE]",
    pctText: "text-[#2A1700]",
  },
  fat: {
    dot: "bg-[#F43F5E]",
    bar: "bg-[#F43F5E]",
    track: "bg-[#FFECEC]",
    pctText: "text-[#40000D]",
  },
};

export function MacroConsistencyCard({
  macroAverages,
  proteinHitDays,
  loggedDaysInRange,
}: MacroConsistencyCardProps) {
  return (
    <section aria-label="Độ ổn định Macro">
      <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]">
            Độ ổn định Macro
          </h2>
          <span className="inline-flex shrink-0 items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49] tabular-nums">
            Đạt Đạm {proteinHitDays}/{loggedDaysInRange} ngày
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {macroAverages.map((item) => {
            const style = MACRO_STYLES[item.key];
            const clampedWidth = Math.min(Math.max(item.percentage, 0), 100);
            return (
              <div key={item.key} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn("size-2.5 shrink-0 rounded-full", style.dot)}
                      aria-hidden="true"
                    />
                    <span className="text-[13px] leading-[18px] font-semibold text-[#0F172A]">
                      {item.label}
                    </span>
                  </div>
                  <p className="text-[12px] leading-4 text-[#64748B] tabular-nums">
                    TB{" "}
                    <strong className="font-semibold text-[#0F172A]">
                      {item.averageGrams}g
                    </strong>{" "}
                    / {item.targetGrams}g{" "}
                    <span className={cn("font-semibold", style.pctText)}>
                      ({item.percentage}%)
                    </span>
                  </p>
                </div>

                <div
                  className={cn(
                    "h-2 w-full overflow-hidden rounded-full",
                    style.track,
                  )}
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                      style.bar,
                    )}
                    style={{ width: `${clampedWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
