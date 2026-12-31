"use client";

import {
  ArrowLeft,
  Check,
  Clock,
  Pencil,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import type { MealSlot } from "@/stores";
import { MEAL_SLOT_OPTIONS, type MealDetailMode } from "../../types";

interface MealPhotoHeaderProps {
  mode: MealDetailMode;
  title: string;
  mealSlot: MealSlot;
  timeLabel: string;
  imageUrl?: string;
  onBack: () => void;
  onChangeTitle: (nextTitle: string) => void;
  onChangeMealSlot: (nextSlot: MealSlot) => void;
  onOpenDelete: () => void;
}

export function MealPhotoHeader({
  mode,
  title,
  mealSlot,
  timeLabel,
  imageUrl,
  onBack,
  onChangeTitle,
  onChangeMealSlot,
  onOpenDelete,
}: MealPhotoHeaderProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isSlotMenuOpen, setIsSlotMenuOpen] = useState(false);

  const slotLabel =
    MEAL_SLOT_OPTIONS.find((item) => item.value === mealSlot)?.label ??
    "Bữa trưa";

  return (
    <header className="relative h-[236px] w-full shrink-0 overflow-hidden bg-[#0F172A]">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={title}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#064E3B] via-[#0F172A] to-[#1E293B]">
          <UtensilsCrossed
            className="size-12 text-white/35"
            strokeWidth={1.6}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Scrim tối trên & dưới giúp nút và tiêu đề nổi rõ trên mọi ảnh món ăn */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/80"
        aria-hidden="true"
      />

      {/* Thanh nút nổi trên cùng */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 pt-[max(env(safe-area-inset-top,0px),12px)]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65 active:scale-95"
        >
          <ArrowLeft className="size-5" strokeWidth={2.2} aria-hidden="true" />
        </button>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSlotMenuOpen((prev) => !prev)}
            aria-expanded={isSlotMenuOpen}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[12px] leading-4 font-semibold text-white backdrop-blur-md transition-colors hover:bg-black/65 active:scale-95"
          >
            <Clock className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span className="tabular-nums">
              {slotLabel}
              {timeLabel ? ` • ${timeLabel}` : ""}
            </span>
          </button>

          {isSlotMenuOpen ? (
            <div
              role="menu"
              aria-label="Chọn buổi ăn"
              className="absolute top-12 right-0 z-30 min-w-[140px] rounded-[14px] border border-[#EAECEF] bg-white p-1.5 shadow-lg"
            >
              {MEAL_SLOT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onChangeMealSlot(option.value);
                    setIsSlotMenuOpen(false);
                  }}
                  className={`flex min-h-[38px] w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-[13px] font-medium ${
                    option.value === mealSlot
                      ? "bg-[#ECFDF5] font-semibold text-[#006C49]"
                      : "text-[#0F172A] hover:bg-[#F1F5F9]"
                  }`}
                >
                  <span>{option.label}</span>
                  {option.value === mealSlot ? (
                    <Check className="size-3.5 text-[#10B981]" aria-hidden="true" />
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}

          {mode === "edit" ? (
            <button
              type="button"
              onClick={onOpenDelete}
              aria-label="Xóa bữa ăn"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/45 text-[#FFECEC] backdrop-blur-md transition-colors hover:bg-[#BA1A1A] hover:text-white active:scale-95"
            >
              <Trash2 className="size-[18px]" strokeWidth={2.1} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Tiêu đề món ăn sửa trực tiếp */}
      <div className="absolute inset-x-0 bottom-6 z-10 px-4">
        {isEditingTitle ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setIsEditingTitle(false);
            }}
            className="flex items-center gap-2"
          >
            <label htmlFor="meal-title-inline-input" className="sr-only">
              Tên món ăn
            </label>
            <input
              id="meal-title-inline-input"
              name="mealTitle"
              type="text"
              autoFocus
              value={title}
              onChange={(event) => onChangeTitle(event.target.value)}
              onBlur={() => setIsEditingTitle(false)}
              className="min-h-[42px] min-w-0 flex-1 rounded-[12px] border border-white/40 bg-black/60 px-3 text-base font-bold text-white backdrop-blur-md focus:border-[#10B981] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Xong chỉnh sửa tên"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white"
            >
              <Check className="size-5" aria-hidden="true" />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <h1 className="min-w-0 truncate text-[22px] leading-[28px] font-bold tracking-[-0.35px] text-white drop-shadow-sm">
              {title}
            </h1>
            <button
              type="button"
              onClick={() => setIsEditingTitle(true)}
              aria-label="Chỉnh sửa tên món"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors hover:bg-white/30 active:scale-95"
            >
              <Pencil className="size-4" strokeWidth={2.1} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
