"use client";

import { Sparkles } from "lucide-react";
import type { SmartInsightItem } from "../../types";

interface SmartInsightsCardProps {
  insights: readonly SmartInsightItem[];
}

export function SmartInsightsCard({ insights }: SmartInsightsCardProps) {
  return (
    <section aria-label="Nhận xét thông minh">
      <article className="flex flex-col gap-2.5 rounded-[20px] border border-[#A7F3D0] bg-[#ECFDF5]/70 p-4">
        <div className="flex items-center gap-2">
          <Sparkles
            className="size-5 shrink-0 text-[#006C49]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <h2 className="text-[15px] leading-5 font-semibold text-[#002113]">
            Nhận xét từ dữ liệu của bạn
          </h2>
        </div>

        <ul className="flex flex-col gap-2 pl-1">
          {insights.map((item) => (
            <li key={item.id} className="flex items-start gap-2">
              <span
                className="mt-2 size-1.5 shrink-0 rounded-full bg-[#006C49]"
                aria-hidden="true"
              />
              <p className="text-[13px] leading-[18px] text-[#002113]">
                {item.text}{" "}
                {item.highlight ? (
                  <strong className="font-semibold tabular-nums">
                    {item.highlight}
                  </strong>
                ) : null}{" "}
                {item.suffix ?? ""}
              </p>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}
