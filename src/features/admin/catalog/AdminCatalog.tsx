"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUp,
  BookOpen,
  Check,
  Edit3,
  Network,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  AdminBatchProgressBanner,
  AdminTablePageSkeleton,
  LoadingButton,
  RefetchProgressBar,
} from "@/components/loading";
import { AnimatedDialog } from "@/components/ui/AnimatedDialog";
import { computeAtwaterKcal } from "@/domain/atwater-validator";
import { FOOD_GROUP_LABELS_VI } from "@/domain/catalog-promote";
import { FOOD_GROUPS, type FoodGroup } from "@/domain/nutrition";
import { cn } from "@/lib/utils";
import { adminService } from "../services/admin.service";
import type {
  AdminCatalogTab,
  PendingCatalogItemDto,
  StandardCatalogItemDto,
  VectorTestResponse,
} from "../types";

const PAGE_LIMIT = 7;

interface CatalogFormState {
  id: string | null;
  nameVi: string;
  foodGroup: FoodGroup;
  unitLabel: string;
  defaultGrams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

const EMPTY_FORM: CatalogFormState = {
  id: null,
  nameVi: "",
  foodGroup: "protein",
  unitLabel: "100g",
  defaultGrams: 100,
  kcalPer100g: 165,
  proteinPer100g: 25,
  carbsPer100g: 0,
  fatPer100g: 7,
};

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object") {
    const maybeAxios = err as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    if (maybeAxios.response?.data?.message) {
      return maybeAxios.response.data.message;
    }
    if (maybeAxios.message) return maybeAxios.message;
  }
  return fallback;
}

export function AdminCatalog() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminCatalogTab>("pending");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);

  // Per-row pending action tracking
  const [pendingRowId, setPendingRowId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Create/Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CatalogFormState>(EMPTY_FORM);

  // Backfill chunk loop state
  const [backfillState, setBackfillState] = useState<{
    running: boolean;
    processed: number;
    total: number;
    modelUsed: string;
    errors: string[];
  } | null>(null);

  // Calibration config local draft
  const [cosineThreshold, setCosineThreshold] = useState<number>(0.85);
  const [preferSameGroup, setPreferSameGroup] = useState<boolean>(true);
  const [minBiasSamples, setMinBiasSamples] = useState<number>(3);
  const [biasMin, setBiasMin] = useState<number>(0.75);
  const [biasMax, setBiasMax] = useState<number>(1.35);
  const [configDirty, setConfigDirty] = useState(false);

  // Vector similarity tester
  const [vectorQuery, setVectorQuery] = useState("sườn nướng");
  const [vectorResult, setVectorResult] = useState<VectorTestResponse | null>(
    null,
  );
  const [vectorError, setVectorError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    text: string;
    variant: "success" | "error";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string, variant: "success" | "error" = "success") => {
    setToast({ text, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const summaryQuery = useQuery({
    queryKey: ["admin", "catalog", "summary"],
    queryFn: () => adminService.fetchCatalogSummary(),
    staleTime: 15_000,
    retry: false,
  });

  const listQuery = useQuery({
    queryKey: ["admin", "catalog", "list", tab, debouncedQuery, page],
    queryFn: () =>
      adminService.fetchCatalogList({
        tab,
        q: debouncedQuery || undefined,
        page,
        limit: PAGE_LIMIT,
      }),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  });

  // Sync draft calibration fields from server when not dirty
  const summaryData = summaryQuery.data;
  useEffect(() => {
    if (!summaryData || configDirty) return;
    const raf = window.requestAnimationFrame(() => {
      setCosineThreshold(summaryData.vectorSimilarityThreshold);
      setPreferSameGroup(summaryData.preferSameFoodGroup);
      setMinBiasSamples(summaryData.minBiasSamples);
      setBiasMin(summaryData.biasMin);
      setBiasMax(summaryData.biasMax);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [summaryData, configDirty]);

  const invalidateAllCatalog = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "catalog"] });
  };

  const promoteMutation = useMutation({
    mutationFn: (id: string) => adminService.promoteUserCatalogItem(id),
    onSuccess: (res) => {
      invalidateAllCatalog();
      showToast(
        res.embedded
          ? `Đã đẩy "${res.nameVi}" lên từ điển chuẩn (kèm vector 768d).`
          : `Đã đẩy "${res.nameVi}" lên từ điển chuẩn (chưa sinh vector).`,
      );
    },
    onError: (err) => {
      showToast(
        getErrorMessage(err, "Không thể đẩy món lên từ điển chuẩn."),
        "error",
      );
    },
    onSettled: () => setPendingRowId(null),
  });

  const deleteUserItemMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteUserCatalogItem(id),
    onSuccess: () => {
      invalidateAllCatalog();
      showToast("Đã xóa món tự học khỏi hàng chờ.");
    },
    onError: (err) => {
      showToast(getErrorMessage(err, "Không xóa được món tự học."), "error");
    },
    onSettled: () => setPendingDeleteId(null),
  });

  const deleteStandardMutation = useMutation({
    mutationFn: (id: string) => adminService.deleteCatalogItem(id),
    onSuccess: () => {
      invalidateAllCatalog();
      showToast("Đã xóa món khỏi từ điển chuẩn.");
    },
    onError: (err) => {
      showToast(getErrorMessage(err, "Không xóa được món chuẩn."), "error");
    },
    onSettled: () => setPendingDeleteId(null),
  });

  const saveStandardMutation = useMutation({
    mutationFn: async (state: CatalogFormState) => {
      const payload = {
        nameVi: state.nameVi.trim(),
        foodGroup: state.foodGroup,
        unitLabel: state.unitLabel.trim() || "100g",
        defaultGrams: Number(state.defaultGrams) || 100,
        kcalPer100g: Number(state.kcalPer100g) || 0,
        proteinPer100g: Number(state.proteinPer100g) || 0,
        carbsPer100g: Number(state.carbsPer100g) || 0,
        fatPer100g: Number(state.fatPer100g) || 0,
      };
      if (state.id) {
        return adminService.updateCatalogItem(state.id, payload);
      }
      return adminService.createCatalogItem(payload);
    },
    onSuccess: (res, state) => {
      invalidateAllCatalog();
      setFormOpen(false);
      showToast(
        state.id
          ? `Đã cập nhật "${res.item.nameVi}".`
          : res.embedded
            ? `Đã thêm "${res.item.nameVi}" kèm vector 768d.`
            : `Đã thêm "${res.item.nameVi}" (chạy Backfill để sinh vector).`,
      );
    },
    onError: (err) => {
      showToast(getErrorMessage(err, "Không lưu được món ăn."), "error");
    },
  });

  const saveConfigMutation = useMutation({
    mutationFn: () =>
      adminService.patchSystemConfig({
        vectorSimilarityThreshold: cosineThreshold,
        preferSameFoodGroup: preferSameGroup,
        minBiasSamples: Math.max(1, Math.min(20, Math.round(minBiasSamples))),
        biasMin: Math.max(0.5, Math.min(1, biasMin)),
        biasMax: Math.max(1, Math.min(2, biasMax)),
      }),
    onSuccess: () => {
      setConfigDirty(false);
      void queryClient.invalidateQueries({
        queryKey: ["admin", "catalog", "summary"],
      });
      showToast("Đã lưu cấu hình Grounding & Calibration (đã xóa cache RAM).");
    },
    onError: (err) => {
      showToast(
        getErrorMessage(err, "Không lưu được cấu hình hiệu chỉnh."),
        "error",
      );
    },
  });

  const testVectorMutation = useMutation({
    mutationFn: (q: string) =>
      adminService.testVectorSimilarity({ query: q.trim() }),
    onSuccess: (res) => {
      setVectorError(null);
      setVectorResult(res);
    },
    onError: (err) => {
      setVectorResult(null);
      setVectorError(
        getErrorMessage(err, "Không kiểm thử được Vector Similarity."),
      );
    },
  });

  const handleRunBackfill = async () => {
    if (backfillState?.running) return;
    let totalProcessed = 0;
    let totalItems = summaryQuery.data?.standardTotal ?? 0;
    let modelUsed = summaryQuery.data?.embeddingModel ?? "gemini-embedding-001";
    const allErrors: string[] = [];

    setBackfillState({
      running: true,
      processed: 0,
      total: Math.max(1, totalItems),
      modelUsed,
      errors: [],
    });

    try {
      for (let guard = 0; guard < 25; guard += 1) {
        const res = await adminService.runBackfillChunk(20);
        totalProcessed += res.processed;
        totalItems = res.total;
        modelUsed = res.modelUsed;
        allErrors.push(...res.errors);

        const done = Math.max(totalProcessed, res.total - res.remaining);
        setBackfillState({
          running: res.remaining > 0 && res.processed > 0,
          processed: done,
          total: Math.max(1, res.total),
          modelUsed,
          errors: allErrors,
        });

        if (res.remaining <= 0 || res.processed === 0) break;
      }

      invalidateAllCatalog();
      if (allErrors.length > 0) {
        showToast(
          `Backfill hoàn tất kèm ${allErrors.length} cảnh báo.`,
          "error",
        );
      } else {
        showToast(
          totalProcessed > 0
            ? `Đã backfill vector 768d cho ${totalProcessed} món (${modelUsed}).`
            : "Tất cả món chuẩn đã có vector 768d mới nhất.",
        );
      }
    } catch (err) {
      setBackfillState(null);
      showToast(
        getErrorMessage(err, "Backfill embedding thất bại."),
        "error",
      );
    }
  };

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditModal = (item: StandardCatalogItemDto) => {
    setForm({
      id: item.id,
      nameVi: item.nameVi,
      foodGroup: item.foodGroup,
      unitLabel: item.unitLabel,
      defaultGrams: item.defaultGrams,
      kcalPer100g: item.kcalPer100g,
      proteinPer100g: item.proteinPer100g,
      carbsPer100g: item.carbsPer100g,
      fatPer100g: item.fatPer100g,
    });
    setFormOpen(true);
  };

  if (summaryQuery.isLoading && !summaryQuery.data) {
    return <AdminTablePageSkeleton rows={6} />;
  }

  const summary = summaryQuery.data;
  const listData = listQuery.data;
  const isRefetching = listQuery.isFetching && !listQuery.isLoading;
  const totalPages = Math.max(
    1,
    Math.ceil((listData?.total ?? 0) / PAGE_LIMIT),
  );

  const liveAtwater = Math.round(
    computeAtwaterKcal(
      form.proteinPer100g,
      form.carbsPer100g,
      form.fatPer100g,
    ),
  );
  const atwaterDiffPct =
    liveAtwater > 0
      ? Math.round((Math.abs(form.kcalPer100g - liveAtwater) / liveAtwater) * 100)
      : 0;

  return (
    <div className="flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#EAECEF] bg-white/95 px-6 py-4 backdrop-blur-md">
        <div>
          <h1 className="text-[22px] leading-7 font-bold tracking-[-0.3px] text-[#0F172A]">
            Từ điển & Hiệu chỉnh Dinh dưỡng
          </h1>
          <p className="mt-0.5 text-[13px] text-[#64748B]">
            Quản lý FoodCatalog chuẩn, duyệt món tự học và tinh chỉnh ngưỡng
            pgvector
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LoadingButton
            loading={Boolean(backfillState?.running)}
            loadingText="Đang backfill..."
            onClick={() => void handleRunBackfill()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[12px] border border-[#EAECEF] bg-white px-3.5 text-[13px] font-semibold text-[#0F172A] transition-colors hover:border-[#10B981] hover:text-[#006C49]"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            <span>Chạy Backfill Embedding</span>
          </LoadingButton>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[12px] bg-[#10B981] px-4 text-[13px] font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Thêm món chuẩn</span>
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-5 p-6">
        {/* Live Backfill Progress Banner */}
        {backfillState ? (
          <AdminBatchProgressBanner
            title={
              backfillState.running
                ? `Đang xử lý ${backfillState.processed}/${backfillState.total} món...`
                : `Hoàn tất Backfill (${backfillState.processed}/${backfillState.total} món)`
            }
            subtitle={`Model: ${backfillState.modelUsed}${backfillState.errors.length > 0 ? ` • ${backfillState.errors.length} lỗi` : " • HNSW Index đã đảm bảo"}`}
            current={backfillState.processed}
            total={backfillState.total}
          />
        ) : null}

        {summary && !summary.tablesReady ? (
          <div className="flex items-start gap-2.5 rounded-[16px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-[#D97706]"
              aria-hidden="true"
            />
            <span>
              Các cột vector / bảng <code>UserFoodCatalog</code> chưa đồng bộ
              trên DB. Sau khi dừng server, chạy <code>bunx prisma db push</code>{" "}
              và <code>bun prisma/backfill-embeddings.ts</code>.
            </span>
          </div>
        ) : null}

        {/* 4 KPI Cards */}
        <section
          aria-label="Chỉ số từ điển và hiệu chỉnh"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Từ điển chuẩn (FoodCatalog)
              </span>
              <BookOpen className="size-4 text-[#006C49]" aria-hidden="true" />
            </div>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums">
              {summary?.standardTotal ?? 0} món
            </p>
            <span className="inline-flex w-fit items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#006C49] tabular-nums">
              {summary?.standardEmbedded ?? 0}/{summary?.standardTotal ?? 0} có
              vector 768d
            </span>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Món tự học (UserFoodCatalog)
              </span>
              <Sparkles className="size-4 text-[#F59E0B]" aria-hidden="true" />
            </div>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums">
              {summary?.userTotal ?? 0} món
            </p>
            <span className="inline-flex w-fit items-center rounded-full bg-[#FFEEDE] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309] tabular-nums">
              {summary?.pendingCount ?? 0} món chờ duyệt
            </span>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Ngưỡng Cosine (pgvector)
              </span>
              <Network className="size-4 text-[#4F46E5]" aria-hidden="true" />
            </div>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums">
              {cosineThreshold.toFixed(2)}
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#006C49]">
              <span
                className={cn(
                  "size-2 rounded-full",
                  summary?.hnswIndexActive ? "bg-[#10B981]" : "bg-[#F59E0B]",
                )}
              />
              {summary?.hnswIndexActive
                ? "HNSW Index • Đang bật"
                : "HNSW Index • Chưa tạo"}
            </span>
          </article>

          <article className="flex flex-col justify-between gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Độ lệch khẩu phần TB
              </span>
              <SlidersHorizontal
                className="size-4 text-[#10B981]"
                aria-hidden="true"
              />
            </div>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums">
              {summary?.avgPortionDeviationPct !== null &&
              summary?.avgPortionDeviationPct !== undefined
                ? `${summary.avgPortionDeviationPct > 0 ? "+" : ""}${summary.avgPortionDeviationPct}%`
                : "—"}
            </p>
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {summary?.deviationSamples
                ? `Từ ${summary.deviationSamples} mẫu MealItem`
                : "Chưa đủ mẫu hiệu chỉnh"}
            </span>
          </article>
        </section>

        {/* Bottom Two-Column Layout (equal height on desktop 1440px) */}
        <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* Left: Dictionary Management Table */}
          <div className="relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[16px] border border-[#EAECEF] bg-white shadow-card lg:col-span-8">
            <div className="flex flex-1 flex-col">
              <RefetchProgressBar active={isRefetching} />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECEF] p-4">
              <div
                role="tablist"
                aria-label="Chế độ từ điển"
                className="inline-flex items-center gap-1 rounded-full border border-[#EAECEF] bg-[#F7F8FA] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "pending"}
                  onClick={() => {
                    setTab("pending");
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums transition-colors",
                    tab === "pending"
                      ? "bg-white text-[#0F172A] shadow-sm"
                      : "text-[#64748B] hover:text-[#0F172A]",
                  )}
                >
                  Món tự học chờ duyệt ({summary?.pendingCount ?? 0})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "standard"}
                  onClick={() => {
                    setTab("standard");
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums transition-colors",
                    tab === "standard"
                      ? "bg-white text-[#0F172A] shadow-sm"
                      : "text-[#64748B] hover:text-[#0F172A]",
                  )}
                >
                  Từ điển chuẩn ({summary?.standardTotal ?? 0})
                </button>
              </div>

              <div className="relative w-56 max-w-full">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <label htmlFor="admin-catalog-search" className="sr-only">
                  Tìm tên món hoặc key
                </label>
                <input
                  id="admin-catalog-search"
                  name="admin-catalog-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm tên món hoặc key..."
                  aria-label="Tìm tên món"
                  className="min-h-[36px] w-full rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] pr-3 pl-8 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              {tab === "pending" ? (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#F7F8FA]">
                      <th className="whitespace-nowrap py-3 pr-2 pl-4 text-[12px] font-semibold text-[#64748B]">
                        Tên món & Nhóm
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-[12px] font-semibold text-[#64748B]">
                        Mật độ /100g
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-[12px] font-semibold text-[#64748B]">
                        Xác nhận
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-[12px] font-semibold text-[#64748B]">
                        Kiểm định
                      </th>
                      <th className="whitespace-nowrap py-3 pr-4 pl-2 text-right text-[12px] font-semibold text-[#64748B]">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF] tabular-nums">
                    {!listData ||
                    listData.tab !== "pending" ||
                    listData.items.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-[13px] text-[#64748B]"
                        >
                          Không có món tự học nào đang chờ duyệt.
                        </td>
                      </tr>
                    ) : (
                      (listData.items as PendingCatalogItemDto[]).map(
                        (item) => (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-[#F7F8FA]/80"
                          >
                            <td className="py-3.5 pr-2 pl-4">
                              <div className="flex flex-col items-start gap-1">
                                <span className="text-[13px] font-semibold text-[#0F172A]">
                                  {item.nameVi}
                                </span>
                                <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                                  {FOOD_GROUP_LABELS_VI[item.foodGroup]}
                                </span>
                              </div>
                            </td>
                            <td className="px-2.5 py-3.5">
                              <div className="flex flex-col">
                                <span className="text-[12px] font-semibold text-[#0F172A]">
                                  {Math.round(item.kcalPer100g)} kcal
                                </span>
                                <span className="text-[11px] text-[#64748B]">
                                  Đ {Math.round(item.proteinPer100g)} • B{" "}
                                  {Math.round(item.carbsPer100g)} • Béo{" "}
                                  {Math.round(item.fatPer100g)}
                                </span>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3.5 text-[12px] font-semibold text-[#0F172A]">
                              {item.verifiedCount} lần
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3.5">
                              {item.atwaterOk ? (
                                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#006C49]">
                                  Atwater ✓
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-[#FFEEDE] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                                  Biên độ rộng
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap py-3.5 pr-4 pl-2 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <LoadingButton
                                  loading={pendingRowId === item.id}
                                  onClick={() => {
                                    setPendingRowId(item.id);
                                    promoteMutation.mutate(item.id);
                                  }}
                                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#006C49] hover:bg-[#D1FAE5]"
                                >
                                  <ArrowUp className="size-3" />
                                  <span>Đẩy lên chuẩn</span>
                                </LoadingButton>
                                <LoadingButton
                                  loading={pendingDeleteId === item.id}
                                  aria-label={`Xóa ${item.nameVi}`}
                                  onClick={() => {
                                    setPendingDeleteId(item.id);
                                    deleteUserItemMutation.mutate(item.id);
                                  }}
                                  className="flex size-7 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#FFECEC] hover:text-[#DC2626]"
                                >
                                  <Trash2 className="size-3.5" />
                                </LoadingButton>
                              </div>
                            </td>
                          </tr>
                        ),
                      )
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#F7F8FA]">
                      <th className="whitespace-nowrap py-3 pr-2 pl-4 text-[12px] font-semibold text-[#64748B]">
                        Tên món & Nhóm
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-[12px] font-semibold text-[#64748B]">
                        Mật độ /100g
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-[12px] font-semibold text-[#64748B]">
                        Khẩu phần
                      </th>
                      <th className="whitespace-nowrap px-2.5 py-3 text-[12px] font-semibold text-[#64748B]">
                        Vector 768d
                      </th>
                      <th className="whitespace-nowrap py-3 pr-4 pl-2 text-right text-[12px] font-semibold text-[#64748B]">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF] tabular-nums">
                    {!listData ||
                    listData.tab !== "standard" ||
                    listData.items.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-[13px] text-[#64748B]"
                        >
                          Chưa tìm thấy món chuẩn nào khớp từ khóa.
                        </td>
                      </tr>
                    ) : (
                      (listData.items as StandardCatalogItemDto[]).map(
                        (item) => (
                          <tr
                            key={item.id}
                            className="transition-colors hover:bg-[#F7F8FA]/80"
                          >
                            <td className="py-3.5 pr-2 pl-4">
                              <div className="flex flex-col items-start gap-1">
                                <span className="text-[13px] font-semibold text-[#0F172A]">
                                  {item.nameVi}
                                </span>
                                <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                                  {FOOD_GROUP_LABELS_VI[item.foodGroup]}
                                </span>
                              </div>
                            </td>
                            <td className="px-2.5 py-3.5">
                              <div className="flex flex-col">
                                <span className="text-[12px] font-semibold text-[#0F172A]">
                                  {Math.round(item.kcalPer100g)} kcal
                                </span>
                                <span className="text-[11px] text-[#64748B]">
                                  Đ {Math.round(item.proteinPer100g)} • B{" "}
                                  {Math.round(item.carbsPer100g)} • Béo{" "}
                                  {Math.round(item.fatPer100g)}
                                </span>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3.5 text-[12px] text-[#475569]">
                              {item.defaultGrams}g ({item.unitLabel})
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3.5">
                              {item.hasEmbedding ? (
                                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#006C49]">
                                  768d ✓
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B]">
                                  Chưa có
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap py-3.5 pr-4 pl-2 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Sửa ${item.nameVi}`}
                                  onClick={() => openEditModal(item)}
                                  className="flex size-7 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#ECFDF5] hover:text-[#006C49]"
                                >
                                  <Edit3 className="size-3.5" />
                                </button>
                                <LoadingButton
                                  loading={pendingDeleteId === item.id}
                                  aria-label={`Xóa ${item.nameVi}`}
                                  onClick={() => {
                                    setPendingDeleteId(item.id);
                                    deleteStandardMutation.mutate(item.id);
                                  }}
                                  className="flex size-7 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#FFECEC] hover:text-[#DC2626]"
                                >
                                  <Trash2 className="size-3.5" />
                                </LoadingButton>
                              </div>
                            </td>
                          </tr>
                        ),
                      )
                    )}
                  </tbody>
                </table>
              )}
            </div>

            </div>

            {totalPages > 1 ? (
              <div className="mt-auto flex items-center justify-between border-t border-[#EAECEF] bg-[#F7F8FA]/50 px-4 py-3">
                <span className="text-[12px] text-[#64748B] tabular-nums">
                  Trang {page} / {totalPages} • Tổng {listData?.total ?? 0} món
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-[10px] border border-[#EAECEF] bg-white px-3 py-1 text-[12px] font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-[10px] border border-[#EAECEF] bg-white px-3 py-1 text-[12px] font-semibold text-[#0F172A] disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-auto border-t border-[#EAECEF] bg-[#F7F8FA]/50 px-4 py-3 text-[12px] text-[#64748B] tabular-nums">
                Hiển thị {listData?.items.length ?? 0} / {listData?.total ?? 0} món
              </div>
            )}
          </div>

          {/* Right: 2 Stacked Cards */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            {/* Card 1: Cấu hình Grounding & Calibration */}
            <article className="flex flex-col gap-4 rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card">
              <h2 className="text-[15px] font-bold text-[#0F172A]">
                Cấu hình Grounding & Calibration
              </h2>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="cosine-slider"
                    className="text-[12px] font-semibold text-[#0F172A]"
                  >
                    Ngưỡng Cosine tối thiểu
                  </label>
                  <label htmlFor="cosine-number-input" className="sr-only">
                    Giá trị ngưỡng Cosine tối thiểu
                  </label>
                  <input
                    id="cosine-number-input"
                    name="cosineThreshold"
                    type="number"
                    min={0.7}
                    max={0.95}
                    step={0.01}
                    value={cosineThreshold}
                    onChange={(e) => {
                      const val = Number.parseFloat(e.target.value);
                      if (Number.isFinite(val)) {
                        setCosineThreshold(
                          Math.min(0.95, Math.max(0.7, Number(val.toFixed(2)))),
                        );
                        setConfigDirty(true);
                      }
                    }}
                    className="w-16 rounded-[8px] border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-center font-mono text-[12px] font-bold text-[#006C49] tabular-nums focus:outline-none"
                  />
                </div>
                <input
                  id="cosine-slider"
                  name="cosineThresholdSlider"
                  type="range"
                  min={0.7}
                  max={0.95}
                  step={0.01}
                  value={cosineThreshold}
                  onChange={(e) => {
                    setCosineThreshold(Number.parseFloat(e.target.value));
                    setConfigDirty(true);
                  }}
                  className="h-2 w-full cursor-pointer rounded-full bg-[#F1F5F9] accent-[#10B981]"
                />
                <p className="text-[11px] text-[#64748B]">
                  Lưu trực tiếp trong <code>SystemConfig</code> • Khuyến nghị
                  0.84–0.88 để tách các món dễ nhầm.
                </p>
              </div>

              <div className="divide-y divide-[#EAECEF] border-t border-[#EAECEF]">
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-[13px] font-medium text-[#0F172A]">
                    Lọc ưu tiên cùng FoodGroup
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferSameGroup}
                    aria-label="Lọc ưu tiên cùng FoodGroup"
                    onClick={() => {
                      setPreferSameGroup((p) => !p);
                      setConfigDirty(true);
                    }}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200",
                      preferSameGroup ? "bg-[#10B981]" : "bg-[#CBD5E1]",
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block size-5 rounded-full bg-white shadow transition-transform duration-200",
                        preferSameGroup ? "translate-x-5" : "translate-x-0",
                      )}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <label
                    htmlFor="bias-samples-input"
                    className="text-[13px] font-medium text-[#0F172A]"
                  >
                    Số mẫu tối thiểu bật Bias
                  </label>
                  <input
                    id="bias-samples-input"
                    name="minBiasSamples"
                    type="number"
                    min={1}
                    max={20}
                    value={minBiasSamples}
                    onChange={(e) => {
                      setMinBiasSamples(Number.parseInt(e.target.value || "1", 10));
                      setConfigDirty(true);
                    }}
                    className="w-20 rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-2.5 py-1 text-right text-[13px] font-semibold text-[#0F172A] tabular-nums focus:border-[#10B981] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="text-[13px] font-medium text-[#0F172A]">
                    Khung kẹp Bias
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="bias-min-input" className="sr-only">
                      Bias tối thiểu
                    </label>
                    <input
                      id="bias-min-input"
                      name="biasMin"
                      type="number"
                      step={0.05}
                      min={0.5}
                      max={1}
                      aria-label="Bias tối thiểu"
                      value={biasMin}
                      onChange={(e) => {
                        setBiasMin(Number.parseFloat(e.target.value || "0.75"));
                        setConfigDirty(true);
                      }}
                      className="w-16 rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-2 py-1 text-center font-mono text-[12px] font-semibold tabular-nums focus:border-[#10B981] focus:bg-white focus:outline-none"
                    />
                    <span className="text-[#64748B]">–</span>
                    <label htmlFor="bias-max-input" className="sr-only">
                      Bias tối đa
                    </label>
                    <input
                      id="bias-max-input"
                      name="biasMax"
                      type="number"
                      step={0.05}
                      min={1}
                      max={2}
                      aria-label="Bias tối đa"
                      value={biasMax}
                      onChange={(e) => {
                        setBiasMax(Number.parseFloat(e.target.value || "1.35"));
                        setConfigDirty(true);
                      }}
                      className="w-16 rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-2 py-1 text-center font-mono text-[12px] font-semibold tabular-nums focus:border-[#10B981] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <LoadingButton
                loading={saveConfigMutation.isPending}
                loadingText="Đang lưu..."
                onClick={() => saveConfigMutation.mutate()}
                className="min-h-[40px] w-full rounded-[12px] border border-[#10B981] bg-white text-[13px] font-semibold text-[#006C49] transition-colors hover:bg-[#ECFDF5]"
              >
                Lưu cấu hình hiệu chỉnh
              </LoadingButton>
            </article>

            {/* Card 2: Kiểm thử nhanh Vector Similarity */}
            <article className="flex flex-col gap-3.5 rounded-[16px] border border-[#EAECEF] bg-white p-5 shadow-card">
              <h2 className="text-[15px] font-bold text-[#0F172A]">
                Kiểm thử nhanh Vector Similarity
              </h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!vectorQuery.trim()) return;
                  testVectorMutation.mutate(vectorQuery);
                }}
                className="flex items-center gap-2"
              >
                <label htmlFor="vector-query-input" className="sr-only">
                  Từ khóa kiểm thử vector
                </label>
                <input
                  id="vector-query-input"
                  name="vectorQuery"
                  type="text"
                  value={vectorQuery}
                  onChange={(e) => setVectorQuery(e.target.value)}
                  placeholder="VD: sườn nướng"
                  aria-label="Từ khóa kiểm thử vector"
                  className="min-h-[40px] min-w-0 flex-1 rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-[13px] text-[#0F172A] focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
                <LoadingButton
                  type="submit"
                  loading={testVectorMutation.isPending}
                  loadingText="Đang dò..."
                  className="min-h-[40px] shrink-0 rounded-[12px] bg-[#10B981] px-4 text-[13px] font-semibold text-white hover:opacity-95"
                >
                  Kiểm thử
                </LoadingButton>
              </form>

              {vectorError ? (
                <div className="rounded-[12px] border border-[#FCA5A5] bg-[#FFECEC] px-3 py-2 text-[12px] text-[#991B1B]">
                  {vectorError}
                </div>
              ) : null}

              {vectorResult ? (
                <div className="divide-y divide-[#EAECEF] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3.5 tabular-nums">
                  {vectorResult.results.length === 0 ? (
                    <p className="py-4 text-center text-[12px] text-[#64748B]">
                      Chưa có món nào có vector embedding trong FoodCatalog.
                    </p>
                  ) : (
                    vectorResult.results.map((r) => (
                      <div
                        key={r.nameVi}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "truncate text-[12px]",
                              r.matched
                                ? "font-semibold text-[#0F172A]"
                                : "font-medium text-[#64748B]",
                            )}
                          >
                            {r.nameVi}
                          </p>
                          <p className="text-[10px] text-[#94A3B8]">
                            {FOOD_GROUP_LABELS_VI[r.foodGroup]}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold",
                            r.matched
                              ? "bg-[#ECFDF5] text-[#006C49]"
                              : "bg-[#E2E8F0] text-[#475569]",
                          )}
                        >
                          {r.similarity.toFixed(2)} •{" "}
                          {r.matched ? "Khớp" : "Bỏ qua"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <p className="rounded-[12px] border border-dashed border-[#EAECEF] bg-[#F7F8FA] px-3 py-4 text-center text-[12px] text-[#64748B]">
                  Nhập tên món Việt và bấm Kiểm thử để so sánh điểm cosine top 5
                  với ngưỡng {cosineThreshold.toFixed(2)}.
                </p>
              )}
            </article>
          </div>
        </section>
      </div>

      {/* Modal: Thêm / Sửa món chuẩn (có Atwater Live Preview) */}
      <AnimatedDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        role="dialog"
        ariaLabel={form.id ? "Sửa món chuẩn" : "Thêm món chuẩn"}
        panelClassName="max-w-[460px] p-0 text-left overflow-hidden"
      >
        <div>
          <div className="flex items-center justify-between border-b border-[#EAECEF] px-5 py-4">
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              {form.id ? "Cập nhật món chuẩn" : "Thêm món chuẩn (FoodCatalog)"}
            </h2>
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => setFormOpen(false)}
              className="flex size-7 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-[#F7F8FA]"
            >
              <X className="size-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveStandardMutation.mutate(form);
            }}
            className="flex flex-col gap-4 p-5"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cat-name"
                className="text-[12px] font-semibold text-[#64748B]"
              >
                Tên món tiếng Việt
              </label>
              <input
                id="cat-name"
                name="nameVi"
                required
                value={form.nameVi}
                onChange={(e) =>
                  setForm((f) => ({ ...f, nameVi: e.target.value }))
                }
                placeholder="VD: Sườn cốt lết nướng"
                className="min-h-[40px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-base text-[#0F172A] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-semibold text-[#64748B]">
                Nhóm thực phẩm
              </span>
              <div className="flex flex-wrap gap-1.5">
                {FOOD_GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, foodGroup: group }))}
                    className={cn(
                      "rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors",
                      form.foodGroup === group
                        ? "border-[#10B981] bg-[#ECFDF5] text-[#006C49]"
                        : "border-[#EAECEF] bg-white text-[#64748B] hover:text-[#0F172A]",
                    )}
                  >
                    {FOOD_GROUP_LABELS_VI[group]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cat-unit"
                  className="text-[11px] font-semibold text-[#64748B]"
                >
                  Đơn vị mặc định
                </label>
                <input
                  id="cat-unit"
                  name="unitLabel"
                  value={form.unitLabel}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, unitLabel: e.target.value }))
                  }
                  className="min-h-[38px] rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-[13px] focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="cat-grams"
                  className="text-[11px] font-semibold text-[#64748B]"
                >
                  Khối lượng mặc định (g)
                </label>
                <input
                  id="cat-grams"
                  name="defaultGrams"
                  type="number"
                  min={1}
                  value={form.defaultGrams}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      defaultGrams: Number.parseFloat(e.target.value || "100"),
                    }))
                  }
                  className="min-h-[38px] rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-[13px] font-semibold tabular-nums focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 tabular-nums">
              {[
                { key: "kcalPer100g" as const, label: "kcal", color: "text-[#0F172A]" },
                { key: "proteinPer100g" as const, label: "Đạm (g)", color: "text-[#4F46E5]" },
                { key: "carbsPer100g" as const, label: "Bột (g)", color: "text-[#D97706]" },
                { key: "fatPer100g" as const, label: "Béo (g)", color: "text-[#F43F5E]" },
              ].map((field) => (
                <div key={field.key} className="flex flex-col gap-1">
                  <label
                    htmlFor={`cat-${field.key}`}
                    className={cn("text-[11px] font-semibold", field.color)}
                  >
                    {field.label}
                  </label>
                  <input
                    id={`cat-${field.key}`}
                    name={field.key}
                    type="number"
                    step={0.1}
                    min={0}
                    value={form[field.key]}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        [field.key]: Number.parseFloat(e.target.value || "0"),
                      }))
                    }
                    className="min-h-[38px] w-full rounded-[10px] border border-[#EAECEF] bg-[#F7F8FA] px-2 text-center text-[13px] font-bold focus:border-[#10B981] focus:bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Live Atwater Preview */}
            <div
              className={cn(
                "flex items-center justify-between rounded-[12px] border px-3.5 py-2.5 text-[12px] tabular-nums",
                atwaterDiffPct > 15
                  ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                  : "border-[#A7F3D0] bg-[#ECFDF5] text-[#006C49]",
              )}
            >
              <span>Atwater (4P + 4C + 9F)</span>
              <span className="font-bold">
                {liveAtwater} kcal/100g{" "}
                {atwaterDiffPct > 15 ? `(lệch ${atwaterDiffPct}%)` : "✓"}
              </span>
            </div>

            <LoadingButton
              type="submit"
              loading={saveStandardMutation.isPending}
              loadingText="Đang lưu & sinh vector..."
              className="min-h-[42px] w-full rounded-[12px] bg-[#10B981] text-[13px] font-semibold text-white hover:opacity-95"
            >
              {form.id ? "Cập nhật món chuẩn" : "Lưu & sinh vector 768d"}
            </LoadingButton>
          </form>
        </div>
      </AnimatedDialog>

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
