import { cn } from "@/lib/utils";

export interface MacroMetric {
  current: number;
  target: number;
}

export interface MacroProgressBarsProps {
  protein: MacroMetric;
  carbs: MacroMetric;
  fat: MacroMetric;
  className?: string;
}

interface MacroRowConfig {
  key: "protein" | "carbs" | "fat";
  label: string;
  dotColor: string;
  barColor: string;
  trackColor: string;
  metric: MacroMetric;
}

export function MacroProgressBars({
  protein,
  carbs,
  fat,
  className,
}: MacroProgressBarsProps) {
  const rows: MacroRowConfig[] = [
    {
      key: "protein",
      label: "Đạm",
      dotColor: "bg-[#4F46E5]",
      barColor: "bg-[#4F46E5]",
      trackColor: "bg-[#F2EFFF]",
      metric: protein,
    },
    {
      key: "carbs",
      label: "Tinh bột",
      dotColor: "bg-[#F59E0B]",
      barColor: "bg-[#F59E0B]",
      trackColor: "bg-[#FFEEDE]",
      metric: carbs,
    },
    {
      key: "fat",
      label: "Chất béo",
      dotColor: "bg-[#F43F5E]",
      barColor: "bg-[#F43F5E]",
      trackColor: "bg-[#FFECEC]",
      metric: fat,
    },
  ];

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {rows.map(({ key, label, dotColor, barColor, trackColor, metric }) => {
        const current = Math.max(0, Math.round(metric.current));
        const target = Math.max(0, Math.round(metric.target));
        const pct =
          target > 0 ? Math.min(Math.max((current / target) * 100, 0), 100) : 0;

        return (
          <div key={key} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn("size-2.5 shrink-0 rounded-full", dotColor)}
                  aria-hidden="true"
                />
                <span className="text-[14px] leading-[18px] font-semibold text-[#0F172A]">
                  {label}
                </span>
              </div>
              <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
                <strong className="font-semibold text-[#0F172A]">
                  {current}g
                </strong>{" "}
                / {target}g
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={label}
              aria-valuenow={current}
              aria-valuemin={0}
              aria-valuemax={target}
              className={cn(
                "h-2.5 w-full overflow-hidden rounded-full",
                trackColor,
              )}
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                  barColor,
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
