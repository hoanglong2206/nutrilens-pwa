"use client";

import { ArrowLeft, Camera } from "lucide-react";
import type { OnboardingStep } from "../../types";

interface OnboardingHeaderProps {
  step: OnboardingStep;
  totalSteps: number;
  onBack: () => void;
}

export function OnboardingHeader({
  step,
  totalSteps,
  onBack,
}: OnboardingHeaderProps) {
  const progressPct = Math.round((step / totalSteps) * 1000) / 10;

  return (
    <header className="px-4 pb-3 pt-safe">
      <div className="flex flex-col gap-3">
        <div className="flex min-h-[44px] items-center justify-between">
          {step === 1 ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-[10px] bg-[#10B981] text-white">
                <Camera className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]">
                NutriLens AI
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại"
              className="inline-flex size-11 items-center justify-center rounded-full border border-[#EAECEF] bg-white text-[#0F172A] transition-colors duration-150 hover:bg-[#F1F5F9] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95"
            >
              <ArrowLeft className="size-5" strokeWidth={2} aria-hidden="true" />
            </button>
          )}

          <span className="text-[13px] leading-4 font-semibold text-[#64748B] tabular-nums">
            {step} / {totalSteps}
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Tiến độ thiết lập"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
        >
          <div
            className="h-full rounded-full bg-[#10B981] transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </header>
  );
}
