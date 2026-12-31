"use client";

import { Plus } from "lucide-react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import type { TrendRangeKey, WeightChartPoint } from "../../types";

interface WeightTrendCardProps {
  points: readonly WeightChartPoint[];
  latestWeight: number;
  weightDelta: number;
  range: TrendRangeKey;
  onOpenLogWeight: () => void;
}

interface WeightTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload: WeightChartPoint }>;
}

function WeightTooltip({ active, payload }: WeightTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-[12px] border border-[#EAECEF] bg-white px-3 py-2 text-[12px] shadow-md">
      <p className="font-semibold text-[#0F172A]">{point.fullDateLabel}</p>
      <p className="mt-0.5 text-[#64748B] tabular-nums">
        Cân nặng:{" "}
        <strong className="text-[#006C49]">
          {point.weightKg.toFixed(1)} kg
        </strong>
      </p>
      <p className="text-[#64748B] tabular-nums">
        TB trượt 7 ngày: {point.movingAvg7d.toFixed(1)} kg
      </p>
    </div>
  );
}

export function WeightTrendCard({
  points,
  latestWeight,
  weightDelta,
  range,
  onOpenLogWeight,
}: WeightTrendCardProps) {
  const isSinglePoint = points.length <= 1;
  const deltaLabel =
    range === "7d" ? "tuần này" : range === "30d" ? "30 ngày" : "90 ngày";

  const weights = points.map((p) => p.weightKg);
  const minW = weights.length > 0 ? Math.min(...weights) : latestWeight;
  const maxW = weights.length > 0 ? Math.max(...weights) : latestWeight;
  const yMin = Math.floor((minW - 0.5) * 10) / 10;
  const yMax = Math.ceil((maxW + 0.5) * 10) / 10;

  return (
    <section aria-label="Biểu đồ cân nặng">
      <article className="flex flex-col gap-5 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
        {/* Header: giữ số cân nặng & delta badge nằm ngang cùng dòng, cách thoáng với biểu đồ */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[12px] leading-4 font-medium text-[#64748B]">
              Cân nặng
            </span>
            <div className="flex flex-nowrap items-center gap-2">
              <p className="whitespace-nowrap text-[20px] leading-[26px] font-bold tracking-[-0.25px] text-[#0F172A] tabular-nums">
                {latestWeight.toFixed(1)} kg
              </p>
              {isSinglePoint ? (
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49]">
                  Mốc khởi đầu
                </span>
              ) : (
                <span
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] leading-[14px] font-semibold tabular-nums",
                    weightDelta > 0
                      ? "bg-[#FFEEDE] text-[#2A1700]"
                      : "bg-[#ECFDF5] text-[#006C49]",
                  )}
                >
                  {weightDelta > 0 ? "+" : weightDelta < 0 ? "- " : ""}
                  {Math.abs(weightDelta).toFixed(1)} kg {deltaLabel}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLogWeight}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#10B981] bg-white px-3 py-1 text-[12px] leading-[14px] font-semibold text-[#006C49] transition-colors hover:bg-[#ECFDF5] active:scale-95"
          >
            <Plus className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
            <span>Ghi cân</span>
          </button>
        </div>

        {/* Vùng biểu đồ chừa khoảng trống thoáng trên đầu, tránh tuyệt đối việc đè chữ/nhãn */}
        <div className="pt-2">
          {isSinglePoint ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <div className="flex h-24 flex-col justify-between py-1 text-[11px] leading-[14px] font-medium text-[#64748B] tabular-nums">
                  <span>{(latestWeight + 1).toFixed(1)}</span>
                  <span>{(latestWeight - 1).toFixed(1)}</span>
                </div>
                <svg
                  viewBox="0 0 280 96"
                  className="h-24 w-full overflow-visible"
                  role="img"
                  aria-label={`Điểm cân nặng khởi đầu ${latestWeight.toFixed(1)} kg hôm nay`}
                >
                  <line
                    x1="0"
                    y1="14"
                    x2="280"
                    y2="14"
                    stroke="#EAECEF"
                    strokeWidth="1"
                  />
                  <line
                    x1="0"
                    y1="48"
                    x2="280"
                    y2="48"
                    stroke="#EAECEF"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1="0"
                    y1="82"
                    x2="280"
                    y2="82"
                    stroke="#EAECEF"
                    strokeWidth="1"
                  />
                  <circle
                    cx="140"
                    cy="48"
                    r="11"
                    fill="#10B981"
                    fillOpacity="0.18"
                  />
                  <circle
                    cx="140"
                    cy="48"
                    r="5"
                    fill="#10B981"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <p className="text-center text-[12px] leading-4 font-medium text-[#006C49]">
                Mốc khởi đầu • Hôm nay
              </p>
            </div>
          ) : (
            <div className="h-36 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <ComposedChart
                  data={[...points]}
                  margin={{ top: 14, right: 12, left: -12, bottom: 2 }}
                >
                  <defs>
                    <linearGradient
                      id="nutrilensWeightArea"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#10B981"
                        stopOpacity={0.22}
                      />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="#EAECEF"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748B", fontSize: 11, fontWeight: 500 }}
                    dy={4}
                  />
                  <YAxis
                    domain={[yMin, yMax]}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    tickFormatter={(v: number) => v.toFixed(1)}
                  />
                  <Tooltip content={<WeightTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="weightKg"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fill="url(#nutrilensWeightArea)"
                    dot={{
                      r: 4,
                      fill: "#FFFFFF",
                      stroke: "#10B981",
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5.5,
                      fill: "#10B981",
                      stroke: "#FFFFFF",
                      strokeWidth: 2,
                    }}
                  />
                  {points.length >= 3 ? (
                    <Line
                      type="monotone"
                      dataKey="movingAvg7d"
                      stroke="#006C49"
                      strokeOpacity={0.4}
                      strokeWidth={1.5}
                      strokeDasharray="3 3"
                      dot={false}
                      activeDot={false}
                    />
                  ) : null}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}
