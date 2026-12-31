"use client";

import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface AiAssistantGroupProps {
  autoHiddenCalorie: boolean;
  isToggling?: boolean;
  aiScansUsed: number;
  aiScansLimit?: number;
  localeSummary: string;
  onToggleAutoHiddenCalorie: () => void;
  onOpenPaywall: () => void;
  onClickLanguage: () => void;
}

export function AiAssistantGroup({
  autoHiddenCalorie,
  isToggling = false,
  aiScansUsed,
  aiScansLimit = 100,
  localeSummary,
  onToggleAutoHiddenCalorie,
  onOpenPaywall,
  onClickLanguage,
}: AiAssistantGroupProps) {
  const pct = Math.min(Math.round((aiScansUsed / aiScansLimit) * 100), 100);

  return (
    <section
      aria-label="Trợ lý AI và Thói quen"
      className="flex flex-col gap-1.5"
    >
      <h2 className="px-1 text-[12px] leading-4 font-semibold text-[#64748B]">
        Trợ lý AI & Thói quen
      </h2>

      <div className="divide-y divide-[#EAECEF] overflow-hidden rounded-[20px] border border-[#EAECEF] bg-white shadow-card">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
              Tự nhắc Calo ẩn (Ăn ngoài)
            </span>
            <span className="text-[12px] leading-4 text-[#64748B]">
              Tự gợi ý dầu ăn, mỡ hành, nước sốt
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={autoHiddenCalorie}
            aria-busy={isToggling || undefined}
            aria-label="Tự nhắc Calo ẩn khi ăn ngoài"
            disabled={isToggling}
            onClick={onToggleAutoHiddenCalorie}
            className={cn(
              "relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none disabled:cursor-wait disabled:opacity-75",
              autoHiddenCalorie ? "bg-[#10B981]" : "bg-[#E2E8F0]",
            )}
          >
            <span
              className={cn(
                "pointer-events-none inline-block size-6 rounded-full bg-white shadow-sm transition-transform duration-200",
                autoHiddenCalorie ? "translate-x-5" : "translate-x-0",
              )}
            />
          </button>
        </div>

        <div className="flex flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
              Lượt quét AI tháng này
            </span>
            <button
              type="button"
              onClick={onOpenPaywall}
              className="inline-flex shrink-0 items-center rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49] transition-colors hover:bg-[#10B981] hover:text-white active:scale-95"
            >
              Gói Cá nhân
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F1F5F9]">
              <div
                className="h-full rounded-full bg-[#10B981] transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="shrink-0 text-[12px] leading-4 font-semibold text-[#64748B] tabular-nums">
              {aiScansUsed} / {aiScansLimit} lượt
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClickLanguage}
          className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[#F1F5F9]/60"
        >
          <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
            Ngôn ngữ & Đơn vị
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <span className="text-[12px] leading-4 font-medium text-[#64748B]">
              {localeSummary}
            </span>
            <ChevronRight
              className="size-4 text-[#64748B]"
              aria-hidden="true"
            />
          </span>
        </button>
      </div>
    </section>
  );
}
