"use client";

import { Loader2, Plus } from "lucide-react";
import { AppToast } from "@/components/layout/ToastViewport";
import type { MealPreset } from "@/stores";
import type { DashboardQuickPreset, QuickLogToastState } from "../../types";

interface QuickLogStripProps {
  presets: readonly DashboardQuickPreset[];
  pendingItemId?: string | null;
  toast: QuickLogToastState | null;
  onQuickLog: (preset: MealPreset) => void;
  onUndo: () => void;
}

export function QuickLogStrip({
  presets,
  pendingItemId,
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
            {presets.map((item) => {
              const isItemPending = pendingItemId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isItemPending}
                  aria-busy={isItemPending || undefined}
                  onClick={() => onQuickLog(item.preset)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white px-3.5 py-1.5 text-[13px] leading-4 font-semibold text-[#0F172A] shadow-card transition-colors duration-150 hover:border-[#10B981] hover:bg-[#ECFDF5] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed disabled:opacity-75"
                >
                  {isItemPending ? (
                    <Loader2
                      className="size-3.5 animate-spin text-[#10B981]"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus
                      className="size-3.5 text-[#10B981]"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}

      {toast ? (
        <AppToast
          variant="undo"
          message={
            <>
              Đã ghi <strong>{toast.title}</strong> (+{toast.calories} kcal)
            </>
          }
          onAction={onUndo}
        />
      ) : null}
    </section>
  );
}
