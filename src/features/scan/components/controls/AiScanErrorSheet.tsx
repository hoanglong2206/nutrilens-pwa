"use client";

import {
  ClockAlert,
  PenLine,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
  WifiOff,
  X,
} from "lucide-react";
import { useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import { cn } from "@/lib/utils";
import type { ScanErrorState } from "../../types";

interface AiScanErrorSheetProps {
  error: ScanErrorState | null;
  canRetry: boolean;
  onRetry: () => void;
  onUsePresets: () => void;
  onManualEntry: () => void;
  onClose: () => void;
}

const ERROR_META = {
  offline: {
    badge: "Mất mạng",
    title: "Không thể kết nối máy chủ",
    iconWrap: "bg-[#FFECEC] text-[#F43F5E]",
    badgeClass: "bg-[#FFECEC] text-[#40000D]",
    Icon: WifiOff,
  },
  timeout: {
    badge: "Quá thời gian 25s",
    title: "AI đang phản hồi chậm",
    iconWrap: "bg-[#FEF3C7] text-[#D97706]",
    badgeClass: "bg-[#FEF3C7] text-[#92400E]",
    Icon: ClockAlert,
  },
  quota: {
    badge: "Hết lượt quét AI",
    title: "Đã dùng hết lượt quét tháng này",
    iconWrap: "bg-[#F2EFFF] text-[#4F46E5]",
    badgeClass: "bg-[#F2EFFF] text-[#0F0069]",
    Icon: Sparkles,
  },
  unknown: {
    badge: "Lỗi phân tích",
    title: "Chưa phân tích được bữa ăn",
    iconWrap: "bg-[#FFECEC] text-[#F43F5E]",
    badgeClass: "bg-[#FFECEC] text-[#40000D]",
    Icon: ClockAlert,
  },
} as const;

export function AiScanErrorSheet({
  error,
  canRetry,
  onRetry,
  onUsePresets,
  onManualEntry,
  onClose,
}: AiScanErrorSheetProps) {
  const [cachedError, setCachedError] = useState<ScanErrorState | null>(error);
  if (error && error !== cachedError) {
    setCachedError(error);
  }
  const activeError = error ?? cachedError;
  const meta = ERROR_META[activeError?.kind ?? "unknown"];
  const Icon = meta.Icon;
  const isQuota = activeError?.kind === "quota";

  return (
    <AnimatedBottomSheet
      open={Boolean(error)}
      onClose={onClose}
      ariaLabelledBy="ai-scan-error-title"
      backdropClassName="bg-black/60 backdrop-blur-[3px]"
    >
      {activeError ? (
        <>
          <div className="flex items-start justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-[14px] font-semibold",
              meta.badgeClass,
            )}
          >
            <Icon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
            <span>{meta.badge}</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo lỗi"
            className="inline-flex size-9 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-[16px]",
              meta.iconWrap,
            )}
          >
            <Icon className="size-6" strokeWidth={2} aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="ai-scan-error-title"
              className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
            >
              {meta.title}
            </h2>
            <p className="mt-1 text-[13px] leading-[18px] text-[#64748B]">
              {activeError.message}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {!isQuota && canRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white shadow-fab transition-colors hover:bg-[#006C49] active:scale-[0.98]"
            >
              <RotateCcw className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
              <span>Thử phân tích lại</span>
            </button>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onUsePresets}
              className={cn(
                "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-[13px] font-semibold transition-colors active:scale-[0.98]",
                isQuota
                  ? "border-[#10B981] bg-[#10B981] text-white shadow-fab"
                  : "border-[#A7F3D0] bg-[#ECFDF5] text-[#006C49] hover:bg-[#D1FAE5]",
              )}
            >
              <UtensilsCrossed className="size-4 shrink-0" aria-hidden="true" />
              <span>Dùng Món quen</span>
            </button>

            <button
              type="button"
              onClick={onManualEntry}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-3 py-2.5 text-[13px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F1F5F9] active:scale-[0.98]"
            >
              <PenLine className="size-4 shrink-0" aria-hidden="true" />
              <span>Nhập thủ công</span>
            </button>
          </div>
        </div>
        </>
      ) : null}
    </AnimatedBottomSheet>
  );
}
