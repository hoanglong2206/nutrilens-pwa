"use client";

import { AlertCircle, Lock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoadingButton } from "@/components/loading";
import { ADMIN_ROUTES } from "@/constant/routes";
import { ApiClientError } from "@/lib/axios/client";
import { adminService } from "../services/admin.service";

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!password.trim() || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      await adminService.login(password);
      router.push(ADMIN_ROUTES.OVERVIEW);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Không thể đăng nhập quản trị lúc này.");
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F7F8FA] px-4 py-12">
      <div className="w-full max-w-[400px] rounded-[24px] border border-[#EAECEF] bg-white p-8 shadow-card">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-[18px] bg-[#10B981] text-white shadow-fab">
            <ShieldCheck className="size-7" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[22px] leading-7 font-bold tracking-[-0.3px] text-[#0F172A]">
              NutriLens Admin
            </h1>
            <p className="mt-1 text-[13px] leading-5 text-[#64748B]">
              Trung tâm vận hành AI, chi phí Token & từ điển dinh dưỡng
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 flex flex-col gap-4">
          <label htmlFor="admin-password-input" className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-[#0F172A]">
              Mật khẩu quản trị
            </span>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="admin-password-input"
                name="password"
                type="password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(event) => {
                  setError(null);
                  setPassword(event.target.value);
                }}
                placeholder="Nhập ADMIN_PASSWORD..."
                className="min-h-[46px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] pr-3.5 pl-10 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>
          </label>

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[12px] border border-[#FCA5A5] bg-[#FFECEC] px-3 py-2.5 text-[12px] leading-4 font-medium text-[#7F1D1D]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <LoadingButton
            type="submit"
            loading={isSubmitting}
            loadingText="Đang xác thực..."
            disabled={!password.trim()}
            className="min-h-[48px] w-full rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white shadow-fab hover:bg-[#006C49] active:scale-[0.98]"
          >
            Đăng nhập bảng điều khiển
          </LoadingButton>
        </form>

        <p className="mt-5 text-center text-[11px] leading-4 text-[#94A3B8]">
          Phiên được ký bằng HMAC-SHA256 (<code className="font-mono text-[#64748B]">HttpOnly</code> cookie), độc lập với{" "}
          <code className="font-mono text-[#64748B]">SINGLE_USER_MODE</code>.
        </p>
      </div>
    </div>
  );
}
