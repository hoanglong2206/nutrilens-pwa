"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: GlobalErrorProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] items-center justify-center bg-[#F7F8FA] px-4">
      <div className="flex w-full flex-col items-center gap-4 rounded-[24px] border border-[#EAECEF] bg-white p-6 text-center shadow-card">
        <div className="flex size-14 items-center justify-center rounded-full bg-[#FFECEC] text-[#F43F5E]">
          <AlertTriangle className="size-7" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-[18px] leading-6 font-bold text-[#0F172A]">
            Đã xảy ra sự cố
          </h1>
          <p className="text-[13px] leading-[18px] text-[#64748B]">
            {error.message || "Không thể hiển thị nội dung lúc này. Vui lòng thử tải lại."}
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-[14px] font-semibold text-white shadow-fab transition-colors hover:bg-[#006C49] active:scale-[0.98]"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          <span>Tải lại trang</span>
        </button>
      </div>
    </div>
  );
}
