"use client";

import { AlertCircle, CheckCircle2, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AppToastVariant = "success" | "error" | "undo";

export interface AppToastProps {
  variant: AppToastVariant;
  message: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Hệ thống Toast dùng chung toàn ứng dụng NutriLens AI (theo Stitch `Toast & Feedback Showcase`).
 * Hỗ trợ 3 biến thể chuẩn:
 * - `success`: nền `#0F172A`, tích `#10B981`
 * - `error`: nền `#0F172A`, `AlertCircle` `#F43F5E`
 * - `undo`: nền `#ECFDF5`, viền `#A7F3D0`, nút `Hoàn tác` `#006C49`
 */
export function AppToast({
  variant,
  message,
  actionLabel = "Hoàn tác",
  onAction,
  className,
}: AppToastProps) {
  const isUndo = variant === "undo";
  const isError = variant === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={cn(
        "fixed bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] left-1/2 z-40 flex w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2 items-center gap-2.5 rounded-full px-4 shadow-lg backdrop-blur-md",
        isUndo
          ? "justify-between border border-[#A7F3D0] bg-[#ECFDF5]/95 py-2.5 text-[#002113]"
          : "justify-start bg-[#0F172A] py-3 text-white",
        className,
      )}
    >
      {!isUndo ? (
        isError ? (
          <AlertCircle
            className="size-5 shrink-0 text-[#F43F5E]"
            strokeWidth={2.2}
            aria-hidden="true"
          />
        ) : (
          <CheckCircle2
            className="size-5 shrink-0 text-[#10B981]"
            strokeWidth={2.2}
            aria-hidden="true"
          />
        )
      ) : null}

      <span
        className={cn(
          "min-w-0 text-[12px] leading-4 font-semibold tabular-nums",
          isUndo ? "flex-1 truncate text-[#002113]" : "text-white",
        )}
      >
        {message}
      </span>

      {isUndo && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12px] leading-[14px] font-semibold text-[#006C49] shadow-xs transition-colors hover:bg-[#10B981] hover:text-white active:scale-95"
        >
          <RotateCcw className="size-3" strokeWidth={2.3} aria-hidden="true" />
          <span>{actionLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
