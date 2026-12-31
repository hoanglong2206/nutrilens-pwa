"use client";

import { ArrowLeft, Camera, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_ROUTES } from "@/constant/routes";

interface LoginScreenProps {
  isSingleUserMode?: boolean;
}

export function LoginScreen({ isSingleUserMode = true }: LoginScreenProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const handleOtpSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setNotice("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    setNotice(
      "Chế độ đăng nhập Email OTP sẽ kích hoạt khi bật Supabase Auth (SINGLE_USER_MODE=false).",
    );
  };

  const handleSocialPlaceholder = (provider: string) => {
    setNotice(
      `Đăng nhập bằng ${provider} sẽ kích hoạt khi chuyển sang chế độ đa người dùng.`,
    );
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#F7F8FA] px-4 pt-[max(env(safe-area-inset-top,0px),12px)] pb-[max(env(safe-area-inset-bottom,0px),20px)] text-[#0F172A]">
      <header className="flex items-center justify-between py-2">
        <button
          type="button"
          onClick={() =>
            typeof window !== "undefined" && window.history.length > 1
              ? router.back()
              : router.push(APP_ROUTES.HOME)
          }
          aria-label="Quay lại"
          className="inline-flex size-11 items-center justify-center rounded-full border border-[#EAECEF] bg-white text-[#0F172A] shadow-card active:scale-95"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>

        <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] leading-[14px] font-semibold text-[#006C49]">
          NutriLens Cloud
        </span>
      </header>

      <main className="flex flex-1 flex-col justify-center gap-6 py-4">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex size-16 items-center justify-center rounded-[20px] bg-[#10B981] text-white shadow-fab">
            <Camera className="size-8" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A]">
            Đồng bộ nhật ký dinh dưỡng
          </h1>
          <p className="max-w-[300px] text-[14px] leading-5 text-[#64748B]">
            Sao lưu lịch sử bữa ăn và cân nặng an toàn trên mọi thiết bị iOS và
            web.
          </p>
        </div>

        {isSingleUserMode ? (
          <div className="flex flex-col gap-3 rounded-[20px] border border-[#A7F3D0] bg-[#ECFDF5] p-4">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-[#10B981]"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[#002113]">
                  Đang bật chế độ Cá nhân
                </p>
                <p className="mt-0.5 text-[12px] leading-4 text-[#006C49]">
                  Bạn có thể sử dụng toàn bộ tính năng ngay mà không cần đăng
                  nhập.
                </p>
              </div>
            </div>
            <Link
              href={APP_ROUTES.HOME}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#006C49] active:scale-[0.98]"
            >
              Vào ứng dụng ngay
            </Link>
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <button
            type="button"
            onClick={() => handleSocialPlaceholder("Apple")}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] px-4 py-2.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-92 active:scale-[0.98]"
          >
            <span>Tiếp tục với Apple</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialPlaceholder("Google")}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#EAECEF] bg-white px-4 py-2.5 text-[14px] font-semibold text-[#0F172A] transition-colors hover:bg-[#F7F8FA] active:scale-[0.98]"
          >
            <span>Tiếp tục với Google</span>
          </button>

          <div className="flex items-center gap-3 py-1">
            <div className="h-px flex-1 bg-[#EAECEF]" />
            <span className="text-[12px] font-medium text-[#64748B]">
              hoặc dùng Email
            </span>
            <div className="h-px flex-1 bg-[#EAECEF]" />
          </div>

          <form onSubmit={handleOtpSubmit} className="flex flex-col gap-2.5">
            <label htmlFor="auth-email-input" className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Địa chỉ Email
              </span>
              <input
                id="auth-email-input"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="ban@vi-du.com"
                value={email}
                onChange={(event) => {
                  setNotice(null);
                  setEmail(event.target.value);
                }}
                className="min-h-[44px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </label>

            <button
              type="submit"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-[14px] font-semibold text-[#006C49] transition-colors hover:bg-[#D1FAE5] active:scale-[0.98]"
            >
              <Mail className="size-4" aria-hidden="true" />
              <span>Gửi mã xác nhận OTP</span>
            </button>
          </form>

          {notice ? (
            <p
              role="status"
              className="rounded-[12px] bg-[#F7F8FA] px-3 py-2 text-center text-[12px] leading-4 font-medium text-[#64748B]"
            >
              {notice}
            </p>
          ) : null}
        </div>
      </main>

      <footer className="pt-2 text-center text-[12px] leading-4 text-[#64748B]">
        Bằng việc tiếp tục, bạn đồng ý với{" "}
        <span className="font-semibold text-[#0F172A]">Điều khoản</span> &amp;{" "}
        <span className="font-semibold text-[#0F172A]">Bảo mật</span>.
      </footer>
    </div>
  );
}
