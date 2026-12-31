import { apiClient } from "@/lib/axios/client";
import type {
  AdminAccountStatus,
  AdminCatalogTab,
  AdminDiscoverResponse,
  AdminModelProbeResponse,
  AdminOverviewResponse,
  AdminPlanTier,
  AdminProviderId,
  AdminProvidersResponse,
  AdminRangeKey,
  AdminSystemConfig,
  AdminUserFilter,
  AdminUserItem,
  AdminUsersResponse,
  BackfillChunkResult,
  CatalogSummaryDto,
  PendingCatalogItemDto,
  StandardCatalogItemDto,
  TokenLogDetailDto,
  TokenLogsListResponse,
  TokenRangeKey,
  TokenStatusFilter,
  TokenSummaryDto,
  VectorTestResponse,
} from "../types";

export const adminService = {
  async login(password: string): Promise<{ ok: boolean }> {
    const res = await apiClient.post<{ ok: boolean }>("/admin/auth/login", {
      password,
    });
    return res.data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/admin/auth/logout");
  },

  async fetchOverview(range: AdminRangeKey): Promise<AdminOverviewResponse> {
    const res = await apiClient.get<AdminOverviewResponse>("/admin/overview", {
      params: { range },
    });
    return res.data;
  },

  async patchSystemConfig(
    patch: Partial<Omit<AdminSystemConfig, "id" | "updatedAt">>,
  ): Promise<AdminSystemConfig> {
    const res = await apiClient.patch<{ systemConfig: AdminSystemConfig }>(
      "/admin/system-config",
      patch,
    );
    return res.data.systemConfig;
  },

  async fetchProviders(): Promise<AdminProvidersResponse> {
    const res = await apiClient.get<AdminProvidersResponse>(
      "/admin/ai-providers",
    );
    return res.data;
  },

  async saveProviderConfig(input: {
    provider: AdminProviderId;
    apiKey?: string;
    clearApiKey?: boolean;
    baseUrl?: string | null;
    isEnabled?: boolean;
  }): Promise<AdminProvidersResponse["providers"]> {
    const res = await apiClient.post<{
      providers: AdminProvidersResponse["providers"];
    }>("/admin/ai-providers", input);
    return res.data.providers;
  },

  async discoverProvider(
    provider: AdminProviderId,
    input?: { apiKey?: string; baseUrl?: string | null },
  ): Promise<AdminDiscoverResponse> {
    const res = await apiClient.post<AdminDiscoverResponse>(
      `/admin/ai-providers/${encodeURIComponent(provider)}/discover`,
      input ?? {},
    );
    return res.data;
  },

  async verifyModel(
    provider: AdminProviderId,
    modelId: string,
  ): Promise<AdminModelProbeResponse> {
    const res = await apiClient.post<AdminModelProbeResponse>(
      `/admin/ai-providers/${encodeURIComponent(provider)}/verify-model`,
      { modelId },
    );
    return res.data;
  },

  async updateRouting(patch: {
    primaryVisionProvider?: AdminProviderId;
    primaryVisionModel?: string;
    fallbackVisionProvider?: AdminProviderId | null;
    fallbackVisionModel?: string | null;
    embeddingProvider?: AdminProviderId;
    embeddingModel?: string;
  }): Promise<AdminSystemConfig> {
    const res = await apiClient.patch<{ systemConfig: AdminSystemConfig }>(
      "/admin/ai-providers/routing",
      patch,
    );
    return res.data.systemConfig;
  },

  async fetchTokenSummary(params: {
    range: TokenRangeKey;
    model: string;
  }): Promise<TokenSummaryDto> {
    const res = await apiClient.get<TokenSummaryDto>("/admin/tokens/summary", {
      params,
    });
    return res.data;
  },

  async fetchTokenLogs(params: {
    range: TokenRangeKey;
    model: string;
    status: TokenStatusFilter;
    page: number;
    limit?: number;
  }): Promise<TokenLogsListResponse> {
    const res = await apiClient.get<TokenLogsListResponse>(
      "/admin/tokens/logs",
      { params },
    );
    return res.data;
  },

  async fetchTokenLogDetail(id: string): Promise<TokenLogDetailDto> {
    const res = await apiClient.get<TokenLogDetailDto>(
      `/admin/tokens/logs/${encodeURIComponent(id)}`,
    );
    return res.data;
  },

  async exportTokenLogsCsv(params: {
    range: TokenRangeKey;
    model: string;
    status: TokenStatusFilter;
  }): Promise<void> {
    const res = await apiClient.get<Blob>("/admin/tokens/export", {
      params,
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nutrilens-token-logs-${params.range}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async fetchUsers(params: {
    q?: string;
    filter: AdminUserFilter;
    page: number;
    limit?: number;
  }): Promise<AdminUsersResponse> {
    const res = await apiClient.get<AdminUsersResponse>("/admin/users", {
      params,
    });
    return res.data;
  },

  async updateUser(
    id: string,
    patch: {
      planTier?: AdminPlanTier;
      aiCreditsLimit?: number;
      allowPersonalCalibration?: boolean;
      accountStatus?: AdminAccountStatus;
    },
  ): Promise<AdminUserItem> {
    const res = await apiClient.patch<{ user: AdminUserItem }>(
      `/admin/users/${encodeURIComponent(id)}`,
      patch,
    );
    return res.data.user;
  },

  async updateDefaultQuota(defaultMonthlyAiQuota: number): Promise<number> {
    const res = await apiClient.patch<{ defaultMonthlyAiQuota: number }>(
      "/admin/users/defaults",
      { defaultMonthlyAiQuota },
    );
    return res.data.defaultMonthlyAiQuota;
  },

  async fetchCatalogSummary(): Promise<CatalogSummaryDto> {
    const res = await apiClient.get<CatalogSummaryDto>(
      "/admin/catalog/summary",
    );
    return res.data;
  },

  async fetchCatalogList(params: {
    tab: AdminCatalogTab;
    q?: string;
    page: number;
    limit?: number;
  }): Promise<
    | {
        tab: "pending";
        items: PendingCatalogItemDto[];
        total: number;
        page: number;
        limit: number;
        tablesReady: boolean;
      }
    | {
        tab: "standard";
        items: StandardCatalogItemDto[];
        total: number;
        page: number;
        limit: number;
        tablesReady: boolean;
      }
  > {
    const res = await apiClient.get("/admin/catalog", { params });
    return res.data;
  },

  async createCatalogItem(input: {
    nameVi: string;
    foodGroup: import("@/domain/nutrition").FoodGroup;
    unitLabel?: string;
    defaultGrams?: number;
    kcalPer100g: number;
    proteinPer100g: number;
    carbsPer100g: number;
    fatPer100g: number;
    isHiddenFat?: boolean;
  }): Promise<{ item: StandardCatalogItemDto; embedded: boolean }> {
    const res = await apiClient.post("/admin/catalog", input);
    return res.data;
  },

  async updateCatalogItem(
    id: string,
    patch: Partial<{
      nameVi: string;
      foodGroup: import("@/domain/nutrition").FoodGroup;
      unitLabel: string;
      defaultGrams: number;
      kcalPer100g: number;
      proteinPer100g: number;
      carbsPer100g: number;
      fatPer100g: number;
      isHiddenFat: boolean;
    }>,
  ): Promise<{ item: StandardCatalogItemDto; embedded: boolean }> {
    const res = await apiClient.patch(
      `/admin/catalog/${encodeURIComponent(id)}`,
      patch,
    );
    return res.data;
  },

  async deleteCatalogItem(id: string): Promise<void> {
    await apiClient.delete(`/admin/catalog/${encodeURIComponent(id)}`);
  },

  async promoteUserCatalogItem(
    id: string,
  ): Promise<{ catalogId: string; nameVi: string; embedded: boolean }> {
    const res = await apiClient.post(
      `/admin/user-catalog/${encodeURIComponent(id)}/promote`,
    );
    return res.data;
  },

  async deleteUserCatalogItem(id: string): Promise<void> {
    await apiClient.delete(`/admin/user-catalog/${encodeURIComponent(id)}`);
  },

  async runBackfillChunk(chunkSize = 20): Promise<BackfillChunkResult> {
    const res = await apiClient.post<BackfillChunkResult>(
      "/admin/catalog/backfill",
      { chunkSize },
    );
    return res.data;
  },

  async testVectorSimilarity(input: {
    query: string;
    foodGroup?: import("@/domain/nutrition").FoodGroup;
  }): Promise<VectorTestResponse> {
    const res = await apiClient.post<VectorTestResponse>(
      "/admin/catalog/test-similarity",
      input,
    );
    return res.data;
  },
};
