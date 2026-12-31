"use client";

import { PlusSquare, Share, X } from "lucide-react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";

interface PwaInstallGuideSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PwaInstallGuideSheet({
  isOpen,
  onClose,
}: PwaInstallGuideSheetProps) {
  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="pwa-guide-title"
    >
        <div className="flex items-start justify-between gap-2 pb-4">
          <div>
            <h2
              id="pwa-guide-title"
              className="text-[17px] leading-[22px] font-bold text-[#0F172A]"
            >
              Thêm NutriLens vào iPhone
            </h2>
            <p className="mt-0.5 text-[12px] leading-4 text-[#64748B]">
              Mở nhanh toàn màn hình không cần thanh địa chỉ Safari
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3.5 rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] p-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[#ECFDF5] text-[#006C49]">
              <Share className="size-6" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] leading-[14px] font-semibold tracking-[0.4px] text-[#006C49]">
                BƯỚC 1
              </span>
              <p className="mt-0.5 text-[14px] leading-5 font-medium text-[#0F172A]">
                Chạm biểu tượng <strong>Chia sẻ</strong> ở thanh công cụ phía dưới Safari.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] p-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[#ECFDF5] text-[#006C49]">
              <PlusSquare className="size-6" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] leading-[14px] font-semibold tracking-[0.4px] text-[#006C49]">
                BƯỚC 2
              </span>
              <p className="mt-0.5 text-[14px] leading-5 font-medium text-[#0F172A]">
                Cuộn xuống và chọn <strong>Thêm vào MH chính</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] p-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-[#10B981] text-[15px] font-bold text-white shadow-sm">
              NL
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] leading-[14px] font-semibold tracking-[0.4px] text-[#006C49]">
                BƯỚC 3
              </span>
              <p className="mt-0.5 text-[14px] leading-5 font-medium text-[#0F172A]">
                Bấm <strong>Thêm</strong> ở góc trên phải để dùng như app iOS thật.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
        >
          Đã hiểu
        </button>
    </AnimatedBottomSheet>
  );
}
