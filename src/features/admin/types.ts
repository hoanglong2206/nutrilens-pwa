export type AdminProviderId = "gemini" | "openai" | "anthropic" | "ollama";

export type AdminRangeKey = "24h" | "7d" | "30d";

export interface AdminSystemConfig {
  id: string;
  primaryVisionProvider: AdminProviderId;
  primaryVisionModel: string;
  fallbackVisionProvider: AdminProviderId | null;
  fallbackVisionModel: string | null;
  embeddingProvider: AdminProviderId;
  embeddingModel: string;
  enableHybridGrounding: boolean;
  enableUserCatalogLearning: boolean;
  enablePersonalCalibration: boolean;
  singleUserModeOverride: boolean | null;
  maintenanceMode: boolean;
  vectorSimilarityThreshold: number;
  preferSameFoodGroup: boolean;
  minBiasSamples: number;
  biasMin: number;
  biasMax: number;
  defaultMonthlyAiQuota: number;
  updatedAt?: string;
}

export interface AdminOverviewResponse {
  range: AdminRangeKey;
  kpis: {
    totalScans: number;
    successScans: number;
    errorRatePct: number;
    totalTokens: number;
    estimatedCostUsd: number;
    p95LatencyMs: number;
    dauCount: number;
    totalProfiles: number;
    fallbackCount: number;
  };
  series: Array<{
    bucket: string;
    requests: number;
    p95LatencySec: number;
  }>;
  resources: {
    foodCatalogCount: number;
    userFoodCatalogCount: number;
    mealLogCount: number;
    groundingMatchRatePct: number;
    avgLatencyMs: number;
  };
  recentIncidents: Array<{
    id: string;
    provider: string;
    modelId: string;
    statusCode: number;
    errorMessage: string | null;
    usedFallbackModel: boolean;
    latencyMs: number;
    createdAt: string;
  }>;
  tablesReady: boolean;
  systemConfig: AdminSystemConfig;
}

export interface AdminDiscoveredModel {
  id: string;
  displayName: string;
  provider: AdminProviderId;
  capabilities: Array<"vision" | "structured_json" | "embedding">;
  contextWindow?: number;
  inputCostPer1M: number;
  outputCostPer1M: number;
  isAvailable: boolean;
  verifyStatus?: "unverified" | "verified" | "failed";
  verifyLatencyMs?: number | null;
  verifyError?: string | null;
  verifiedAt?: string | null;
}

export interface AdminModelProbeResponse {
  probe: {
    ok: boolean;
    provider: AdminProviderId;
    modelId: string;
    statusCode: number;
    latencyMs: number;
    verifyStatus: "verified" | "failed";
    errorMessage?: string | null;
    verifiedAt: string;
  };
  providers: AdminProviderItem[];
}

export interface AdminProviderItem {
  provider: AdminProviderId;
  displayName: string;
  keyHint: string | null;
  hasKey: boolean;
  keySource: "db" | "none";
  baseUrl: string | null;
  isEnabled: boolean;
  discoveredModels: AdminDiscoveredModel[];
  lastTestedAt: string | null;
  lastStatus: string | null;
  updatedAt: string | null;
}

export interface AdminProvidersResponse {
  providers: AdminProviderItem[];
  systemConfig: AdminSystemConfig;
}

export interface AdminDiscoverResponse {
  discovery: {
    ok: boolean;
    provider: AdminProviderId;
    statusCode: number;
    latencyMs: number;
    models: AdminDiscoveredModel[];
    errorMessage?: string;
  };
  providers: AdminProviderItem[];
}

export type TokenRangeKey = "7d" | "30d";
export type TokenStatusFilter = "all" | "ok" | "error";

export interface TokenSummaryDto {
  range: TokenRangeKey;
  model: string;
  tablesReady: boolean;
  kpis: {
    avgTokensPerScan: number;
    avgCostPerScanUsd: number;
    totalCostMonthUsd: number;
    groundingRatePct: number;
    totalScans: number;
  };
  availableModels: string[];
  dailySeries: Array<{
    dateKey: string;
    label: string;
    inputTokens: number;
    outputTokens: number;
    embeddingTokens: number;
    totalTokens: number;
    costUsd: number;
  }>;
  breakdown: {
    inputTokens: number;
    outputTokens: number;
    embeddingTokens: number;
    inputPct: number;
    outputPct: number;
    embeddingPct: number;
  };
}

export interface TokenLogListItemDto {
  id: string;
  createdAt: string;
  userName: string;
  mealTitle: string;
  provider: string;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  embeddingTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  statusCode: number;
  usedFallbackModel: boolean;
  groundingSummary: string;
}

export interface TokenLogsListResponse {
  logs: TokenLogListItemDto[];
  total: number;
  page: number;
  limit: number;
  tablesReady: boolean;
}

export interface TokenGroundingAuditItem {
  name: string;
  matchedName?: string | null;
  foodGroup?: string;
  source: string;
  similarity?: number | null;
  estimatedGrams?: number;
  kcal?: number;
}

export interface TokenLogDetailDto extends TokenLogListItemDto {
  inputImageTokens: number;
  inputTextTokens: number;
  errorMessage: string | null;
  visualReasoning: string | null;
  imageUrl: string | null;
  groundingAudit: TokenGroundingAuditItem[];
}

export type AdminUserFilter = "all" | "pro" | "near_limit" | "locked";
export type AdminPlanTier = "personal" | "pro";
export type AdminAccountStatus = "active" | "locked";

export interface AdminUserItem {
  id: string;
  displayName: string;
  email: string | null;
  planTier: AdminPlanTier;
  accountStatus: AdminAccountStatus;
  allowPersonalCalibration: boolean;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  mealCount: number;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface AdminUsersResponse {
  kpis: {
    totalUsers: number;
    d7RetentionPct: number;
    nearLimitCount: number;
  };
  defaultMonthlyAiQuota: number;
  users: AdminUserItem[];
  total: number;
  page: number;
  limit: number;
  tablesReady: boolean;
}

export type AdminCatalogTab = "pending" | "standard";

export interface CatalogSummaryDto {
  standardTotal: number;
  standardEmbedded: number;
  userTotal: number;
  pendingCount: number;
  vectorSimilarityThreshold: number;
  preferSameFoodGroup: boolean;
  minBiasSamples: number;
  biasMin: number;
  biasMax: number;
  hnswIndexActive: boolean;
  avgPortionDeviationPct: number | null;
  deviationSamples: number;
  embeddingModel: string;
  tablesReady: boolean;
}

export interface PendingCatalogItemDto {
  id: string;
  nameVi: string;
  normalizedKey: string;
  foodGroup: import("@/domain/nutrition").FoodGroup;
  cookingMethod: import("@/domain/nutrition").CookingMethod | null;
  unitLabel: string;
  defaultGrams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  verifiedCount: number;
  source: string;
  atwaterOk: boolean;
  wideRange: boolean;
  lastUsedAt: string;
}

export interface StandardCatalogItemDto {
  id: string;
  nameVi: string;
  normalizedKey: string;
  category: string;
  foodGroup: import("@/domain/nutrition").FoodGroup;
  unitLabel: string;
  defaultGrams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isHiddenFat: boolean;
  hasEmbedding: boolean;
  embeddingModel: string | null;
}

export interface BackfillChunkResult {
  processed: number;
  remaining: number;
  total: number;
  modelUsed: string;
  errors: string[];
}

export interface VectorTestResponse {
  query: string;
  threshold: number;
  modelUsed: string;
  results: Array<{
    nameVi: string;
    foodGroup: import("@/domain/nutrition").FoodGroup;
    similarity: number;
    matched: boolean;
  }>;
}
