import crypto from "node:crypto";
import type { DiscoveredModelInfo } from "../ai/provider-discovery.service";
import {
  AI_PROVIDER_IDS,
  type AiProviderId,
  invalidateRuntimeAiCache,
} from "../ai/runtime-ai-config";
import { prisma } from "../db/prisma";
import { decryptSecret, encryptSecret, maskApiKey } from "../security/crypto";

export interface AdminProviderDto {
  provider: AiProviderId;
  displayName: string;
  keyHint: string | null;
  hasKey: boolean;
  keySource: "db" | "none";
  baseUrl: string | null;
  isEnabled: boolean;
  discoveredModels: DiscoveredModelInfo[];
  lastTestedAt: string | null;
  lastStatus: string | null;
  updatedAt: string | null;
}

const PROVIDER_DEFAULTS: Record<
  AiProviderId,
  { displayName: string; defaultBaseUrl: string | null }
> = {
  gemini: { displayName: "Google Gemini", defaultBaseUrl: null },
  openai: {
    displayName: "OpenAI",
    defaultBaseUrl: "https://api.openai.com/v1",
  },
  anthropic: {
    displayName: "Anthropic Claude",
    defaultBaseUrl: "https://api.anthropic.com/v1",
  },
  ollama: {
    displayName: "Ollama / Local",
    defaultBaseUrl: "http://127.0.0.1:11434",
  },
};

interface RawAdminProviderRow {
  id: string;
  provider: string;
  displayName: string;
  encryptedApiKey: string | null;
  keyHint: string | null;
  baseUrl: string | null;
  isEnabled: boolean;
  discoveredModelsJson: DiscoveredModelInfo[] | null;
  lastTestedAt: Date | null;
  lastStatus: string | null;
  updatedAt: Date;
}

export const aiProviderConfigRepository = {
  /**
   * Trả danh sách 4 Provider đã che mờ Key (`keyHint`) — TUYỆT ĐỐI KHÔNG trả `encryptedApiKey` hay raw key!
   */
  async listAllSafe(): Promise<AdminProviderDto[]> {
    const rowsByProvider = new Map<AiProviderId, RawAdminProviderRow>();

    try {
      const rows = await prisma.$queryRawUnsafe<RawAdminProviderRow[]>(
        `
        SELECT
          id, provider, "displayName",
          "encryptedApiKey", "keyHint", "baseUrl",
          "isEnabled", "discoveredModelsJson",
          "lastTestedAt", "lastStatus", "updatedAt"
        FROM "AiProviderConfig";
        `,
      );
      for (const row of rows) {
        if ((AI_PROVIDER_IDS as readonly string[]).includes(row.provider)) {
          rowsByProvider.set(row.provider as AiProviderId, row);
        }
      }
    } catch {
      // Bảng AiProviderConfig chưa push
    }

    return AI_PROVIDER_IDS.map((provider) => {
      const meta = PROVIDER_DEFAULTS[provider];
      const row = rowsByProvider.get(provider);
      const hasDbKey = Boolean(row?.encryptedApiKey);

      return {
        provider,
        displayName: row?.displayName || meta.displayName,
        keyHint: hasDbKey ? (row?.keyHint ?? "••••••") : null,
        hasKey: hasDbKey,
        keySource: hasDbKey ? "db" : "none",
        baseUrl: row?.baseUrl ?? meta.defaultBaseUrl,
        isEnabled: Boolean(row?.isEnabled && (hasDbKey || provider === "ollama")),
        discoveredModels: Array.isArray(row?.discoveredModelsJson)
          ? row.discoveredModelsJson
          : [],
        lastTestedAt: row?.lastTestedAt
          ? new Date(row.lastTestedAt).toISOString()
          : null,
        lastStatus: row?.lastStatus ?? null,
        updatedAt: row?.updatedAt
          ? new Date(row.updatedAt).toISOString()
          : null,
      };
    });
  },

  async getDecryptedKeyForDiscovery(
    provider: AiProviderId,
  ): Promise<{ apiKey: string | null; baseUrl: string | null }> {
    const meta = PROVIDER_DEFAULTS[provider];

    try {
      const rows = await prisma.$queryRawUnsafe<
        Array<{ encryptedApiKey: string | null; baseUrl: string | null }>
      >(
        `SELECT "encryptedApiKey", "baseUrl" FROM "AiProviderConfig" WHERE provider = $1 LIMIT 1;`,
        provider,
      );
      if (rows.length === 0) {
        return { apiKey: null, baseUrl: meta.defaultBaseUrl };
      }

      const row = rows[0];
      const apiKey = row.encryptedApiKey
        ? decryptSecret(row.encryptedApiKey)
        : null;
      return { apiKey, baseUrl: row.baseUrl ?? meta.defaultBaseUrl };
    } catch {
      return { apiKey: null, baseUrl: meta.defaultBaseUrl };
    }
  },

  async upsertConfig(input: {
    provider: AiProviderId;
    rawApiKey?: string;
    clearApiKey?: boolean;
    baseUrl?: string | null;
    isEnabled?: boolean;
  }): Promise<void> {
    const meta = PROVIDER_DEFAULTS[input.provider];
    const newId = `prov_${crypto.randomBytes(8).toString("hex")}`;

    let encryptedApiKey: string | null = null;
    let keyHint: string | null = null;
    const shouldUpdateKey = Boolean(
      input.clearApiKey || (input.rawApiKey && input.rawApiKey.trim().length > 0),
    );

    if (input.rawApiKey && input.rawApiKey.trim().length > 0) {
      const trimmed = input.rawApiKey.trim();
      encryptedApiKey = encryptSecret(trimmed);
      keyHint = maskApiKey(trimmed);
    }

    await prisma.$executeRawUnsafe(
      `
      INSERT INTO "AiProviderConfig" (
        id, provider, "displayName",
        "encryptedApiKey", "keyHint", "baseUrl",
        "isEnabled", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
      ON CONFLICT (provider) DO UPDATE SET
        "displayName" = EXCLUDED."displayName",
        "encryptedApiKey" = CASE WHEN $8 THEN EXCLUDED."encryptedApiKey" ELSE "AiProviderConfig"."encryptedApiKey" END,
        "keyHint" = CASE WHEN $8 THEN EXCLUDED."keyHint" ELSE "AiProviderConfig"."keyHint" END,
        "baseUrl" = COALESCE($6, "AiProviderConfig"."baseUrl"),
        "isEnabled" = COALESCE($9, "AiProviderConfig"."isEnabled"),
        "updatedAt" = NOW();
      `,
      newId,
      input.provider,
      meta.displayName,
      encryptedApiKey,
      keyHint,
      input.baseUrl === undefined ? meta.defaultBaseUrl : input.baseUrl,
      Boolean(input.isEnabled ?? shouldUpdateKey),
      shouldUpdateKey,
      input.isEnabled ?? null,
    );

    invalidateRuntimeAiCache();
  },

  async saveDiscoveryResult(input: {
    provider: AiProviderId;
    models: DiscoveredModelInfo[];
    statusLabel: string;
    isEnabled?: boolean;
  }): Promise<void> {
    const meta = PROVIDER_DEFAULTS[input.provider];
    const newId = `prov_${crypto.randomBytes(8).toString("hex")}`;

    await prisma.$executeRawUnsafe(
      `
      INSERT INTO "AiProviderConfig" (
        id, provider, "displayName",
        "baseUrl", "isEnabled", "discoveredModelsJson",
        "lastTestedAt", "lastStatus", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW(), $7, NOW(), NOW())
      ON CONFLICT (provider) DO UPDATE SET
        "discoveredModelsJson" = EXCLUDED."discoveredModelsJson",
        "lastTestedAt" = NOW(),
        "lastStatus" = EXCLUDED."lastStatus",
        "isEnabled" = COALESCE($8, "AiProviderConfig"."isEnabled"),
        "updatedAt" = NOW();
      `,
      newId,
      input.provider,
      meta.displayName,
      meta.defaultBaseUrl,
      Boolean(input.isEnabled ?? true),
      JSON.stringify(input.models),
      input.statusLabel,
      input.isEnabled ?? null,
    );

    invalidateRuntimeAiCache();
  },

  async updateModelVerifyStatus(input: {
    provider: AiProviderId;
    modelId: string;
    verifyStatus: "verified" | "failed";
    verifyLatencyMs: number;
    verifyError?: string | null;
    verifiedAt: string;
  }): Promise<void> {
    const rows = await prisma.$queryRawUnsafe<
      Array<{ discoveredModelsJson: DiscoveredModelInfo[] | null }>
    >(
      `SELECT "discoveredModelsJson" FROM "AiProviderConfig" WHERE provider = $1 LIMIT 1;`,
      input.provider,
    );
    if (rows.length === 0) return;

    const current = Array.isArray(rows[0].discoveredModelsJson)
      ? rows[0].discoveredModelsJson
      : [];

    const updated = current.map((model) =>
      model.id === input.modelId
        ? {
            ...model,
            verifyStatus: input.verifyStatus,
            verifyLatencyMs: input.verifyLatencyMs,
            verifyError: input.verifyError ?? null,
            verifiedAt: input.verifiedAt,
          }
        : model,
    );

    await prisma.$executeRawUnsafe(
      `
      UPDATE "AiProviderConfig"
      SET "discoveredModelsJson" = $1::jsonb, "updatedAt" = NOW()
      WHERE provider = $2;
      `,
      JSON.stringify(updated),
      input.provider,
    );

    invalidateRuntimeAiCache();
  },
};
