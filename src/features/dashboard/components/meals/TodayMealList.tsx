"use client";

import { Coffee } from "lucide-react";
import { MealCard } from "@/components/nutrition";
import type { DashboardMealItem } from "../../types";

interface TodayMealListProps {
  meals: readonly DashboardMealItem[];
  onSelectMeal: (mealId: string) => void;
}

export function TodayMealList({ meals, onSelectMeal }: TodayMealListProps) {
  return (
    <section aria-labelledby="sec-today-meals" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2
          id="sec-today-meals"
          className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
        >
          Bữa ăn hôm nay
        </h2>
        <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
          {meals.length} bữa
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {meals.map((meal) => (
          <MealCard
            key={meal.id}
            title={meal.title}
            mealSlot={meal.mealSlotLabel}
            time={meal.timeLabel}
            imageUrl={meal.imageUrl}
            fallbackIcon={<Coffee className="size-6 text-[#006C49]" />}
            confidence={meal.confidence}
            calories={meal.totals.calories}
            protein={meal.totals.protein}
            carbs={meal.totals.carbs}
            fat={meal.totals.fat}
            actionType="chevron"
            onClick={() => onSelectMeal(meal.id)}
          />
        ))}
      </div>
    </section>
  );
}
