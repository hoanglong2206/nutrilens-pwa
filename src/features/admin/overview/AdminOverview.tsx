"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Clock,
  Coins,
  Database,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AdminOverviewSkeleton,
  LoadingButton,
  RefetchProgressBar,
} from "@/components/loading";
import { cn } from "@/lib/utils";
import { adminService } from "../services/admin.service";
import type {
  AdminOverviewResponse,
  AdminRangeKey,
  AdminSystemConfig,
} from "../types";

const RANGE_OPTIONS: ReadonlyArray<{ key: AdminRangeKey; label: string }> = [
  { key: "24h", label: "24 giờ" },
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
];

type FlagKey =
  | "enableHybridGrounding"
  | "enableUserCatalogLearning"
  | "enablePersonalCalibration"
  | "maintenanceMode";

const FEATURE_FLAGS: ReadonlyArray<{
  key: FlagKey;
  title: string;
  desc: string;
  danger?: boolean;
}> = [
  {
    key: "enableHybridGrounding",
    title: "Hybrid Grounding (Vector + Catalog)",
    desc: "Đối chiếu mật độ dinh dưỡng chuẩn từ FoodCatalog & pgvector",
  },
  {
    key: "enableUserCatalogLearning",
    title: "Tự học UserFoodCatalog",
    desc: "Tự lưu món ngoài catalog đã kiểm định Atwater trong after()",
  },
  {
    key: "enablePersonalCalibration",
    title: "Personal Portion Calibration",
    desc: "Hiệu chỉnh khối lượng theo hệ số trung vị cá nhân [0.75, 1.35]",
  },
  {
    key: "maintenanceMode",
    title: "Chế độ bảo trì AI",
    desc: "Tạm ngưng POST /api/analyze-meal (trả HTTP 503 thân thiện)",
    danger: true,
  },
];

export function AdminOverview() {
  const queryClient = useQueryClient();
  const [range, setRange] = useState<AdminRangeKey>("24h");
  const [pendingFlag, setPendingFlag] = useState<FlagKey | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    variant: "success" | "error";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string, variant: "success" | "error" = "success") => {
    setToast({ text, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  const overviewQuery = useQuery({
    queryKey: ["admin", "overview", range],
    queryFn: () => adminService.fetchOverview(range),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    retry: false,
  });

  const patchFlagMutation = useMutation({
    mutationFn: (patch: Partial<Pick<AdminSystemConfig, FlagKey>>) =>
      adminService.patchSystemConfig(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: ["admin", "overview"] });
      const prev = queryClient.getQueryData<AdminOverviewResponse>([
        "admin",
        "overview",
        range,
      ]);
      if (prev) {
        queryClient.setQueryData<AdminOverviewResponse>(
          ["admin", "overview", range],
          {
            ...prev,
            systemConfig: { ...prev.systemConfig, ...patch },
          },
        );
      }
      return { prev };
    },
    onSuccess: (serverConfig) => {
      const prev = queryClient.getQueryData<AdminOverviewResponse>([
        "admin",
        "overview",
        range,
      ]);
      if (prev) {
        queryClient.setQueryData<AdminOverviewResponse>(
          ["admin", "overview", range],
          { ...prev, systemConfig: serverConfig },
        );
      }
      showToast("Đã cập nhật cấu hình vận hành hệ thống");
    },
    onError: (_err, _patch, context) => {
      if (context?.prev) {
        queryClient.setQueryData(
          ["admin", "overview", range],
          context.prev,
        );
      }
      showToast("Không lưu được công tắc. Đã hoàn tác trạng thái cũ.", "error");
    },
    onSettled: () => {
      setPendingFlag(null);
    },
  });

  if (overviewQuery.isLoading && !overviewQuery.data) {
    return <AdminOverviewSkeleton />;
  }

  const data = overviewQuery.data;
  if (!data) {
    return (
      <div className="p-8">
        <div className="rounded-[20px] border border-[#FCA5A5] bg-[#FFECEC] p-6 text-center">
          <p className="text-[15px] font-semibold text-[#7F1D1D]">
            Không tải được dữ liệu tổng quan.
          </p>
          <LoadingButton
            loading={overviewQuery.isFetching}
            onClick={() => void overviewQuery.refetch()}
            className="mt-4 min-h-[40px] rounded-full bg-[#10B981] px-5 text-[13px] font-semibold text-white"
          >
            Thử lại
          </LoadingButton>
        </div>
      </div>
    );
  }

  const { kpis, resources, series, recentIncidents, systemConfig, tablesReady } =
    data;
  const isRefetching = overviewQuery.isFetching && !overviewQuery.isLoading;

  const handleToggleFlag = (key: FlagKey) => {
    if (pendingFlag) return;
    setPendingFlag(key);
    patchFlagMutation.mutate({ [key]: !systemConfig[key] });
  };

  return (
    <div className="flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#EAECEF] bg-white/95 px-6 py-4 backdrop-blur-md">
        <div>
          <h1 className="text-[22px] leading-7 font-bold tracking-[-0.3px] text-[#0F172A]">
            Tổng quan & Hệ thống
          </h1>
          <p className="text-[13px] text-[#64748B]">
            Theo dõi lượt quét AI, độ trễ, chi phí token và công tắc vận hành
            trực tiếp
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-full border border-[#EAECEF] bg-[#F7F8FA] p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                  range === opt.key
                    ? "bg-white text-[#006C49] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <LoadingButton
            loading={isRefetching}
            loadingText="Đang tải..."
            onClick={() => void overviewQuery.refetch()}
            className="min-h-[36px] rounded-full border border-[#EAECEF] bg-white px-3.5 text-[12px] font-semibold text-[#0F172A] hover:bg-[#F7F8FA]"
          >
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Làm mới</span>
            </span>
          </LoadingButton>
        </div>
      </header>
      <RefetchProgressBar active={isRefetching} />

      <div className="flex flex-col gap-5 p-6">
        {!tablesReady ? (
          <div className="flex items-center gap-3 rounded-[16px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#78350F]">
            <AlertTriangle className="size-4 shrink-0 text-[#D97706]" />
            <span>
              Các bảng Admin mới (<code className="font-mono">AiScanLog</code>,{" "}
              <code className="font-mono">SystemConfig</code>,{" "}
              <code className="font-mono">AiProviderConfig</code>) chưa được đẩy
              lên DB. Hãy chạy{" "}
              <code className="font-mono font-semibold">
                bunx prisma generate &amp;&amp; bunx prisma db push
              </code>{" "}
              sau khi dừng server local.
            </span>
          </div>
        ) : null}

        {toast ? (
          <div
            role="status"
            className={cn(
              "fixed right-6 bottom-6 z-50 rounded-[14px] px-4 py-2.5 text-[13px] font-semibold shadow-lg",
              toast.variant === "error"
                ? "bg-[#DC2626] text-white"
                : "bg-[#0F172A] text-white",
            )}
          >
            {toast.text}
          </div>
        ) : null}

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title={`Lượt quét (${range})`}
            value={kpis.totalScans.toLocaleString("en-US")}
            sub={`${kpis.successScans} thành công • ${kpis.fallbackCount} fallback`}
            Icon={ScanLine}
            accent="emerald"
          />
          <KpiCard
            title="Tổng Token & Chi phí"
            value={kpis.totalTokens.toLocaleString("en-US")}
            sub={`Ước tính $${kpis.estimatedCostUsd.toFixed(4)}`}
            Icon={Coins}
            accent="indigo"
          />
          <KpiCard
            title="Độ trễ p95"
            value={
              kpis.p95LatencyMs > 0
                ? `${(kpis.p95LatencyMs / 1000).toFixed(2)}s`
                : "—"
            }
            sub="Ngưỡng mục tiêu: < 4.50s"
            Icon={Clock}
            accent={kpis.p95LatencyMs > 4500 ? "rose" : "emerald"}
          />
          <KpiCard
            title="DAU & Tỷ lệ lỗi"
            value={`${kpis.dauCount} / ${kpis.totalProfiles}`}
            sub={`Tỷ lệ lỗi API: ${kpis.errorRatePct}%`}
            Icon={Users}
            accent={kpis.errorRatePct > 5 ? "rose" : "amber"}
          />
        </section>

        {/* Chart 65% / Resources 35% */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,65%)_minmax(0,35%)]">
          <article className="rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-bold text-[#0F172A]">
                  Lưu lượng & Độ trễ p95
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  Cột xanh: lượt quét • Đường tím: p95 (giây) • Ngưỡng đỏ: 4.5s
                </p>
              </div>
              <Activity className="size-4 text-[#10B981]" aria-hidden="true" />
            </div>

            <div className="h-[260px] w-full">
              {series.length > 0 && kpis.totalScans > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={series}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#EAECEF"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="bucket"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="left"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                      width={34}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      unit="s"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      axisLine={false}
                      tickLine={false}
                      width={38}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #EAECEF",
                        fontSize: 12,
                      }}
                    />
                    <ReferenceLine
                      yAxisId="right"
                      y={4.5}
                      stroke="#F43F5E"
                      strokeDasharray="4 4"
                      label={{
                        value: "4.5s",
                        position: "insideTopRight",
                        fill: "#F43F5E",
                        fontSize: 10,
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="requests"
                      name="Lượt quét"
                      fill="#10B981"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={32}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="p95LatencySec"
                      name="p95 (s)"
                      stroke="#4F46E5"
                      strokeWidth={2.2}
                      dot={{ r: 3, fill: "#4F46E5" }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center rounded-[14px] border border-dashed border-[#EAECEF] bg-[#F7F8FA] text-center">
                  <Activity className="mb-2 size-6 text-[#94A3B8]" />
                  <p className="text-[13px] font-medium text-[#64748B]">
                    Chưa có log quét AI trong khung thời gian này.
                  </p>
                </div>
              )}
            </div>
          </article>

          <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#0F172A]">
                Sức chịu tải & Tài nguyên
              </h2>
              <Database className="size-4 text-[#006C49]" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-3">
              <ResourceRow
                label="FoodCatalog (chuẩn hệ thống)"
                value={`${resources.foodCatalogCount.toLocaleString("en-US")} món`}
              />
              <ResourceRow
                label="UserFoodCatalog (tự học)"
                value={`${resources.userFoodCatalogCount.toLocaleString("en-US")} món`}
              />
              <ResourceRow
                label="Tổng bữa ăn (MealLog)"
                value={resources.mealLogCount.toLocaleString("en-US")}
              />
              <ResourceRow
                label="Độ trễ trung bình"
                value={
                  resources.avgLatencyMs > 0
                    ? `${(resources.avgLatencyMs / 1000).toFixed(2)}s`
                    : "—"
                }
              />
            </div>

            <div className="mt-auto rounded-[14px] border border-[#EAECEF] bg-[#F7F8FA] p-3.5">
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#0F172A]">
                  Tỷ lệ khớp Grounding Catalog
                </span>
                <span className="font-bold text-[#006C49] tabular-nums">
                  {resources.groundingMatchRatePct}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full bg-[#10B981] transition-[width] duration-300"
                  style={{ width: `${resources.groundingMatchRatePct}%` }}
                />
              </div>
            </div>
          </article>
        </section>

        {/* Bottom Grid: Recent Incidents & Quick Feature Flags */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article className="flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#0F172A]">
                Cảnh báo & Sự cố gần đây
              </h2>
              <ShieldAlert className="size-4 text-[#F43F5E]" aria-hidden="true" />
            </div>

            {recentIncidents.length === 0 ? (
              <div className="rounded-[14px] border border-[#A7F3D0] bg-[#ECFDF5]/60 px-4 py-6 text-center text-[13px] font-medium text-[#006C49]">
                Không ghi nhận lỗi API hay sự cố fallback nào trong {range}.
              </div>
            ) : (
              <div className="divide-y divide-[#EAECEF] rounded-[14px] border border-[#EAECEF]">
                {recentIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-[12px]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#0F172A]">
                        {inc.provider} / {inc.modelId}
                      </p>
                      <p className="truncate text-[#64748B]">
                        {inc.usedFallbackModel
                          ? "Đã tự chuyển sang model dự phòng"
                          : inc.errorMessage || `HTTP ${inc.statusCode}`}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                        inc.usedFallbackModel
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : "bg-[#FFECEC] text-[#B91C1C]",
                      )}
                    >
                      {inc.usedFallbackModel ? "Fallback" : `HTTP ${inc.statusCode}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Công tắc vận hành nhanh (Feature Flags)
            </h2>

            <div className="divide-y divide-[#EAECEF] rounded-[14px] border border-[#EAECEF]">
              {FEATURE_FLAGS.map((flag) => {
                const checked = systemConfig[flag.key];
                const isBusy = pendingFlag === flag.key;
                return (
                  <div
                    key={flag.key}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-[13px] font-semibold",
                          flag.danger ? "text-[#B91C1C]" : "text-[#0F172A]",
                        )}
                      >
                        {flag.title}
                      </p>
                      <p className="text-[11px] leading-4 text-[#64748B]">
                        {flag.desc}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      aria-label={flag.title}
                      disabled={Boolean(pendingFlag) || isBusy}
                      onClick={() => handleToggleFlag(flag.key)}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors disabled:cursor-wait disabled:opacity-65",
                        checked
                          ? flag.danger
                            ? "bg-[#DC2626]"
                            : "bg-[#10B981]"
                          : "bg-[#CBD5E1]",
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block size-5 rounded-full bg-white shadow-sm transition-transform",
                          checked ? "translate-x-5" : "translate-x-0",
                        )}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  sub,
  Icon,
  accent,
}: {
  title: string;
  value: string;
  sub: string;
  Icon: typeof ScanLine;
  accent: "emerald" | "indigo" | "amber" | "rose";
}) {
  const accentMap = {
    emerald: "bg-[#ECFDF5] text-[#006C49]",
    indigo: "bg-[#F2EFFF] text-[#4F46E5]",
    amber: "bg-[#FEF3C7] text-[#D97706]",
    rose: "bg-[#FFECEC] text-[#F43F5E]",
  };
  return (
    <article className="flex flex-col gap-2 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-[#64748B]">{title}</span>
        <span
          className={cn(
            "flex size-8 items-center justify-center rounded-[10px]",
            accentMap[accent],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="text-[26px] leading-8 font-bold tracking-[-0.4px] text-[#0F172A] tabular-nums">
        {value}
      </p>
      <p className="text-[12px] text-[#64748B] tabular-nums">{sub}</p>
    </article>
  );
}

function ResourceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#EAECEF]/70 pb-2 text-[13px] last:border-b-0 last:pb-0">
      <span className="text-[#64748B]">{label}</span>
      <span className="font-semibold text-[#0F172A] tabular-nums">{value}</span>
    </div>
  );
}
