"use client";

import { Minus, Plus, X } from "lucide-react";
import { useState } from "react";
import { LoadingButton } from "@/components/loading";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";

interface LogWeightSheetProps {
  isOpen: boolean;
  currentWeight: number;
  isSaving?: boolean;
  onClose: () => void;
  onSave: (weightKg: number) => void;
}

export function LogWeightSheet({
  isOpen,
  currentWeight,
  isSaving,
  onClose,
  onSave,
}: LogWeightSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="log-weight-title"
    >
      <LogWeightSheetInner
        currentWeight={currentWeight}
        isSaving={isSaving}
        onClose={onClose}
        onSave={onSave}
      />
    </AnimatedBottomSheet>
  );
}

function LogWeightSheetInner({
  currentWeight,
  isSaving,
  onClose,
  onSave,
}: Omit<LogWeightSheetProps, "isOpen">) {
  const [draft, setDraft] = useState(currentWeight.toFixed(1));
  const [error, setError] = useState<string | null>(null);

  const adjust = (delta: number) => {
    setError(null);
    const parsed = Number.parseFloat(draft.replace(",", "."));
    const base = Number.isFinite(parsed) ? parsed : currentWeight;
    const next = Math.min(200, Math.max(30, Math.round((base + delta) * 10) / 10));
    setDraft(next.toFixed(1));
  };

  const handleSubmit = () => {
    const parsed = Number.parseFloat(draft.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 30 || parsed > 200) {
      setError("Vui lòng nhập cân nặng hợp lệ (30 – 200 kg).");
      return;
    }
    onSave(parsed);
  };

  return (
    <>
        <div className="flex items-center justify-between pb-3">
          <div>
            <h2
              id="log-weight-title"
              className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
            >
              Ghi nhận cân nặng hôm nay
            </h2>
            <p className="text-[12px] leading-4 text-[#64748B] tabular-nums">
              Mốc gần nhất: {currentWeight.toFixed(1)} kg
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] transition-colors hover:bg-[#E2E8F0] hover:text-[#0F172A]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-3 py-3">
          <button
            type="button"
            aria-label="Giảm 0.1 kg"
            onClick={() => adjust(-0.1)}
            className="inline-flex size-12 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0] active:scale-95"
          >
            <Minus className="size-5" strokeWidth={2.2} aria-hidden="true" />
          </button>

          <label
            htmlFor="log-weight-input"
            className="flex items-baseline gap-1.5 rounded-[14px] border border-[#EAECEF] bg-[#F7F8FA] px-4 py-2"
          >
            <input
              id="log-weight-input"
              name="weightKg"
              type="text"
              inputMode="decimal"
              value={draft}
              onChange={(event) => {
                const normalized = event.target.value.replace(",", ".");
                if (/^\d*\.?\d*$/.test(normalized)) {
                  setError(null);
                  setDraft(normalized);
                }
              }}
              className="w-24 bg-transparent text-center text-[28px] leading-8 font-bold text-[#0F172A] tabular-nums focus:outline-none"
            />
            <span className="text-[15px] font-semibold text-[#64748B]">kg</span>
          </label>

          <button
            type="button"
            aria-label="Tăng 0.1 kg"
            onClick={() => adjust(0.1)}
            className="inline-flex size-12 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0] active:scale-95"
          >
            <Plus className="size-5" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {error ? (
          <p className="pb-2 text-center text-[13px] font-medium text-[#BA1A1A]">
            {error}
          </p>
        ) : null}

        <LoadingButton
          type="button"
          loading={isSaving}
          loadingText="Đang lưu..."
          onClick={handleSubmit}
          className="mt-2 min-h-[48px] w-full rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white hover:bg-[#006C49] active:scale-[0.98]"
        >
          Lưu cân nặng
        </LoadingButton>
    </>
  );
}
