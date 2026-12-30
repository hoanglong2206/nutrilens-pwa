"use client";

import { Flame, Sparkles } from "lucide-react";

interface DashboardHeaderProps {
  todayLabel: string;
  streakDays: number;
}

export function DashboardHeader({
  todayLabel,
  streakDays,
}: DashboardHeaderProps) {
  const isFirstDay = streakDays <= 0;

  return (
    <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pb-3 pt-safe backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex min-w-0 flex-col">
          <span className="text-[12px] leading-4 font-medium text-[#64748B]">
            {todayLabel}
          </span>
          <h1 className="text-[26px] leading-[32px] font-bold tracking-[-0.4px] text-[#0F172A]">
            Hôm nay
          </h1>
        </div>

        <span className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-[12px] leading-[14px] font-semibold whitespace-nowrap text-[#006C49] tabular-nums">
          {isFirstDay ? (
            <>
              <Sparkles
                className="size-3.5 shrink-0 text-[#10B981]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span>Ngày 1</span>
            </>
          ) : (
            <>
              <Flame
                className="size-3.5 shrink-0 fill-[#FB923C]/30 text-[#EA580C]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <span>{streakDays} ngày</span>
            </>
          )}
        </span>
      </div>
    </header>
  );
}
