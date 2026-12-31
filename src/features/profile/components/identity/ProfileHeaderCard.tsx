"use client";

import { ChevronRight } from "lucide-react";

interface ProfileHeaderCardProps {
  initials: string;
  displayName: string;
  goalLabel: string;
  heightCm: number;
  weightKg: number;
  targetCalories: number;
  onEdit: () => void;
}

export function ProfileHeaderCard({
  initials,
  displayName,
  goalLabel,
  heightCm,
  weightKg,
  targetCalories,
  onEdit,
}: ProfileHeaderCardProps) {
  return (
    <section aria-label="Thông tin cá nhân">
      <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[17px] font-bold text-[#006C49]">
              {initials}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="truncate text-[17px] leading-[22px] font-bold tracking-[-0.15px] text-[#0F172A]">
                {displayName}
              </h2>
              <span className="inline-flex items-center self-start rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49]">
                {goalLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-0.5 rounded-full px-2.5 py-1 text-[13px] leading-4 font-semibold text-[#006C49] transition-colors hover:bg-[#ECFDF5] active:scale-95"
          >
            <span>Sửa</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-3 divide-x divide-[#EAECEF] border-t border-[#EAECEF] pt-3.5 text-center">
          <div className="flex flex-col gap-0.5 px-1">
            <span className="text-[15px] leading-5 font-bold text-[#0F172A] tabular-nums">
              {heightCm} cm
            </span>
            <span className="text-[11px] leading-[14px] font-medium text-[#64748B]">
              Chiều cao
            </span>
          </div>

          <div className="flex flex-col gap-0.5 px-1">
            <span className="text-[15px] leading-5 font-bold text-[#0F172A] tabular-nums">
              {weightKg.toFixed(1)} kg
            </span>
            <span className="text-[11px] leading-[14px] font-medium text-[#64748B]">
              Hiện tại
            </span>
          </div>

          <div className="flex flex-col gap-0.5 px-1">
            <span className="text-[15px] leading-5 font-bold text-[#0F172A] tabular-nums">
              {targetCalories.toLocaleString("en-US")} kcal
            </span>
            <span className="text-[11px] leading-[14px] font-medium text-[#64748B]">
              TDEE mục tiêu
            </span>
          </div>
        </div>
      </article>
    </section>
  );
}
