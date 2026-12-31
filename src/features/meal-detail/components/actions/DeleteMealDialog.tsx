"use client";

import { Trash2 } from "lucide-react";
import { LoadingButton } from "@/components/loading";
import { AnimatedDialog } from "@/components/ui/AnimatedDialog";

interface DeleteMealDialogProps {
  isOpen: boolean;
  mealTitle: string;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteMealDialog({
  isOpen,
  mealTitle,
  isDeleting = false,
  onCancel,
  onConfirm,
}: DeleteMealDialogProps) {
  return (
    <AnimatedDialog
      open={isOpen}
      onClose={onCancel}
      ariaLabelledBy="delete-meal-dialog-title"
      backdropClassName="bg-[#0F172A]/50"
      panelClassName="p-5"
    >
      <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-[#FFECEC] text-[#DC2626]">
        <Trash2 className="size-7" strokeWidth={2} aria-hidden="true" />
      </div>

      <h2
        id="delete-meal-dialog-title"
        className="text-[17px] leading-[22px] font-semibold text-[#0F172A]"
      >
        Xóa bữa ăn này?
      </h2>
      <p className="mt-1.5 text-[13px] leading-[18px] text-[#64748B]">
        Bữa <strong className="text-[#0F172A]">&ldquo;{mealTitle}&rdquo;</strong>{" "}
        sẽ bị xóa khỏi nhật ký và không thể hoàn tác.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={isDeleting}
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-4 py-2.5 text-[14px] font-semibold text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-60"
        >
          Giữ lại
        </button>
        <LoadingButton
          type="button"
          loading={isDeleting}
          loadingText="Đang xóa..."
          onClick={onConfirm}
          className="min-h-[44px] rounded-full bg-[#DC2626] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#B91C1C]"
        >
          Xóa bữa ăn
        </LoadingButton>
      </div>
    </AnimatedDialog>
  );
}
