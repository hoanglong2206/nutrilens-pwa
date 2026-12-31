"use client";

import { cn } from "@/lib/utils";

interface RefetchProgressBarProps {
  active: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Thanh tiến trình indeterminate mảnh 2px đặt sát mép trên card/bảng
 * khi TanStack Query đang tải lại nền (`isFetching && !isLoading`).
 */
export function RefetchProgressBar({
  active,
  className,
  ariaLabel = "Đang cập nhật dữ liệu",
}: RefetchProgressBarProps) {
  if (!active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={cn(
        "pointer-events-none relative h-[2px] w-full overflow-hidden rounded-full bg-[#ECFDF5]",
        className,
      )}
    >
      <div className="refetch-progress-runner absolute inset-y-0 left-0 w-1/2 rounded-full bg-[#10B981]/80" />
    </div>
  );
}
