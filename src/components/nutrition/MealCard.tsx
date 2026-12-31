"use client";

import {
  CheckCircle2,
  ChevronRight,
  Loader2,
  RotateCcw,
  Utensils,
} from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MealCardProps {
  title: string;
  mealSlot: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUrl?: string;
  fallbackIcon?: ReactNode;
  confidence?: number;
  actionType?: "chevron" | "repeat";
  repeatLabel?: string;
  repeatLoading?: boolean;
  onClick?: () => void;
  onRepeat?: () => void;
  className?: string;
}

export function MealCard({
  title,
  mealSlot,
  time,
  calories,
  protein,
  carbs,
  fat,
  imageUrl,
  fallbackIcon,
  confidence,
  actionType = "chevron",
  repeatLabel = "Ăn lại",
  repeatLoading = false,
  onClick,
  onRepeat,
  className,
}: MealCardProps) {
  const safeCalories = Math.round(calories);
  const safeProtein = Math.round(protein);
  const safeCarbs = Math.round(carbs);
  const safeFat = Math.round(fat);

  const thumbnail = imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt={title}
      width={56}
      height={56}
      className="size-14 shrink-0 rounded-[12px] border border-[#EAECEF] object-cover"
    />
  ) : (
    <div
      className="flex size-14 shrink-0 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#10B981]"
      aria-hidden="true"
    >
      {fallbackIcon ?? <Utensils className="size-6" />}
    </div>
  );

  const confidenceBadge =
    typeof confidence === "number" ? (
      confidence >= 90 ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49] tabular-nums">
          <CheckCircle2
            className="size-3 text-[#10B981]"
            strokeWidth={2.4}
            aria-hidden="true"
          />
          <span>{Math.round(confidence)}%</span>
        </span>
      ) : (
        <span className="inline-flex shrink-0 items-center rounded-full bg-[#FFEEDE] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#2A1700] tabular-nums">
          {Math.round(confidence)}% ước tính
        </span>
      )
    ) : null;

  const macroSummary = (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
      <span className="whitespace-nowrap">Đạm {safeProtein}g</span>
      <span aria-hidden="true">•</span>
      <span className="whitespace-nowrap">Tinh bột {safeCarbs}g</span>
      <span aria-hidden="true">•</span>
      <span className="whitespace-nowrap">Chất béo {safeFat}g</span>
    </p>
  );

  if (actionType === "repeat") {
    return (
      <article
        className={cn(
          "flex flex-col gap-2.5 rounded-[16px] border border-[#EAECEF] bg-white p-3 shadow-card",
          onClick ? "cursor-pointer transition-colors hover:bg-[#F7F8FA]" : "",
          className,
        )}
        onClick={onClick}
      >
        <div className="flex items-start gap-3">
          {thumbnail}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="truncate text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]">
                {title}
              </h3>
              <span className="shrink-0 text-[15px] leading-5 font-semibold text-[#0F172A] tabular-nums">
                {safeCalories.toLocaleString("en-US")} kcal
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
                {mealSlot} • {time}
              </span>
              {confidenceBadge}
            </div>
            {macroSummary}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#EAECEF]/70 pt-2">
          <button
            type="button"
            disabled={repeatLoading}
            aria-busy={repeatLoading || undefined}
            onClick={(event) => {
              event.stopPropagation();
              if (repeatLoading) return;
              onRepeat?.();
            }}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[12px] leading-4 font-semibold text-[#006C49] transition-colors duration-150 ease-out hover:border-[#10B981] hover:bg-[#10B981] hover:text-white focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed disabled:opacity-75"
          >
            {repeatLoading ? (
              <Loader2
                className="size-3.5 animate-spin"
                strokeWidth={2.3}
                aria-hidden="true"
              />
            ) : (
              <RotateCcw
                className="size-3.5"
                strokeWidth={2.3}
                aria-hidden="true"
              />
            )}
            <span>{repeatLoading ? "Đang ghi..." : repeatLabel}</span>
          </button>
        </div>
      </article>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-3 text-left shadow-card transition-colors duration-150 ease-out hover:bg-[#F1F5F9]/60 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-[0.99]",
        className,
      )}
    >
      {thumbnail}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]">
            {title}
          </h3>
          <div className="flex shrink-0 items-center gap-1">
            <span className="text-[15px] leading-5 font-semibold text-[#0F172A] tabular-nums">
              {safeCalories.toLocaleString("en-US")} kcal
            </span>
            <ChevronRight
              className="size-4 text-[#64748B]"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
            {mealSlot} • {time}
          </span>
          {confidenceBadge}
        </div>

        {macroSummary}
      </div>
    </button>
  );
}
