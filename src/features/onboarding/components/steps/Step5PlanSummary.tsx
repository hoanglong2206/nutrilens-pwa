"use client";

import { SlidersHorizontal, Sparkles } from "lucide-react";
import type { NutritionMacros } from "@/domain/nutrition";

interface Step5PlanSummaryProps {
  bmr: number;
  tdee: number;
  target: NutritionMacros;
  isCustomTarget: boolean;
  onOpenEdit: () => void;
}

export function Step5PlanSummary({
  bmr,
  tdee,
  target,
  isCustomTarget,
  onOpenEdit,
}: Step5PlanSummaryProps) {
  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * 0.1;

  return (
    <div className="flex flex-1 flex-col gap-4 pb-4">
      <div className="flex flex-col gap-1.5">
        <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[12px] leading-[14px] font-semibold text-[#006C49]">
          <Sparkles
            className="size-3.5 text-[#10B981]"
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span>
            {isCustomTarget ? "Mục tiêu tự chỉnh" : "Lộ trình cá nhân hóa"}
          </span>
        </span>
        <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A] text-balance">
          Mục tiêu hằng ngày của bạn
        </h1>
      </div>

      <article className="flex flex-col items-center gap-5 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
        <div
          className="relative flex size-40 items-center justify-center"
          role="img"
          aria-label={`Mục tiêu hằng ngày ${target.calories.toLocaleString("en-US")} kcal`}
        >
          <svg
            className="size-40 -rotate-90"
            viewBox="0 0 160 160"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth="12"
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#10B981"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-[#0F172A] tabular-nums">
              {target.calories.toLocaleString("en-US")}
            </span>
            <span className="mt-1 text-[12px] leading-4 font-medium text-[#64748B]">
              kcal / ngày
            </span>
          </div>
        </div>

        <p className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
          BMR {bmr.toLocaleString("en-US")} kcal · TDEE{" "}
          {tdee.toLocaleString("en-US")} kcal
        </p>

        <div className="grid w-full grid-cols-3 gap-2">
          <div className="flex flex-col items-center gap-1 rounded-[12px] bg-[#F2EFFF] p-3">
            <span className="text-[12px] leading-[14px] font-semibold text-[#0F0069]">
              Đạm
            </span>
            <span className="text-[20px] leading-6 font-bold text-[#0F0069] tabular-nums">
              {target.protein}g
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 rounded-[12px] bg-[#FFEEDE] p-3">
            <span className="text-[12px] leading-[14px] font-semibold text-[#2A1700]">
              Tinh bột
            </span>
            <span className="text-[20px] leading-6 font-bold text-[#2A1700] tabular-nums">
              {target.carbs}g
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 rounded-[12px] bg-[#FFECEC] p-3">
            <span className="text-[12px] leading-[14px] font-semibold text-[#40000D]">
              Chất béo
            </span>
            <span className="text-[20px] leading-6 font-bold text-[#40000D] tabular-nums">
              {target.fat}g
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenEdit}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[13px] leading-4 font-semibold text-[#006C49] transition-colors hover:bg-[#ECFDF5] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none"
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          <span>Tự chỉnh sửa</span>
        </button>
      </article>
    </div>
  );
}
