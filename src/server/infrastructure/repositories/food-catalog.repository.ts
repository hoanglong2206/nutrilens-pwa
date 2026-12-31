import type { FoodCatalog } from "@prisma/client";
import {
  type FoodGroup,
  normalizeVietnameseFoodKey,
} from "@/domain/nutrition";
import { computeTokenJaccard } from "@/domain/portion-calibrator";
import { formatVectorSqlLiteral } from "../ai/gemini-embedding.adapter";
import { prisma } from "../db/prisma";

export const DEFAULT_VECTOR_SIMILARITY_THRESHOLD = 0.85;
export const STRICT_JACCARD_FALLBACK_THRESHOLD = 0.67;

export function getVectorSimilarityThreshold(override?: number): number {
  if (
    typeof override === "number" &&
    Number.isFinite(override) &&
    override >= 0.5 &&
    override <= 0.99
  ) {
    return override;
  }
  return DEFAULT_VECTOR_SIMILARITY_THRESHOLD;
}

export function normalizeFoodName(input: string): string {
  return normalizeVietnameseFoodKey(input);
}

export type CatalogMatchType = "exact" | "vector" | "jaccard";

export interface CatalogMatchRecord {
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
  similarity: number;
  matchType: CatalogMatchType;
}

function inferFoodGroupFromCategory(category: string, isHiddenFat: boolean): FoodGroup {
  if (isHiddenFat || category === "Calo ẩn") return "fat_sauce";
  if (category === "Tinh bột") return "carb";
  if (
    category === "Đạm động vật" ||
    category === "Hải sản & Đạm" ||
    category === "Trứng & Đậu"
  ) {
    return "protein";
  }
  if (category === "Rau củ") return "vegetable";
  if (category === "Trái cây") return "fruit";
  if (category === "Sữa & Đồ uống") return "beverage";
  return "composite";
}

function mapPrismaCatalogToRecord(
  row: FoodCatalog,
  similarity: number,
  matchType: CatalogMatchType,
): CatalogMatchRecord {
  return {
    id: row.id,
    nameVi: row.nameVi,
    normalizedKey: row.normalizedKey,
    category: row.category,
    foodGroup: inferFoodGroupFromCategory(row.category, row.isHiddenFat),
    unitLabel: row.unitLabel,
    defaultGrams: row.defaultGrams,
    kcalPer100g: row.kcalPer100g,
    proteinPer100g: row.proteinPer100g,
    carbsPer100g: row.carbsPer100g,
    fatPer100g: row.fatPer100g,
    isHiddenFat: row.isHiddenFat,
    similarity,
    matchType,
  };
}

/**
 * Fallback so khớp token nghiêm ngặt (Jaccard >= 0.67) khi Embedding API lỗi/timeout.
 * Loại bỏ lỗi khớp nhầm 2 từ đầu kiểu "bánh mì ốp la" -> "bánh mì thịt chả".
 */
export function selectBestJaccardMatch<T extends { normalizedKey: string }>(
  rawName: string,
  candidates: readonly T[],
  minJaccard = STRICT_JACCARD_FALLBACK_THRESHOLD,
): { item: T; score: number } | null {
  const normalized = normalizeFoodName(rawName);
  if (!normalized || candidates.length === 0) return null;

  let best: { item: T; score: number } | null = null;
  for (const candidate of candidates) {
    const score = computeTokenJaccard(normalized, candidate.normalizedKey);
    if (score >= minJaccard && (!best || score > best.score)) {
      best = { item: candidate, score };
    }
  }
  return best;
}

export interface FindBestMatchOptions {
  foodGroup?: FoodGroup;
  embedding?: readonly number[] | null;
  threshold?: number;
}

interface VectorSqlRow {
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
  similarity: number;
}

export const foodCatalogRepository = {
  /**
   * Hybrid Search Cấp 1 trên bảng chuẩn `FoodCatalog`:
   * (1) Exact `normalizedKey` -> (2) `pgvector` cosine >= 0.85 lọc cùng `foodGroup`
   * (cho phép `composite`) -> (3) Strict Jaccard fallback >= 0.67.
   */
  async findBestMatch(
    rawName: string,
    options: FindBestMatchOptions = {},
  ): Promise<CatalogMatchRecord | null> {
    const normalized = normalizeFoodName(rawName);
    if (!normalized) return null;

    // 1. Exact normalizedKey match (0ms embedding cost)
    const exact = await prisma.foodCatalog.findFirst({
      where: { normalizedKey: normalized },
    });
    if (exact) {
      return mapPrismaCatalogToRecord(exact, 1, "exact");
    }

    // 2. Hybrid vector search khi có embedding
    if (options.embedding) {
      const threshold = getVectorSimilarityThreshold(options.threshold);
      try {
        const vectorLiteral = formatVectorSqlLiteral(options.embedding);
        const groupFilter = options.foodGroup ?? null;
        const rows = await prisma.$queryRawUnsafe<VectorSqlRow[]>(
          `
          SELECT
            id,
            "nameVi",
            "normalizedKey",
            category,
            "foodGroup"::text AS "foodGroup",
            "unitLabel",
            "defaultGrams",
            "kcalPer100g",
            "proteinPer100g",
            "carbsPer100g",
            "fatPer100g",
            "isHiddenFat",
            (1 - (embedding <=> $1::vector)) AS similarity
          FROM "FoodCatalog"
          WHERE embedding IS NOT NULL
            AND ($2::text IS NULL OR "foodGroup"::text = $2 OR "foodGroup"::text = 'composite')
            AND (1 - (embedding <=> $1::vector)) >= $3
          ORDER BY
            CASE WHEN $2::text IS NOT NULL AND "foodGroup"::text = $2 THEN 0 ELSE 1 END,
            embedding <=> $1::vector ASC
          LIMIT 1;
          `,
          vectorLiteral,
          groupFilter,
          threshold,
        );

        if (rows.length > 0) {
          const row = rows[0];
          return {
            ...row,
            foodGroup: row.foodGroup as FoodGroup,
            similarity: Number(row.similarity),
            matchType: "vector",
          };
        }
      } catch (error) {
        console.warn(
          "[food-catalog] Bỏ qua vector search, fallback sang Jaccard:",
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    // 3. Strict Jaccard fallback (khi chưa có embedding / lỗi vector / chưa backfill)
    const tokens = normalized.split(" ").filter((t) => t.length >= 2);
    if (tokens.length === 0) return null;

    const candidates = await prisma.foodCatalog.findMany({
      where: {
        OR: tokens.slice(0, 3).map((token) => ({
          normalizedKey: { contains: token },
        })),
      },
      take: 30,
    });

    const bestJaccard = selectBestJaccardMatch(normalized, candidates);
    if (!bestJaccard) return null;

    return mapPrismaCatalogToRecord(
      bestJaccard.item,
      Math.round(bestJaccard.score * 1000) / 1000,
      "jaccard",
    );
  },

  async findExactByName(rawName: string): Promise<CatalogMatchRecord | null> {
    const normalized = normalizeFoodName(rawName);
    if (!normalized) return null;
    const exact = await prisma.foodCatalog.findFirst({
      where: { normalizedKey: normalized },
    });
    return exact ? mapPrismaCatalogToRecord(exact, 1, "exact") : null;
  },

  async search(query: string, limit = 20): Promise<FoodCatalog[]> {
    const normalized = normalizeFoodName(query);
    if (!normalized) {
      return prisma.foodCatalog.findMany({
        take: limit,
        orderBy: { nameVi: "asc" },
      });
    }
    return prisma.foodCatalog.findMany({
      where: { normalizedKey: { contains: normalized } },
      take: limit,
    });
  },
};
