"use client";

import { Camera, UtensilsCrossed } from "lucide-react";

interface PresetEmptyStateProps {
  onStartScan: () => void;
}

export function PresetEmptyState({ onStartScan }: PresetEmptyStateProps) {
  return (
    <section aria-label="Trạng thái trống món quen">
      <article className="flex flex-col items-center gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-6 text-center shadow-card">
        <div className="flex size-16 items-center justify-center rounded-full bg-[#ECFDF5] text-[#006C49]">
          <UtensilsCrossed className="size-7" strokeWidth={2} aria-hidden="true" />
        </div>

        <div className="flex max-w-[290px] flex-col gap-1">
          <h2 className="text-[15px] leading-5 font-bold text-[#0F172A]">
            Chưa có Món quen nào
          </h2>
          <p className="text-[13px] leading-[18px] text-[#64748B]">
            Các món bạn ăn lặp lại từ 2 lần trở lên (hoặc bấm Lưu món quen sau
            khi chụp) sẽ tự động xuất hiện tại đây để ghi nhanh 1 chạm.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartScan}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#10B981] px-5 py-2.5 text-[14px] leading-[18px] font-semibold text-white transition-colors duration-150 hover:bg-[#006C49] active:scale-95"
        >
          <Camera className="size-4" strokeWidth={2.2} aria-hidden="true" />
          <span>Chụp bữa ăn đầu tiên</span>
        </button>
      </article>
    </section>
  );
}
