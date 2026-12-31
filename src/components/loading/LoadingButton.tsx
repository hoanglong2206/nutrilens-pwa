"use client";

import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface LoadingButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingText?: string;
  spinnerPosition?: "left" | "right";
  children: ReactNode;
}

/**
 * Nút bấm hỗ trợ trạng thái loading ổn định kích thước (Zero CLS),
 * tự gắn `disabled` & `aria-busy="true"` để chặn hoàn toàn double-click.
 */
export function LoadingButton({
  loading = false,
  loadingText,
  spinnerPosition = "left",
  disabled,
  className,
  children,
  type = "button",
  ...props
}: LoadingButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors disabled:cursor-not-allowed disabled:opacity-75",
        className,
      )}
      {...props}
    >
      {loading && spinnerPosition === "left" ? (
        <Loader2
          className="size-4 shrink-0 animate-spin"
          strokeWidth={2.3}
          aria-hidden="true"
        />
      ) : null}

      <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
        {loading && loadingText ? loadingText : children}
      </span>

      {loading && spinnerPosition === "right" ? (
        <Loader2
          className="size-4 shrink-0 animate-spin"
          strokeWidth={2.3}
          aria-hidden="true"
        />
      ) : null}
    </button>
  );
}
