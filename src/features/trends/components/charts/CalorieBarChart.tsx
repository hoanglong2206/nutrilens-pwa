"use client";

import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import type { CalorieChartPoint, TrendRangeKey } from "../../types";

interface CalorieBarChartProps {
  points: readonly CalorieChartPoint[];
  averageCalories: number;
  averageDelta: number;
  dailyTarget: number;
  range: TrendRangeKey;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: CalorieChartPoint }>;
}

function CalorieTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-[12px] border border-[#EAECEF] bg-white px-3 py-2 text-[12px] shadow-md">
      <p className="font-semibold text-[#0F172A]">{point.fullDateLabel}</p>
      <p className="mt-0.5 text-[#64748B] tabular-nums">
        {point.hasData ? (
          <>
            <strong
              className={
                point.isOverGoal ? "text-[#F43F5E]" : "text-[#006C49]"
              }
            >
              {point.calories.toLocaleString("en-US")} kcal
            </strong>{" "}
            · Đạm {point.protein}g
          </>
        ) : (
          "Chưa ghi nhận"
        )}
      </p>
    </div>
  );
}

export function CalorieBarChart({
  points,
  averageCalories,
  averageDelta,
  dailyTarget,
  range,
}: CalorieBarChartProps) {
  const isOverAvg = averageDelta > 0;
  const maxCal = Math.max(
    dailyTarget * 1.15,
    ...points.map((p) => p.calories),
    2400,
  );
  const yDomainMax = Math.ceil(maxCal / 200) * 200;

  return (
    <section aria-label="Calo trung bình">
      <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] leading-4 font-medium text-[#64748B]">
            Calo trung bình
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[20px] leading-[26px] font-bold tracking-[-0.25px] text-[#0F172A] tabular-nums">
              {averageCalories.toLocaleString("en-US")} kcal/ngày
            </p>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] leading-[14px] font-semibold tabular-nums",
                isOverAvg
                  ? "bg-[#FFECEC] text-[#40000D]"
                  : "bg-[#ECFDF5] text-[#006C49]",
              )}
            >
              {isOverAvg ? "+" : ""}
              {averageDelta.toLocaleString("en-US")} kcal so với mục tiêu
            </span>
          </div>
        </div>

        <div className="h-44 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart
              data={[...points]}
              margin={{ top: 18, right: 44, left: 0, bottom: 2 }}
              barCategoryGap={range === "7d" ? "26%" : "18%"}
            >
              <XAxis
                dataKey="label"
                axisLine={{ stroke: "#EAECEF" }}
                tickLine={false}
                interval={range === "7d" ? 0 : range === "30d" ? 5 : 14}
                tick={{ fill: "#64748B", fontSize: 11, fontWeight: 500 }}
              />
              <YAxis
                domain={[0, yDomainMax]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748B", fontSize: 10 }}
                width={34}
                tickFormatter={(v: number) => (v === 0 ? "0" : `${(v / 1000).toFixed(1)}k`)}
              />
              <ReferenceLine
                y={dailyTarget}
                stroke="#64748B"
                strokeOpacity={0.55}
                strokeDasharray="4 4"
                label={{
                  value: `${dailyTarget.toLocaleString("en-US")}`,
                  position: "right",
                  fill: "#64748B",
                  fontSize: 10,
                  fontWeight: 600,
                }}
              />
              <Tooltip
                cursor={{ fill: "#F1F5F9", radius: 6 }}
                content={<CalorieTooltip />}
              />
              <Bar
                dataKey="calories"
                radius={[6, 6, 0, 0]}
                maxBarSize={range === "7d" ? 28 : 14}
              >
                {points.map((entry) => (
                  <Cell
                    key={entry.dateKey}
                    fill={
                      !entry.hasData
                        ? "#E2E8F0"
                        : entry.isOverGoal
                          ? "#F43F5E"
                          : "#10B981"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>
  );
}
