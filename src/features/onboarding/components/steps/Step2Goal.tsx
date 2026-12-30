"use client";

import { CheckCircle2, Dumbbell, Flame, Scale } from "lucide-react";
import type { GoalType } from "@/domain/tdee-calculator";
import { cn } from "@/lib/utils";
import type { GoalOptionItem } from "../../types";

interface Step2GoalProps {
  selectedGoal: GoalType;
  onSelectGoal: (goal: GoalType) => void;
}

const GOAL_OPTIONS: readonly GoalOptionItem[] = [
  {
    value: "lose",
    title: "Giảm mỡ & Siết dáng",
    description: "Thâm hụt calo nhẹ, ưu tiên đạm giữ cơ",
  },
  {
    value: "maintain",
    title: "Giữ dáng & Cân bằng",
    description: "Duy trì năng lượng ổn định mỗi ngày",
  },
  {
    value: "gain",
    title: "Tăng cơ & Tăng cân",
    description: "Dư calo sạch kết hợp tập kháng lực",
  },
];

function GoalIcon({ goal }: { goal: GoalType }) {
  if (goal === "lose") {
    return <Flame className="size-6" strokeWidth={2} aria-hidden="true" />;
  }
  if (goal === "maintain") {
    return <Scale className="size-6" strokeWidth={2} aria-hidden="true" />;
  }
  return <Dumbbell className="size-6" strokeWidth={2} aria-hidden="true" />;
}

export function Step2Goal({ selectedGoal, onSelectGoal }: Step2GoalProps) {
  return (
    <div className="flex flex-1 flex-col gap-6 pb-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A] text-balance">
          Mục tiêu chính của bạn là gì?
        </h1>
        <p className="text-[14px] leading-5 text-[#64748B]">
          Hệ thống sẽ tự động cân đối lượng calo và tỷ lệ đạm, tinh bột, chất
          béo phù hợp.
        </p>
      </div>

      <div
        className="flex flex-col gap-3"
        role="radiogroup"
        aria-label="Chọn mục tiêu"
      >
        {GOAL_OPTIONS.map((option) => {
          const isSelected = selectedGoal === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectGoal(option.value)}
              className={cn(
                "flex min-h-[84px] w-full items-center gap-4 rounded-[20px] bg-white p-4 text-left shadow-card transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-[0.99]",
                isSelected
                  ? "border-2 border-[#10B981]"
                  : "border border-[#EAECEF] hover:bg-[#F1F5F9]/60",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-12 shrink-0 items-center justify-center rounded-[12px] transition-colors",
                  isSelected
                    ? "bg-[#ECFDF5] text-[#006C49]"
                    : "bg-[#F1F5F9] text-[#0F172A]",
                )}
              >
                <GoalIcon goal={option.value} />
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]">
                  {option.title}
                </span>
                <span className="text-[13px] leading-[18px] text-[#64748B]">
                  {option.description}
                </span>
              </div>

              {isSelected ? (
                <CheckCircle2
                  className="size-[22px] shrink-0 fill-[#10B981] text-white"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
