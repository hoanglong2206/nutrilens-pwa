"use client";

import { BookmarkPlus, RotateCcw } from "lucide-react";
import { LoadingButton } from "@/components/loading";
import type { MealDetailMode } from "../../types";

interface MealDetailFooterProps {
  mode: MealDetailMode;
  isSavingMeal?: boolean;
  isSavingPreset?: boolean;
  isRepeatingMeal?: boolean;
  onSavePreset: () => void;
  onSaveMeal: () => void;
  onRepeatToday: () => void;
  onUpdateMeal: () => void;
}

export function MealDetailFooter({
  mode,
  isSavingMeal = false,
  isSavingPreset = false,
  isRepeatingMeal = false,
  onSavePreset,
  onSaveMeal,
  onRepeatToday,
  onUpdateMeal,
}: MealDetailFooterProps) {
  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-[430px] items-center gap-2.5 border-t border-[#EAECEF] bg-white/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom,0px),14px)] backdrop-blur-md">
      {mode === "create" ? (
        <>
          <LoadingButton
            type="button"
            loading={isSavingPreset}
            loadingText="Đang lưu..."
            onClick={onSavePreset}
            className="min-h-[48px] shrink-0 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-[14px] font-semibold text-[#006C49] hover:bg-[#D1FAE5] active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-1.5">
              <BookmarkPlus
                className="size-[18px]"
                strokeWidth={2.1}
                aria-hidden="true"
              />
              <span>Lưu món quen</span>
            </span>
          </LoadingButton>
          <LoadingButton
            type="button"
            loading={isSavingMeal}
            loadingText="Đang lưu..."
            onClick={onSaveMeal}
            className="min-h-[48px] min-w-0 flex-1 rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white shadow-fab hover:bg-[#006C49] active:scale-[0.98]"
          >
            Lưu bữa ăn
          </LoadingButton>
        </>
      ) : (
        <>
          <LoadingButton
            type="button"
            loading={isRepeatingMeal}
            loadingText="Đang ghi..."
            onClick={onRepeatToday}
            className="min-h-[48px] shrink-0 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-[14px] font-semibold text-[#006C49] hover:bg-[#D1FAE5] active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw
                className="size-4"
                strokeWidth={2.3}
                aria-hidden="true"
              />
              <span>Ăn lại hôm nay</span>
            </span>
          </LoadingButton>
          <LoadingButton
            type="button"
            loading={isSavingMeal}
            loadingText="Đang cập nhật..."
            onClick={onUpdateMeal}
            className="min-h-[48px] min-w-0 flex-1 rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white shadow-fab hover:bg-[#006C49] active:scale-[0.98]"
          >
            Cập nhật
          </LoadingButton>
        </>
      )}
    </footer>
  );
}
