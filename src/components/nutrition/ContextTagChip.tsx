"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ContextTagChipProps {
  label: string;
  selected?: boolean;
  onToggle?: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function ContextTagChip({
  label,
  selected = false,
  onToggle,
  icon,
  disabled = false,
  className,
}: ContextTagChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-[36px] items-center gap-1.5 rounded-[12px] border px-3 py-2 text-[12px] leading-4 transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        selected
          ? "border-[#10B981] bg-[#ECFDF5] font-semibold text-[#006C49]"
          : "border-[#EAECEF] bg-[#F1F5F9] font-medium text-[#0F172A] hover:bg-[#E2E8F0]/70",
        className,
      )}
    >
      {selected ? (
        <Check
          className="size-3.5 shrink-0 text-[#10B981]"
          strokeWidth={2.6}
          aria-hidden="true"
        />
      ) : (
        icon
      )}
      <span>{label}</span>
    </button>
  );
}
