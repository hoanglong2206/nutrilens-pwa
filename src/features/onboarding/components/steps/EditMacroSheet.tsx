"use client";

import { RotateCcw, X } from "lucide-react";
import { useState } from "react";
import type { NutritionMacros } from "@/domain/nutrition";
import { calculateCaloriesFromMacroGrams } from "@/domain/tdee-calculator";

interface EditMacroSheetProps {
  isOpen: boolean;
  currentTarget: NutritionMacros;
  recommendedTarget: NutritionMacros;
  onClose: () => void;
  onApply: (target: NutritionMacros) => void;
  onReset: () => void;
}

export function EditMacroSheet({
  isOpen,
  currentTarget,
  recommendedTarget,
  onClose,
  onApply,
  onReset,
}: EditMacroSheetProps) {
  if (!isOpen) return null;

  return (
    <EditMacroSheetInner
      currentTarget={currentTarget}
      recommendedTarget={recommendedTarget}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  );
}

function EditMacroSheetInner({
  currentTarget,
  recommendedTarget,
  onClose,
  onApply,
  onReset,
}: Omit<EditMacroSheetProps, "isOpen">) {
  const [protein, setProtein] = useState(currentTarget.protein);
  const [carbs, setCarbs] = useState(currentTarget.carbs);
  const [fat, setFat] = useState(currentTarget.fat);

  const computedCalories = calculateCaloriesFromMacroGrams(protein, carbs, fat);

  const handleSave = () => {
    onApply({
      calories: computedCalories,
      protein: Math.max(20, Math.round(protein)),
      carbs: Math.max(20, Math.round(carbs)),
      fat: Math.max(15, Math.round(fat)),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-macro-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] rounded-t-[20px] border-t border-[#EAECEF] bg-white px-4 pt-3 pb-[max(env(safe-area-inset-bottom,0px),20px)] shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E2E8F0]" />

        <div className="flex items-center justify-between pb-3">
          <div>
            <h2
              id="edit-macro-sheet-title"
              className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
            >
              Chỉnh sửa mục tiêu Macro
            </h2>
            <p className="text-[12px] leading-4 text-[#64748B] tabular-nums">
              Tổng năng lượng tự tính:{" "}
              <strong className="font-semibold text-[#0F172A]">
                {computedCalories.toLocaleString("en-US")} kcal
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-11 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 py-2">
          <label
            htmlFor="edit-macro-protein"
            className="flex flex-col gap-1.5 rounded-[12px] bg-[#F2EFFF] p-3"
          >
            <span className="text-[12px] leading-[14px] font-semibold text-[#0F0069]">
              Đạm (g)
            </span>
            <input
              id="edit-macro-protein"
              name="protein"
              type="number"
              inputMode="numeric"
              min={20}
              max={400}
              value={protein}
              onChange={(event) =>
                setProtein(Number.parseInt(event.target.value, 10) || 0)
              }
              className="min-h-[44px] w-full rounded-[8px] border border-[#4F46E5]/20 bg-white px-2 text-center text-base font-semibold text-[#0F0069] tabular-nums focus:border-[#4F46E5] focus:outline-none"
            />
          </label>

          <label
            htmlFor="edit-macro-carbs"
            className="flex flex-col gap-1.5 rounded-[12px] bg-[#FFEEDE] p-3"
          >
            <span className="text-[12px] leading-[14px] font-semibold text-[#2A1700]">
              Tinh bột (g)
            </span>
            <input
              id="edit-macro-carbs"
              name="carbs"
              type="number"
              inputMode="numeric"
              min={20}
              max={700}
              value={carbs}
              onChange={(event) =>
                setCarbs(Number.parseInt(event.target.value, 10) || 0)
              }
              className="min-h-[44px] w-full rounded-[8px] border border-[#F59E0B]/30 bg-white px-2 text-center text-base font-semibold text-[#2A1700] tabular-nums focus:border-[#F59E0B] focus:outline-none"
            />
          </label>

          <label
            htmlFor="edit-macro-fat"
            className="flex flex-col gap-1.5 rounded-[12px] bg-[#FFECEC] p-3"
          >
            <span className="text-[12px] leading-[14px] font-semibold text-[#40000D]">
              Chất béo (g)
            </span>
            <input
              id="edit-macro-fat"
              name="fat"
              type="number"
              inputMode="numeric"
              min={15}
              max={250}
              value={fat}
              onChange={(event) =>
                setFat(Number.parseInt(event.target.value, 10) || 0)
              }
              className="min-h-[44px] w-full rounded-[8px] border border-[#F43F5E]/30 bg-white px-2 text-center text-base font-semibold text-[#40000D] tabular-nums focus:border-[#F43F5E] focus:outline-none"
            />
          </label>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[#EAECEF] bg-[#F1F5F9] px-4 py-3 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#E2E8F0]"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>
              Gợi ý ({recommendedTarget.calories.toLocaleString("en-US")})
            </span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
          >
            Áp dụng mục tiêu
          </button>
        </div>
      </div>
    </div>
  );
}
