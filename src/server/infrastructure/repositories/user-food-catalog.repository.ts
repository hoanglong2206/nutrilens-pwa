import crypto from "node:crypto";
import { isPhysicallyValidForCatalog } from "@/domain/atwater-validator";
import {
  type CookingMethod,
  type FoodGroup,
  normalizeVietnameseFoodKey,
} from "@/domain/nutrition";
import {
  formatVectorSqlLiteral,
  getEmbeddingModelName,
} from "../ai/gemini-embedding.adapter";
import { prisma } from "../db/prisma";
import {
  type CatalogMatchType,
  getVectorSimilarityThreshold,
  selectBestJaccardMatch,
} from "./food-catalog.repository";
import { getRuntimeAiConfig } from "../ai/runtime-ai-config";

export async function isUserCatalogLearningEnabled(): Promise<boolean> {
  const runtime = await getRuntimeAiConfig();
  return runtime.systemConfig.enableUserCatalogLearning;
}

export interface UserCatalogMatchRecord {
  id: string;
  profileId: string;
  nameVi: string;
  normalizedKey: string;
  foodGroup: FoodGroup;
  cookingMethod?: CookingMethod | null;
  unitLabel: string;
  defaultGrams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isHiddenFat: boolean;
  source: "ai_verified" | "user_manual";
  verifiedCount: number;
  similarity: number;
  matchType: CatalogMatchType;
}

interface RawUserCatalogRow {
  id: string;
  profileId: string;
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
  isHiddenFat: boolean;
  source: string;
  verifiedCount: number;
  similarity?: number;
}

export interface UpsertUserFoodInput {
  nameVi: string;
  foodGroup: FoodGroup;
  cookingMethod?: CookingMethod | null;
  defaultGrams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isHiddenFat?: boolean;
  source: "ai_verified" | "user_manual";
  embedding?: readonly number[] | null;
}

export const userFoodCatalogRepository = {
  /**
   * Hybrid Search trên bảng `UserFoodCatalog` — luôn cô lập theo `profileId`.
   */
  async findBestMatch(
    profileId: string,
    rawName: string,
    options: {
      foodGroup?: FoodGroup;
      embedding?: readonly number[] | null;
      threshold?: number;
    } = {},
  ): Promise<UserCatalogMatchRecord | null> {
    const normalized = normalizeVietnameseFoodKey(rawName);
    if (!normalized) return null;

    try {
      // 1. Exact normalizedKey
      const exactRows = await prisma.$queryRawUnsafe<RawUserCatalogRow[]>(
        `
        SELECT
          id, "profileId", "nameVi", "normalizedKey",
          "foodGroup"::text AS "foodGroup",
          "cookingMethod"::text AS "cookingMethod",
          "unitLabel", "defaultGrams",
          "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
          "isHiddenFat", source::text AS source, "verifiedCount"
        FROM "UserFoodCatalog"
        WHERE "profileId" = $1 AND "normalizedKey" = $2
        LIMIT 1;
        `,
        profileId,
        normalized,
      );

      if (exactRows.length > 0) {
        const r = exactRows[0];
        return {
          ...r,
          foodGroup: r.foodGroup as FoodGroup,
          cookingMethod: (r.cookingMethod as CookingMethod | null) ?? null,
          source: r.source as "ai_verified" | "user_manual",
          similarity: 1,
          matchType: "exact",
        };
      }

      // 2. Hybrid vector search (lọc ưu tiên cùng foodGroup, cho phép composite)
      if (options.embedding) {
        const threshold = getVectorSimilarityThreshold(options.threshold);
        const vectorLiteral = formatVectorSqlLiteral(options.embedding);
        const groupFilter = options.foodGroup ?? null;

        const vectorRows = await prisma.$queryRawUnsafe<RawUserCatalogRow[]>(
          `
          SELECT
            id, "profileId", "nameVi", "normalizedKey",
            "foodGroup"::text AS "foodGroup",
            "cookingMethod"::text AS "cookingMethod",
            "unitLabel", "defaultGrams",
            "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
            "isHiddenFat", source::text AS source, "verifiedCount",
            (1 - (embedding <=> $2::vector)) AS similarity
          FROM "UserFoodCatalog"
          WHERE "profileId" = $1
            AND embedding IS NOT NULL
            AND ($3::text IS NULL OR "foodGroup"::text = $3 OR "foodGroup"::text = 'composite')
            AND (1 - (embedding <=> $2::vector)) >= $4
          ORDER BY
            CASE WHEN $3::text IS NOT NULL AND "foodGroup"::text = $3 THEN 0 ELSE 1 END,
            embedding <=> $2::vector ASC
          LIMIT 1;
          `,
          profileId,
          vectorLiteral,
          groupFilter,
          threshold,
        );

        if (vectorRows.length > 0) {
          const r = vectorRows[0];
          return {
            ...r,
            foodGroup: r.foodGroup as FoodGroup,
            cookingMethod: (r.cookingMethod as CookingMethod | null) ?? null,
            source: r.source as "ai_verified" | "user_manual",
            similarity: Number(r.similarity ?? 0),
            matchType: "vector",
          };
        }
      }

      // 3. Strict Jaccard fallback
      const candidateRows = await prisma.$queryRawUnsafe<RawUserCatalogRow[]>(
        `
        SELECT
          id, "profileId", "nameVi", "normalizedKey",
          "foodGroup"::text AS "foodGroup",
          "cookingMethod"::text AS "cookingMethod",
          "unitLabel", "defaultGrams",
          "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
          "isHiddenFat", source::text AS source, "verifiedCount"
        FROM "UserFoodCatalog"
        WHERE "profileId" = $1
        ORDER BY "lastUsedAt" DESC
        LIMIT 60;
        `,
        profileId,
      );

      const best = selectBestJaccardMatch(normalized, candidateRows);
      if (!best) return null;

      return {
        ...best.item,
        foodGroup: best.item.foodGroup as FoodGroup,
        cookingMethod: (best.item.cookingMethod as CookingMethod | null) ?? null,
        source: best.item.source as "ai_verified" | "user_manual",
        similarity: Math.round(best.score * 1000) / 1000,
        matchType: "jaccard",
      };
    } catch {
      // Bảng UserFoodCatalog có thể chưa được push ở môi trường cũ — bỏ qua an toàn.
      return null;
    }
  },

  async upsertVerifiedEntry(
    profileId: string,
    input: UpsertUserFoodInput,
  ): Promise<string | null> {
    if (!(await isUserCatalogLearningEnabled())) return null;

    const normalizedKey = normalizeVietnameseFoodKey(input.nameVi);
    if (!normalizedKey || normalizedKey.length < 2) return null;

    const density = {
      kcalPer100g: Math.round(input.kcalPer100g * 10) / 10,
      proteinPer100g: Math.round(input.proteinPer100g * 10) / 10,
      carbsPer100g: Math.round(input.carbsPer100g * 10) / 10,
      fatPer100g: Math.round(input.fatPer100g * 10) / 10,
    };

    if (!isPhysicallyValidForCatalog(density, input.foodGroup, input.cookingMethod)) {
      return null;
    }

    const newId = `ufc_${crypto.randomBytes(10).toString("hex")}`;
    const embeddingLiteral = input.embedding
      ? formatVectorSqlLiteral(input.embedding)
      : null;
    const embeddingModel = input.embedding ? getEmbeddingModelName() : null;

    try {
      const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(
        `
        INSERT INTO "UserFoodCatalog" (
          id, "profileId", "nameVi", "normalizedKey",
          "foodGroup", "cookingMethod", "unitLabel", "defaultGrams",
          "kcalPer100g", "proteinPer100g", "carbsPer100g", "fatPer100g",
          "isHiddenFat", source, "verifiedCount", "lastUsedAt",
          embedding, "embeddingModel", "createdAt", "updatedAt"
        )
        VALUES (
          $1, $2, $3, $4,
          $5::"FoodGroup", $6::"CookingMethod", '100g', $7,
          $8, $9, $10, $11,
          $12, $13::"UserFoodSource", 1, NOW(),
          $14::vector, $15, NOW(), NOW()
        )
        ON CONFLICT ("profileId", "normalizedKey") DO UPDATE SET
          "nameVi" = EXCLUDED."nameVi",
          "foodGroup" = EXCLUDED."foodGroup",
          "cookingMethod" = COALESCE(EXCLUDED."cookingMethod", "UserFoodCatalog"."cookingMethod"),
          "kcalPer100g" = EXCLUDED."kcalPer100g",
          "proteinPer100g" = EXCLUDED."proteinPer100g",
          "carbsPer100g" = EXCLUDED."carbsPer100g",
          "fatPer100g" = EXCLUDED."fatPer100g",
          "verifiedCount" = "UserFoodCatalog"."verifiedCount" + 1,
          "lastUsedAt" = NOW(),
          embedding = COALESCE(EXCLUDED.embedding, "UserFoodCatalog".embedding),
          "embeddingModel" = COALESCE(EXCLUDED."embeddingModel", "UserFoodCatalog"."embeddingModel"),
          "updatedAt" = NOW()
        RETURNING id;
        `,
        newId,
        profileId,
        input.nameVi.trim(),
        normalizedKey,
        input.foodGroup,
        input.cookingMethod ?? null,
        Math.max(1, Math.round(input.defaultGrams)),
        density.kcalPer100g,
        density.proteinPer100g,
        density.carbsPer100g,
        density.fatPer100g,
        Boolean(input.isHiddenFat),
        input.source,
        embeddingLiteral,
        embeddingModel,
      );

      return rows[0]?.id ?? null;
    } catch (error) {
      console.warn(
        "[user-food-catalog] Bỏ qua upsert (kiểm tra schema db push):",
        error instanceof Error ? error.message : String(error),
      );
      return null;
    }
  },
};

