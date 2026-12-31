import crypto from "node:crypto";
import { prisma } from "../db/prisma";

export interface GroundingAuditEntry {
  name: string;
  foodGroup?: string;
  groundingSource?: string;
  similarity?: number | null;
  aiEstimatedGrams?: number;
  finalGrams?: number;
}

export interface RecordAiScanLogInput {
  profileId?: string | null;
  mealLogId?: string | null;
  provider: string;
  modelId: string;
  mealTitle?: string | null;
  inputImageTokens?: number;
  inputTextTokens?: number;
  outputTokens?: number;
  embeddingTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
  latencyMs: number;
  statusCode: number;
  errorMessage?: string | null;
  usedFallbackModel?: boolean;
  groundingSummary?: string | null;
  groundingAudit?: GroundingAuditEntry[];
  visualReasoning?: string | null;
  imageUrl?: string | null;
}

export interface AdminOverviewStats {
  range: "24h" | "7d" | "30d";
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
}

export const aiScanLogRepository = {
  /**
   * Ghi log phân tích AI (kể cả khi lỗi/fallback). Bắt buộc gọi trong `after()` của `next/server`.
   */
  async record(input: RecordAiScanLogInput): Promise<void> {
    const id = `scan_${crypto.randomBytes(10).toString("hex")}`;
    const inputImageTokens = Math.max(0, Math.round(input.inputImageTokens ?? 0));
    const inputTextTokens = Math.max(0, Math.round(input.inputTextTokens ?? 0));
    const outputTokens = Math.max(0, Math.round(input.outputTokens ?? 0));
    const embeddingTokens = Math.max(0, Math.round(input.embeddingTokens ?? 0));
    const totalTokens = Math.max(
      0,
      Math.round(
        input.totalTokens ??
          inputImageTokens + inputTextTokens + outputTokens + embeddingTokens,
      ),
    );

    try {
      await prisma.$executeRawUnsafe(
        `
        INSERT INTO "AiScanLog" (
          id, "profileId", "mealLogId", provider, "modelId", "mealTitle",
          "inputImageTokens", "inputTextTokens", "outputTokens", "embeddingTokens",
          "totalTokens", "estimatedCostUsd", "latencyMs", "statusCode",
          "errorMessage", "usedFallbackModel", "groundingSummary",
          "groundingAuditJson", "visualReasoning", "imageUrl", "createdAt"
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10,
          $11, $12, $13, $14,
          $15, $16, $17,
          $18::jsonb, $19, $20, NOW()
        );
        `,
        id,
        input.profileId ?? null,
        input.mealLogId ?? null,
        input.provider,
        input.modelId,
        input.mealTitle ?? null,
        inputImageTokens,
        inputTextTokens,
        outputTokens,
        embeddingTokens,
        totalTokens,
        input.estimatedCostUsd ?? 0,
        Math.max(0, Math.round(input.latencyMs)),
        Math.round(input.statusCode),
        input.errorMessage ?? null,
        Boolean(input.usedFallbackModel),
        input.groundingSummary ?? null,
        JSON.stringify(input.groundingAudit ?? []),
        input.visualReasoning ?? null,
        input.imageUrl && !input.imageUrl.startsWith("data:")
          ? input.imageUrl
          : null,
      );
    } catch (error) {
      console.warn(
        "[ai-scan-log] Bỏ qua ghi log (kiểm tra prisma db push):",
        error instanceof Error ? error.message : String(error),
      );
    }
  },

  async getOverviewStats(
    range: "24h" | "7d" | "30d",
  ): Promise<AdminOverviewStats> {
    const hours = range === "24h" ? 24 : range === "7d" ? 168 : 720;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    const [foodCatalogCount, mealLogCount, totalProfiles] = await Promise.all([
      prisma.foodCatalog.count().catch(() => 0),
      prisma.mealLog.count().catch(() => 0),
      prisma.profile.count().catch(() => 0),
    ]);

    let userFoodCatalogCount = 0;
    try {
      const rows = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
        `SELECT COUNT(*)::bigint AS count FROM "UserFoodCatalog";`,
      );
      userFoodCatalogCount = Number(rows[0]?.count ?? 0);
    } catch {
      userFoodCatalogCount = 0;
    }

    try {
      const logs = await prisma.$queryRawUnsafe<
        Array<{
          id: string;
          profileId: string | null;
          provider: string;
          modelId: string;
          totalTokens: number;
          estimatedCostUsd: number;
          latencyMs: number;
          statusCode: number;
          errorMessage: string | null;
          usedFallbackModel: boolean;
          groundingSummary: string | null;
          createdAt: Date;
        }>
      >(
        `
        SELECT
          id, "profileId", provider, "modelId",
          "totalTokens", "estimatedCostUsd", "latencyMs",
          "statusCode", "errorMessage", "usedFallbackModel",
          "groundingSummary", "createdAt"
        FROM "AiScanLog"
        WHERE "createdAt" >= $1
        ORDER BY "createdAt" DESC
        LIMIT 2000;
        `,
        since,
      );

      const totalScans = logs.length;
      const errorLogs = logs.filter((l) => l.statusCode >= 400);
      const successScans = totalScans - errorLogs.length;
      const errorRatePct =
        totalScans > 0
          ? Math.round((errorLogs.length / totalScans) * 1000) / 10
          : 0;
      const totalTokens = logs.reduce((s, l) => s + Number(l.totalTokens), 0);
      const estimatedCostUsd =
        Math.round(
          logs.reduce((s, l) => s + Number(l.estimatedCostUsd), 0) * 10000,
        ) / 10000;
      const fallbackCount = logs.filter((l) => l.usedFallbackModel).length;

      const sortedLatencies = logs
        .map((l) => Number(l.latencyMs))
        .sort((a, b) => a - b);
      const p95LatencyMs =
        sortedLatencies.length > 0
          ? sortedLatencies[
              Math.min(
                sortedLatencies.length - 1,
                Math.floor(sortedLatencies.length * 0.95),
              )
            ]
          : 0;
      const avgLatencyMs =
        sortedLatencies.length > 0
          ? Math.round(
              sortedLatencies.reduce((s, v) => s + v, 0) /
                sortedLatencies.length,
            )
          : 0;

      const activeProfiles = new Set(
        logs.map((l) => l.profileId).filter((v): v is string => Boolean(v)),
      );

      const groundingMatchedLogs = logs.filter(
        (l) =>
          l.groundingSummary &&
          (l.groundingSummary.includes("Catalog") ||
            l.groundingSummary.includes("UserCatalog")),
      ).length;
      const groundingMatchRatePct =
        successScans > 0
          ? Math.round((groundingMatchedLogs / successScans) * 100)
          : 0;

      // Nhóm time-series (12 điểm gọn gàng cho biểu đồ 2 trục)
      const bucketCount = range === "24h" ? 12 : range === "7d" ? 7 : 10;
      const bucketSpanMs = (hours * 60 * 60 * 1000) / bucketCount;
      const startMs = since.getTime();
      const buckets: Array<number[]> = Array.from(
        { length: bucketCount },
        () => [],
      );
      for (const l of logs) {
        const idx = Math.min(
          bucketCount - 1,
          Math.max(
            0,
            Math.floor((new Date(l.createdAt).getTime() - startMs) / bucketSpanMs),
          ),
        );
        buckets[idx].push(Number(l.latencyMs));
      }

      const series = buckets.map((lats, idx) => {
        const ts = new Date(startMs + (idx + 1) * bucketSpanMs);
        const label =
          range === "24h"
            ? `${String(ts.getHours()).padStart(2, "0")}:00`
            : `${ts.getDate()}/${ts.getMonth() + 1}`;
        const sorted = [...lats].sort((a, b) => a - b);
        const p95Ms =
          sorted.length > 0
            ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
            : 0;
        return {
          bucket: label,
          requests: lats.length,
          p95LatencySec: Math.round((p95Ms / 1000) * 100) / 100,
        };
      });

      const recentIncidents = logs
        .filter((l) => l.statusCode >= 400 || l.usedFallbackModel)
        .slice(0, 6)
        .map((l) => ({
          id: l.id,
          provider: l.provider,
          modelId: l.modelId,
          statusCode: Number(l.statusCode),
          errorMessage: l.errorMessage,
          usedFallbackModel: Boolean(l.usedFallbackModel),
          latencyMs: Number(l.latencyMs),
          createdAt: new Date(l.createdAt).toISOString(),
        }));

      return {
        range,
        kpis: {
          totalScans,
          successScans,
          errorRatePct,
          totalTokens,
          estimatedCostUsd,
          p95LatencyMs,
          dauCount: activeProfiles.size,
          totalProfiles,
          fallbackCount,
        },
        series,
        resources: {
          foodCatalogCount,
          userFoodCatalogCount,
          mealLogCount,
          groundingMatchRatePct,
          avgLatencyMs,
        },
        recentIncidents,
        tablesReady: true,
      };
    } catch {
      return {
        range,
        kpis: {
          totalScans: 0,
          successScans: 0,
          errorRatePct: 0,
          totalTokens: 0,
          estimatedCostUsd: 0,
          p95LatencyMs: 0,
          dauCount: 0,
          totalProfiles,
          fallbackCount: 0,
        },
        series: [],
        resources: {
          foodCatalogCount,
          userFoodCatalogCount,
          mealLogCount,
          groundingMatchRatePct: 0,
          avgLatencyMs: 0,
        },
        recentIncidents: [],
        tablesReady: false,
      };
    }
  },
};
