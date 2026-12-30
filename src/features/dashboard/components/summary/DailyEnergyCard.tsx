"use client";

import { CalorieProgressRing, MacroProgressBars } from "@/components/nutrition";
import type { NutritionMacros } from "@/domain/nutrition";
import { cn } from "@/lib/utils";

interface DailyEnergyCardProps {
  consumed: NutritionMacros;
  target: NutritionMacros;
  remainingCalories: number;
  goalPercentage: number;
}

export function DailyEnergyCard({
  consumed,
  target,
  remainingCalories,
  goalPercentage,
}: DailyEnergyCardProps) {
  const isOver = consumed.calories > target.calories;
  const overCalories = Math.max(0, consumed.calories - target.calories);

  return (
    <section aria-labelledby="sec-energy">
      <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="sec-energy"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            Năng lượng hôm nay
          </h2>
          <span
            className={cn(
              "text-[12px] leading-4 font-semibold tabular-nums",
              consumed.calories === 0
                ? "text-[#64748B]"
                : isOver
                  ? "text-[#F43F5E]"
                  : "text-[#006C49]",
            )}
          >
            {goalPercentage}% mục tiêu
          </span>
        </div>

        <div className="flex items-center gap-4">
          <CalorieProgressRing
            consumed={consumed.calories}
            target={target.calories}
          />

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[12px] leading-4 font-medium text-[#64748B]">
              {isOver ? "Vượt mục tiêu" : "Còn lại"}
            </span>
            <span
              className={cn(
                "text-[32px] leading-[36px] font-bold tracking-[-0.5px] tabular-nums",
                isOver ? "text-[#F43F5E]" : "text-[#0F172A]",
              )}
            >
              {(isOver ? overCalories : remainingCalories).toLocaleString(
                "en-US",
              )}
            </span>
            <span className="text-[12px] leading-[14px] text-[#64748B] tabular-nums">
              trong mục tiêu {target.calories.toLocaleString("en-US")} kcal
            </span>
          </div>
        </div>

        <div className="border-t border-[#EAECEF] pt-3">
          <MacroProgressBars
            protein={{ current: consumed.protein, target: target.protein }}
            carbs={{ current: consumed.carbs, target: target.carbs }}
            fat={{ current: consumed.fat, target: target.fat }}
          />
        </div>
      </article>
    </section>
  );
}
