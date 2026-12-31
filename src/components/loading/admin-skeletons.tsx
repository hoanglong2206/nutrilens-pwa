import { Loader2 } from "lucide-react";
import { Skeleton } from "./Skeleton";

/**
 * Bộ Skeleton & Progress Banner dành riêng cho layout Desktop 1440px của Admin Web (`/admin/*`).
 */
export function AdminOverviewSkeleton() {
  return (
    <div
      aria-label="Đang tải tổng quan quản trị"
      className="flex flex-col gap-6 p-6"
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <Skeleton radius="full" className="h-3.5 w-28" />
              <Skeleton radius="xl" className="size-9" />
            </div>
            <Skeleton radius="full" className="h-8 w-24" />
            <Skeleton radius="full" className="h-3 w-36" />
          </div>
        ))}
      </div>

      {/* 2 Charts 65% / 35% */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,65%)_minmax(0,35%)]">
        <div className="rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card">
          <Skeleton radius="full" className="mb-4 h-5 w-44" />
          <Skeleton radius="xl" className="h-64 w-full" />
        </div>
        <div className="rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card">
          <Skeleton radius="full" className="mb-4 h-5 w-36" />
          <Skeleton radius="xl" className="h-64 w-full" />
        </div>
      </div>

      {/* 2 Bottom Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card"
          >
            <Skeleton radius="full" className="mb-4 h-5 w-40" />
            <div className="flex flex-col gap-2.5">
              <Skeleton radius="xl" className="h-12 w-full" />
              <Skeleton radius="xl" className="h-12 w-full" />
              <Skeleton radius="xl" className="h-12 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminTablePageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-label="Đang tải bảng dữ liệu quản trị"
      className="flex flex-col gap-5 p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Skeleton radius="full" className="h-7 w-52" />
          <Skeleton radius="full" className="h-4 w-72" />
        </div>
        <Skeleton radius="full" className="h-10 w-36" />
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <Skeleton radius="xl" className="h-10 w-72 max-w-full" />
        <Skeleton radius="full" className="h-9 w-28" />
        <Skeleton radius="full" className="h-9 w-28" />
        <Skeleton radius="full" className="ml-auto h-9 w-24" />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white shadow-card">
        <div className="grid grid-cols-5 gap-4 border-b border-[#EAECEF] bg-[#F7F8FA] px-5 py-3">
          {[0, 1, 2, 3, 4].map((c) => (
            <Skeleton key={c} radius="full" className="h-3.5 w-20" />
          ))}
        </div>
        <div className="divide-y divide-[#EAECEF]">
          {Array.from({ length: rows }).map((_, r) => (
            <div
              key={r}
              className="grid grid-cols-5 items-center gap-4 px-5 py-4"
            >
              <Skeleton radius="full" className="h-4 w-36" />
              <Skeleton radius="full" className="h-4 w-24" />
              <Skeleton radius="full" className="h-6 w-20" />
              <Skeleton radius="full" className="h-4 w-16" />
              <Skeleton radius="full" className="ml-auto h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminProvidersSkeleton() {
  return (
    <div
      aria-label="Đang tải cấu hình AI Providers"
      className="flex flex-col gap-6 p-6"
    >
      {/* 3 Routing Slots */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card"
          >
            <Skeleton radius="full" className="h-3.5 w-24" />
            <Skeleton radius="full" className="h-5 w-40" />
            <Skeleton radius="full" className="h-4 w-28" />
          </div>
        ))}
      </div>

      {/* 2x2 Provider API Key Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <Skeleton radius="full" className="h-5 w-32" />
              <Skeleton radius="full" className="h-6 w-20" />
            </div>
            <Skeleton radius="xl" className="h-10 w-full" />
            <div className="flex justify-end gap-2">
              <Skeleton radius="full" className="h-9 w-24" />
              <Skeleton radius="full" className="h-9 w-28" />
            </div>
          </div>
        ))}
      </div>

      {/* Model Table */}
      <div className="overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <Skeleton radius="full" className="mb-3 h-5 w-36" />
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} radius="xl" className="h-11 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export interface AdminBatchProgressBannerProps {
  title: string;
  current: number;
  total: number;
  subtitle?: string;
}

/**
 * Banner tiến trình dùng cho các tác vụ chạy dài trên Admin Web
 * (ví dụ: Backfill Embedding `42/102 món...`, Kiểm tra & Quét Model).
 */
export function AdminBatchProgressBanner({
  title,
  current,
  total,
  subtitle,
}: AdminBatchProgressBannerProps) {
  const safeTotal = Math.max(1, total);
  const safeCurrent = Math.min(safeTotal, Math.max(0, current));
  const pct = Math.round((safeCurrent / safeTotal) * 100);

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-2.5 rounded-[16px] border border-[#A7F3D0] bg-[#ECFDF5] p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Loader2
            className="size-4 shrink-0 animate-spin text-[#006C49]"
            strokeWidth={2.3}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-[#002113]">
              {title}
            </p>
            {subtitle ? (
              <p className="truncate text-[12px] text-[#006C49]">{subtitle}</p>
            ) : null}
          </div>
        </div>

        <span className="shrink-0 text-[13px] font-bold text-[#006C49] tabular-nums">
          {safeCurrent}/{total} ({pct}%)
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
        <div
          className="h-full rounded-full bg-[#10B981] transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
