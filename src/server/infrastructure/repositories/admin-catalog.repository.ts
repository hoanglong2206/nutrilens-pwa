import { validateDensityPer100g } from "@/domain/atwater-validator";
import {
  type CatalogPromotionCandidate,
  prepareCatalogPromotion,
} from "@/domain/catalog-promote";
import {
  type CookingMethod,
  FOOD_GROUPS,
  type FoodGroup,
  normalizeVietnameseFoodKey,
} from "@/domain/nutrition";
import { AppDomainError } from "@/server/application/http/api-response";
import {
  embedTextsBatch,
  formatVectorSqlLiteral,
} from "../ai/gemini-embedding.adapter";
import { getRuntimeAiConfig } from "../ai/runtime-ai-config";
import { prisma } from "../db/prisma";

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
  foodGroup: FoodGroup;
  cookingMethod: CookingMethod | null;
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
  foodGroup: FoodGroup;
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

export interface VectorTestResultItem {
  nameVi: string;
  foodGroup: FoodGroup;
  similarity: number;
  matched: boolean;
}

function asFoodGroup(raw: string | null | undefined): FoodGroup {
  if (raw && (FOOD_GROUPS as readonly string[]).includes(raw)) {
    return raw as FoodGroup;
  }
  return "composite";
}

async function resolveEmbeddingRuntime(): Promise<{
  apiKey: string | null;
  model: string;
}> {
  const runtime = await getRuntimeAiConfig();
  const provider = runtime.systemConfig.embeddingProvider || "gemini";
  const entry = runtime.providers[provider] ?? runtime.providers.gemini;
  return {
    apiKey: entry.apiKey,
    model: runtime.systemConfig.embeddingModel || "gemini-embedding-001",
  };
}

async function ensureHnswIndexesSafe(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS food_catalog_embedding_hnsw_idx
      ON "FoodCatalog"
      USING hnsw (embedding vector_cosine_ops)
      WITH (m = 16, ef_construction = 64);
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS user_food_catalog_embedding_hnsw_idx
      ON "UserFoodCatalog"
      USING hnsw (embedding vector_cosine_ops)
      WITH (m = 16, ef_construction = 64);
  `);
}

async function tryEmbedSingleAndSave(
  catalogId: string,
  nameVi: string,
): Promise<boolean> {
  const { apiKey, model } = await resolveEmbeddingRuntime();
  if (!apiKey) return false;
  const vectors = await embedTextsBatch([nameVi], {
    apiKey,
    model,
    timeoutMs: 8_000,
  });
  if (!vectors || vectors.length !== 1) return false;
  const literal = formatVectorSqlLiteral(vectors[0]);
  await prisma.$executeRawUnsafe(
    `UPDATE "FoodCatalog" SET embedding = $1::vector, "embeddingModel" = $2, "updatedAt" = NOW() WHERE id = $3;`,
    literal,
    model,
    catalogId,
  );
  return true;
}

export const adminCatalogRepository = {
  async getSummary(): Promise<CatalogSummaryDto> {
    const runtime = await getRuntimeAiConfig();
    const sc = runtime.systemConfig;

    let standardTotal = 0;
    let standardEmbedded = 0;
    let userTotal = 0;
    let pendingCount = 0;
    let hnswIndexActive = false;
    let avgPortionDeviationPct: number | null = null;
    let deviationSamples = 0;
    let tablesReady = true;

    try {
      const stdRows = await prisma.$queryRawUnsafe<
        Array<{ total: bigint; embedded: bigint }>
      >(
        `
        SELECT
          COUNT(*)::bigint AS total,
          COUNT(*) FILTER (WHERE embedding IS NOT NULL)::bigint AS embedded
        FROM "FoodCatalog";
        `,
      );
      standardTotal = Number(stdRows[0]?.total ?? 0);
      standardEmbedded = Number(stdRows[0]?.embedded ?? 0);
    } catch {
      tablesReady = false;
      try {
        standardTotal = await prisma.foodCatalog.count();
      } catch {
        standardTotal = 0;
      }
    }

    try {
      const userRows = await prisma.$queryRawUnsafe<Array<{ total: bigint }>>(
        `SELECT COUNT(*)::bigint AS total FROM "UserFoodCatalog";`,
      );
      userTotal = Number(userRows[0]?.total ?? 0);
      pendingCount = userTotal;
    } catch {
      tablesReady = false;
    }

    try {
      const idxRows = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
        `
        SELECT COUNT(*)::bigint AS count
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename IN ('FoodCatalog', 'UserFoodCatalog')
          AND indexdef ILIKE '%USING hnsw%';
        `,
      );
      hnswIndexActive = Number(idxRows[0]?.count ?? 0) > 0;
    } catch {
      hnswIndexActive = false;
    }

    try {
      const devRows = await prisma.$queryRawUnsafe<
        Array<{ avgDev: number | null; samples: bigint }>
      >(
        `
        SELECT
          AVG(("estimatedGrams" - "aiEstimatedGrams") / NULLIF("aiEstimatedGrams", 0))::float AS "avgDev",
          COUNT(*)::bigint AS samples
        FROM "MealItem"
        WHERE "aiEstimatedGrams" IS NOT NULL
          AND "aiEstimatedGrams" > 0
          AND "estimatedGrams" IS NOT NULL
          AND "estimatedGrams" > 0
          AND "isHiddenFat" = false;
        `,
      );
      deviationSamples = Number(devRows[0]?.samples ?? 0);
      const rawAvg = devRows[0]?.avgDev;
      avgPortionDeviationPct =
        rawAvg !== null && rawAvg !== undefined && Number.isFinite(rawAvg)
          ? Math.round(rawAvg * 1000) / 10
          : null;
    } catch {
      avgPortionDeviationPct = null;
      deviationSamples = 0;
    }

    return {
      standardTotal,
      standardEmbedded,
      userTotal,
      pendingCount,
      vectorSimilarityThreshold: sc.vectorSimilarityThreshold,
      preferSameFoodGroup: sc.preferSameFoodGroup,
      minBiasSamples: sc.minBiasSamples,
      biasMin: sc.biasMin,
      biasMax: sc.biasMax,
      hnswIndexActive,
      avgPortionDeviationPct,
      deviationSamples,
      embeddingModel: sc.embeddingModel,
      tablesReady,
    };
  },

  async listPending(params: {
    q?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: PendingCatalogItemDto[];
    total: number;
    page: number;
    limit: number;
    tablesReady: boolean;
  }> {
    const safeLimit = Math.min(100, Math.max(1, params.limit));
    const safePage = Math.max(1, params.page);
    const offset = (safePage - 1) * safeLimit;
    const normalizedQ = params.q ? normalizeVietnameseFoodKey(params.q) : "";

    try {
      const whereSql = normalizedQ
        ? `WHERE ("normalizedKey" ILIKE $1 OR "nameVi" ILIKE $2)`
        : "";
      const values = normalizedQ
        ? [`%${normalizedQ}%`, `%${params.q!.trim()}%`]
        : [];

      const [countRows, rows] = await Promise.all([
        prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
          `SELECT COUNT(*)::bigint AS count FROM "UserFoodCatalog" ${whereSql};`,
          ...values,
        ),
        prisma.$queryRawUnsafe<
          Array<{
            id: string;
            nameVi: string;
            normalizedKey: string;
            foodGroup: string;
            cookingMethod: string | null;
            unitLabel: string;
            defaultGrams: number;
            kcalPer100g: number;
            proteinPer100g: number;
            carbsPer100g: number;
            fatPer100g: number;
            verifiedCount: number;
            source: string;
            lastUsedAt: Date;
          }>
        >(
          `
          SELECT
            id, "nameVi", "normalizedKey",
            "foodGroup"::text AS "foodGroup",
            "cookingMethod"::text AS "cookingMethod",
            "unitLabel", "defaultGrams",
            "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
            "verifiedCount", source::text AS source, "lastUsedAt"
          FROM "UserFoodCatalog"
          ${whereSql}
          ORDER BY "verifiedCount" DESC, "lastUsedAt" DESC
          LIMIT $${values.length + 1} OFFSET $${values.length + 2};
          `,
          ...values,
          safeLimit,
          offset,
        ),
      ]);

      return {
        items: rows.map((r) => {
          const foodGroup = asFoodGroup(r.foodGroup);
          const cookingMethod = r.cookingMethod as CookingMethod | null;
          const check = validateDensityPer100g({
            kcalPer100g: Number(r.kcalPer100g),
            proteinPer100g: Number(r.proteinPer100g),
            carbsPer100g: Number(r.carbsPer100g),
            fatPer100g: Number(r.fatPer100g),
            foodGroup,
            cookingMethod,
          });
          return {
            id: r.id,
            nameVi: r.nameVi,
            normalizedKey: r.normalizedKey,
            foodGroup,
            cookingMethod,
            unitLabel: r.unitLabel,
            defaultGrams: Number(r.defaultGrams),
            kcalPer100g: Number(r.kcalPer100g),
            proteinPer100g: Number(r.proteinPer100g),
            carbsPer100g: Number(r.carbsPer100g),
            fatPer100g: Number(r.fatPer100g),
            verifiedCount: Number(r.verifiedCount),
            source: r.source,
            atwaterOk: check.isSafeForUserCatalog && check.deviationRatio <= 0.15,
            wideRange:
              check.deviationRatio > 0.15 || Number(r.verifiedCount) < 2,
            lastUsedAt: new Date(r.lastUsedAt).toISOString(),
          };
        }),
        total: Number(countRows[0]?.count ?? 0),
        page: safePage,
        limit: safeLimit,
        tablesReady: true,
      };
    } catch {
      return {
        items: [],
        total: 0,
        page: safePage,
        limit: safeLimit,
        tablesReady: false,
      };
    }
  },

  async listStandard(params: {
    q?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: StandardCatalogItemDto[];
    total: number;
    page: number;
    limit: number;
    tablesReady: boolean;
  }> {
    const safeLimit = Math.min(100, Math.max(1, params.limit));
    const safePage = Math.max(1, params.page);
    const offset = (safePage - 1) * safeLimit;
    const normalizedQ = params.q ? normalizeVietnameseFoodKey(params.q) : "";

    try {
      const whereSql = normalizedQ
        ? `WHERE ("normalizedKey" ILIKE $1 OR "nameVi" ILIKE $2)`
        : "";
      const values = normalizedQ
        ? [`%${normalizedQ}%`, `%${params.q!.trim()}%`]
        : [];

      const [countRows, rows] = await Promise.all([
        prisma.$queryRawUnsafe<Array<{ count: bigint }>>(
          `SELECT COUNT(*)::bigint AS count FROM "FoodCatalog" ${whereSql};`,
          ...values,
        ),
        prisma.$queryRawUnsafe<
          Array<{
            id: string;
            nameVi: string;
            normalizedKey: string;
            category: string;
            foodGroup: string;
            unitLabel: string;
            defaultGrams: number;
            kcalPer100g: number;
            proteinPer100g: number;
            carbsPer100g: number;
            fatPer100g: number;
            isHiddenFat: boolean;
            hasEmbedding: boolean;
            embeddingModel: string | null;
          }>
        >(
          `
          SELECT
            id, "nameVi", "normalizedKey", category,
            "foodGroup"::text AS "foodGroup",
            "unitLabel", "defaultGrams",
            "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
            "isHiddenFat",
            (embedding IS NOT NULL) AS "hasEmbedding",
            "embeddingModel"
          FROM "FoodCatalog"
          ${whereSql}
          ORDER BY "nameVi" ASC
          LIMIT $${values.length + 1} OFFSET $${values.length + 2};
          `,
          ...values,
          safeLimit,
          offset,
        ),
      ]);

      return {
        items: rows.map((r) => ({
          id: r.id,
          nameVi: r.nameVi,
          normalizedKey: r.normalizedKey,
          category: r.category,
          foodGroup: asFoodGroup(r.foodGroup),
          unitLabel: r.unitLabel,
          defaultGrams: Number(r.defaultGrams),
          kcalPer100g: Number(r.kcalPer100g),
          proteinPer100g: Number(r.proteinPer100g),
          carbsPer100g: Number(r.carbsPer100g),
          fatPer100g: Number(r.fatPer100g),
          isHiddenFat: Boolean(r.isHiddenFat),
          hasEmbedding: Boolean(r.hasEmbedding),
          embeddingModel: r.embeddingModel,
        })),
        total: Number(countRows[0]?.count ?? 0),
        page: safePage,
        limit: safeLimit,
        tablesReady: true,
      };
    } catch {
      // Fallback sang Prisma client cũ nếu cột vector/embeddingModel chưa push
      const where = normalizedQ
        ? { normalizedKey: { contains: normalizedQ } }
        : undefined;
      const [total, rows] = await Promise.all([
        prisma.foodCatalog.count({ where }),
        prisma.foodCatalog.findMany({
          where,
          orderBy: { nameVi: "asc" },
          skip: offset,
          take: safeLimit,
        }),
      ]);
      return {
        items: rows.map((r) => ({
          id: r.id,
          nameVi: r.nameVi,
          normalizedKey: r.normalizedKey,
          category: r.category,
          foodGroup: "composite",
          unitLabel: r.unitLabel,
          defaultGrams: r.defaultGrams,
          kcalPer100g: r.kcalPer100g,
          proteinPer100g: r.proteinPer100g,
          carbsPer100g: r.carbsPer100g,
          fatPer100g: r.fatPer100g,
          isHiddenFat: r.isHiddenFat,
          hasEmbedding: false,
          embeddingModel: null,
        })),
        total,
        page: safePage,
        limit: safeLimit,
        tablesReady: false,
      };
    }
  },

  async createStandardItem(
    input: CatalogPromotionCandidate,
  ): Promise<{ item: StandardCatalogItemDto; embedded: boolean }> {
    let prepared;
    try {
      prepared = prepareCatalogPromotion(input);
    } catch (error) {
      throw new AppDomainError(
        error instanceof Error ? error.message : "Dữ liệu món không hợp lệ.",
        400,
      );
    }

    const existing = await prisma.foodCatalog.findUnique({
      where: { nameVi: prepared.nameVi },
    });
    if (existing) {
      throw new AppDomainError(
        `Món "${prepared.nameVi}" đã tồn tại trong từ điển chuẩn.`,
        409,
        "DUPLICATE",
      );
    }

    const inserted = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
      `
      INSERT INTO "FoodCatalog" (
        id, "nameVi", "normalizedKey", category, "foodGroup",
        "unitLabel", "defaultGrams",
        "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
        "isHiddenFat", "createdAt", "updatedAt"
      )
      VALUES (
        gen_random_uuid()::text, $1, $2, $3, $4::"FoodGroup",
        $5, $6, $7, $8, $9, $10, $11, NOW(), NOW()
      )
      RETURNING id;
      `,
      prepared.nameVi,
      prepared.normalizedKey,
      prepared.category,
      prepared.foodGroup,
      prepared.unitLabel,
      prepared.defaultGrams,
      prepared.kcalPer100g,
      prepared.proteinPer100g,
      prepared.carbsPer100g,
      prepared.fatPer100g,
      prepared.isHiddenFat,
    );

    const id = inserted[0].id;
    let embedded = false;
    try {
      embedded = await tryEmbedSingleAndSave(id, prepared.nameVi);
    } catch {
      embedded = false;
    }

    return {
      item: {
        id,
        nameVi: prepared.nameVi,
        normalizedKey: prepared.normalizedKey,
        category: prepared.category,
        foodGroup: prepared.foodGroup,
        unitLabel: prepared.unitLabel,
        defaultGrams: prepared.defaultGrams,
        kcalPer100g: prepared.kcalPer100g,
        proteinPer100g: prepared.proteinPer100g,
        carbsPer100g: prepared.carbsPer100g,
        fatPer100g: prepared.fatPer100g,
        isHiddenFat: prepared.isHiddenFat,
        hasEmbedding: embedded,
        embeddingModel: embedded
          ? (await resolveEmbeddingRuntime()).model
          : null,
      },
      embedded,
    };
  },

  async updateStandardItem(
    id: string,
    patch: Partial<CatalogPromotionCandidate>,
  ): Promise<{ item: StandardCatalogItemDto; embedded: boolean }> {
    const existingRows = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        nameVi: string;
        foodGroup: string;
        unitLabel: string;
        defaultGrams: number;
        kcalPer100g: number;
        proteinPer100g: number;
        carbsPer100g: number;
        fatPer100g: number;
        isHiddenFat: boolean;
        hasEmbedding: boolean;
        embeddingModel: string | null;
      }>
    >(
      `
      SELECT
        id, "nameVi", "foodGroup"::text AS "foodGroup",
        "unitLabel", "defaultGrams",
        "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
        "isHiddenFat",
        (embedding IS NOT NULL) AS "hasEmbedding",
        "embeddingModel"
      FROM "FoodCatalog"
      WHERE id = $1
      LIMIT 1;
      `,
      id,
    );

    if (existingRows.length === 0) {
      throw new AppDomainError("Không tìm thấy món trong từ điển chuẩn.", 404, "NOT_FOUND");
    }

    const curr = existingRows[0];
    const nameChanged =
      patch.nameVi !== undefined && patch.nameVi.trim() !== curr.nameVi;

    let prepared;
    try {
      prepared = prepareCatalogPromotion({
        nameVi: patch.nameVi ?? curr.nameVi,
        foodGroup: patch.foodGroup ?? asFoodGroup(curr.foodGroup),
        unitLabel: patch.unitLabel ?? curr.unitLabel,
        defaultGrams: patch.defaultGrams ?? Number(curr.defaultGrams),
        kcalPer100g: patch.kcalPer100g ?? Number(curr.kcalPer100g),
        proteinPer100g: patch.proteinPer100g ?? Number(curr.proteinPer100g),
        carbsPer100g: patch.carbsPer100g ?? Number(curr.carbsPer100g),
        fatPer100g: patch.fatPer100g ?? Number(curr.fatPer100g),
        isHiddenFat: patch.isHiddenFat ?? curr.isHiddenFat,
      });
    } catch (error) {
      throw new AppDomainError(
        error instanceof Error ? error.message : "Dữ liệu món không hợp lệ.",
        400,
      );
    }

    await prisma.$executeRawUnsafe(
      `
      UPDATE "FoodCatalog"
      SET
        "nameVi" = $1,
        "normalizedKey" = $2,
        category = $3,
        "foodGroup" = $4::"FoodGroup",
        "unitLabel" = $5,
        "defaultGrams" = $6,
        "kcalPer100g" = $7,
        "proteinPer100g" = $8,
        "carbsPer100g" = $9,
        "fatPer100g" = $10,
        "isHiddenFat" = $11,
        "updatedAt" = NOW()
      WHERE id = $12;
      `,
      prepared.nameVi,
      prepared.normalizedKey,
      prepared.category,
      prepared.foodGroup,
      prepared.unitLabel,
      prepared.defaultGrams,
      prepared.kcalPer100g,
      prepared.proteinPer100g,
      prepared.carbsPer100g,
      prepared.fatPer100g,
      prepared.isHiddenFat,
      id,
    );

    let embedded = Boolean(curr.hasEmbedding);
    let embeddingModel = curr.embeddingModel;
    if (nameChanged || !curr.hasEmbedding) {
      try {
        const ok = await tryEmbedSingleAndSave(id, prepared.nameVi);
        if (ok) {
          embedded = true;
          embeddingModel = (await resolveEmbeddingRuntime()).model;
        }
      } catch {
        // Keep previous state
      }
    }

    return {
      item: {
        id,
        nameVi: prepared.nameVi,
        normalizedKey: prepared.normalizedKey,
        category: prepared.category,
        foodGroup: prepared.foodGroup,
        unitLabel: prepared.unitLabel,
        defaultGrams: prepared.defaultGrams,
        kcalPer100g: prepared.kcalPer100g,
        proteinPer100g: prepared.proteinPer100g,
        carbsPer100g: prepared.carbsPer100g,
        fatPer100g: prepared.fatPer100g,
        isHiddenFat: prepared.isHiddenFat,
        hasEmbedding: embedded,
        embeddingModel,
      },
      embedded,
    };
  },

  async deleteStandardItem(id: string): Promise<void> {
    const deleted = await prisma.$executeRawUnsafe(
      `DELETE FROM "FoodCatalog" WHERE id = $1;`,
      id,
    );
    if (deleted === 0) {
      throw new AppDomainError("Không tìm thấy món cần xóa.", 404, "NOT_FOUND");
    }
  },

  async promoteUserItem(
    userCatalogId: string,
  ): Promise<{ catalogId: string; nameVi: string; embedded: boolean }> {
    const rows = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        nameVi: string;
        foodGroup: string;
        cookingMethod: string | null;
        unitLabel: string;
        defaultGrams: number;
        kcalPer100g: number;
        proteinPer100g: number;
        carbsPer100g: number;
        fatPer100g: number;
        isHiddenFat: boolean;
        hasEmbedding: boolean;
      }>
    >(
      `
      SELECT
        id, "nameVi", "foodGroup"::text AS "foodGroup",
        "cookingMethod"::text AS "cookingMethod",
        "unitLabel", "defaultGrams",
        "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
        "isHiddenFat",
        (embedding IS NOT NULL) AS "hasEmbedding"
      FROM "UserFoodCatalog"
      WHERE id = $1
      LIMIT 1;
      `,
      userCatalogId,
    );

    if (rows.length === 0) {
      throw new AppDomainError("Không tìm thấy món tự học chờ duyệt.", 404, "NOT_FOUND");
    }

    const r = rows[0];
    let prepared;
    try {
      prepared = prepareCatalogPromotion({
        nameVi: r.nameVi,
        foodGroup: asFoodGroup(r.foodGroup),
        cookingMethod: r.cookingMethod as CookingMethod | null,
        unitLabel: r.unitLabel,
        defaultGrams: Number(r.defaultGrams),
        kcalPer100g: Number(r.kcalPer100g),
        proteinPer100g: Number(r.proteinPer100g),
        carbsPer100g: Number(r.carbsPer100g),
        fatPer100g: Number(r.fatPer100g),
        isHiddenFat: Boolean(r.isHiddenFat),
      });
    } catch (error) {
      throw new AppDomainError(
        error instanceof Error
          ? error.message
          : "Món không vượt qua kiểm định Atwater.",
        400,
        "ATWATER_FAILED",
      );
    }

    const upserted = await prisma.$queryRawUnsafe<
      Array<{ id: string; hasEmbedding: boolean }>
    >(
      `
      INSERT INTO "FoodCatalog" (
        id, "nameVi", "normalizedKey", category, "foodGroup",
        "unitLabel", "defaultGrams",
        "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
        "isHiddenFat", "createdAt", "updatedAt"
      )
      VALUES (
        gen_random_uuid()::text, $1, $2, $3, $4::"FoodGroup",
        $5, $6, $7, $8, $9, $10, $11, NOW(), NOW()
      )
      ON CONFLICT ("nameVi") DO UPDATE SET
        "normalizedKey" = EXCLUDED."normalizedKey",
        category = EXCLUDED.category,
        "foodGroup" = EXCLUDED."foodGroup",
        "unitLabel" = EXCLUDED."unitLabel",
        "defaultGrams" = EXCLUDED."defaultGrams",
        "kcalPer100g" = EXCLUDED."kcalPer100g",
        "proteinPer100g" = EXCLUDED."proteinPer100g",
        "carbsPer100g" = EXCLUDED."carbsPer100g",
        "fatPer100g" = EXCLUDED."fatPer100g",
        "isHiddenFat" = EXCLUDED."isHiddenFat",
        "updatedAt" = NOW()
      RETURNING id, (embedding IS NOT NULL) AS "hasEmbedding";
      `,
      prepared.nameVi,
      prepared.normalizedKey,
      prepared.category,
      prepared.foodGroup,
      prepared.unitLabel,
      prepared.defaultGrams,
      prepared.kcalPer100g,
      prepared.proteinPer100g,
      prepared.carbsPer100g,
      prepared.fatPer100g,
      prepared.isHiddenFat,
    );

    const catalogId = upserted[0].id;
    let embedded = Boolean(upserted[0].hasEmbedding);

    if (!embedded && r.hasEmbedding) {
      await prisma.$executeRawUnsafe(
        `
        UPDATE "FoodCatalog" f
        SET embedding = u.embedding, "embeddingModel" = u."embeddingModel", "updatedAt" = NOW()
        FROM "UserFoodCatalog" u
        WHERE f.id = $1 AND u.id = $2 AND u.embedding IS NOT NULL;
        `,
        catalogId,
        userCatalogId,
      );
      embedded = true;
    }

    if (!embedded) {
      try {
        embedded = await tryEmbedSingleAndSave(catalogId, prepared.nameVi);
      } catch {
        embedded = false;
      }
    }

    await prisma.$executeRawUnsafe(
      `DELETE FROM "UserFoodCatalog" WHERE id = $1;`,
      userCatalogId,
    );

    return { catalogId, nameVi: prepared.nameVi, embedded };
  },

  async deleteUserItem(userCatalogId: string): Promise<void> {
    const deleted = await prisma.$executeRawUnsafe(
      `DELETE FROM "UserFoodCatalog" WHERE id = $1;`,
      userCatalogId,
    );
    if (deleted === 0) {
      throw new AppDomainError("Không tìm thấy món tự học cần xóa.", 404, "NOT_FOUND");
    }
  },

  async backfillChunk(chunkSize = 20): Promise<BackfillChunkResult> {
    const { apiKey, model } = await resolveEmbeddingRuntime();
    if (!apiKey) {
      throw new AppDomainError(
        "Hệ thống chưa cấu hình AI API Key. Vui lòng thiết lập tại trang Quản trị.",
        503,
        "EMBEDDING_KEY_MISSING",
      );
    }

    await ensureHnswIndexesSafe();

    const safeChunk = Math.min(40, Math.max(1, chunkSize));
    const totalRows = await prisma.$queryRawUnsafe<Array<{ total: bigint }>>(
      `SELECT COUNT(*)::bigint AS total FROM "FoodCatalog";`,
    );
    const total = Number(totalRows[0]?.total ?? 0);

    const targets = await prisma.$queryRawUnsafe<
      Array<{ id: string; nameVi: string }>
    >(
      `
      SELECT id, "nameVi"
      FROM "FoodCatalog"
      WHERE embedding IS NULL OR COALESCE("embeddingModel", '') <> $1
      ORDER BY "nameVi" ASC
      LIMIT $2;
      `,
      model,
      safeChunk,
    );

    if (targets.length === 0) {
      return { processed: 0, remaining: 0, total, modelUsed: model, errors: [] };
    }

    const vectors = await embedTextsBatch(
      targets.map((t) => t.nameVi),
      { apiKey, model, timeoutMs: 20_000 },
    );

    if (!vectors) {
      throw new AppDomainError(
        `Không sinh được vector từ ${model}. Vui lòng kiểm tra quota/API Key.`,
        502,
        "EMBEDDING_FAILED",
      );
    }

    const errors: string[] = [];
    let processed = 0;

    for (let i = 0; i < targets.length; i += 1) {
      try {
        const literal = formatVectorSqlLiteral(vectors[i]);
        await prisma.$executeRawUnsafe(
          `UPDATE "FoodCatalog" SET embedding = $1::vector, "embeddingModel" = $2, "updatedAt" = NOW() WHERE id = $3;`,
          literal,
          model,
          targets[i].id,
        );
        processed += 1;
      } catch (err) {
        errors.push(
          `${targets[i].nameVi}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const remRows = await prisma.$queryRawUnsafe<Array<{ remaining: bigint }>>(
      `
      SELECT COUNT(*)::bigint AS remaining
      FROM "FoodCatalog"
      WHERE embedding IS NULL OR COALESCE("embeddingModel", '') <> $1;
      `,
      model,
    );

    return {
      processed,
      remaining: Number(remRows[0]?.remaining ?? 0),
      total,
      modelUsed: model,
      errors,
    };
  },

  async testSimilarity(input: {
    query: string;
    foodGroup?: FoodGroup;
  }): Promise<{
    query: string;
    threshold: number;
    modelUsed: string;
    results: VectorTestResultItem[];
  }> {
    const runtime = await getRuntimeAiConfig();
    const threshold = runtime.systemConfig.vectorSimilarityThreshold;
    const { apiKey, model } = await resolveEmbeddingRuntime();

    if (!apiKey) {
      throw new AppDomainError(
        "Chưa cấu hình API Key Gemini Embedding để kiểm thử vector.",
        503,
        "EMBEDDING_KEY_MISSING",
      );
    }

    const vectors = await embedTextsBatch([input.query.trim()], {
      apiKey,
      model,
      timeoutMs: 10_000,
    });
    if (!vectors || vectors.length !== 1) {
      throw new AppDomainError(
        "Không tạo được vector truy vấn từ Gemini Embedding.",
        502,
        "EMBEDDING_FAILED",
      );
    }

    const vectorLiteral = formatVectorSqlLiteral(vectors[0]);
    const groupFilter = input.foodGroup ?? null;

    const rows = await prisma.$queryRawUnsafe<
      Array<{
        nameVi: string;
        foodGroup: string;
        similarity: number;
      }>
    >(
      `
      SELECT
        "nameVi",
        "foodGroup"::text AS "foodGroup",
        (1 - (embedding <=> $1::vector))::float AS similarity
      FROM "FoodCatalog"
      WHERE embedding IS NOT NULL
        AND ($2::text IS NULL OR "foodGroup"::text = $2 OR "foodGroup"::text = 'composite')
      ORDER BY embedding <=> $1::vector ASC
      LIMIT 5;
      `,
      vectorLiteral,
      groupFilter,
    );

    return {
      query: input.query.trim(),
      threshold,
      modelUsed: model,
      results: rows.map((r) => {
        const sim = Math.round(Number(r.similarity) * 1000) / 1000;
        return {
          nameVi: r.nameVi,
          foodGroup: asFoodGroup(r.foodGroup),
          similarity: sim,
          matched: sim >= threshold,
        };
      }),
    };
  },
};
