"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { APP_ROUTES } from "@/constant/routes";

export function DashboardEmptyState() {
  return (
    <section aria-labelledby="sec-today-meals-empty" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2
          id="sec-today-meals-empty"
          className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
        >
          Bữa ăn hôm nay
        </h2>
        <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
          0 bữa
        </span>
      </div>

      <article className="flex flex-col items-center gap-3.5 rounded-[20px] border border-[#EAECEF] bg-white p-5 text-center shadow-card">
        <div className="flex size-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#006C49]">
          <Camera className="size-7" strokeWidth={2} aria-hidden="true" />
        </div>

        <div className="flex max-w-[280px] flex-col gap-1">
          <h3 className="text-[15px] leading-5 font-bold text-[#0F172A]">
            Chưa có bữa ăn nào hôm nay
          </h3>
          <p className="text-[13px] leading-[18px] text-[#64748B]">
            Chụp ảnh bữa ăn đầu tiên để AI tách nguyên liệu và tính Macro trong
            3 giây
          </p>
        </div>

        <Link
          href={APP_ROUTES.SCAN}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-[14px] leading-[18px] font-semibold text-white transition-colors duration-150 hover:bg-[#006C49] focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:outline-none active:scale-95"
        >
          <Camera className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
          <span>Chụp bữa ăn đầu tiên</span>
        </Link>
      </article>
    </section>
  );
}
