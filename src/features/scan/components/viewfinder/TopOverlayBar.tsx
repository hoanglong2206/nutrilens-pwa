"use client";

import { Sparkles, X, Zap, ZapOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ScanMode } from "../../types";

interface TopOverlayBarProps {
  mode: ScanMode;
  flashEnabled: boolean;
  onClose: () => void;
  onToggleFlash: () => void;
}

export function TopOverlayBar({
  mode,
  flashEnabled,
  onClose,
  onToggleFlash,
}: TopOverlayBarProps) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-4 pt-[max(env(safe-area-inset-top,0px),14px)]">
      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng camera"
        className="pointer-events-auto inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 active:scale-95"
      >
        <X className="size-5" strokeWidth={2.2} aria-hidden="true" />
      </button>

      <div className="pointer-events-none flex max-w-[244px] items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3 py-2 text-center backdrop-blur-md">
        <Sparkles
          className="size-3.5 shrink-0 text-[#34D399]"
          strokeWidth={2.2}
          aria-hidden="true"
        />
        <span className="text-[12px] leading-4 font-medium text-white whitespace-nowrap">
          {mode === "barcode"
            ? "Đưa mã vạch vào giữa khung"
            : "Đặt đũa/muỗng cạnh món"}
        </span>
      </div>

      <button
        type="button"
        onClick={onToggleFlash}
        aria-label={flashEnabled ? "Tắt đèn flash" : "Bật đèn flash"}
        aria-pressed={flashEnabled}
        className={cn(
          "pointer-events-auto inline-flex size-11 shrink-0 items-center justify-center rounded-full border backdrop-blur-md transition-colors active:scale-95",
          flashEnabled
            ? "border-[#10B981] bg-[#10B981] text-white"
            : "border-white/20 bg-black/45 text-white hover:bg-black/65",
        )}
      >
        {flashEnabled ? (
          <Zap className="size-5" strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <ZapOff className="size-5" strokeWidth={2.2} aria-hidden="true" />
        )}
      </button>
    </header>
  );
}
