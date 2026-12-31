"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const SHEET_CLOSE_DURATION_MS = 220;

interface AnimatedBottomSheetProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  backdropClassName?: string;
  panelClassName?: string;
  zIndexClassName?: string;
  showDragHandle?: boolean;
  children: ReactNode;
}

/**
 * Bottom Sheet dùng chung có animation đóng/mở chuẩn iOS:
 * - Mở: backdrop fade-in 220ms ease-out, panel trượt lên 300ms cubic-bezier(0.32, 0.72, 0, 1).
 * - Đóng: giữ DOM trong 220ms để panel trượt xuống đáy & backdrop fade-out mượt trước khi unmount.
 * - Hỗ trợ click backdrop, phím Escape, khóa cuộn body và `prefers-reduced-motion`.
 */
export function AnimatedBottomSheet({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  backdropClassName,
  panelClassName,
  zIndexClassName = "z-50",
  showDragHandle = true,
  children,
}: AnimatedBottomSheetProps) {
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
      }, SHEET_CLOSE_DURATION_MS + 16);
    }

    return () => {
      if (rafId1 !== null) window.cancelAnimationFrame(rafId1);
      if (rafId2 !== null) window.cancelAnimationFrame(rafId2);
      if (unmountTimer) clearTimeout(unmountTimer);
    };
  }, [mounted, open]);

  // Khóa cuộn body & hỗ trợ phím Escape khi sheet đang mở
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
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      onClick={onClose}
      className={cn(
        "fixed inset-0 flex items-end justify-center bg-[#0F172A]/45 backdrop-blur-[2px] motion-reduce:transition-none",
        zIndexClassName,
        visible
          ? "opacity-100 transition-opacity duration-[220ms] ease-out"
          : "opacity-0 transition-opacity duration-[200ms] ease-out",
        backdropClassName,
      )}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={cn(
          "max-h-[88dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[24px] border-t border-[#EAECEF] bg-white px-4 pt-3 pb-[max(env(safe-area-inset-bottom,0px),20px)] text-[#0F172A] shadow-2xl will-change-transform motion-reduce:transition-none",
          visible
            ? "translate-y-0 transition-transform duration-[300ms] ease-[cubic-bezier(0.32,0.72,0,1)]"
            : "translate-y-full transition-transform duration-[220ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
          panelClassName,
        )}
      >
        {showDragHandle ? (
          <div
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E2E8F0]"
            aria-hidden="true"
          />
        ) : null}
        {children}
      </div>
    </div>
  );
}
