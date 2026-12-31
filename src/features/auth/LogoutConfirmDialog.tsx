"use client";

import { LogOut } from "lucide-react";
import { AnimatedDialog } from "@/components/ui/AnimatedDialog";

interface LogoutConfirmDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmDialog({
  isOpen,
  onCancel,
  onConfirm,
}: LogoutConfirmDialogProps) {
  return (
    <AnimatedDialog
      open={isOpen}
      onClose={onCancel}
      ariaLabelledBy="logout-dialog-title"
      backdropClassName="bg-[#0F172A]/50"
      panelClassName="p-5"
    >
      <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-[#FFECEC] text-[#DC2626]">
        <LogOut className="size-6" strokeWidth={2.1} aria-hidden="true" />
      </div>

      <h2
        id="logout-dialog-title"
        className="text-[17px] leading-[22px] font-bold text-[#0F172A]"
      >
        Đăng xuất khỏi NutriLens?
      </h2>
      <p className="mt-1.5 text-[13px] leading-[18px] text-[#64748B]">
        Dữ liệu lưu trên đám mây vẫn được giữ nguyên. Phiên cục bộ trên thiết bị
        này sẽ được đặt lại.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-4 py-2.5 text-[14px] font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
        >
          Ở lại
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#DC2626] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#B91C1C]"
        >
          Đăng xuất
        </button>
      </div>
    </AnimatedDialog>
  );
}
