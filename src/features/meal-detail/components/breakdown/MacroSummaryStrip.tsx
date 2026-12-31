"use client";

import { PortionMultiplier } from "@/components/nutrition/PortionMultiplier";
import type { NutritionMacros, PortionMultiplierValue } from "@/domain/nutrition";
import { PORTION_LABELS } from "../../types";

interface MacroSummaryStripProps {
  totals: NutritionMacros;
  portionMultiplier: PortionMultiplierValue;
  onChangeMultiplier: (value: PortionMultiplierValue) => void;
}

export function MacroSummaryStrip({
  totals,
  portionMultiplier,
  onChangeMultiplier,
}: MacroSummaryStripProps) {
  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Tổng calo và đa lượng"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-baseline gap-1.5">
          <span className="text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-[#0F172A] tabular-nums">
            {totals.calories.toLocaleString("en-US")}
          </span>
          <span className="text-[13px] font-medium text-[#64748B]">kcal</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2EFFF] px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#0F0069] tabular-nums">
            <span
              className="size-2 rounded-full bg-[#4F46E5]"
              aria-hidden="true"
            />
            Đạm {totals.protein}g
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEEDE] px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#2A1700] tabular-nums">
            <span
              className="size-2 rounded-full bg-[#F59E0B]"
              aria-hidden="true"
            />
            Tinh bột {totals.carbs}g
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFECEC] px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#40000D] tabular-nums">
            <span
              className="size-2 rounded-full bg-[#F43F5E]"
              aria-hidden="true"
            />
            Chất béo {totals.fat}g
          </span>
        </div>
      </section>

      <section aria-labelledby="portion-multiplier-heading" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span
            id="portion-multiplier-heading"
            className="text-[13px] font-semibold text-[#0F172A]"
          >
            Khẩu phần tổng
          </span>
          <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] leading-4 font-semibold text-[#006C49] tabular-nums">
            {PORTION_LABELS[portionMultiplier] ?? `${portionMultiplier}x`}
          </span>
        </div>
        <PortionMultiplier
          value={portionMultiplier}
          onChange={onChangeMultiplier}
        />
      </section>
    </div>
  );
}
