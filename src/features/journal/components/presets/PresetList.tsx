"use client";

import {
  Bookmark,
  BookmarkX,
  EyeOff,
  Loader2,
  Plus,
  Repeat2,
  Utensils,
} from "lucide-react";
import type { MealPreset } from "@/stores";
import type { JournalPresetViewItem } from "../../types";

interface PresetListProps {
  presets: readonly JournalPresetViewItem[];
  pendingLogId?: string | null;
  pendingRemoveId?: string | null;
  onQuickLog: (preset: MealPreset) => void;
  onRemovePreset: (preset: JournalPresetViewItem) => void;
}

export function PresetList({
  presets,
  pendingLogId,
  pendingRemoveId,
  onQuickLog,
  onRemovePreset,
}: PresetListProps) {
  if (presets.length === 0) {
    return (
      <div className="rounded-[16px] border border-[#EAECEF] bg-white p-5 text-center shadow-card">
        <p className="text-[14px] leading-5 font-medium text-[#64748B]">
          Không có món quen nào khớp từ khóa tìm kiếm.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {presets.map((preset) => (
        <article
          key={preset.id}
          className="flex items-center gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-3 shadow-card"
        >
          {preset.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preset.imageUrl}
              alt={preset.title}
              width={56}
              height={56}
              className="size-14 shrink-0 rounded-[12px] border border-[#EAECEF] object-cover"
            />
          ) : (
            <div
              className="flex size-14 shrink-0 items-center justify-center rounded-[12px] border border-[#EAECEF] bg-[#ECFDF5] text-[#006C49]"
              aria-hidden="true"
            >
              <Utensils className="size-6" />
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5">
              <h2 className="truncate text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]">
                {preset.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] leading-4 font-semibold text-[#0F172A] tabular-nums">
                {preset.totals.calories.toLocaleString("en-US")} kcal
              </span>

              {preset.source === "pinned" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#EAECEF] bg-[#F1F5F9] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#0F172A]">
                  <Bookmark className="size-2.5 text-[#006C49]" aria-hidden="true" />
                  <span>
                    Đã ghim
                    {preset.frequencyCount >= 2 ? (
                      <span className="tabular-nums">
                        {" "}
                        • {preset.frequencyCount} lần
                      </span>
                    ) : null}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49] tabular-nums">
                  <Repeat2 className="size-2.5" aria-hidden="true" />
                  <span>Ăn {preset.frequencyCount} lần</span>
                </span>
              )}

              {preset.placeTag ? (
                <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] leading-[14px] font-medium text-[#64748B]">
                  {preset.placeTag}
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
              <span className="inline-flex items-center rounded-full bg-[#F2EFFF] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#0F0069]">
                Đạm {preset.totals.protein}g
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FFEEDE] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#2A1700]">
                Tinh bột {preset.totals.carbs}g
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FFECEC] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#40000D]">
                Chất béo {preset.totals.fat}g
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={pendingRemoveId === preset.id}
              aria-busy={pendingRemoveId === preset.id || undefined}
              aria-label={
                preset.source === "pinned"
                  ? `Bỏ ghim ${preset.title}`
                  : `Ẩn ${preset.title} khỏi món quen`
              }
              title={preset.source === "pinned" ? "Bỏ ghim" : "Ẩn món"}
              onClick={() => onRemovePreset(preset)}
              className="inline-flex size-9 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#64748B] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pendingRemoveId === preset.id ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : preset.source === "pinned" ? (
                <BookmarkX className="size-4" aria-hidden="true" />
              ) : (
                <EyeOff className="size-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              disabled={pendingLogId === preset.id}
              aria-busy={pendingLogId === preset.id || undefined}
              aria-label={`Ghi nhận nhanh ${preset.title}`}
              onClick={() => onQuickLog(preset.sourcePreset)}
              className="inline-flex size-11 items-center justify-center rounded-full bg-[#10B981] text-white shadow-sm transition-transform duration-150 hover:bg-[#006C49] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed disabled:opacity-75"
            >
              {pendingLogId === preset.id ? (
                <Loader2
                  className="size-5 animate-spin"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              ) : (
                <Plus className="size-5" strokeWidth={2.4} aria-hidden="true" />
              )}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
