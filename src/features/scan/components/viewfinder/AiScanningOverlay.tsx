"use client";

import { CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type ScanAnalysisStage = "compressing" | "vision" | "grounding";

interface AiScanningOverlayProps {
  previewUrl: string | null;
  contextTags: readonly string[];
  stage?: ScanAnalysisStage;
}

const SCAN_STAGES: ReadonlyArray<{
  key: ScanAnalysisStage;
  label: string;
}> = [
  { key: "compressing", label: "Nén ảnh tối ưu dung lượng" },
  { key: "vision", label: "AI Vision nhận diện món" },
  { key: "grounding", label: "Chuẩn hóa từ điển & Calo ẩn" },
];

export function AiScanningOverlay({
  previewUrl,
  contextTags,
  stage = "vision",
}: AiScanningOverlayProps) {
  const activeIndex = Math.max(
    0,
    SCAN_STAGES.findIndex((item) => item.key === stage),
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col items-center justify-center bg-[#020617]/92 px-6 text-center backdrop-blur-sm"
    >
      <div className="relative mb-6 size-44 overflow-hidden rounded-[24px] border-2 border-[#10B981]/70 bg-[#0F172A] shadow-[0_0_40px_rgba(16,185,129,0.28)]">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Ảnh bữa ăn đang phân tích"
            className="h-full w-full object-cover opacity-85"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#0F172A]">
            <Loader2
              className="size-8 animate-spin text-[#10B981]"
              aria-hidden="true"
            />
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 animate-pulse bg-[#10B981] shadow-[0_0_18px_#10B981]"
          aria-hidden="true"
        />
      </div>

      <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-3.5 py-1.5 text-[12px] font-semibold text-[#6EE7B7]">
        <Sparkles className="size-3.5 animate-pulse" aria-hidden="true" />
        <span>Đang phân tích bữa ăn</span>
      </div>

      <h2 className="mt-3 text-[20px] leading-[26px] font-bold text-white">
        Đang tính toán dinh dưỡng...
      </h2>

      {/* 3 chặng tiến độ trực quan khớp thực tế client + server */}
      <ol className="mt-4 flex w-full max-w-[300px] flex-col gap-2 text-left">
        {SCAN_STAGES.map((step, idx) => {
          const isDone = idx < activeIndex;
          const isActive = idx === activeIndex;

          return (
            <li
              key={step.key}
              className={cn(
                "flex items-center gap-2.5 rounded-[12px] border px-3 py-2 text-[13px] leading-4 transition-all duration-300",
                isDone &&
                  "border-[#10B981]/40 bg-[#10B981]/15 font-medium text-[#A7F3D0]",
                isActive &&
                  "border-[#10B981] bg-white/12 font-semibold text-white shadow-[0_0_16px_rgba(16,185,129,0.2)]",
                !isDone &&
                  !isActive &&
                  "border-white/10 bg-white/5 font-normal text-white/45",
              )}
            >
              {isDone ? (
                <CheckCircle2
                  className="size-4 shrink-0 text-[#10B981]"
                  strokeWidth={2.3}
                  aria-hidden="true"
                />
              ) : isActive ? (
                <Loader2
                  className="size-4 shrink-0 animate-spin text-[#34D399]"
                  strokeWidth={2.3}
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-white/25 text-[10px] font-semibold tabular-nums"
                  aria-hidden="true"
                >
                  {idx + 1}
                </span>
              )}
              <span className="tabular-nums">
                {idx + 1}. {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {contextTags.length > 0 ? (
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {contextTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
