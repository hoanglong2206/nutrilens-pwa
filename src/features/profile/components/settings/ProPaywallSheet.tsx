"use client";

import { CheckCircle2, Crown, Sparkles, User, X } from "lucide-react";
import { useState } from "react";
import { AnimatedBottomSheet } from "@/components/ui/AnimatedBottomSheet";
import { cn } from "@/lib/utils";

interface ProPaywallSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function ProPaywallSheet({
  isOpen,
  onClose,
  onNotify,
}: ProPaywallSheetProps) {
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");

  return (
    <AnimatedBottomSheet
      open={isOpen}
      onClose={onClose}
      ariaLabelledBy="pro-paywall-title"
      backdropClassName="bg-[#0F172A]/50 backdrop-blur-[3px]"
      panelClassName="max-h-[92dvh]"
    >
        <div className="flex items-center justify-between pb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]"
          >
            <X className="size-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNotify("Chưa phát hiện gói đăng ký cũ trên thiết bị.")}
            className="text-[12px] font-semibold text-[#006C49] hover:underline"
          >
            Khôi phục gói
          </button>
        </div>

        <div className="flex flex-col gap-2 pb-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-r from-[#006C49] to-[#10B981] px-3 py-1 text-[11px] leading-[14px] font-semibold text-white">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>NutriLens Pro</span>
          </span>
          <h2
            id="pro-paywall-title"
            className="text-[22px] leading-[28px] font-bold tracking-[-0.35px] text-[#0F172A] text-balance"
          >
            Quét món không giới hạn, chuẩn hóa theo quán quen
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 rounded-[16px] border border-[#EAECEF] bg-[#F7F8FA] p-3.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#64748B]">
              <User className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-[#0F172A]">
                Gói Cá nhân (Hiện tại)
              </p>
              <p className="text-[12px] text-[#64748B]">
                Miễn phí • 100 lượt quét AI/tháng
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-[16px] border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4">
            <div className="flex items-center gap-2 text-[#006C49]">
              <Crown className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
              <span className="text-[14px] font-bold">
                Gói Pro — Đặc quyền đầy đủ
              </span>
            </div>
            <ul className="flex flex-col gap-2 text-[13px] leading-[18px] text-[#0F172A]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>Không giới hạn lượt quét AI mỗi tháng</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>Tự học khẩu phần &amp; quán quen cá nhân</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>Xuất báo cáo dinh dưỡng PDF / CSV chi tiết</span>
              </li>
            </ul>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Chọn gói nâng cấp"
          className="mt-4 grid grid-cols-2 gap-2.5"
        >
          <button
            type="button"
            role="radio"
            aria-checked={plan === "monthly"}
            onClick={() => setPlan("monthly")}
            className={cn(
              "flex flex-col items-start gap-1 rounded-[16px] border p-3.5 text-left transition-all",
              plan === "monthly"
                ? "border-[#10B981] bg-[#ECFDF5]/70 ring-1 ring-[#10B981]"
                : "border-[#EAECEF] bg-white",
            )}
          >
            <span className="text-[13px] font-semibold text-[#0F172A]">
              Theo tháng
            </span>
            <span className="text-[18px] leading-6 font-bold text-[#0F172A] tabular-nums">
              49.000đ
            </span>
            <span className="text-[11px] text-[#64748B]">Thanh toán mỗi tháng</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={plan === "yearly"}
            onClick={() => setPlan("yearly")}
            className={cn(
              "relative flex flex-col items-start gap-1 rounded-[16px] border p-3.5 text-left transition-all",
              plan === "yearly"
                ? "border-[#10B981] bg-[#ECFDF5]/70 ring-1 ring-[#10B981]"
                : "border-[#EAECEF] bg-white",
            )}
          >
            <span className="absolute -top-2.5 right-2.5 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-white">
              -34%
            </span>
            <span className="text-[13px] font-semibold text-[#0F172A]">
              Theo năm
            </span>
            <span className="text-[18px] leading-6 font-bold text-[#0F172A] tabular-nums">
              390.000đ
            </span>
            <span className="text-[11px] text-[#006C49] font-medium tabular-nums">
              ~32.500đ/tháng
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onNotify("Cổng thanh toán Pro sẽ được kích hoạt ở giai đoạn mở bán.");
          }}
          className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10B981] px-4 py-3 text-[15px] font-semibold text-white shadow-fab transition-colors hover:bg-[#006C49] active:scale-[0.98]"
        >
          Dùng thử 7 ngày miễn phí
        </button>
    </AnimatedBottomSheet>
  );
}
