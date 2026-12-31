"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import {
  QUICK_ADD_INGREDIENTS,
  type AddIngredientInput,
} from "../../types";

interface AddIngredientSheetProps {
  isOpen: boolean;
  defaultHidden: boolean;
  onClose: () => void;
  onAdd: (input: AddIngredientInput) => void;
}

export function AddIngredientSheet({
  isOpen,
  defaultHidden,
  onClose,
  onAdd,
}: AddIngredientSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="add-ingredient-title"
      panelClassName="max-h-[90dvh]"
    >
      <AddIngredientSheetInner
        defaultHidden={defaultHidden}
        onClose={onClose}
        onAdd={onAdd}
      />
    </AnimatedBottomSheet>
  );
}

function AddIngredientSheetInner({
  defaultHidden,
  onClose,
  onAdd,
}: Omit<AddIngredientSheetProps, "isOpen">) {
  const [name, setName] = useState("");
  const [amountLabel, setAmountLabel] = useState("100g");
  const [calories, setCalories] = useState("100");
  const [protein, setProtein] = useState("5");
  const [carbs, setCarbs] = useState("10");
  const [fat, setFat] = useState("3");
  const [isHiddenFat, setIsHiddenFat] = useState(defaultHidden);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    onAdd({
      name: trimmedName,
      amountLabel: amountLabel.trim() || "1 phần",
      calories: Math.max(0, Number.parseInt(calories, 10) || 0),
      protein: Math.max(0, Number.parseInt(protein, 10) || 0),
      carbs: Math.max(0, Number.parseInt(carbs, 10) || 0),
      fat: Math.max(0, Number.parseInt(fat, 10) || 0),
      isHiddenFat,
    });
  };

  return (
    <>
        <div className="flex items-center justify-between pb-3">
          <h2
            id="add-ingredient-title"
            className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
          >
            Thêm thành phần
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] transition-colors hover:bg-[#E2E8F0] hover:text-[#0F172A]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mb-4 flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-[#64748B]">
            Chọn nhanh món kèm phổ biến
          </span>
          <div className="flex flex-wrap gap-2">
            {QUICK_ADD_INGREDIENTS.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => onAdd(item)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-3 py-1.5 text-[12px] font-medium text-[#0F172A] transition-colors hover:border-[#10B981] hover:bg-[#ECFDF5] hover:text-[#006C49] active:scale-95"
              >
                <Plus className="size-3.5 text-[#10B981]" aria-hidden="true" />
                <span>{item.name}</span>
                <span className="text-[#64748B] tabular-nums">
                  +{item.calories}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label htmlFor="add-ing-name" className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-[#0F172A]">
              Tên nguyên liệu
            </span>
            <input
              id="add-ing-name"
              name="ingredientName"
              type="text"
              required
              placeholder="VD: Trứng ốp la, nước chấm..."
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] focus:border-[#10B981] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label htmlFor="add-ing-amount" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Khẩu phần
              </span>
              <input
                id="add-ing-amount"
                name="ingredientAmount"
                type="text"
                value={amountLabel}
                onChange={(event) => setAmountLabel(event.target.value)}
                className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>

            <label htmlFor="add-ing-kcal" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Calo (kcal)
              </span>
              <input
                id="add-ing-kcal"
                name="ingredientCalories"
                type="number"
                inputMode="numeric"
                min={0}
                value={calories}
                onChange={(event) => setCalories(event.target.value)}
                className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label htmlFor="add-ing-protein" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#4F46E5]">
                Đạm (g)
              </span>
              <input
                id="add-ing-protein"
                name="ingredientProtein"
                type="number"
                inputMode="numeric"
                min={0}
                value={protein}
                onChange={(event) => setProtein(event.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-base text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>
            <label htmlFor="add-ing-carbs" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#D97706]">
                Tinh bột (g)
              </span>
              <input
                id="add-ing-carbs"
                name="ingredientCarbs"
                type="number"
                inputMode="numeric"
                min={0}
                value={carbs}
                onChange={(event) => setCarbs(event.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-base text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>
            <label htmlFor="add-ing-fat" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#F43F5E]">
                Chất béo (g)
              </span>
              <input
                id="add-ing-fat"
                name="ingredientFat"
                type="number"
                inputMode="numeric"
                min={0}
                value={fat}
                onChange={(event) => setFat(event.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-base text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
              />
            </label>
          </div>

          <label
            htmlFor="add-ing-is-hidden"
            className="flex min-h-[42px] cursor-pointer items-center justify-between rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 py-2"
          >
            <span className="text-[13px] font-medium text-[#0F172A]">
              Xếp vào nhóm Calo ẩn (dầu ăn / nước sốt)
            </span>
            <input
              id="add-ing-is-hidden"
              name="isHiddenFat"
              type="checkbox"
              checked={isHiddenFat}
              onChange={(event) => setIsHiddenFat(event.target.checked)}
              className="size-5 rounded-[6px] border-[#CBD5E1] accent-[#10B981]"
            />
          </label>

          <button
            type="submit"
            className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
          >
            Thêm vào bữa ăn
          </button>
        </form>
    </>
  );
}
