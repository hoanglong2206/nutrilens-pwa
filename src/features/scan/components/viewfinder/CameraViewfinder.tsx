"use client";

import type { RefObject } from "react";
import type { ScanMode } from "../../types";

interface CameraViewfinderProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  mode: ScanMode;
  isActive: boolean;
}

export function CameraViewfinder({
  videoRef,
  mode,
  isActive,
}: CameraViewfinderProps) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#020617]">
      <video
        ref={videoRef}
        playsInline
        autoPlay
        muted
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          isActive ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Gradient scrim giúp nút & hướng dẫn trên/dưới luôn rõ trên nền ảnh sáng */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 via-black/30 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
        aria-hidden="true"
      />

      {/* Khung căn giữa (món ăn hoặc mã vạch) */}
      {isActive ? (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center px-8 pb-28"
          aria-hidden="true"
        >
          {mode === "barcode" ? (
            <div className="relative h-40 w-full max-w-[290px] rounded-[20px] border border-white/25 bg-white/5">
              <span className="absolute -top-0.5 -left-0.5 size-7 rounded-tl-[20px] border-t-[3px] border-l-[3px] border-[#10B981]" />
              <span className="absolute -top-0.5 -right-0.5 size-7 rounded-tr-[20px] border-t-[3px] border-r-[3px] border-[#10B981]" />
              <span className="absolute -bottom-0.5 -left-0.5 size-7 rounded-bl-[20px] border-b-[3px] border-l-[3px] border-[#10B981]" />
              <span className="absolute -right-0.5 -bottom-0.5 size-7 rounded-br-[20px] border-r-[3px] border-b-[3px] border-[#10B981]" />
              <div className="absolute inset-x-4 top-1/2 h-[2px] -translate-y-1/2 bg-[#10B981]/85 shadow-[0_0_12px_rgba(16,185,129,0.9)]" />
            </div>
          ) : (
            <div className="relative aspect-square w-full max-w-[280px]">
              <span className="absolute top-0 left-0 size-8 rounded-tl-[20px] border-t-[3px] border-l-[3px] border-white/85" />
              <span className="absolute top-0 right-0 size-8 rounded-tr-[20px] border-t-[3px] border-r-[3px] border-white/85" />
              <span className="absolute bottom-0 left-0 size-8 rounded-bl-[20px] border-b-[3px] border-l-[3px] border-white/85" />
              <span className="absolute right-0 bottom-0 size-8 rounded-br-[20px] border-r-[3px] border-b-[3px] border-white/85" />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
