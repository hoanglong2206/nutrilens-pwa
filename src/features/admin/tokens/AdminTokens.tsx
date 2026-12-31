"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  Download,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AdminTablePageSkeleton,
  LoadingButton,
  RefetchProgressBar,
} from "@/components/loading";
import { cn } from "@/lib/utils";
import { adminService } from "../services/admin.service";
import type {
  TokenRangeKey,
  TokenStatusFilter,
  TokenSummaryDto,
} from "../types";

const MONTHLY_BUDGET_USD = 20;
const USD_TO_VND = 25_000;
const PAGE_LIMIT = 20;

const RANGE_OPTIONS: ReadonlyArray<{ key: TokenRangeKey; label: string }> = [
  { key: "7d", label: "7 ngày qua" },
  { key: "30d", label: "30 ngày qua" },
];

function formatCompactTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--:--";
  return d.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function getGroundingBadgeClass(summary: string): string {
  if (summary.includes("Catalog") && !summary.includes("UserCatalog")) {
    return "bg-[#ECFDF5] text-[#006C49] border-[#A7F3D0]";
  }
  if (summary.includes("UserCatalog")) {
    return "bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]";
  }
  return "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
}

function getSourceLabel(source: string): string {
  switch (source) {
    case "catalog":
      return "FoodCatalog";
    case "user_catalog":
      return "UserCatalog";
    case "ai_atwater_checked":
      return "Atwater Check";
    case "manual":
      return "Thủ công";
    default:
      return "AI Vision";
  }
}

export function AdminTokens() {
  const [range, setRange] = useState<TokenRangeKey>("7d");
  const [model, setModel] = useState<string>("all");
  const [status, setStatus] = useState<TokenStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{
    text: string;
    variant: "success" | "error";
  } | null>(null);

  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string, variant: "success" | "error" = "success") => {
    setToast({ text, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!modelMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        modelMenuRef.current &&
        !modelMenuRef.current.contains(e.target as Node)
      ) {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [modelMenuOpen]);

  const summaryQuery = useQuery({
    queryKey: ["admin", "tokens", "summary", range, model],
    queryFn: () => adminService.fetchTokenSummary({ range, model }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });

  const logsQuery = useQuery({
    queryKey: ["admin", "tokens", "logs", range, model, status, page],
    queryFn: () =>
      adminService.fetchTokenLogs({
        range,
        model,
        status,
        page,
        limit: PAGE_LIMIT,
      }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });

  const detailQuery = useQuery({
    queryKey: ["admin", "tokens", "detail", selectedLogId],
    queryFn: () => adminService.fetchTokenLogDetail(selectedLogId!),
    enabled: Boolean(selectedLogId),
    staleTime: 30_000,
    retry: false,
  });

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await adminService.exportTokenLogsCsv({ range, model, status });
      showToast("Đã tải xuống báo cáo CSV thành công.");
    } catch {
      showToast("Không xuất được báo cáo CSV. Vui lòng thử lại.", "error");
    } finally {
      setExporting(false);
    }
  };

  if (
    summaryQuery.isLoading &&
    !summaryQuery.data &&
    logsQuery.isLoading &&
    !logsQuery.data
  ) {
    return <AdminTablePageSkeleton rows={6} />;
  }

  const summary: TokenSummaryDto | undefined = summaryQuery.data;
  const logsData = logsQuery.data;
  const logs = logsData?.logs ?? [];
  const totalLogs = logsData?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalLogs / PAGE_LIMIT));
  const isRefetching =
    (summaryQuery.isFetching && !summaryQuery.isLoading) ||
    (logsQuery.isFetching && !logsQuery.isLoading);

  const avgIn =
    summary && summary.kpis.totalScans > 0
      ? Math.round(summary.breakdown.inputTokens / summary.kpis.totalScans)
      : 0;
  const avgOut =
    summary && summary.kpis.totalScans > 0
      ? Math.round(summary.breakdown.outputTokens / summary.kpis.totalScans)
      : 0;
  const budgetPct = Math.min(
    100,
    Math.round(
      ((summary?.kpis.totalCostMonthUsd ?? 0) / MONTHLY_BUDGET_USD) * 100,
    ),
  );
  const totalPeriodTokens =
    (summary?.breakdown.inputTokens ?? 0) +
    (summary?.breakdown.outputTokens ?? 0) +
    (summary?.breakdown.embeddingTokens ?? 0);

  const availableModels = summary?.availableModels ?? [];
  const activeModelLabel = model === "all" ? "Tất cả model" : model;

  return (
    <div className="flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#EAECEF] bg-white/95 px-6 py-4 backdrop-blur-md">
        <div>
          <h1 className="text-[22px] leading-7 font-bold tracking-[-0.3px] text-[#0F172A]">
            Token & Nhật ký Quét AI
          </h1>
          <p className="mt-0.5 text-[13px] text-[#64748B]">
            Theo dõi lưu lượng token, chi phí API thực tế và kiểm định chuẩn hóa
            dinh dưỡng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Range Switcher */}
          <div
            role="tablist"
            aria-label="Khung thời gian"
            className="inline-flex items-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] p-1"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={range === opt.key}
                onClick={() => {
                  setRange(opt.key);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                  range === opt.key
                    ? "bg-white text-[#0F172A] shadow-sm"
                    : "text-[#64748B] hover:text-[#0F172A]",
                )}
              >
                <Calendar className="size-3.5" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Custom Model Filter Dropdown (no native <select>) */}
          <div ref={modelMenuRef} className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={modelMenuOpen}
              onClick={() => setModelMenuOpen((prev) => !prev)}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-2 rounded-full border bg-white px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                model !== "all"
                  ? "border-[#10B981] bg-[#ECFDF5] text-[#006C49]"
                  : "border-[#EAECEF] text-[#0F172A] hover:border-[#CBD5E1]",
              )}
            >
              <span className="max-w-[160px] truncate">{activeModelLabel}</span>
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform",
                  modelMenuOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {modelMenuOpen ? (
              <div
                role="listbox"
                aria-label="Chọn model AI"
                className="absolute right-0 z-30 mt-2 w-60 overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white p-1.5 shadow-lg"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={model === "all"}
                  onClick={() => {
                    setModel("all");
                    setPage(1);
                    setModelMenuOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-[13px] font-medium transition-colors",
                    model === "all"
                      ? "bg-[#ECFDF5] font-semibold text-[#006C49]"
                      : "text-[#0F172A] hover:bg-[#F7F8FA]",
                  )}
                >
                  <span>Tất cả model</span>
                  {model === "all" ? (
                    <Check className="size-3.5 text-[#10B981]" />
                  ) : null}
                </button>
                {availableModels.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="option"
                    aria-selected={model === m}
                    onClick={() => {
                      setModel(m);
                      setPage(1);
                      setModelMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left font-mono text-[12px] font-medium transition-colors",
                      model === m
                        ? "bg-[#ECFDF5] font-semibold text-[#006C49]"
                        : "text-[#0F172A] hover:bg-[#F7F8FA]",
                    )}
                  >
                    <span className="truncate">{m}</span>
                    {model === m ? (
                      <Check className="size-3.5 shrink-0 text-[#10B981]" />
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Export CSV */}
          <LoadingButton
            loading={exporting}
            loadingText="Đang xuất..."
            onClick={() => void handleExportCsv()}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-[12px] border border-[#EAECEF] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#0F172A] transition-colors hover:border-[#10B981] hover:text-[#006C49]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Xuất báo cáo CSV</span>
          </LoadingButton>
        </div>
      </header>

      <div className="flex flex-col gap-5 p-6">
        {summary && !summary.tablesReady ? (
          <div className="flex items-start gap-2.5 rounded-[16px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-[#D97706]"
              aria-hidden="true"
            />
            <span>
              Bảng <code>AiScanLog</code> chưa được đồng bộ lên cơ sở dữ liệu.
              Sau khi dừng server, chạy <code>bunx prisma db push</code> để ghi
              nhận token & nhật ký quét thật.
            </span>
          </div>
        ) : null}

        {/* 4 KPI Cards */}
        <section
          aria-label="Chỉ số Token và chi phí"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Token TB / lần quét
              </span>
              <Cpu className="size-4 text-[#4F46E5]" aria-hidden="true" />
            </div>
            <p className="text-[22px] leading-7 font-bold text-[#0F172A] tabular-nums">
              {(summary?.kpis.avgTokensPerScan ?? 0).toLocaleString("en-US")}{" "}
              tok
            </p>
            <p className="text-[12px] text-[#64748B] tabular-nums">
              {avgIn.toLocaleString("en-US")} in •{" "}
              {avgOut.toLocaleString("en-US")} out
            </p>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Chi phí TB / bữa ăn
              </span>
              <Coins className="size-4 text-[#10B981]" aria-hidden="true" />
            </div>
            <p className="text-[22px] leading-7 font-bold text-[#0F172A] tabular-nums">
              ${(summary?.kpis.avgCostPerScanUsd ?? 0).toFixed(5)}
            </p>
            <p className="text-[12px] text-[#64748B] tabular-nums">
              ~
              {Math.round(
                (summary?.kpis.avgCostPerScanUsd ?? 0) * USD_TO_VND,
              ).toLocaleString("vi-VN")}{" "}
              VNĐ / lần quét
            </p>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Tổng chi phí tháng này
              </span>
              <Wallet className="size-4 text-[#F59E0B]" aria-hidden="true" />
            </div>
            <p className="text-[22px] leading-7 font-bold text-[#0F172A] tabular-nums">
              ${(summary?.kpis.totalCostMonthUsd ?? 0).toFixed(4)}
            </p>
            <div className="flex flex-col gap-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                <div
                  className="h-full rounded-full bg-[#10B981] transition-[width] duration-300"
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <span className="text-[11px] text-[#64748B] tabular-nums">
                Ngân sách: ${MONTHLY_BUDGET_USD.toFixed(2)} ({budgetPct}%)
              </span>
            </div>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Tỷ lệ Grounding chuẩn
              </span>
              <ShieldCheck
                className="size-4 text-[#006C49]"
                aria-hidden="true"
              />
            </div>
            <p className="text-[22px] leading-7 font-bold text-[#0F172A] tabular-nums">
              {summary?.kpis.groundingRatePct ?? 0}%
            </p>
            <p className="text-[12px] text-[#64748B] tabular-nums">
              {(summary?.kpis.totalScans ?? 0).toLocaleString("en-US")} lượt quét
              trong kỳ
            </p>
          </article>
        </section>

        {/* Chart Card 72% / 28% */}
        <section
          aria-label="Tiêu thụ Token và Chi phí theo ngày"
          className="flex flex-col gap-4 rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Tiêu thụ Token & Chi phí theo ngày
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-[12px] font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-[#4F46E5]" />
                Input Image / Text
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-[#10B981]" />
                Output JSON
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-[3px] bg-[#F59E0B]" />
                Embedding
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,72%)_minmax(0,28%)]">
            {/* Left Stacked Bar Chart */}
            <div className="h-[240px] min-w-0">
              {summary && summary.dailySeries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.dailySeries}
                    margin={{ top: 28, right: 8, left: 0, bottom: 4 }}
                    barCategoryGap={range === "30d" ? "22%" : "28%"}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#EAECEF"
                      strokeDasharray="4 4"
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={{ stroke: "#EAECEF" }}
                      tickLine={false}
                      tick={{ fill: "#64748B", fontSize: 11 }}
                      interval={range === "30d" ? 2 : 0}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={44}
                      tick={{ fill: "#64748B", fontSize: 11 }}
                      tickFormatter={(v: number) => formatCompactTokens(v)}
                    />
                    <Tooltip
                      cursor={{ fill: "#F1F5F9" }}
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#EAECEF",
                        borderRadius: 12,
                        fontSize: 12,
                        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
                      }}
                      formatter={(value, name) => {
                        const labelMap: Record<string, string> = {
                          inputTokens: "Input Image/Text",
                          outputTokens: "Output JSON",
                          embeddingTokens: "Embedding",
                        };
                        const n = Number(value ?? 0);
                        return [
                          `${n.toLocaleString("en-US")} tok`,
                          labelMap[String(name)] ?? String(name),
                        ];
                      }}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as
                          | TokenSummaryDto["dailySeries"][number]
                          | undefined;
                        if (!row) return String(label);
                        return `Ngày ${label} • $${row.costUsd.toFixed(4)} (${formatCompactTokens(row.totalTokens)} tok)`;
                      }}
                    />
                    <Bar
                      dataKey="inputTokens"
                      stackId="tokens"
                      fill="#4F46E5"
                      maxBarSize={44}
                    />
                    <Bar
                      dataKey="outputTokens"
                      stackId="tokens"
                      fill="#10B981"
                      maxBarSize={44}
                    />
                    <Bar
                      dataKey="embeddingTokens"
                      stackId="tokens"
                      fill="#F59E0B"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                    >
                      {range === "7d" ? (
                        <LabelList
                          dataKey="totalTokens"
                          position="top"
                          formatter={(v) => {
                            const n = Number(v ?? 0);
                            return n > 0 ? formatCompactTokens(n) : "";
                          }}
                          style={{
                            fill: "#475569",
                            fontSize: 10,
                            fontWeight: 600,
                          }}
                        />
                      ) : null}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-[12px] border border-dashed border-[#EAECEF] bg-[#F7F8FA] text-[13px] text-[#64748B]">
                  Chưa có dữ liệu token trong khoảng thời gian này.
                </div>
              )}
            </div>

            {/* Right Breakdown Box */}
            <div className="flex flex-col justify-between gap-4 border-t border-[#EAECEF] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <div>
                <h3 className="text-[14px] font-bold text-[#0F172A]">
                  Cơ cấu Token ({range === "30d" ? "30 ngày" : "7 ngày"})
                </h3>
                <p className="mt-0.5 text-[12px] text-[#64748B] tabular-nums">
                  Tổng cộng: {formatCompactTokens(totalPeriodTokens)} tokens
                </p>
              </div>

              <div className="flex flex-col gap-3.5">
                {[
                  {
                    label: "Ảnh & Prompt (Input)",
                    dot: "bg-[#4F46E5]",
                    bar: "bg-[#4F46E5]",
                    pct: summary?.breakdown.inputPct ?? 0,
                    tokens: summary?.breakdown.inputTokens ?? 0,
                  },
                  {
                    label: "JSON đầu ra (Output)",
                    dot: "bg-[#10B981]",
                    bar: "bg-[#10B981]",
                    pct: summary?.breakdown.outputPct ?? 0,
                    tokens: summary?.breakdown.outputTokens ?? 0,
                  },
                  {
                    label: "Embedding (pgvector)",
                    dot: "bg-[#F59E0B]",
                    bar: "bg-[#F59E0B]",
                    pct: summary?.breakdown.embeddingPct ?? 0,
                    tokens: summary?.breakdown.embeddingTokens ?? 0,
                  },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="inline-flex min-w-0 items-center gap-2 font-medium text-[#0F172A]">
                        <span
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            item.dot,
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="shrink-0 font-bold text-[#0F172A] tabular-nums">
                        {item.pct}% • {formatCompactTokens(item.tokens)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-300",
                          item.bar,
                        )}
                        style={{
                          width: `${item.pct > 0 ? Math.max(4, item.pct) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Logs Table (66% / 100%) + Detail Drawer (34%) */}
        <section
          aria-label="Nhật ký phân tích và chi tiết lần quét"
          className="grid grid-cols-12 items-start gap-5"
        >
          {/* Left Table */}
          <div
            className={cn(
              "relative overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white shadow-card transition-all",
              selectedLogId ? "col-span-12 xl:col-span-8" : "col-span-12",
            )}
          >
            <RefetchProgressBar active={isRefetching} />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECEF] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[15px] font-bold text-[#0F172A]">
                  Nhật ký phân tích bữa ăn gần nhất
                </h2>
                <span className="rounded-full border border-[#EAECEF] bg-[#F7F8FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums">
                  {totalLogs.toLocaleString("en-US")} lượt
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Lọc trạng thái"
                className="inline-flex items-center rounded-full border border-[#EAECEF] bg-[#F7F8FA] p-0.5"
              >
                {(
                  [
                    { key: "all", label: "Tất cả" },
                    { key: "ok", label: "Thành công" },
                    { key: "error", label: "Lỗi" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={status === item.key}
                    onClick={() => {
                      setStatus(item.key);
                      setPage(1);
                    }}
                    className={cn(
                      "rounded-full px-3 py-1 text-[12px] font-semibold transition-colors",
                      status === item.key
                        ? "bg-white text-[#0F172A] shadow-sm"
                        : "text-[#64748B] hover:text-[#0F172A]",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EAECEF] bg-[#F7F8FA]">
                    <th
                      scope="col"
                      className="whitespace-nowrap py-3 pr-3 pl-5 text-[12px] font-semibold text-[#64748B]"
                    >
                      Thời gian
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3 text-[12px] font-semibold text-[#64748B]"
                    >
                      Món nhận diện
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3 text-[12px] font-semibold text-[#64748B]"
                    >
                      Token & Độ trễ
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-3 py-3 text-[12px] font-semibold text-[#64748B]"
                    >
                      Chuẩn hóa
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap py-3 pr-5 pl-3 text-right text-[12px] font-semibold text-[#64748B]"
                    >
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEF] tabular-nums">
                  {logs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-[13px] text-[#64748B]"
                      >
                        Chưa có bản ghi quét AI nào khớp bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const isSelected = selectedLogId === log.id;
                      const isOk = log.statusCode < 400;
                      return (
                        <tr
                          key={log.id}
                          onClick={() =>
                            setSelectedLogId(isSelected ? null : log.id)
                          }
                          className={cn(
                            "cursor-pointer transition-colors",
                            isSelected
                              ? "bg-[#ECFDF5]"
                              : "hover:bg-[#F7F8FA]/80",
                          )}
                        >
                          <td className="whitespace-nowrap py-3.5 pr-3 pl-5">
                            <div className="flex flex-col">
                              <span className="font-mono text-[13px] font-bold text-[#0F172A]">
                                {formatTime(log.createdAt)}
                              </span>
                              <span className="text-[12px] text-[#64748B]">
                                {log.userName}
                              </span>
                            </div>
                          </td>
                          <td className="max-w-[220px] px-3 py-3.5">
                            <div className="flex flex-col">
                              <span className="truncate whitespace-nowrap text-[13px] font-bold text-[#0F172A]">
                                {log.mealTitle}
                              </span>
                              <code className="truncate font-mono text-[11px] text-[#64748B]">
                                {log.modelId}
                              </code>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5">
                            <div className="flex flex-col">
                              <span className="text-[13px] font-semibold text-[#0F172A]">
                                {log.totalTokens.toLocaleString("en-US")} tok
                              </span>
                              <span className="text-[11px] text-[#64748B]">
                                {log.inputTokens.toLocaleString("en-US")} in •{" "}
                                {log.outputTokens.toLocaleString("en-US")} out •{" "}
                                {(log.latencyMs / 1000).toFixed(1)}s
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                                getGroundingBadgeClass(log.groundingSummary),
                              )}
                            >
                              {log.groundingSummary}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-3.5 pr-5 pl-3 text-right">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold",
                                isOk
                                  ? "bg-[#ECFDF5] text-[#006C49]"
                                  : "bg-[#FFECEC] text-[#DC2626]",
                              )}
                            >
                              <span
                                className={cn(
                                  "size-1.5 rounded-full",
                                  isOk ? "bg-[#10B981]" : "bg-[#F43F5E]",
                                )}
                              />
                              {log.statusCode}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-[#EAECEF] px-5 py-3">
                <span className="text-[12px] text-[#64748B] tabular-nums">
                  Trang {page} / {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-[10px] border border-[#EAECEF] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-[10px] border border-[#EAECEF] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    Sau
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Inspection Drawer */}
          {selectedLogId ? (
            <aside
              aria-label="Chi tiết lần quét AI"
              className="col-span-12 overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white shadow-card xl:sticky xl:top-[84px] xl:col-span-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#EAECEF] px-4 py-3.5">
                <div className="min-w-0">
                  <h3 className="truncate text-[14px] font-bold text-[#0F172A]">
                    Chi tiết lần quét #{selectedLogId.slice(-6).toUpperCase()}
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    {detailQuery.data?.provider ?? "AI"} •{" "}
                    {detailQuery.data?.modelId ?? "Đang tải..."}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Đóng chi tiết"
                  onClick={() => setSelectedLogId(null)}
                  className="flex size-7 shrink-0 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="flex flex-col gap-4 p-4">
                {detailQuery.isLoading ? (
                  <div className="flex flex-col gap-3 py-6">
                    <div className="skeleton-shimmer h-28 w-full rounded-[12px]" />
                    <div className="skeleton-shimmer h-16 w-full rounded-[12px]" />
                    <div className="skeleton-shimmer h-24 w-full rounded-[12px]" />
                  </div>
                ) : detailQuery.data ? (
                  <>
                    {/* Thumbnail */}
                    {detailQuery.data.imageUrl ? (
                      <div className="overflow-hidden rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={detailQuery.data.imageUrl}
                          alt={detailQuery.data.mealTitle}
                          className="h-36 w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-20 items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#EAECEF] bg-[#F7F8FA] text-[12px] text-[#64748B]">
                        <ImageIcon className="size-4" aria-hidden="true" />
                        <span>Không lưu ảnh thumbnail</span>
                      </div>
                    )}

                    {/* Error banner if failed */}
                    {detailQuery.data.errorMessage ? (
                      <div className="rounded-[12px] border border-[#FCA5A5] bg-[#FFECEC] px-3 py-2 text-[12px] text-[#991B1B]">
                        {detailQuery.data.errorMessage}
                      </div>
                    ) : null}

                    {/* Visual Reasoning */}
                    <div className="rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] p-3">
                      <p className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.3px] text-[#475569] uppercase">
                        <Sparkles className="size-3 text-[#10B981]" />
                        Visual Reasoning
                      </p>
                      <p className="text-[12px] leading-5 text-[#334155]">
                        {detailQuery.data.visualReasoning ||
                          "Model không trả về ghi chú suy luận hình ảnh."}
                      </p>
                    </div>

                    {/* 2x2 Token Grid */}
                    <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                      {[
                        {
                          label: "Token ảnh",
                          value: detailQuery.data.inputImageTokens,
                          color: "text-[#4F46E5]",
                        },
                        {
                          label: "Prompt + Few-Shot",
                          value: detailQuery.data.inputTextTokens,
                          color: "text-[#4F46E5]",
                        },
                        {
                          label: "JSON đầu ra",
                          value: detailQuery.data.outputTokens,
                          color: "text-[#006C49]",
                        },
                        {
                          label: "Embedding",
                          value: detailQuery.data.embeddingTokens,
                          color: "text-[#B45309]",
                        },
                      ].map((box) => (
                        <div
                          key={box.label}
                          className="rounded-[12px] border border-[#EAECEF] bg-white p-2.5"
                        >
                          <p className="text-[11px] font-medium text-[#64748B]">
                            {box.label}
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 text-[14px] font-bold",
                              box.color,
                            )}
                          >
                            {box.value.toLocaleString("en-US")}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Total Cost Bar */}
                    <div className="flex items-center justify-between rounded-[12px] border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 tabular-nums">
                      <div>
                        <p className="text-[11px] font-semibold text-[#006C49]">
                          Tổng chi phí ước tính
                        </p>
                        <p className="text-[11px] text-[#006C49]/80">
                          {detailQuery.data.totalTokens.toLocaleString("en-US")}{" "}
                          tok • {(detailQuery.data.latencyMs / 1000).toFixed(2)}s
                          {detailQuery.data.usedFallbackModel
                            ? " • Đã fallback"
                            : ""}
                        </p>
                      </div>
                      <span className="text-[16px] font-bold text-[#002113]">
                        ${detailQuery.data.estimatedCostUsd.toFixed(5)}
                      </span>
                    </div>

                    {/* Grounding Audit */}
                    <div className="flex flex-col gap-2">
                      <p className="text-[12px] font-bold text-[#0F172A]">
                        Grounding Audit (pgvector)
                      </p>
                      {detailQuery.data.groundingAudit.length === 0 ? (
                        <p className="rounded-[10px] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#64748B]">
                          Không có chi tiết đối chiếu nguyên liệu.
                        </p>
                      ) : (
                        <div className="flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-0.5">
                          {detailQuery.data.groundingAudit.map((entry, idx) => (
                            <div
                              key={`${entry.name}-${idx}`}
                              className="flex items-start justify-between gap-2 rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-3 py-2 text-[12px]"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#0F172A]">
                                  {entry.name}
                                </p>
                                <p className="truncate text-[11px] text-[#64748B]">
                                  {entry.matchedName
                                    ? `→ ${entry.matchedName}`
                                    : getSourceLabel(entry.source)}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#006C49] tabular-nums">
                                {typeof entry.similarity === "number"
                                  ? `${(entry.similarity * 100).toFixed(0)}%`
                                  : getSourceLabel(entry.source)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="py-6 text-center text-[13px] text-[#64748B]">
                    Không tải được chi tiết bản ghi này.
                  </p>
                )}
              </div>
            </aside>
          ) : null}
        </section>
      </div>

      {/* Inline Toast */}
      {toast ? (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-2.5 text-[13px] font-medium text-white shadow-xl"
        >
          {toast.variant === "error" ? (
            <AlertCircle className="size-4 text-[#F43F5E]" aria-hidden="true" />
          ) : (
            <Check className="size-4 text-[#10B981]" aria-hidden="true" />
          )}
          <span>{toast.text}</span>
        </div>
      ) : null}
    </div>
  );
}
