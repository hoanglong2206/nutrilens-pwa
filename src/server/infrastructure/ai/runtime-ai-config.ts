import { prisma } from "../db/prisma";
import { decryptSecret } from "../security/crypto";

export const AI_PROVIDER_IDS = [
  "gemini",
  "openai",
  "anthropic",
  "ollama",
] as const;

export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];

export interface SystemConfigRecord {
  id: string;
  primaryVisionProvider: AiProviderId;
  primaryVisionModel: string;
  fallbackVisionProvider: AiProviderId | null;
  fallbackVisionModel: string | null;
  embeddingProvider: AiProviderId;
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

export interface RuntimeProviderEntry {
  provider: AiProviderId;
  isEnabled: boolean;
  apiKey: string | null;
  baseUrl: string | null;
  keyHint: string | null;
  source: "db" | "env" | "none";
}

export interface RuntimeAiConfig {
  systemConfig: SystemConfigRecord;
  providers: Record<AiProviderId, RuntimeProviderEntry>;
  loadedAt: number;
}

const CACHE_TTL_MS = 30_000;

const globalCache = globalThis as unknown as {
  __nutrilensRuntimeAiCache?: RuntimeAiConfig;
};

export function invalidateRuntimeAiCache(): void {
  globalCache.__nutrilensRuntimeAiCache = undefined;
}

export function getDefaultSystemConfig(): SystemConfigRecord {
  return {
    id: "default",
    primaryVisionProvider: "gemini",
    primaryVisionModel: "gemini-2.5-flash",
    fallbackVisionProvider: null,
    fallbackVisionModel: null,
    embeddingProvider: "gemini",
    embeddingModel: "gemini-embedding-001",
    enableHybridGrounding: true,
    enableUserCatalogLearning: true,
    enablePersonalCalibration: true,
    singleUserModeOverride: null,
    maintenanceMode: false,
    vectorSimilarityThreshold: 0.85,
    preferSameFoodGroup: true,
    minBiasSamples: 3,
    biasMin: 0.75,
    biasMax: 1.35,
    defaultMonthlyAiQuota: 100,
  };
}

interface RawSystemConfigRow {
  id: string;
  primaryVisionProvider: string;
  primaryVisionModel: string;
  fallbackVisionProvider: string | null;
  fallbackVisionModel: string | null;
  embeddingProvider: string;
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
  updatedAt: Date;
}

interface RawProviderRow {
  provider: string;
  encryptedApiKey: string | null;
  keyHint: string | null;
  baseUrl: string | null;
  isEnabled: boolean;
}

function asProviderId(value: string | null | undefined): AiProviderId | null {
  if (!value) return null;
  return (AI_PROVIDER_IDS as readonly string[]).includes(value)
    ? (value as AiProviderId)
    : null;
}

export async function getSystemConfigFromDb(): Promise<SystemConfigRecord> {
  const defaults = getDefaultSystemConfig();
  try {
    const rows = await prisma.$queryRawUnsafe<RawSystemConfigRow[]>(
      `SELECT * FROM "SystemConfig" WHERE id = 'default' LIMIT 1;`,
    );
    if (rows.length === 0) return defaults;
    const r = rows[0];
    return {
      id: r.id,
      primaryVisionProvider: asProviderId(r.primaryVisionProvider) ?? "gemini",
      primaryVisionModel: r.primaryVisionModel || defaults.primaryVisionModel,
      fallbackVisionProvider: asProviderId(r.fallbackVisionProvider),
      fallbackVisionModel: r.fallbackVisionModel || null,
      embeddingProvider: asProviderId(r.embeddingProvider) ?? "gemini",
      embeddingModel: r.embeddingModel || defaults.embeddingModel,
      enableHybridGrounding: Boolean(r.enableHybridGrounding),
      enableUserCatalogLearning: Boolean(r.enableUserCatalogLearning),
      enablePersonalCalibration: Boolean(r.enablePersonalCalibration),
      singleUserModeOverride: r.singleUserModeOverride,
      maintenanceMode: Boolean(r.maintenanceMode),
      vectorSimilarityThreshold: Number(r.vectorSimilarityThreshold),
      preferSameFoodGroup: Boolean(r.preferSameFoodGroup),
      minBiasSamples: Number(r.minBiasSamples),
      biasMin: Number(r.biasMin),
      biasMax: Number(r.biasMax),
      defaultMonthlyAiQuota: Number(r.defaultMonthlyAiQuota),
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : undefined,
    };
  } catch {
    return defaults;
  }
}

export async function getRuntimeAiConfig(
  forceRefresh = false,
): Promise<RuntimeAiConfig> {
  const cached = globalCache.__nutrilensRuntimeAiCache;
  if (!forceRefresh && cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) {
    return cached;
  }

  const systemConfig = await getSystemConfigFromDb();

  const providers: Record<AiProviderId, RuntimeProviderEntry> = {
    gemini: {
      provider: "gemini",
      isEnabled: false,
      apiKey: null,
      baseUrl: null,
      keyHint: null,
      source: "none",
    },
    openai: {
      provider: "openai",
      isEnabled: false,
      apiKey: null,
      baseUrl: "https://api.openai.com/v1",
      keyHint: null,
      source: "none",
    },
    anthropic: {
      provider: "anthropic",
      isEnabled: false,
      apiKey: null,
      baseUrl: "https://api.anthropic.com/v1",
      keyHint: null,
      source: "none",
    },
    ollama: {
      provider: "ollama",
      isEnabled: false,
      apiKey: null,
      baseUrl: "http://127.0.0.1:11434",
      keyHint: null,
      source: "none",
    },
  };

  try {
    const rows = await prisma.$queryRawUnsafe<RawProviderRow[]>(
      `
      SELECT provider, "encryptedApiKey", "keyHint", "baseUrl", "isEnabled"
      FROM "AiProviderConfig";
      `,
    );

    for (const row of rows) {
      const id = asProviderId(row.provider);
      if (!id) continue;

      let decrypted: string | null = null;
      if (row.encryptedApiKey) {
        try {
          decrypted = decryptSecret(row.encryptedApiKey);
        } catch (error) {
          console.warn(
            `[runtime-ai-config] Không giải mã được key cho ${id}:`,
            error instanceof Error ? error.message : String(error),
          );
        }
      }

      providers[id] = {
        provider: id,
        isEnabled: Boolean(row.isEnabled && decrypted),
        apiKey: decrypted,
        baseUrl: row.baseUrl || providers[id].baseUrl,
        keyHint: row.keyHint ?? null,
        source: decrypted ? "db" : "none",
      };
    }
  } catch {
    // Graceful fallback khi bảng AiProviderConfig chưa push
  }

  const next: RuntimeAiConfig = {
    systemConfig,
    providers,
    loadedAt: Date.now(),
  };
  globalCache.__nutrilensRuntimeAiCache = next;
  return next;
}

export async function updateSystemConfig(
  patch: Partial<Omit<SystemConfigRecord, "id" | "updatedAt">>,
): Promise<SystemConfigRecord> {
  const current = await getSystemConfigFromDb();
  const next: SystemConfigRecord = {
    ...current,
    ...patch,
    id: "default",
  };

  await prisma.$executeRawUnsafe(
    `
    INSERT INTO "SystemConfig" (
      id,
      "primaryVisionProvider", "primaryVisionModel",
      "fallbackVisionProvider", "fallbackVisionModel",
      "embeddingProvider", "embeddingModel",
      "enableHybridGrounding", "enableUserCatalogLearning", "enablePersonalCalibration",
      "singleUserModeOverride", "maintenanceMode",
      "vectorSimilarityThreshold", "preferSameFoodGroup",
      "minBiasSamples", "biasMin", "biasMax",
      "defaultMonthlyAiQuota", "updatedAt"
    )
    VALUES (
      'default',
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16, $17, NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      "primaryVisionProvider" = EXCLUDED."primaryVisionProvider",
      "primaryVisionModel" = EXCLUDED."primaryVisionModel",
      "fallbackVisionProvider" = EXCLUDED."fallbackVisionProvider",
      "fallbackVisionModel" = EXCLUDED."fallbackVisionModel",
      "embeddingProvider" = EXCLUDED."embeddingProvider",
      "embeddingModel" = EXCLUDED."embeddingModel",
      "enableHybridGrounding" = EXCLUDED."enableHybridGrounding",
      "enableUserCatalogLearning" = EXCLUDED."enableUserCatalogLearning",
      "enablePersonalCalibration" = EXCLUDED."enablePersonalCalibration",
      "singleUserModeOverride" = EXCLUDED."singleUserModeOverride",
      "maintenanceMode" = EXCLUDED."maintenanceMode",
      "vectorSimilarityThreshold" = EXCLUDED."vectorSimilarityThreshold",
      "preferSameFoodGroup" = EXCLUDED."preferSameFoodGroup",
      "minBiasSamples" = EXCLUDED."minBiasSamples",
      "biasMin" = EXCLUDED."biasMin",
      "biasMax" = EXCLUDED."biasMax",
      "defaultMonthlyAiQuota" = EXCLUDED."defaultMonthlyAiQuota",
      "updatedAt" = NOW();
    `,
    next.primaryVisionProvider,
    next.primaryVisionModel,
    next.fallbackVisionProvider,
    next.fallbackVisionModel,
    next.embeddingProvider,
    next.embeddingModel,
    next.enableHybridGrounding,
    next.enableUserCatalogLearning,
    next.enablePersonalCalibration,
    next.singleUserModeOverride,
    next.maintenanceMode,
    next.vectorSimilarityThreshold,
    next.preferSameFoodGroup,
    Math.round(next.minBiasSamples),
    next.biasMin,
    next.biasMax,
    Math.round(next.defaultMonthlyAiQuota),
  );

  invalidateRuntimeAiCache();
  return getSystemConfigFromDb();
}

export interface ModelPricing {
  inputPer1M: number;
  outputPer1M: number;
}

/**
 * Bảng chi phí ước tính (/1M tokens) cho các model phổ biến.
 */
export function getEstimatedModelPricing(modelId: string): ModelPricing {
  const m = modelId.toLowerCase();
  if (m.includes("gemini-2.5-flash-lite") || m.includes("flash-8b")) {
    return { inputPer1M: 0.1, outputPer1M: 0.4 };
  }
  if (m.includes("gemini-2.5-flash") || m.includes("gemini-2.0-flash")) {
    return { inputPer1M: 0.15, outputPer1M: 0.6 };
  }
  if (m.includes("gemini-2.5-pro") || m.includes("gemini-1.5-pro")) {
    return { inputPer1M: 1.25, outputPer1M: 10 };
  }
  if (m.includes("embedding")) {
    return { inputPer1M: 0.15, outputPer1M: 0 };
  }
  if (m.includes("gpt-4o-mini")) {
    return { inputPer1M: 0.15, outputPer1M: 0.6 };
  }
  if (m.includes("gpt-4o") || m.includes("gpt-4.1")) {
    return { inputPer1M: 2.5, outputPer1M: 10 };
  }
  if (m.includes("claude") && m.includes("haiku")) {
    return { inputPer1M: 0.8, outputPer1M: 4 };
  }
  if (m.includes("claude") && m.includes("sonnet")) {
    return { inputPer1M: 3, outputPer1M: 15 };
  }
  if (m.includes("ollama") || m.includes("llava") || m.includes("qwen")) {
    return { inputPer1M: 0, outputPer1M: 0 };
  }
  return { inputPer1M: 0.2, outputPer1M: 0.8 };
}

export function estimateScanCostUsd(input: {
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  embeddingTokens?: number;
}): number {
  const pricing = getEstimatedModelPricing(input.modelId);
  const visionCost =
    (input.inputTokens / 1_000_000) * pricing.inputPer1M +
    (input.outputTokens / 1_000_000) * pricing.outputPer1M;
  const embCost = ((input.embeddingTokens ?? 0) / 1_000_000) * 0.15;
  return Math.round((visionCost + embCost) * 1_000_000) / 1_000_000;
}
