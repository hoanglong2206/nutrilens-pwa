"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const DIALOG_CLOSE_DURATION_MS = 160;

interface AnimatedDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  role?: "dialog" | "alertdialog";
  panelClassName?: string;
  backdropClassName?: string;
  zIndexClassName?: string;
  children: ReactNode;
}

/**
 * Dialog giữa màn hình dùng chung có animation mượt chuẩn iOS:
 * - Mở: backdrop fade-in 220ms, hộp thoại scale-95 opacity-0 -> scale-100 opacity-100 (220ms).
 * - Đóng: giữ DOM trong 160ms để scale/opacity thu gọn mượt trước khi unmount.
 */
export function AnimatedDialog({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  role = "alertdialog",
  panelClassName,
  backdropClassName,
  zIndexClassName = "z-50",
  children,
}: AnimatedDialogProps) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId1: number | null = null;
    let rafId2: number | null = null;
    let unmountTimer: ReturnType<typeof setTimeout> | null = null;

    if (open) {
      rafId1 = window.requestAnimationFrame(() => {
        setMounted(true);
        rafId2 = window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else if (mounted) {
      rafId1 = window.requestAnimationFrame(() => {
        setVisible(false);
      });
      unmountTimer = setTimeout(() => {
        setMounted(false);
      }, DIALOG_CLOSE_DURATION_MS + 16);
    }

    return () => {
      if (rafId1 !== null) window.cancelAnimationFrame(rafId1);
      if (rafId2 !== null) window.cancelAnimationFrame(rafId2);
      if (unmountTimer) clearTimeout(unmountTimer);
    };
  }, [mounted, open]);

  useEffect(() => {
    if (!mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mounted, onClose]);

  if (!mounted) return null;

  return (
    <div
      role={role}
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      onClick={onClose}
      className={cn(
        "fixed inset-0 flex items-center justify-center bg-[#0F172A]/45 px-5 backdrop-blur-[2px] motion-reduce:transition-none",
        zIndexClassName,
        visible
          ? "opacity-100 transition-opacity duration-[220ms] ease-out"
          : "opacity-0 transition-opacity duration-[160ms] ease-out",
        backdropClassName,
      )}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={cn(
          "w-full max-w-[340px] rounded-[24px] border border-[#EAECEF] bg-white p-6 text-center shadow-2xl will-change-transform motion-reduce:transition-none",
          visible
            ? "scale-100 opacity-100 transition-all duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)]"
            : "scale-95 opacity-0 transition-all duration-[160ms] ease-in",
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
