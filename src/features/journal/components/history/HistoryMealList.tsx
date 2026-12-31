"use client";

import { Coffee, PenLine } from "lucide-react";
import { MealCard } from "@/components/nutrition";
import type { MealRecord } from "@/stores";
import type { JournalHistoryMealItem } from "../../types";

interface HistoryMealListProps {
  meals: readonly JournalHistoryMealItem[];
  pendingRepeatId?: string | null;
  onSelectMeal: (mealId: string) => void;
  onRepeatMeal: (meal: MealRecord) => void;
}

export function HistoryMealList({
  meals,
  pendingRepeatId,
  onSelectMeal,
  onRepeatMeal,
}: HistoryMealListProps) {
  return (
    <section
      aria-labelledby="sec-history-meals"
      className="flex flex-col gap-3"
    >
      <div className="flex items-baseline justify-between">
        <h2
          id="sec-history-meals"
          className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
        >
          Bữa ăn đã ghi
        </h2>
        <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
          {meals.length} bữa đã ghi
        </span>
      </div>

      {meals.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          {meals.map((meal) => {
            const noteText = meal.sourceMeal.note?.trim();
            return (
              <div key={meal.id} className="flex flex-col gap-1">
                <MealCard
                  title={meal.title}
                  mealSlot={meal.mealSlotLabel}
                  time={meal.timeLabel}
                  imageUrl={meal.imageUrl}
                  fallbackIcon={<Coffee className="size-6 text-[#006C49]" />}
                  calories={meal.totals.calories}
                  protein={meal.totals.protein}
                  carbs={meal.totals.carbs}
                  fat={meal.totals.fat}
                  actionType="repeat"
                  repeatLoading={pendingRepeatId === meal.id}
                  onClick={() => onSelectMeal(meal.id)}
                  onRepeat={() => onRepeatMeal(meal.sourceMeal)}
                />
                {noteText ? (
                  <p className="flex items-center gap-1.5 px-3 text-[12px] leading-4 text-[#64748B]">
                    <PenLine
                      className="size-3 shrink-0 text-[#10B981]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{noteText}</span>
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[16px] border border-[#EAECEF] bg-white p-5 text-center shadow-card">
          <p className="text-[14px] leading-5 font-medium text-[#64748B]">
            Không tìm thấy bữa ăn phù hợp với bộ lọc hiện tại.
          </p>
        </div>
      )}
    </section>
  );
}
