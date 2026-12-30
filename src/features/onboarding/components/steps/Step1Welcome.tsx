"use client";

import { Droplets } from "lucide-react";

interface Step1WelcomeProps {
  isLoginNoticeOpen: boolean;
  onCloseLoginNotice: () => void;
  onEnterAsExistingUser: () => void;
}

export function Step1Welcome({
  isLoginNoticeOpen,
  onCloseLoginNotice,
  onEnterAsExistingUser,
}: Step1WelcomeProps) {
  return (
    <div className="flex flex-1 flex-col gap-5 pb-4">
      <div className="relative h-80 w-full overflow-hidden rounded-[20px] border border-[#EAECEF] bg-white shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/com-tam-welcome.jpg"
          alt="Đĩa cơm tấm sườn nướng với cơm trắng và mỡ hành"
          className="h-full w-full object-cover"
        />

        {/* Nhãn nổi 1: Cơm trắng 150g */}
        <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white/92 px-3 py-1.5 shadow-sm backdrop-blur-xs">
          <span
            className="size-2 shrink-0 rounded-full bg-[#F59E0B]"
            aria-hidden="true"
          />
          <span className="text-[12px] leading-[14px] font-semibold text-[#0F172A] tabular-nums">
            Cơm trắng 150g
          </span>
        </div>

        {/* Nhãn nổi 2: Sườn nướng 120g */}
        <div className="absolute top-20 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white/92 px-3 py-1.5 shadow-sm backdrop-blur-xs">
          <span
            className="size-2 shrink-0 rounded-full bg-[#4F46E5]"
            aria-hidden="true"
          />
          <span className="text-[12px] leading-[14px] font-semibold text-[#0F172A] tabular-nums">
            Sườn nướng 120g
          </span>
        </div>

        {/* Nhãn nổi 3: Mỡ hành +90 kcal */}
        <div className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-[#F43F5E] bg-[#FFECEC]/95 px-3 py-1.5 shadow-sm backdrop-blur-xs">
          <Droplets
            className="size-3.5 shrink-0 text-[#F43F5E]"
            strokeWidth={2.3}
            aria-hidden="true"
          />
          <span className="text-[12px] leading-[14px] font-semibold text-[#40000D] tabular-nums">
            Mỡ hành +90 kcal
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-[#0F172A] text-balance">
          Chụp 1 tấm, rõ ngay Macro
        </h1>
        <p className="text-[14px] leading-5 text-[#64748B]">
          AI nhận diện món Việt chuẩn xác từng thành phần, tự động ước lượng dầu
          mỡ ẩn chỉ trong 3 giây.
        </p>
      </div>

      {isLoginNoticeOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-notice-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/40 backdrop-blur-[2px]"
          onClick={onCloseLoginNotice}
        >
          <div
            className="w-full max-w-[430px] rounded-t-[20px] border-t border-[#EAECEF] bg-white p-5 pb-[max(env(safe-area-inset-bottom,0px),20px)] shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E2E8F0]" />
            <h2
              id="login-notice-title"
              className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
            >
              Đồng bộ tài khoản sắp ra mắt
            </h2>
            <p className="mt-1.5 text-[14px] leading-5 text-[#64748B]">
              Hiện tại NutriLens AI lưu dữ liệu an toàn ngay trên thiết bị iOS
              của bạn mà không cần đăng nhập. Bạn có thể vào thẳng màn hình
              chính hoặc thiết lập nhanh trong 30 giây.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onEnterAsExistingUser}
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
              >
                Vào màn hình chính
              </button>
              <button
                type="button"
                onClick={onCloseLoginNotice}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full text-[14px] font-semibold text-[#64748B] hover:text-[#0F172A]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
