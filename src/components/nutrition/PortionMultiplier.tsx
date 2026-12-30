"use client";

import {
  PORTION_MULTIPLIERS,
  type PortionMultiplierValue,
} from "@/domain/nutrition";
import { cn } from "@/lib/utils";

export interface PortionMultiplierProps {
  value: PortionMultiplierValue;
  onChange: (value: PortionMultiplierValue) => void;
  options?: readonly PortionMultiplierValue[];
  className?: string;
}

export function PortionMultiplier({
  value,
  onChange,
  options = PORTION_MULTIPLIERS,
  className,
}: PortionMultiplierProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Hệ số khẩu phần"
      className={cn(
        "grid grid-cols-5 gap-1 rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] p-1",
        className,
      )}
    >
      {options.map((multiplier) => {
        const isSelected = value === multiplier;
        return (
          <button
            key={multiplier}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(multiplier)}
            className={cn(
              "min-h-[38px] rounded-[8px] px-1.5 py-2 text-[13px] leading-4 tabular-nums transition-all duration-150 ease-out focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-[0.98]",
              isSelected
                ? "bg-white font-semibold text-[#0F172A] shadow-xs"
                : "font-medium text-[#64748B] hover:text-[#0F172A]",
            )}
          >
            {multiplier}x
          </button>
        );
      })}
    </div>
  );
}
