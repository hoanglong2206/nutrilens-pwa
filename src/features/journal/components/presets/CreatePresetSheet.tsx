"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { calculateCaloriesFromMacroGrams } from "@/domain/tdee-calculator";
import type { MealPreset } from "@/stores";
import type { CreatePresetInput } from "../../types";

interface CreatePresetSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: CreatePresetInput) => void;
}

export function CreatePresetSheet({
  isOpen,
  onClose,
  onSubmit,
}: CreatePresetSheetProps) {
  if (!isOpen) return null;

  return <CreatePresetSheetInner onClose={onClose} onSubmit={onSubmit} />;
}

function CreatePresetSheetInner({
  onClose,
  onSubmit,
}: Omit<CreatePresetSheetProps, "isOpen">) {
  const [title, setTitle] = useState("");
  const [placeTag, setPlaceTag] = useState("");
  const [category, setCategory] = useState<MealPreset["category"]>("local");
  const [protein, setProtein] = useState(32);
  const [carbs, setCarbs] = useState(50);
  const [fat, setFat] = useState(15);
  const [error, setError] = useState<string | null>(null);

  const estimatedCalories = calculateCaloriesFromMacroGrams(
    protein,
    carbs,
    fat,
  );

  const handleSave = () => {
    if (!title.trim()) {
      setError("Vui lòng nhập tên món ăn.");
      return;
    }

    onSubmit({
      title,
      placeTag,
      category,
      calories: estimatedCalories,
      protein,
      carbs,
      fat,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-preset-title"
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
              id="create-preset-title"
              className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
            >
              Tạo món quen mới
            </h2>
            <p className="text-[12px] leading-4 text-[#64748B] tabular-nums">
              Ước tính:{" "}
              <strong className="font-semibold text-[#0F172A]">
                {estimatedCalories.toLocaleString("en-US")} kcal
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-11 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <label htmlFor="preset-name-input" className="flex flex-col gap-1">
            <span className="text-[12px] leading-4 font-semibold text-[#0F172A]">
              Tên món ăn
            </span>
            <input
              id="preset-name-input"
              name="presetTitle"
              type="text"
              value={title}
              onChange={(event) => {
                setError(null);
                setTitle(event.target.value);
              }}
              placeholder="Ví dụ: Cơm tấm sườn trứng"
              className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label htmlFor="preset-place-input" className="flex flex-col gap-1">
              <span className="text-[12px] leading-4 font-semibold text-[#0F172A]">
                Quán / Nhãn phụ
              </span>
              <input
                id="preset-place-input"
                name="placeTag"
                type="text"
                value={placeTag}
                onChange={(event) => setPlaceTag(event.target.value)}
                placeholder="Quán đầu hẻm"
                className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
              />
            </label>

            <label
              htmlFor="preset-category-select"
              className="flex flex-col gap-1"
            >
              <span className="text-[12px] leading-4 font-semibold text-[#0F172A]">
                Phân nhóm
              </span>
              <select
                id="preset-category-select"
                name="category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as MealPreset["category"])
                }
                className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] focus:border-[#10B981] focus:outline-none"
              >
                <option value="local">Quán quen</option>
                <option value="breakfast">Bữa sáng</option>
                <option value="frequent">Hay ăn nhất</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label
              htmlFor="preset-protein-input"
              className="flex flex-col gap-1 rounded-[12px] bg-[#F2EFFF] p-2.5"
            >
              <span className="text-[11px] font-semibold text-[#0F0069]">
                Đạm (g)
              </span>
              <input
                id="preset-protein-input"
                name="protein"
                type="number"
                inputMode="numeric"
                min={0}
                max={300}
                value={protein}
                onChange={(event) =>
                  setProtein(Number.parseInt(event.target.value, 10) || 0)
                }
                className="min-h-[40px] w-full rounded-[8px] border border-[#4F46E5]/20 bg-white px-2 text-center text-base font-semibold text-[#0F0069] tabular-nums focus:outline-none"
              />
            </label>

            <label
              htmlFor="preset-carbs-input"
              className="flex flex-col gap-1 rounded-[12px] bg-[#FFEEDE] p-2.5"
            >
              <span className="text-[11px] font-semibold text-[#2A1700]">
                Tinh bột (g)
              </span>
              <input
                id="preset-carbs-input"
                name="carbs"
                type="number"
                inputMode="numeric"
                min={0}
                max={500}
                value={carbs}
                onChange={(event) =>
                  setCarbs(Number.parseInt(event.target.value, 10) || 0)
                }
                className="min-h-[40px] w-full rounded-[8px] border border-[#F59E0B]/30 bg-white px-2 text-center text-base font-semibold text-[#2A1700] tabular-nums focus:outline-none"
              />
            </label>

            <label
              htmlFor="preset-fat-input"
              className="flex flex-col gap-1 rounded-[12px] bg-[#FFECEC] p-2.5"
            >
              <span className="text-[11px] font-semibold text-[#40000D]">
                Chất béo (g)
              </span>
              <input
                id="preset-fat-input"
                name="fat"
                type="number"
                inputMode="numeric"
                min={0}
                max={200}
                value={fat}
                onChange={(event) =>
                  setFat(Number.parseInt(event.target.value, 10) || 0)
                }
                className="min-h-[40px] w-full rounded-[8px] border border-[#F43F5E]/30 bg-white px-2 text-center text-base font-semibold text-[#40000D] tabular-nums focus:outline-none"
              />
            </label>
          </div>

          {error ? (
            <p className="text-[13px] font-medium text-[#BA1A1A]">{error}</p>
          ) : null}

          <button
            type="button"
            onClick={handleSave}
            className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
          >
            Lưu món quen
          </button>
        </div>
      </div>
    </div>
  );
}
