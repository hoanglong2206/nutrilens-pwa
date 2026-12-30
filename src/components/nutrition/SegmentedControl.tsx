"use client";

import { cn } from "@/lib/utils";

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  variant?: "surface" | "emerald";
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = "Chuyển đổi chế độ xem",
  variant = "surface",
  size = "md",
  fullWidth,
  className,
}: SegmentedControlProps<T>) {
  const isFullWidth = fullWidth ?? size === "md";

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "rounded-full border border-[#EAECEF] bg-[#F1F5F9] p-1",
        isFullWidth ? "grid" : "inline-flex items-center",
        className,
      )}
      style={
        isFullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-full text-center tabular-nums transition-all duration-150 ease-out focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none",
              size === "sm"
                ? "min-h-[30px] px-2.5 py-1 text-[12px] leading-[14px]"
                : "min-h-[38px] px-3 py-2 text-[12px] leading-4",
              isActive
                ? variant === "emerald"
                  ? "bg-[#10B981] font-semibold text-white shadow-xs"
                  : "bg-white font-semibold text-[#0F172A] shadow-xs"
                : "font-medium text-[#64748B] hover:text-[#0F172A]",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
