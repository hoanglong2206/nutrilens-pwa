"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { PortionMultiplierValue } from "@/domain/nutrition";
import { getIngredientUncertaintyReason } from "@/domain/portion-calibrator";
import { cn } from "@/lib/utils";
import type { EditableIngredientItem, MealDetailMode } from "../../types";

interface IngredientListProps {
  mode: MealDetailMode;
  confidence?: number;
  ingredients: readonly EditableIngredientItem[];
  portionMultiplier: PortionMultiplierValue;
  onUpdateAmount: (id: string, nextAmount: number) => void;
  onUpdateName: (id: string, nextName: string) => void;
  onRemoveIngredient: (id: string) => void;
  onOpenAdd: () => void;
}

function parseDisplayAmount(amountLabel: string): number {
  const match = amountLabel.match(/\d+(?:\.\d+)?/);
  return match ? Number.parseFloat(match[0]) : 100;
}

export function IngredientList({
  mode,
  confidence,
  ingredients,
  portionMultiplier,
  onUpdateAmount,
  onUpdateName,
  onRemoveIngredient,
  onOpenAdd,
}: IngredientListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const confidenceBadgeLabel =
    (confidence ?? 0) >= 85 ? "Độ tin cậy cao" : "Ước lượng tham khảo";

  return (
    <section aria-labelledby="meal-ingredients-heading" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="meal-ingredients-heading"
          className="text-[15px] leading-5 font-semibold text-[#0F172A]"
        >
          {mode === "create" ? "Thành phần nhận diện" : "Thành phần bữa ăn"}
        </h2>

        {mode === "create" && ingredients.length > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49]">
            <span
              className="size-1.5 rounded-full bg-[#10B981]"
              aria-hidden="true"
            />
            {confidenceBadgeLabel}
          </span>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white">
        {ingredients.length === 0 ? (
          <p className="px-4 py-5 text-center text-[13px] text-[#64748B]">
            Chưa có nguyên liệu nào. Nhấn &ldquo;+ Thêm món bị thiếu&rdquo; để bổ sung.
          </p>
        ) : (
          <ul className="divide-y divide-[#EAECEF]">
            {ingredients.map((item) => {
              const isExpanded = expandedId === item.id;
              const currentAmount = parseDisplayAmount(item.amountLabel);
              const scaledAmount = Math.max(
                1,
                Math.round(currentAmount * portionMultiplier),
              );
              const scaledAmountLabel = `${scaledAmount}${item.amountUnit}`;
              const scaledKcal = Math.round(item.calories * portionMultiplier);
              const step = item.amountUnit === "g" || item.amountUnit === "ml" ? 10 : 1;
              const uncertaintyReason =
                mode === "create"
                  ? getIngredientUncertaintyReason(item)
                  : null;
              const isUncertain = uncertaintyReason !== null;
              const hasRange =
                item.minGrams !== undefined && item.maxGrams !== undefined;
              const scaledMin = hasRange
                ? Math.max(1, Math.round(item.minGrams! * portionMultiplier))
                : null;
              const scaledMax = hasRange
                ? Math.max(
                    scaledMin ?? 1,
                    Math.round(item.maxGrams! * portionMultiplier),
                  )
                : null;
              const uncertaintyHint =
                uncertaintyReason === "new" && scaledMin !== null && scaledMax !== null
                  ? `Món mới • ước lượng ${scaledMin}–${scaledMax}g`
                  : uncertaintyReason === "new"
                    ? "Món mới • kiểm tra nhanh"
                    : uncertaintyReason === "wide-range" &&
                        scaledMin !== null &&
                        scaledMax !== null
                      ? `Ước lượng ${scaledMin}–${scaledMax}g`
                      : null;

              return (
                <li key={item.id} className="px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {mode === "create" && ingredients.length > 0 ? (
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            isUncertain ? "bg-[#F59E0B]" : "bg-[#10B981]",
                          )}
                          aria-hidden="true"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <span className="block truncate text-[14px] leading-5 font-medium text-[#0F172A]">
                          {item.name}
                        </span>
                        {uncertaintyHint ? (
                          <span className="block text-[11px] leading-[14px] font-medium text-[#B45309] tabular-nums">
                            {uncertaintyHint}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) =>
                            prev === item.id ? null : item.id,
                          )
                        }
                        aria-expanded={isExpanded}
                        className="min-h-[30px] rounded-[8px] border border-[#EAECEF] bg-[#F1F5F9] px-2.5 py-1 text-[12px] leading-4 font-semibold text-[#0F172A] tabular-nums transition-colors hover:border-[#10B981] hover:bg-[#ECFDF5]"
                      >
                        {scaledAmountLabel}
                      </button>

                      <span className="min-w-[58px] text-right text-[13px] leading-4 font-semibold text-[#0F172A] tabular-nums">
                        {scaledKcal} kcal
                      </span>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="mt-2.5 flex flex-col gap-2 rounded-[12px] bg-[#F7F8FA] p-2.5">
                      <label htmlFor={`ing-name-${item.id}`} className="sr-only">
                        Tên nguyên liệu
                      </label>
                      <input
                        id={`ing-name-${item.id}`}
                        name={`name-${item.id}`}
                        type="text"
                        value={item.name}
                        onChange={(event) =>
                          onUpdateName(item.id, event.target.value)
                        }
                        placeholder="Tên nguyên liệu"
                        className="min-h-[40px] w-full rounded-[10px] border border-[#EAECEF] bg-white px-3 text-base font-medium text-[#0F172A] focus:border-[#10B981] focus:outline-none"
                      />

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAmount(item.id, Math.max(step, currentAmount - step))
                            }
                            aria-label={`Giảm định lượng ${item.name}`}
                            className="inline-flex size-9 items-center justify-center rounded-[10px] border border-[#EAECEF] bg-white text-[#0F172A] active:scale-95"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <label
                            htmlFor={`ing-amount-${item.id}`}
                            className="sr-only"
                          >
                            Định lượng {item.name}
                          </label>
                          <input
                            id={`ing-amount-${item.id}`}
                            name={`amount-${item.id}`}
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={2000}
                            value={Math.round(currentAmount)}
                            onChange={(event) => {
                              const next = Number.parseFloat(event.target.value);
                              if (Number.isFinite(next) && next > 0) {
                                onUpdateAmount(item.id, next);
                              }
                            }}
                            className="min-h-[36px] w-16 rounded-[10px] border border-[#EAECEF] bg-white px-2 text-center text-base font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:outline-none"
                          />
                          <span className="text-[12px] font-medium text-[#64748B]">
                            {item.amountUnit}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAmount(item.id, currentAmount + step)
                            }
                            aria-label={`Tăng định lượng ${item.name}`}
                            className="inline-flex size-9 items-center justify-center rounded-[10px] border border-[#EAECEF] bg-white text-[#0F172A] active:scale-95"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveIngredient(item.id)}
                          aria-label={`Xóa ${item.name}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-semibold text-[#BA1A1A] hover:bg-[#FFECEC]"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span>Xóa</span>
                        </button>
                      </div>

                      {scaledMin !== null && scaledMax !== null ? (
                        <p className="text-[11px] leading-[14px] text-[#64748B] tabular-nums">
                          Khoảng tham khảo: {scaledMin}–{scaledMax}g
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenAdd}
        className="inline-flex min-h-[42px] w-full items-center justify-center rounded-[12px] border border-dashed border-[#A7F3D0] bg-[#ECFDF5]/60 px-3 py-2 text-[13px] font-semibold text-[#006C49] transition-colors hover:bg-[#ECFDF5] active:scale-[0.99]"
      >
        + Thêm món bị thiếu
      </button>
    </section>
  );
}
