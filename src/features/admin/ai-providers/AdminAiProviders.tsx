"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlaskConical,
  KeyRound,
  RefreshCw,
  Search,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  AdminProvidersSkeleton,
  LoadingButton,
  RefetchProgressBar,
} from "@/components/loading";
import { AnimatedDialog } from "@/components/ui/AnimatedDialog";
import { cn } from "@/lib/utils";
import { adminService } from "../services/admin.service";
import type {
  AdminDiscoveredModel,
  AdminProviderId,
  AdminProviderItem,
} from "../types";

type CapabilityFilter = "all" | "vision" | "embedding" | "verified";
type ProviderFilter = "all" | AdminProviderId;

const MODELS_PER_PAGE = 8;

const PROVIDER_FILTER_OPTIONS: ReadonlyArray<{
  key: ProviderFilter;
  label: string;
}> = [
  { key: "all", label: "Tất cả" },
  { key: "gemini", label: "Google Gemini" },
  { key: "openai", label: "OpenAI" },
  { key: "anthropic", label: "Anthropic" },
  { key: "ollama", label: "Ollama" },
];

export function AdminAiProviders() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>("all");
  const [capFilter, setCapFilter] = useState<CapabilityFilter>("all");
  const [page, setPage] = useState(1);

  const [discoveringProvider, setDiscoveringProvider] =
    useState<AdminProviderId | null>(null);
  const [verifyingKey, setVerifyingKey] = useState<string | null>(null);
  const [batchVerifying, setBatchVerifying] = useState(false);

  const [editingProvider, setEditingProvider] =
    useState<AdminProviderItem | null>(null);
  const [keyDraft, setKeyDraft] = useState("");
  const [baseUrlDraft, setBaseUrlDraft] = useState("");
  const [toast, setToast] = useState<{
    text: string;
    variant: "success" | "error" | "warning";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (
    text: string,
    variant: "success" | "error" | "warning" = "success",
  ) => {
    setToast({ text, variant });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3800);
  };

  const providersQuery = useQuery({
    queryKey: ["admin", "ai-providers"],
    queryFn: () => adminService.fetchProviders(),
    staleTime: 30_000,
    retry: false,
  });

  const saveProviderMutation = useMutation({
    mutationFn: adminService.saveProviderConfig,
    onSuccess: (updatedProviders) => {
      queryClient.setQueryData(
        ["admin", "ai-providers"],
        (old: typeof providersQuery.data) =>
          old ? { ...old, providers: updatedProviders } : old,
      );
      setEditingProvider(null);
      setKeyDraft("");
      showToast("Đã mã hóa AES-256-GCM và lưu cấu hình Provider.");
    },
    onError: (err) => {
      showToast(
        err instanceof Error ? err.message : "Không lưu được API Key.",
        "error",
      );
    },
  });

  const discoverMutation = useMutation({
    mutationFn: (provider: AdminProviderId) =>
      adminService.discoverProvider(provider),
    onMutate: (provider) => {
      setDiscoveringProvider(provider);
    },
    onSuccess: (res) => {
      queryClient.setQueryData(
        ["admin", "ai-providers"],
        (old: typeof providersQuery.data) =>
          old ? { ...old, providers: res.providers } : old,
      );
      setPage(1);
      if (res.discovery.ok) {
        showToast(
          `Đã quét ${res.discovery.models.length} model tương thích từ ${res.discovery.provider} (${res.discovery.latencyMs}ms).`,
        );
      } else {
        showToast(
          res.discovery.errorMessage || "Không quét được model.",
          "error",
        );
      }
    },
    onError: (err) => {
      showToast(
        err instanceof Error ? err.message : "Lỗi khi quét model.",
        "error",
      );
    },
    onSettled: () => {
      setDiscoveringProvider(null);
    },
  });

  const verifyModelMutation = useMutation({
    mutationFn: (input: { provider: AdminProviderId; modelId: string }) =>
      adminService.verifyModel(input.provider, input.modelId),
    onMutate: (input) => {
      setVerifyingKey(`${input.provider}:${input.modelId}`);
    },
    onSuccess: (res) => {
      queryClient.setQueryData(
        ["admin", "ai-providers"],
        (old: typeof providersQuery.data) =>
          old ? { ...old, providers: res.providers } : old,
      );
      if (res.probe.ok) {
        showToast(
          `${res.probe.modelId} hoạt động tốt (${res.probe.latencyMs}ms).`,
        );
      } else {
        showToast(
          `${res.probe.modelId} lỗi: ${res.probe.errorMessage ?? "Không phản hồi"}`,
          "error",
        );
      }
    },
    onError: (err) => {
      showToast(
        err instanceof Error ? err.message : "Lỗi khi kiểm thử model.",
        "error",
      );
    },
    onSettled: () => {
      setVerifyingKey(null);
    },
  });

  const routingMutation = useMutation({
    mutationFn: adminService.updateRouting,
    onSuccess: (updatedConfig) => {
      queryClient.setQueryData(
        ["admin", "ai-providers"],
        (old: typeof providersQuery.data) =>
          old ? { ...old, systemConfig: updatedConfig } : old,
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
      showToast("Đã cập nhật định tuyến model AI.");
    },
    onError: () => {
      showToast("Không cập nhật được định tuyến model.", "error");
    },
  });

  const providers = useMemo(
    () => providersQuery.data?.providers ?? [],
    [providersQuery.data],
  );
  const systemConfig = providersQuery.data?.systemConfig;

  const allModels: AdminDiscoveredModel[] = useMemo(
    () => providers.flatMap((p) => p.discoveredModels),
    [providers],
  );

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allModels.filter((m) => {
      if (providerFilter !== "all" && m.provider !== providerFilter) {
        return false;
      }
      if (capFilter === "vision" && !m.capabilities.includes("vision")) {
        return false;
      }
      if (capFilter === "embedding" && !m.capabilities.includes("embedding")) {
        return false;
      }
      if (capFilter === "verified" && m.verifyStatus !== "verified") {
        return false;
      }
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
      );
    });
  }, [allModels, capFilter, providerFilter, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredModels.length / MODELS_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * MODELS_PER_PAGE;
  const pageModels = filteredModels.slice(startIdx, startIdx + MODELS_PER_PAGE);

  const handleBatchVerifyVisible = async () => {
    if (batchVerifying || pageModels.length === 0) return;
    setBatchVerifying(true);
    let okCount = 0;
    let failCount = 0;

    try {
      for (const m of pageModels) {
        setVerifyingKey(`${m.provider}:${m.id}`);
        try {
          const res = await adminService.verifyModel(m.provider, m.id);
          queryClient.setQueryData(
            ["admin", "ai-providers"],
            (old: typeof providersQuery.data) =>
              old ? { ...old, providers: res.providers } : old,
          );
          if (res.probe.ok) okCount += 1;
          else failCount += 1;
        } catch {
          failCount += 1;
        }
      }
      showToast(
        `Đã kiểm thử ${pageModels.length} model: ${okCount} hoạt động, ${failCount} lỗi.`,
        failCount > 0 ? "warning" : "success",
      );
    } finally {
      setVerifyingKey(null);
      setBatchVerifying(false);
    }
  };

  const handleAssignRoute = (
    model: AdminDiscoveredModel,
    slot: "primary" | "fallback" | "embedding",
  ) => {
    if (model.verifyStatus === "failed") {
      showToast(
        `Model "${model.id}" vừa kiểm thử thất bại. Hãy kiểm thử lại trước khi đặt làm mặc định.`,
        "error",
      );
      return;
    }

    if (model.verifyStatus !== "verified") {
      showToast(
        `Đã đặt "${model.id}" (khuyến nghị bấm Kiểm thử để xác nhận quyền trên key).`,
        "warning",
      );
    }

    if (slot === "primary") {
      routingMutation.mutate({
        primaryVisionProvider: model.provider,
        primaryVisionModel: model.id,
      });
    } else if (slot === "fallback") {
      routingMutation.mutate({
        fallbackVisionProvider: model.provider,
        fallbackVisionModel: model.id,
      });
    } else {
      routingMutation.mutate({
        embeddingProvider: model.provider,
        embeddingModel: model.id,
      });
    }
  };

  if (providersQuery.isLoading && !providersQuery.data) {
    return <AdminProvidersSkeleton />;
  }

  const openKeyModal = (item: AdminProviderItem) => {
    setEditingProvider(item);
    setKeyDraft("");
    setBaseUrlDraft(item.baseUrl ?? "");
  };

  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[#EAECEF] bg-white/95 px-6 py-4 backdrop-blur-md">
        <div>
          <h1 className="text-[22px] leading-7 font-bold tracking-[-0.3px] text-[#0F172A]">
            AI Providers & Models
          </h1>
          <p className="text-[13px] text-[#64748B]">
            Quản lý API Key mã hóa AES-256-GCM (100% trong Database), lọc & kiểm
            thử sống model trước khi định tuyến
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-[12px] font-semibold text-[#006C49] tabular-nums">
          <Sparkles className="size-3.5" aria-hidden="true" />
          <span>{allModels.length} model tương thích</span>
        </span>
      </header>
      <RefetchProgressBar
        active={providersQuery.isFetching && !providersQuery.isLoading}
      />

      {toast ? (
        <div
          role="status"
          className={cn(
            "fixed right-6 bottom-6 z-50 rounded-[14px] px-4 py-2.5 text-[13px] font-semibold shadow-lg",
            toast.variant === "error"
              ? "bg-[#DC2626] text-white"
              : toast.variant === "warning"
                ? "bg-[#D97706] text-white"
                : "bg-[#0F172A] text-white",
          )}
        >
          {toast.text}
        </div>
      ) : null}

      <div className="flex flex-col gap-6 p-6">
        {/* Dải 3 slot định tuyến model */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <RoutingSlotCard
            label="Model Vision chính"
            provider={systemConfig?.primaryVisionProvider ?? "gemini"}
            model={systemConfig?.primaryVisionModel ?? "gemini-2.5-flash"}
            badge="PRIMARY"
            badgeClass="bg-[#ECFDF5] text-[#006C49]"
          />
          <RoutingSlotCard
            label="Model Vision dự phòng"
            provider={systemConfig?.fallbackVisionProvider ?? "Chưa đặt"}
            model={
              systemConfig?.fallbackVisionModel ?? "Tự fallback khi 429 / 5xx"
            }
            badge="FALLBACK"
            badgeClass="bg-[#FEF3C7] text-[#92400E]"
            onClear={
              systemConfig?.fallbackVisionModel
                ? () =>
                    routingMutation.mutate({
                      fallbackVisionProvider: null,
                      fallbackVisionModel: null,
                    })
                : undefined
            }
          />
          <RoutingSlotCard
            label="Model Embedding"
            provider={systemConfig?.embeddingProvider ?? "gemini"}
            model={systemConfig?.embeddingModel ?? "gemini-embedding-001"}
            badge="768D"
            badgeClass="bg-[#F2EFFF] text-[#4F46E5]"
          />
        </section>

        {/* Lưới 2x2 Provider Cards */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {providers.map((item) => (
            <article
              key={item.provider}
              className="flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-10 items-center justify-center rounded-[12px] bg-[#F7F8FA] text-[#0F172A]">
                    <Cpu className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-bold text-[#0F172A]">
                      {item.displayName}
                    </h2>
                    <p className="text-[11px] font-medium text-[#64748B]">
                      {item.keyHint
                        ? `${item.keyHint} (DB AES-256)`
                        : item.provider === "ollama"
                          ? item.baseUrl || "http://127.0.0.1:11434"
                          : "Chưa cấu hình API Key"}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    item.isEnabled
                      ? "bg-[#ECFDF5] text-[#006C49]"
                      : "bg-[#F1F5F9] text-[#64748B]",
                  )}
                >
                  {item.isEnabled ? (
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                  ) : null}
                  <span>{item.isEnabled ? "Sẵn sàng" : "Chưa bật"}</span>
                </span>
              </div>

              <div className="rounded-[12px] bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#64748B] tabular-nums">
                {item.lastStatus
                  ? item.lastStatus
                  : `${item.discoveredModels.length} model đã lưu cache`}
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openKeyModal(item)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#EAECEF] bg-white px-3.5 text-[12px] font-semibold text-[#0F172A] hover:bg-[#F7F8FA]"
                >
                  <KeyRound className="size-3.5" aria-hidden="true" />
                  <span>
                    {item.provider === "ollama"
                      ? "Cấu hình Endpoint"
                      : item.hasKey
                        ? "Cập nhật Key"
                        : "Nhập API Key"}
                  </span>
                </button>

                <LoadingButton
                  loading={discoveringProvider === item.provider}
                  loadingText="Đang quét..."
                  onClick={() => discoverMutation.mutate(item.provider)}
                  className="min-h-[38px] rounded-full bg-[#10B981] px-3.5 text-[12px] font-semibold text-white hover:bg-[#006C49]"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>Kiểm tra & Quét Model</span>
                </LoadingButton>
              </div>
            </article>
          ))}
        </section>

        {/* Bảng Model khả dụng */}
        <section className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-5 shadow-card">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-[#0F172A]">
                  Danh sách Model tương thích
                </h2>
                <p className="text-[12px] text-[#64748B]">
                  Đã lọc bỏ model ảnh/audio/TTS/robotics không hỗ trợ Structured
                  JSON hoặc Embedding 768d.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-model-search"
                    name="admin-model-search"
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Tìm model..."
                    aria-label="Tìm model AI"
                    className="min-h-[36px] w-52 rounded-full border border-[#EAECEF] bg-[#F7F8FA] pr-3 pl-8 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#10B981] focus:bg-white focus:outline-none"
                  />
                </div>

                <LoadingButton
                  loading={batchVerifying}
                  disabled={pageModels.length === 0}
                  loadingText="Đang kiểm thử..."
                  onClick={() => void handleBatchVerifyVisible()}
                  className="min-h-[36px] rounded-full border border-[#10B981] bg-white px-3.5 text-[12px] font-semibold text-[#006C49] hover:bg-[#ECFDF5]"
                >
                  <FlaskConical className="size-3.5" aria-hidden="true" />
                  <span>Kiểm thử trang này</span>
                </LoadingButton>
              </div>
            </div>

            {/* Filter Chips: Provider + Capability */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECEF] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {PROVIDER_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setProviderFilter(opt.key);
                      setPage(1);
                    }}
                    className={cn(
                      "min-h-[32px] rounded-full border px-3 text-[12px] font-semibold transition-colors",
                      providerFilter === opt.key
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-[#EAECEF] bg-[#F7F8FA] text-[#475569] hover:bg-white",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "all", label: "Mọi khả năng" },
                    { key: "vision", label: "Vision" },
                    { key: "embedding", label: "Embedding" },
                    { key: "verified", label: "Đã kiểm chứng" },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => {
                      setCapFilter(pill.key);
                      setPage(1);
                    }}
                    className={cn(
                      "min-h-[32px] rounded-full border px-3 text-[12px] font-semibold transition-colors",
                      capFilter === pill.key
                        ? "border-[#10B981] bg-[#ECFDF5] text-[#006C49]"
                        : "border-[#EAECEF] bg-white text-[#64748B] hover:bg-[#F7F8FA]",
                    )}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredModels.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#EAECEF] bg-[#F7F8FA] px-4 py-8 text-center text-[13px] text-[#64748B]">
              Chưa có model nào khớp bộ lọc. Hãy bấm{" "}
              <strong>&ldquo;Kiểm tra &amp; Quét Model&rdquo;</strong> trên thẻ
              Provider để đồng bộ trực tiếp từ API.
            </div>
          ) : (
            <div className="overflow-hidden rounded-[14px] border border-[#EAECEF]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-[13px]">
                  <thead className="border-b border-[#EAECEF] bg-[#F7F8FA] text-[11px] font-semibold tracking-[0.3px] text-[#64748B] uppercase">
                    <tr>
                      <th className="px-4 py-3">Model</th>
                      <th className="px-3 py-3">Provider</th>
                      <th className="px-3 py-3">Khả năng</th>
                      <th className="px-3 py-3">Trạng thái Probe</th>
                      <th className="px-3 py-3 text-right">Ước tính (/1M)</th>
                      <th className="px-4 py-3 text-right">
                        Kiểm thử & Định tuyến
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF]">
                    {pageModels.map((model) => {
                      const rowKey = `${model.provider}:${model.id}`;
                      const isPrimary =
                        systemConfig?.primaryVisionModel === model.id &&
                        systemConfig?.primaryVisionProvider === model.provider;
                      const isFallback =
                        systemConfig?.fallbackVisionModel === model.id &&
                        systemConfig?.fallbackVisionProvider === model.provider;
                      const isEmbedding =
                        systemConfig?.embeddingModel === model.id &&
                        systemConfig?.embeddingProvider === model.provider;

                      return (
                        <tr key={rowKey} className="hover:bg-[#F7F8FA]/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0F172A]">
                              {model.id}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              {model.displayName}
                            </p>
                          </td>
                          <td className="px-3 py-3 capitalize text-[#475569]">
                            {model.provider}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1">
                              {model.capabilities.map((cap) => (
                                <span
                                  key={cap}
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                    cap === "vision" &&
                                      "bg-[#ECFDF5] text-[#006C49]",
                                    cap === "structured_json" &&
                                      "bg-[#F1F5F9] text-[#475569]",
                                    cap === "embedding" &&
                                      "bg-[#F2EFFF] text-[#4F46E5]",
                                  )}
                                >
                                  {cap === "vision"
                                    ? "Vision"
                                    : cap === "embedding"
                                      ? "Embedding 768d"
                                      : "JSON"}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            {model.verifyStatus === "verified" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#006C49] tabular-nums">
                                <CheckCircle2 className="size-3" />
                                <span>
                                  OK
                                  {typeof model.verifyLatencyMs === "number"
                                    ? ` • ${model.verifyLatencyMs}ms`
                                    : ""}
                                </span>
                              </span>
                            ) : model.verifyStatus === "failed" ? (
                              <span
                                title={model.verifyError ?? "Probe thất bại"}
                                className="inline-flex items-center gap-1 rounded-full bg-[#FFECEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]"
                              >
                                <XCircle className="size-3" />
                                <span>Lỗi probe</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
                                <AlertTriangle className="size-3" />
                                <span>Chưa thử</span>
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-medium text-[#475569] tabular-nums">
                            ${model.inputCostPer1M} / ${model.outputCostPer1M}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <LoadingButton
                                loading={verifyingKey === rowKey}
                                onClick={() =>
                                  verifyModelMutation.mutate({
                                    provider: model.provider,
                                    modelId: model.id,
                                  })
                                }
                                className="min-h-[28px] rounded-full border border-[#EAECEF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:border-[#10B981] hover:text-[#006C49]"
                              >
                                Kiểm thử
                              </LoadingButton>

                              {model.capabilities.includes("vision") ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={routingMutation.isPending}
                                    onClick={() =>
                                      handleAssignRoute(model, "primary")
                                    }
                                    className={cn(
                                      "inline-flex min-w-[76px] items-center justify-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                      isPrimary
                                        ? "bg-[#10B981] text-white"
                                        : "border border-[#EAECEF] bg-white text-[#0F172A] hover:border-[#10B981]",
                                    )}
                                  >
                                    {isPrimary ? "Chính" : "Đặt chính"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={routingMutation.isPending}
                                    onClick={() =>
                                      handleAssignRoute(model, "fallback")
                                    }
                                    className={cn(
                                      "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                      isFallback
                                        ? "bg-[#F59E0B] text-white"
                                        : "border border-[#EAECEF] bg-white text-[#64748B] hover:border-[#F59E0B]",
                                    )}
                                  >
                                    Fallback
                                  </button>
                                </>
                              ) : null}

                              {model.capabilities.includes("embedding") ? (
                                <button
                                  type="button"
                                  disabled={routingMutation.isPending}
                                  onClick={() =>
                                    handleAssignRoute(model, "embedding")
                                  }
                                  className={cn(
                                    "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                    isEmbedding
                                      ? "bg-[#4F46E5] text-white"
                                      : "border border-[#EAECEF] bg-white text-[#4F46E5] hover:border-[#4F46E5]",
                                  )}
                                >
                                  {isEmbedding ? "Đang dùng" : "Embedding"}
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination 8 models/page */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECEF] bg-[#F7F8FA]/60 px-4 py-3 text-[12px] text-[#64748B] tabular-nums">
                <span>
                  Hiển thị {startIdx + 1}–
                  {Math.min(startIdx + MODELS_PER_PAGE, filteredModels.length)}{" "}
                  / {filteredModels.length} model
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Trang trước"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex size-8 items-center justify-center rounded-[10px] border border-[#EAECEF] bg-white text-[#0F172A] disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={cn(
                          "flex size-8 items-center justify-center rounded-[10px] text-[12px] font-semibold transition-colors",
                          num === safePage
                            ? "bg-[#10B981] text-white"
                            : "border border-[#EAECEF] bg-white text-[#475569] hover:bg-[#F7F8FA]",
                        )}
                      >
                        {num}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    aria-label="Trang sau"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex size-8 items-center justify-center rounded-[10px] border border-[#EAECEF] bg-white text-[#0F172A] disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modal nhập / cập nhật API Key mã hóa */}
      <AnimatedDialog
        open={Boolean(editingProvider)}
        onClose={() => setEditingProvider(null)}
        role="dialog"
        ariaLabelledBy="provider-key-dialog-title"
        panelClassName="max-w-[420px] text-left"
      >
        {editingProvider ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="provider-key-dialog-title"
                  className="text-[17px] font-bold text-[#0F172A]"
                >
                  Cấu hình {editingProvider.displayName}
                </h2>
                <p className="mt-0.5 text-[12px] text-[#64748B]">
                  Key được mã hóa AES-256-GCM trước khi lưu vào PostgreSQL.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setEditingProvider(null)}
                className="inline-flex size-8 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {editingProvider.provider !== "ollama" ? (
              <label className="flex flex-col gap-1">
                <span className="text-[12px] font-semibold text-[#0F172A]">
                  API Key mới
                </span>
                <input
                  id="provider-api-key-input"
                  name="provider-api-key-input"
                  type="password"
                  autoComplete="off"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder={
                    editingProvider.keyHint
                      ? `Đang có: ${editingProvider.keyHint}`
                      : "Dán API Key..."
                  }
                  className="min-h-[42px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-[14px] text-[#0F172A] focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
              </label>
            ) : null}

            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-semibold text-[#0F172A]">
                Base URL (tùy chọn)
              </span>
              <input
                id="provider-base-url-input"
                name="provider-base-url-input"
                type="url"
                value={baseUrlDraft}
                onChange={(e) => setBaseUrlDraft(e.target.value)}
                placeholder="https://..."
                className="min-h-[42px] rounded-[12px] border border-[#EAECEF] bg-[#F7F8FA] px-3 text-[14px] text-[#0F172A] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingProvider(null)}
                className="min-h-[40px] rounded-full border border-[#EAECEF] bg-white px-4 text-[13px] font-semibold text-[#64748B]"
              >
                Hủy
              </button>
              <LoadingButton
                loading={saveProviderMutation.isPending}
                loadingText="Đang mã hóa..."
                onClick={() =>
                  saveProviderMutation.mutate({
                    provider: editingProvider.provider,
                    apiKey: keyDraft.trim() || undefined,
                    baseUrl: baseUrlDraft.trim() || null,
                    isEnabled: true,
                  })
                }
                className="min-h-[40px] rounded-full bg-[#10B981] px-5 text-[13px] font-semibold text-white hover:bg-[#006C49]"
              >
                Lưu cấu hình
              </LoadingButton>
            </div>
          </div>
        ) : null}
      </AnimatedDialog>
    </div>
  );
}

function RoutingSlotCard({
  label,
  provider,
  model,
  badge,
  badgeClass,
  onClear,
}: {
  label: string;
  provider: string;
  model: string;
  badge: string;
  badgeClass: string;
  onClear?: () => void;
}) {
  return (
    <article className="flex flex-col gap-2 rounded-[16px] border border-[#EAECEF] bg-white p-4 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-[#64748B]">{label}</span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold tracking-[0.3px]",
            badgeClass,
          )}
        >
          {badge}
        </span>
      </div>
      <p className="truncate text-[15px] font-bold text-[#0F172A]">{model}</p>
      <div className="flex items-center justify-between text-[12px] text-[#64748B]">
        <span className="capitalize">{provider}</span>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="font-semibold text-[#DC2626] hover:underline"
          >
            Bỏ chọn
          </button>
        ) : null}
      </div>
    </article>
  );
}
