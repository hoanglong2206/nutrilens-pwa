"use client";

import { Check, ImageIcon, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShutterDockProps {
  disabled: boolean;
  isNoteOpen: boolean;
  hasNote: boolean;
  onOpenGallery: () => void;
  onCapture: () => void;
  onToggleNote: () => void;
}

export function ShutterDock({
  disabled,
  isNoteOpen,
  hasNote,
  onOpenGallery,
  onCapture,
  onToggleNote,
}: ShutterDockProps) {
  // 4 trạng thái thông minh cho nút Ghi chú ở góc dưới phải
  const noteState = isNoteOpen
    ? hasNote
      ? "save" // Trạng thái 3: đang mở & có chữ -> Check / Lưu (Emerald sáng)
      : "close" // Trạng thái 2: đang mở & rỗng -> X / Đóng
    : hasNote
      ? "saved" // Trạng thái 4: đang đóng & đã lưu ghi chú -> Pencil viền Emerald + chấm xanh
      : "idle"; // Trạng thái 1: đang đóng & rỗng -> Pencil nghỉ

  const noteLabel =
    noteState === "save" ? "Lưu" : noteState === "close" ? "Đóng" : "Ghi chú";

  const noteAriaLabel =
    noteState === "save"
      ? "Lưu ghi chú"
      : noteState === "close"
        ? "Đóng ô ghi chú"
        : noteState === "saved"
          ? "Chỉnh sửa ghi chú"
          : "Ghi chú nhanh";

  return (
    <div className="flex items-center justify-around px-6 pt-1">
      <button
        type="button"
        onClick={onOpenGallery}
        disabled={disabled}
        aria-label="Chọn ảnh từ thư viện"
        className="flex flex-col items-center gap-1 text-white/90 transition-opacity hover:opacity-100 disabled:opacity-40"
      >
        <span className="inline-flex size-12 items-center justify-center rounded-full border border-white/25 bg-black/50 backdrop-blur-md active:scale-95">
          <ImageIcon className="size-5" strokeWidth={2} aria-hidden="true" />
        </span>
        <span className="text-[11px] leading-[14px] font-medium">Thư viện</span>
      </button>

      <button
        type="button"
        onClick={onCapture}
        disabled={disabled}
        aria-label="Chụp ảnh bữa ăn"
        className="group relative flex size-[76px] items-center justify-center rounded-full border-[4px] border-[#10B981] bg-black/30 p-1.5 shadow-[0_0_24px_rgba(16,185,129,0.45)] backdrop-blur-xs transition-transform active:scale-92 disabled:opacity-50"
      >
        <span className="block size-full rounded-full bg-white transition-transform group-hover:scale-95" />
      </button>

      <button
        type="button"
        onClick={onToggleNote}
        disabled={disabled}
        aria-label={noteAriaLabel}
        aria-pressed={isNoteOpen}
        className="flex flex-col items-center gap-1 text-white/90 transition-opacity hover:opacity-100 disabled:opacity-40"
      >
        <span
          className={cn(
            "relative inline-flex size-12 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-150 active:scale-95",
            noteState === "save" &&
              "border-[#6EE7B7] bg-[#10B981] text-white shadow-[0_0_18px_rgba(16,185,129,0.55)]",
            noteState === "close" &&
              "border-white/75 bg-white/20 text-white shadow-[0_0_14px_rgba(255,255,255,0.22)]",
            noteState === "saved" &&
              "border-[#10B981] bg-[#10B981]/20 text-[#6EE7B7]",
            noteState === "idle" &&
              "border-white/25 bg-black/50 text-white",
          )}
        >
          {noteState === "save" ? (
            <Check className="size-5" strokeWidth={2.6} aria-hidden="true" />
          ) : noteState === "close" ? (
            <X className="size-5" strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <Pencil className="size-[18px]" strokeWidth={2} aria-hidden="true" />
          )}

          {noteState === "saved" ? (
            <span
              className="absolute top-0.5 right-0.5 size-2.5 rounded-full bg-[#10B981] ring-2 ring-[#020617]"
              aria-hidden="true"
            />
          ) : null}
        </span>
        <span
          className={cn(
            "text-[11px] leading-[14px] font-medium transition-colors",
            noteState === "save" && "font-semibold text-[#6EE7B7]",
            noteState === "saved" && "font-semibold text-[#6EE7B7]",
            noteState === "close" && "font-semibold text-white",
          )}
        >
          {noteLabel}
        </span>
      </button>
    </div>
  );
}
