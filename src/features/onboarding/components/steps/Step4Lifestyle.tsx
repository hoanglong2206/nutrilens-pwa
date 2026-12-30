"use client";

import { Lightbulb } from "lucide-react";
import type { ActivityLevel, EatingHabit } from "@/domain/tdee-calculator";
import { cn } from "@/lib/utils";
import type { ActivityOptionItem, EatingHabitOptionItem } from "../../types";

interface Step4LifestyleProps {
  activityLevel: ActivityLevel;
  eatingHabit: EatingHabit;
  onSelectActivityLevel: (level: ActivityLevel) => void;
  onSelectEatingHabit: (habit: EatingHabit) => void;
}

const ACTIVITY_OPTIONS: readonly ActivityOptionItem[] = [
  { value: "sedentary", label: "Ít vận động", sublabel: "Ngồi văn phòng" },
  { value: "light", label: "1-2 buổi/tuần", sublabel: "Nhẹ nhàng" },
  { value: "moderate", label: "3-4 buổi/tuần", sublabel: "Đều đặn" },
  { value: "active", label: "5-6 buổi/tuần", sublabel: "Cường độ cao" },
];

const EATING_HABIT_OPTIONS: readonly EatingHabitOptionItem[] = [
  { value: "home", label: "Tự nấu tại nhà" },
  { value: "eating_out", label: "Chủ yếu ăn ngoài quán" },
  { value: "mixed", label: "Kết hợp cả hai" },
];

export function Step4Lifestyle({
  activityLevel,
  eatingHabit,
  onSelectActivityLevel,
  onSelectEatingHabit,
}: Step4LifestyleProps) {
  return (
    <div className="flex flex-1 flex-col gap-6 pb-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A]">
          Nhịp sống & Bữa ăn
        </h1>
        <p className="text-[14px] leading-5 text-[#64748B]">
          Giúp AI tinh chỉnh lượng calo tiêu hao và cảnh báo gia vị ẩn.
        </p>
      </div>

      {/* Nhóm 1: Tần suất tập luyện (Lưới 2x2) */}
      <section aria-labelledby="sec-workout" className="flex flex-col gap-2.5">
        <h2
          id="sec-workout"
          className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]"
        >
          Tần suất tập luyện
        </h2>

        <div
          className="grid grid-cols-2 gap-2.5"
          role="radiogroup"
          aria-label="Tần suất tập luyện"
        >
          {ACTIVITY_OPTIONS.map((option) => {
            const isSelected = activityLevel === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectActivityLevel(option.value)}
                className={cn(
                  "flex min-h-[72px] flex-col items-start justify-center gap-1 rounded-[16px] p-3.5 text-left shadow-card transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-[0.98]",
                  isSelected
                    ? "border-2 border-[#10B981] bg-[#ECFDF5]"
                    : "border border-[#EAECEF] bg-white hover:bg-[#F1F5F9]/60",
                )}
              >
                <span
                  className={cn(
                    "text-[14px] leading-[18px] font-semibold tabular-nums",
                    isSelected ? "text-[#006C49]" : "text-[#0F172A]",
                  )}
                >
                  {option.label}
                </span>
                <span
                  className={cn(
                    "text-[12px] leading-[14px] font-medium",
                    isSelected ? "text-[#006C49]" : "text-[#64748B]",
                  )}
                >
                  {option.sublabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Nhóm 2: Thói quen ăn uống */}
      <section aria-labelledby="sec-eating" className="flex flex-col gap-2.5">
        <h2
          id="sec-eating"
          className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]"
        >
          Thói quen ăn uống
        </h2>

        <div
          className="flex flex-wrap gap-2"
          role="radiogroup"
          aria-label="Thói quen ăn uống"
        >
          {EATING_HABIT_OPTIONS.map((option) => {
            const isSelected = eatingHabit === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectEatingHabit(option.value)}
                className={cn(
                  "inline-flex min-h-[40px] items-center rounded-full px-4 py-2 text-[13px] leading-4 font-semibold transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-[0.98]",
                  isSelected
                    ? "border-2 border-[#10B981] bg-[#ECFDF5] text-[#006C49]"
                    : "border border-[#EAECEF] bg-white text-[#0F172A] hover:bg-[#F1F5F9]/60",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {eatingHabit === "eating_out" ? (
          <div className="mt-1 flex items-start gap-2.5 rounded-[12px] border border-[#F59E0B] bg-[#FFEEDE] p-3">
            <Lightbulb
              className="mt-0.5 size-[18px] shrink-0 text-[#2A1700]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p className="text-[13px] leading-[18px] font-medium text-[#2A1700]">
              AI sẽ tự nhắc kiểm tra dầu ăn và nước sốt ẩn
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
