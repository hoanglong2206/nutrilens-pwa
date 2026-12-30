"use client";

import { Plus, RotateCcw } from "lucide-react";
import type { MealPreset } from "@/stores";
import type { DashboardQuickPreset, QuickLogToastState } from "../../types";

interface QuickLogStripProps {
  presets: readonly DashboardQuickPreset[];
  toast: QuickLogToastState | null;
  onQuickLog: (preset: MealPreset) => void;
  onUndo: () => void;
}

export function QuickLogStrip({
  presets,
  toast,
  onQuickLog,
  onUndo,
}: QuickLogStripProps) {
  if (presets.length === 0 && !toast) {
    return null;
  }

  return (
    <section aria-labelledby="sec-quick-log" className="flex flex-col gap-2">
      {presets.length > 0 ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <h2
              id="sec-quick-log"
              className="text-[12px] leading-4 font-semibold tracking-[0.4px] text-[#64748B] uppercase"
            >
              Ghi nhanh
            </h2>
            <span className="text-[11px] leading-[14px] font-medium text-[#64748B]">
              1 chạm · 0 lượt AI
            </span>
          </div>

          <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
            {presets.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onQuickLog(item.preset)}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white px-3.5 py-1.5 text-[13px] leading-4 font-semibold text-[#0F172A] shadow-card transition-colors duration-150 hover:border-[#10B981] hover:bg-[#ECFDF5] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95"
              >
                <Plus
                  className="size-3.5 text-[#10B981]"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+84px)] left-1/2 z-40 flex w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2 items-center justify-between gap-2 rounded-[14px] border border-[#A7F3D0] bg-[#ECFDF5]/95 px-3.5 py-2.5 text-[12px] leading-4 text-[#006C49] shadow-lg backdrop-blur-md"
        >
          <span className="min-w-0 truncate font-medium tabular-nums">
            Đã ghi <strong>{toast.title}</strong> (+{toast.calories} kcal)
          </span>
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12px] leading-[14px] font-semibold text-[#006C49] shadow-xs transition-colors hover:bg-[#10B981] hover:text-white active:scale-95"
          >
            <RotateCcw className="size-3" strokeWidth={2.3} aria-hidden="true" />
            <span>Hoàn tác</span>
          </button>
        </div>
      ) : null}
    </section>
  );
}
