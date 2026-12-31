"use client";

import { Camera, ImageIcon, Loader2 } from "lucide-react";

interface FallbackCaptureViewProps {
  isInitializing: boolean;
  notice: string | null;
  onOpenCamera: () => void;
  onOpenGallery: () => void;
}

export function FallbackCaptureView({
  isInitializing,
  notice,
  onOpenCamera,
  onOpenGallery,
}: FallbackCaptureViewProps) {
  if (isInitializing) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 pb-28 text-center text-white">
        <div className="flex size-12 items-center justify-center rounded-full bg-white/10 backdrop-blur-md">
          <Loader2
            className="size-6 animate-spin text-[#34D399]"
            aria-hidden="true"
          />
        </div>
        <p className="text-[14px] leading-5 font-medium text-white/90">
          Đang mở camera sau...
        </p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 pb-36 text-center">
      <div className="flex w-full max-w-[310px] flex-col items-center gap-4 rounded-[20px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-md">
        <div className="flex size-14 items-center justify-center rounded-full bg-[#10B981]/20 text-[#34D399]">
          <Camera className="size-7" strokeWidth={2} aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-[17px] leading-[22px] font-semibold text-white">
            Chụp hoặc chọn ảnh bữa ăn
          </h1>
          <p className="text-[13px] leading-[18px] text-white/75">
            {notice ??
              "Bạn có thể chụp ảnh bằng camera điện thoại hoặc chọn ảnh món ăn có sẵn trong máy."}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenCamera}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-4 py-2.5 text-[14px] font-semibold text-white shadow-fab transition-colors hover:bg-[#059669] active:scale-[0.98]"
          >
            <Camera className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
            <span>Mở camera chụp ảnh</span>
          </button>

          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-white/20 active:scale-[0.98]"
          >
            <ImageIcon className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            <span>Chọn từ thư viện ảnh</span>
          </button>
        </div>
      </div>
    </div>
  );
}
