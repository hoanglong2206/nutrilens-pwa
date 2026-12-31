"use client";

import { ChevronRight, Download, FlaskConical, Share } from "lucide-react";
import { SegmentedControl } from "@/components/nutrition";
import type { ViewMode } from "@/stores";
import type { ExportFormat } from "../../types";

interface AppDataGroupProps {
  isStandalonePwa: boolean;
  reminderSummary: string;
  viewMode: ViewMode;
  onPinPwaHint: () => void;
  onReminderHint: () => void;
  onExport: (format: ExportFormat) => void;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function AppDataGroup({
  isStandalonePwa,
  reminderSummary,
  viewMode,
  onPinPwaHint,
  onReminderHint,
  onExport,
  onChangeViewMode,
}: AppDataGroupProps) {
  return (
    <section
      aria-label="Ứng dụng iOS và Dữ liệu"
      className="flex flex-col gap-1.5"
    >
      <h2 className="px-1 text-[12px] leading-4 font-semibold text-[#64748B]">
        Ứng dụng iOS & Dữ liệu
      </h2>

      <div className="divide-y divide-[#EAECEF] overflow-hidden rounded-[20px] border border-[#EAECEF] bg-white shadow-card">
        {/* Tự động ẩn khi người dùng đã mở ứng dụng ở chế độ PWA standalone */}
        {!isStandalonePwa ? (
          <button
            type="button"
            onClick={onPinPwaHint}
            className="flex min-h-[52px] w-full items-center justify-between gap-2 bg-[#ECFDF5]/60 px-4 py-3 text-left transition-colors hover:bg-[#ECFDF5]"
          >
            <span className="inline-flex min-w-0 items-center gap-2.5">
              <Share
                className="size-[18px] shrink-0 text-[#006C49]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-[14px] leading-5 font-semibold text-[#002113]">
                Ghim app ra màn hình chính iPhone
              </span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-[#006C49]"
              aria-hidden="true"
            />
          </button>
        ) : null}

        <button
          type="button"
          onClick={onReminderHint}
          className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-[#F1F5F9]/60"
        >
          <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
            Nhắc ghi bữa ăn
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
              {reminderSummary}
            </span>
            <ChevronRight
              className="size-4 text-[#64748B]"
              aria-hidden="true"
            />
          </span>
        </button>

        {/* Xuất dữ liệu thật JSON / CSV */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <Download
              className="size-4 shrink-0 text-[#64748B]"
              aria-hidden="true"
            />
            <span className="text-[14px] leading-5 font-medium text-[#0F172A]">
              Xuất nhật ký
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onExport("json")}
              className="inline-flex min-h-[34px] items-center rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[12px] font-semibold text-[#006C49] transition-colors hover:bg-[#10B981] hover:text-white active:scale-95"
            >
              Xuất JSON
            </button>
            <button
              type="button"
              onClick={() => onExport("csv")}
              className="inline-flex min-h-[34px] items-center rounded-full border border-[#EAECEF] bg-[#F1F5F9] px-3 py-1 text-[12px] font-semibold text-[#0F172A] transition-colors hover:bg-[#E2E8F0] active:scale-95"
            >
              Xuất CSV
            </button>
          </div>
        </div>

        {/* Công tắc nhỏ chế độ Dev — chỉ hiển thị khi NODE_ENV === "development" */}
        {process.env.NODE_ENV === "development" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F7F8FA]/70 px-4 py-3">
            <div className="flex items-center gap-2">
              <FlaskConical
                className="size-4 shrink-0 text-[#64748B]"
                aria-hidden="true"
              />
              <span className="text-[13px] leading-4 font-medium text-[#64748B]">
                Chế độ kiểm thử
              </span>
            </div>

            <SegmentedControl
              ariaLabel="Chế độ dữ liệu kiểm thử"
              size="sm"
              variant="surface"
              value={viewMode}
              onChange={onChangeViewMode}
              options={[
                { value: "mock", label: "Dữ liệu mẫu" },
                { value: "empty", label: "Trống" },
              ]}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
