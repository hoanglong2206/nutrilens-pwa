import { prisma } from "../db/prisma";
import type { GroundingAuditEntry } from "./ai-scan-log.repository";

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

export interface TokenLogDetailDto extends TokenLogListItemDto {
  inputImageTokens: number;
  inputTextTokens: number;
  errorMessage: string | null;
  visualReasoning: string | null;
  imageUrl: string | null;
  groundingAudit: GroundingAuditEntry[];
}

interface RawScanLogJoinRow {
  id: string;
  createdAt: Date;
  userName: string | null;
  mealTitle: string | null;
  provider: string;
  modelId: string;
  inputImageTokens: number;
  inputTextTokens: number;
  outputTokens: number;
  embeddingTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  statusCode: number;
  errorMessage: string | null;
  usedFallbackModel: boolean;
  groundingSummary: string | null;
  groundingAuditJson: GroundingAuditEntry[] | null;
  visualReasoning: string | null;
  imageUrl: string | null;
}

function getSinceDate(range: TokenRangeKey): Date {
  const days = range === "30d" ? 30 : 7;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function buildWhereClause(params: {
  since: Date;
  model?: string;
  status?: TokenStatusFilter;
}): { sql: string; values: unknown[] } {
  const clauses: string[] = [`l."createdAt" >= $1`];
  const values: unknown[] = [params.since];
  let idx = 2;

  if (params.model && params.model !== "all") {
    clauses.push(`l."modelId" = $${idx}`);
    values.push(params.model);
    idx += 1;
  }

  if (params.status === "ok") {
    clauses.push(`l."statusCode" < 400`);
  } else if (params.status === "error") {
    clauses.push(`l."statusCode" >= 400`);
  }

  return { sql: clauses.join(" AND "), values };
}

export const adminTokensRepository = {
  async getSummary(
    range: TokenRangeKey,
    model = "all",
  ): Promise<TokenSummaryDto> {
    const since = getSinceDate(range);
    const days = range === "30d" ? 30 : 7;

    try {
      const { sql, values } = buildWhereClause({ since, model });
      const [rows, modelRows, monthCostRows] = await Promise.all([
        prisma.$queryRawUnsafe<
          Array<{
            createdAt: Date;
            inputImageTokens: number;
            inputTextTokens: number;
            outputTokens: number;
            embeddingTokens: number;
            totalTokens: number;
            estimatedCostUsd: number;
            statusCode: number;
            groundingSummary: string | null;
          }>
        >(
          `
          SELECT
            l."createdAt",
            l."inputImageTokens",
            l."inputTextTokens",
            l."outputTokens",
            l."embeddingTokens",
            l."totalTokens",
            l."estimatedCostUsd",
            l."statusCode",
            l."groundingSummary"
          FROM "AiScanLog" l
          WHERE ${sql}
          ORDER BY l."createdAt" ASC;
          `,
          ...values,
        ),
        prisma.$queryRawUnsafe<Array<{ modelId: string }>>(
          `SELECT DISTINCT "modelId" FROM "AiScanLog" ORDER BY "modelId" ASC LIMIT 30;`,
        ),
        prisma.$queryRawUnsafe<Array<{ total: number }>>(
          `
          SELECT COALESCE(SUM("estimatedCostUsd"), 0)::float AS total
          FROM "AiScanLog"
          WHERE "createdAt" >= date_trunc('month', NOW());
          `,
        ),
      ]);

      const totalScans = rows.length;
      const okRows = rows.filter((r) => Number(r.statusCode) < 400);
      const totalInput = rows.reduce(
        (s, r) => s + Number(r.inputImageTokens) + Number(r.inputTextTokens),
        0,
      );
      const totalOutput = rows.reduce((s, r) => s + Number(r.outputTokens), 0);
      const totalEmbedding = rows.reduce(
        (s, r) => s + Number(r.embeddingTokens),
        0,
      );
      const grandTokens = Math.max(1, totalInput + totalOutput + totalEmbedding);
      const sumCost = rows.reduce((s, r) => s + Number(r.estimatedCostUsd), 0);

      const groundedCount = okRows.filter(
        (r) =>
          r.groundingSummary &&
          (r.groundingSummary.includes("Catalog") ||
            r.groundingSummary.includes("UserCatalog")),
      ).length;

      // Nhóm theo ngày (lấp đủ 7 hoặc 30 cột)
      const buckets = new Map<
        string,
        {
          inputTokens: number;
          outputTokens: number;
          embeddingTokens: number;
          costUsd: number;
        }
      >();
      const today = new Date();
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        buckets.set(key, {
          inputTokens: 0,
          outputTokens: 0,
          embeddingTokens: 0,
          costUsd: 0,
        });
      }

      for (const r of rows) {
        const d = new Date(r.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const bucket = buckets.get(key);
        if (!bucket) continue;
        bucket.inputTokens +=
          Number(r.inputImageTokens) + Number(r.inputTextTokens);
        bucket.outputTokens += Number(r.outputTokens);
        bucket.embeddingTokens += Number(r.embeddingTokens);
        bucket.costUsd += Number(r.estimatedCostUsd);
      }

      const dailySeries = [...buckets.entries()].map(([dateKey, b]) => {
        const [, m, d] = dateKey.split("-");
        return {
          dateKey,
          label: `${Number(d)}/${Number(m)}`,
          inputTokens: b.inputTokens,
          outputTokens: b.outputTokens,
          embeddingTokens: b.embeddingTokens,
          totalTokens: b.inputTokens + b.outputTokens + b.embeddingTokens,
          costUsd: Math.round(b.costUsd * 10000) / 10000,
        };
      });

      const inputPct = totalScans > 0 ? Math.round((totalInput / grandTokens) * 100) : 0;
      const outputPct = totalScans > 0 ? Math.round((totalOutput / grandTokens) * 100) : 0;
      const embeddingPct =
        totalScans > 0 ? Math.max(0, 100 - inputPct - outputPct) : 0;

      return {
        range,
        model,
        tablesReady: true,
        kpis: {
          avgTokensPerScan:
            totalScans > 0
              ? Math.round((totalInput + totalOutput + totalEmbedding) / totalScans)
              : 0,
          avgCostPerScanUsd:
            totalScans > 0 ? Math.round((sumCost / totalScans) * 100000) / 100000 : 0,
          totalCostMonthUsd:
            Math.round(Number(monthCostRows[0]?.total ?? 0) * 10000) / 10000,
          groundingRatePct:
            okRows.length > 0
              ? Math.round((groundedCount / okRows.length) * 100)
              : 0,
          totalScans,
        },
        availableModels: modelRows.map((m) => m.modelId),
        dailySeries,
        breakdown: {
          inputTokens: totalInput,
          outputTokens: totalOutput,
          embeddingTokens: totalEmbedding,
          inputPct,
          outputPct,
          embeddingPct,
        },
      };
    } catch {
      return {
        range,
        model,
        tablesReady: false,
        kpis: {
          avgTokensPerScan: 0,
          avgCostPerScanUsd: 0,
          totalCostMonthUsd: 0,
          groundingRatePct: 0,
          totalScans: 0,
        },
        availableModels: [],
        dailySeries: [],
        breakdown: {
          inputTokens: 0,
          outputTokens: 0,
          embeddingTokens: 0,
          inputPct: 0,
          outputPct: 0,
          embeddingPct: 0,
        },
      };
    }
  },

  async listLogs(params: {
    range: TokenRangeKey;
    model?: string;
    status?: TokenStatusFilter;
    page: number;
    limit: number;
  }): Promise<{
    logs: TokenLogListItemDto[];
    total: number;
    page: number;
    limit: number;
    tablesReady: boolean;
  }> {
    const since = getSinceDate(params.range);
    const safeLimit = Math.min(100, Math.max(1, params.limit));
    const safePage = Math.max(1, params.page);
    const offset = (safePage - 1) * safeLimit;

    try {
      const { sql, values } = buildWhereClause({
        since,
        model: params.model,
        status: params.status,
      });

      const [countRows, rows] = await Promise.all([
        prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
          `SELECT COUNT(*)::bigint AS count FROM "AiScanLog" l WHERE ${sql};`,
          ...values,
        ),
        prisma.$queryRawUnsafe<RawScanLogJoinRow[]>(
          `
          SELECT
            l.id, l."createdAt", p."displayName" AS "userName",
            l."mealTitle", l.provider, l."modelId",
            l."inputImageTokens", l."inputTextTokens", l."outputTokens",
            l."embeddingTokens", l."totalTokens", l."estimatedCostUsd",
            l."latencyMs", l."statusCode", l."errorMessage",
            l."usedFallbackModel", l."groundingSummary",
            NULL::jsonb AS "groundingAuditJson", NULL::text AS "visualReasoning", NULL::text AS "imageUrl"
          FROM "AiScanLog" l
          LEFT JOIN "Profile" p ON p.id = l."profileId"
          WHERE ${sql}
          ORDER BY l."createdAt" DESC
          LIMIT $${values.length + 1} OFFSET $${values.length + 2};
          `,
          ...values,
          safeLimit,
          offset,
        ),
      ]);

      return {
        logs: rows.map((r) => ({
          id: r.id,
          createdAt: new Date(r.createdAt).toISOString(),
          userName: r.userName || "Khách",
          mealTitle:
            r.mealTitle ||
            (Number(r.statusCode) >= 400 ? "Lỗi phân tích" : "Bữa ăn"),
          provider: r.provider,
          modelId: r.modelId,
          inputTokens: Number(r.inputImageTokens) + Number(r.inputTextTokens),
          outputTokens: Number(r.outputTokens),
          embeddingTokens: Number(r.embeddingTokens),
          totalTokens: Number(r.totalTokens),
          estimatedCostUsd: Number(r.estimatedCostUsd),
          latencyMs: Number(r.latencyMs),
          statusCode: Number(r.statusCode),
          usedFallbackModel: Boolean(r.usedFallbackModel),
          groundingSummary: r.groundingSummary || "AI + Atwater",
        })),
        total: Number(countRows[0]?.count ?? 0),
        page: safePage,
        limit: safeLimit,
        tablesReady: true,
      };
    } catch {
      return {
        logs: [],
        total: 0,
        page: safePage,
        limit: safeLimit,
        tablesReady: false,
      };
    }
  },

  async getLogDetail(id: string): Promise<TokenLogDetailDto | null> {
    try {
      const rows = await prisma.$queryRawUnsafe<RawScanLogJoinRow[]>(
        `
        SELECT
          l.id, l."createdAt", p."displayName" AS "userName",
          l."mealTitle", l.provider, l."modelId",
          l."inputImageTokens", l."inputTextTokens", l."outputTokens",
          l."embeddingTokens", l."totalTokens", l."estimatedCostUsd",
          l."latencyMs", l."statusCode", l."errorMessage",
          l."usedFallbackModel", l."groundingSummary",
          l."groundingAuditJson", l."visualReasoning", l."imageUrl"
        FROM "AiScanLog" l
        LEFT JOIN "Profile" p ON p.id = l."profileId"
        WHERE l.id = $1
        LIMIT 1;
        `,
        id,
      );

      if (rows.length === 0) return null;
      const r = rows[0];
      return {
        id: r.id,
        createdAt: new Date(r.createdAt).toISOString(),
        userName: r.userName || "Khách",
        mealTitle:
          r.mealTitle ||
          (Number(r.statusCode) >= 400 ? "Lỗi phân tích" : "Bữa ăn"),
        provider: r.provider,
        modelId: r.modelId,
        inputImageTokens: Number(r.inputImageTokens),
        inputTextTokens: Number(r.inputTextTokens),
        inputTokens: Number(r.inputImageTokens) + Number(r.inputTextTokens),
        outputTokens: Number(r.outputTokens),
        embeddingTokens: Number(r.embeddingTokens),
        totalTokens: Number(r.totalTokens),
        estimatedCostUsd: Number(r.estimatedCostUsd),
        latencyMs: Number(r.latencyMs),
        statusCode: Number(r.statusCode),
        errorMessage: r.errorMessage,
        usedFallbackModel: Boolean(r.usedFallbackModel),
        groundingSummary: r.groundingSummary || "AI + Atwater",
        visualReasoning: r.visualReasoning,
        imageUrl: r.imageUrl,
        groundingAudit: Array.isArray(r.groundingAuditJson)
          ? r.groundingAuditJson
          : [],
      };
    } catch {
      return null;
    }
  },
};
