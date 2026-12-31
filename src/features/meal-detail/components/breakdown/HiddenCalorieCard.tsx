"use client";

import { AlertTriangle, Plus } from "lucide-react";
import type { PortionMultiplierValue } from "@/domain/nutrition";
import { cn } from "@/lib/utils";
import type { EditableHiddenItem, MealDetailMode } from "../../types";

interface HiddenCalorieCardProps {
  mode: MealDetailMode;
  hiddenItems: readonly EditableHiddenItem[];
  hiddenCaloriesTotal: number;
  portionMultiplier: PortionMultiplierValue;
  onToggleItem: (id: string) => void;
  onOpenAddHidden: () => void;
}

export function HiddenCalorieCard({
  mode,
  hiddenItems,
  hiddenCaloriesTotal,
  portionMultiplier,
  onToggleItem,
  onOpenAddHidden,
}: HiddenCalorieCardProps) {
  const isCreate = mode === "create";

  return (
    <section
      aria-labelledby="hidden-calories-heading"
      className={cn(
        "flex flex-col gap-3 rounded-[16px] border p-4",
        isCreate
          ? "border-[#FDE68A] bg-[#FFFBEB]"
          : "border-[#EAECEF] bg-white",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {isCreate ? (
            <AlertTriangle
              className="size-4 shrink-0 text-[#D97706]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
          ) : null}
          <h2
            id="hidden-calories-heading"
            className={cn(
              "text-[14px] leading-5 font-semibold whitespace-nowrap",
              isCreate ? "text-[#78350F]" : "text-[#0F172A]",
            )}
          >
            {isCreate ? "Calo ẩn (Ăn ngoài)" : "Dầu ăn & Nước chấm"}
          </h2>
          {!isCreate ? (
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#64748B] tabular-nums">
              +{hiddenCaloriesTotal} kcal
            </span>
          ) : null}
        </div>

        {isCreate ? (
          <span className="shrink-0 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[12px] leading-4 font-semibold text-[#92400E] tabular-nums">
            +{hiddenCaloriesTotal} kcal
          </span>
        ) : (
          <button
            type="button"
            onClick={onOpenAddHidden}
            className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[12px] font-semibold text-[#006C49] hover:bg-[#D1FAE5]"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Thêm</span>
          </button>
        )}
      </div>

      {hiddenItems.length === 0 ? (
        <p className="text-[12px] leading-4 text-[#64748B]">
          Chưa có mục dầu ăn hoặc nước sốt nào được tính thêm.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {hiddenItems.map((item) => {
            const scaledKcal = Math.round(item.calories * portionMultiplier);
            return (
              <label
                key={item.id}
                htmlFor={`hidden-item-${item.id}`}
                className={cn(
                  "flex min-h-[42px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3 py-2 transition-colors",
                  isCreate
                    ? item.selected
                      ? "border-[#F59E0B]/45 bg-white/90"
                      : "border-[#FDE68A]/70 bg-white/45"
                    : "border-[#EAECEF] bg-[#F7F8FA]",
                )}
              >
                <span className="text-[13px] leading-[18px] font-medium text-[#0F172A]">
                  {item.name}{" "}
                  <span className="text-[#64748B] tabular-nums">
                    ({item.amountLabel} • +{scaledKcal} kcal)
                  </span>
                </span>
                <input
                  id={`hidden-item-${item.id}`}
                  name={`hidden-${item.id}`}
                  type="checkbox"
                  checked={item.selected}
                  onChange={() => onToggleItem(item.id)}
                  className="size-5 shrink-0 rounded-[6px] border-[#CBD5E1] text-[#10B981] accent-[#10B981] focus:ring-[#10B981]"
                />
              </label>
            );
          })}
        </div>
      )}
    </section>
  );
}
