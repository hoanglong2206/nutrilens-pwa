"use client";

import { Lock } from "lucide-react";

interface GhostTrendsCardProps {
  loggedDays: number;
  dailyTarget: number;
}

const GHOST_BARS = [62, 76, 54, 70, 66, 82, 58] as const;
const DAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;

export function GhostTrendsCard({
  loggedDays,
  dailyTarget,
}: GhostTrendsCardProps) {
  return (
    <section aria-label="Biểu đồ calo đang khóa">
      <article className="relative flex flex-col gap-4 overflow-hidden rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] leading-4 font-medium text-[#64748B]">
            Calo trung bình
          </span>
          <p className="text-[20px] leading-[26px] font-bold text-[#64748B] tabular-nums">
            — kcal/ngày
          </p>
        </div>

        <div className="relative pt-5">
          <div
            className="relative flex h-44 items-end justify-between gap-2 px-1"
            aria-hidden="true"
          >
            <div
              className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[#64748B]/40"
              style={{ bottom: "94%" }}
            >
              <span className="absolute -top-5 right-0 rounded bg-white px-1 text-[11px] font-semibold text-[#64748B] tabular-nums">
                {dailyTarget.toLocaleString("en-US")} kcal
              </span>
            </div>

            {GHOST_BARS.map((heightPct, idx) => (
              <div
                key={DAYS[idx]}
                className="flex h-full flex-1 items-end justify-center"
              >
                <div
                  className="w-full max-w-6 rounded-t-[6px] bg-[#F1F5F9]"
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            ))}
          </div>

          <div
            className="grid grid-cols-7 gap-2 border-t border-[#EAECEF] px-1 pt-2 text-center"
            aria-hidden="true"
          >
            {DAYS.map((day) => (
              <span
                key={day}
                className="text-[11px] font-medium text-[#64748B]"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Lớp phủ mờ khóa biểu đồ */}
          <div className="pointer-events-none absolute inset-x-0 top-9 bottom-7 flex items-center justify-center px-2">
            <div className="flex max-w-[260px] flex-col items-center gap-1.5 rounded-[16px] border border-[#EAECEF] bg-white/92 p-4 text-center shadow-card backdrop-blur-md">
              <div className="flex size-9 items-center justify-center rounded-full bg-[#ECFDF5] text-[#006C49]">
                <Lock className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </div>
              <p className="text-[14px] leading-5 font-semibold text-[#0F172A] text-balance">
                Mở khóa xu hướng sau 3 ngày ghi chép
              </p>
              <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49] tabular-nums">
                Tiến độ: {Math.min(loggedDays, 3)} / 3 ngày
              </span>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
