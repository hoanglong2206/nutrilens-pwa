import { cn } from "@/lib/utils";

export interface CalorieProgressRingProps {
  consumed: number;
  target: number;
  size?: number;
  strokeWidth?: number;
  subtitle?: string;
  className?: string;
}

export function CalorieProgressRing({
  consumed,
  target,
  size = 112,
  strokeWidth = 10,
  subtitle = "kcal đã nạp",
  className,
}: CalorieProgressRingProps) {
  const safeConsumed = Math.max(0, Math.round(consumed));
  const safeTarget = Math.max(0, Math.round(target));
  const isEmpty = safeConsumed === 0 || safeTarget === 0;
  const progress =
    safeTarget > 0 ? Math.min(Math.max(safeConsumed / safeTarget, 0), 1) : 0;

  const center = size / 2;
  const radius = center - strokeWidth / 2 - 5;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        className,
      )}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Đã nạp ${safeConsumed.toLocaleString("en-US")} trên mục tiêu ${safeTarget.toLocaleString("en-US")} kcal`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={isEmpty ? "#E2E8F0" : "#F1F5F9"}
          strokeWidth={strokeWidth}
        />
        {!isEmpty ? (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#10B981"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-300 ease-[cubic-bezier(0.2,0,0,1)]"
          />
        ) : null}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
        <span className="text-[20px] leading-none font-bold tracking-[-0.25px] text-[#0F172A] tabular-nums">
          {safeConsumed.toLocaleString("en-US")}
        </span>
        <span className="mt-1 text-[12px] leading-[14px] font-medium text-[#64748B]">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
