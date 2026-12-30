"use client";

import { Camera, CheckCircle2, PlusSquare, Share } from "lucide-react";
import { useIsStandalonePwa } from "@/hooks";
import type { CameraPermissionStatus } from "../../types";

interface Step6PwaInstallProps {
  cameraStatus: CameraPermissionStatus;
  onRequestCamera: () => Promise<void>;
}

export function Step6PwaInstall({
  cameraStatus,
  onRequestCamera,
}: Step6PwaInstallProps) {
  const { isStandalone } = useIsStandalonePwa();

  return (
    <div className="flex flex-1 flex-col gap-4 pb-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A] text-balance">
            Mở nhanh như ứng dụng iOS
          </h1>
          {isStandalone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] font-semibold text-[#006C49]">
              <CheckCircle2 className="size-3.5 text-[#10B981]" aria-hidden="true" />
              <span>Đã cài PWA</span>
            </span>
          ) : null}
        </div>
        <p className="text-[14px] leading-5 text-[#64748B]">
          Lưu NutriLens ra màn hình chính để chụp món ăn chỉ với 1 chạm.
        </p>
      </div>

      {/* Card hướng dẫn 2 bước ghim PWA Safari */}
      <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#ECFDF5] text-[#006C49]">
            <Share className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] leading-5 font-semibold text-[#0F172A]">
              1. Chạm biểu tượng Chia sẻ
            </span>
            <span className="text-[13px] leading-[18px] text-[#64748B]">
              Ở thanh dưới cùng trình duyệt Safari
            </span>
          </div>
        </div>

        <div className="h-px bg-[#EAECEF]" />

        <div className="flex items-center gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#ECFDF5] text-[#006C49]">
            <PlusSquare className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] leading-5 font-semibold text-[#0F172A]">
              2. Chọn “Thêm vào MH chính”
            </span>
            <span className="text-[13px] leading-[18px] text-[#64748B]">
              Hiển thị toàn màn hình, không cần App Store
            </span>
          </div>
        </div>
      </article>

      {/* Thẻ cấp quyền Camera tự xuống dòng gọn gàng */}
      <button
        type="button"
        onClick={() => {
          void onRequestCamera();
        }}
        className="flex w-full items-start gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 text-left shadow-card transition-colors hover:bg-[#F1F5F9]/60 focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none"
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#006C49]">
          <Camera className="size-5" strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[15px] leading-5 font-semibold text-[#0F172A]">
              Cấp quyền Camera
            </span>
            {cameraStatus === "granted" ? (
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#006C49]">
                Đã cấp quyền
              </span>
            ) : cameraStatus === "denied" ? (
              <span className="rounded-full bg-[#FFEEDE] px-2 py-0.5 text-[11px] font-semibold text-[#2A1700]">
                Sẽ hỏi khi chụp
              </span>
            ) : null}
          </div>
          <p className="text-[13px] leading-[18px] text-[#64748B]">
            Bật ở bước tiếp theo để AI tự động nhận diện món ăn trong 3 giây.
          </p>
        </div>
      </button>
    </div>
  );
}
