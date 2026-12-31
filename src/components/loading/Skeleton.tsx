import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type SkeletonRadius = "md" | "xl" | "2xl" | "full";

const RADIUS_CLASS: Record<SkeletonRadius, string> = {
  md: "rounded-md",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
};

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  radius?: SkeletonRadius;
}

/**
 * Shimmer skeleton block dùng chung cho cả Mobile PWA và Admin Web.
 * Tự động dừng chuyển động khi `prefers-reduced-motion: reduce`.
 */
export function Skeleton({
  radius = "xl",
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer", RADIUS_CLASS[radius], className)}
      {...props}
    />
  );
}
