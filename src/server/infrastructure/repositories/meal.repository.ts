import type { MealItem, MealLog, MealSlot } from "@prisma/client";
import type { z } from "zod";
import {
  type CookingMethod,
  type FoodGroup,
  type GroundingSource,
  normalizeVietnameseFoodKey,
} from "@/domain/nutrition";
import type { CalibrationSample } from "@/domain/portion-calibrator";
import type {
  createMealRequestSchema,
  updateMealRequestSchema,
} from "@/server/application/schemas/api.schemas";
import { prisma } from "../db/prisma";

export type MealWithItems = MealLog & { items: MealItem[] };
export type CreateMealDto = z.infer<typeof createMealRequestSchema>;
export type UpdateMealDto = z.infer<typeof updateMealRequestSchema>;

export interface MealItemPipelineMetadata {
  userFoodCatalogId?: string;
  aiEstimatedGrams?: number;
  minGrams?: number;
  maxGrams?: number;
  cookingMethod?: CookingMethod;
  foodGroup?: FoodGroup;
  groundingSource?: GroundingSource;
  biasFactorApplied?: number;
}

export interface MealResponseDto {
  id: string;
  title: string;
  mealSlot: MealSlot;
  loggedAt: string;
  createdAt: string;
  imageUrl?: string;
  confidence?: number;
  contextTags: string[];
  note?: string;
  visualReasoning?: string;
  portionMultiplier: number;
  items: Array<{
    id: string;
    name: string;
    amountLabel: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    confidence?: number;
    isHiddenFat?: boolean;
    foodCatalogId?: string;
    userFoodCatalogId?: string;
    estimatedGrams?: number;
    aiEstimatedGrams?: number;
    minGrams?: number;
    maxGrams?: number;
    cookingMethod?: CookingMethod;
    foodGroup?: FoodGroup;
    groundingSource?: GroundingSource;
    biasFactorApplied?: number;
  }>;
}

export interface FewShotMealExample {
  title: string;
  contextTags: string[];
  note?: string;
  corrections: string[];
}

interface RawMealMetaRow {
  id: string;
  visualReasoning: string | null;
}

interface RawItemMetaRow {
  id: string;
  userFoodCatalogId: string | null;
  aiEstimatedGrams: number | null;
  minGrams: number | null;
  maxGrams: number | null;
  cookingMethod: string | null;
  foodGroup: string | null;
  groundingSource: string | null;
  biasFactorApplied: number | null;
}

export function mapMealToDto(
  meal: MealWithItems,
  mealMeta?: { visualReasoning?: string | null },
  itemMetaById?: ReadonlyMap<string, RawItemMetaRow>,
): MealResponseDto {
  return {
    id: meal.id,
    title: meal.title,
    mealSlot: meal.mealSlot,
    loggedAt: meal.loggedAt.toISOString(),
    createdAt: meal.createdAt.toISOString(),
    imageUrl: meal.imageUrl ?? undefined,
    confidence: meal.confidence ?? undefined,
    contextTags: meal.contextTags,
    note: meal.note ?? undefined,
    visualReasoning: mealMeta?.visualReasoning ?? undefined,
    portionMultiplier: meal.portionMultiplier,
    items: meal.items.map((item) => {
      const meta = itemMetaById?.get(item.id);
      return {
        id: item.id,
        name: item.name,
        amountLabel: item.amountLabel,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        confidence: item.confidence ?? undefined,
        isHiddenFat: item.isHiddenFat || undefined,
        foodCatalogId: item.foodCatalogId ?? undefined,
        userFoodCatalogId: meta?.userFoodCatalogId ?? undefined,
        estimatedGrams: item.estimatedGrams ?? undefined,
        aiEstimatedGrams: meta?.aiEstimatedGrams ?? undefined,
        minGrams: meta?.minGrams ?? undefined,
        maxGrams: meta?.maxGrams ?? undefined,
        cookingMethod: (meta?.cookingMethod as CookingMethod | null) ?? undefined,
        foodGroup: (meta?.foodGroup as FoodGroup | null) ?? undefined,
        groundingSource:
          (meta?.groundingSource as GroundingSource | null) ?? undefined,
        biasFactorApplied: meta?.biasFactorApplied ?? undefined,
      };
    }),
  };
}

/**
 * Lưu các cột metadata pipeline mới bằng parameterized SQL để tương thích
 * trước/sau khi chạy `prisma generate && prisma db push`.
 */
async function persistPipelineMetadata(
  mealLogId: string,
  visualReasoning: string | null | undefined,
  createdItems: readonly MealItem[],
  inputItems: readonly {
    userFoodCatalogId?: string | null;
    aiEstimatedGrams?: number | null;
    minGrams?: number | null;
    maxGrams?: number | null;
    cookingMethod?: CookingMethod | null;
    foodGroup?: FoodGroup | null;
    groundingSource?: GroundingSource | null;
    biasFactorApplied?: number | null;
  }[],
): Promise<void> {
  try {
    if (visualReasoning !== undefined) {
      await prisma.$executeRawUnsafe(
        `UPDATE "MealLog" SET "visualReasoning" = $1 WHERE id = $2`,
        visualReasoning ?? null,
        mealLogId,
      );
    }

    const pairCount = Math.min(createdItems.length, inputItems.length);
    for (let i = 0; i < pairCount; i += 1) {
      const dbItem = createdItems[i];
      const meta = inputItems[i];
      const hasMeta =
        meta.userFoodCatalogId !== undefined ||
        meta.aiEstimatedGrams !== undefined ||
        meta.minGrams !== undefined ||
        meta.maxGrams !== undefined ||
        meta.cookingMethod !== undefined ||
        meta.foodGroup !== undefined ||
        meta.groundingSource !== undefined ||
        meta.biasFactorApplied !== undefined;

      if (!hasMeta) continue;

      await prisma.$executeRawUnsafe(
        `
        UPDATE "MealItem"
        SET
          "userFoodCatalogId" = $1,
          "aiEstimatedGrams" = $2,
          "minGrams" = $3,
          "maxGrams" = $4,
          "cookingMethod" = $5::"CookingMethod",
          "foodGroup" = $6::"FoodGroup",
          "groundingSource" = $7::"GroundingSource",
          "biasFactorApplied" = $8
        WHERE id = $9;
        `,
        meta.userFoodCatalogId ?? null,
        meta.aiEstimatedGrams ?? null,
        meta.minGrams ?? null,
        meta.maxGrams ?? null,
        meta.cookingMethod ?? null,
        meta.foodGroup ?? null,
        meta.groundingSource ?? null,
        meta.biasFactorApplied ?? null,
        dbItem.id,
      );
    }
  } catch {
    // Các cột mới có thể chưa tồn tại trước khi người dùng chạy `prisma db push`.
  }
}

export async function mapMealsWithMetadataToDtos(
  meals: readonly MealWithItems[],
): Promise<MealResponseDto[]> {
  if (meals.length === 0) return [];
  const mealIds = meals.map((m) => m.id);
  const itemIds = meals.flatMap((m) => m.items.map((i) => i.id));

  const mealMetaMap = new Map<string, RawMealMetaRow>();
  const itemMetaMap = new Map<string, RawItemMetaRow>();

  try {
    const mealRows = await prisma.$queryRawUnsafe<RawMealMetaRow[]>(
      `SELECT id, "visualReasoning" FROM "MealLog" WHERE id = ANY($1::text[])`,
      mealIds,
    );
    for (const row of mealRows) mealMetaMap.set(row.id, row);

    if (itemIds.length > 0) {
      const itemRows = await prisma.$queryRawUnsafe<RawItemMetaRow[]>(
        `
        SELECT
          id,
          "userFoodCatalogId",
          "aiEstimatedGrams",
          "minGrams",
          "maxGrams",
          "cookingMethod"::text AS "cookingMethod",
          "foodGroup"::text AS "foodGroup",
          "groundingSource"::text AS "groundingSource",
          "biasFactorApplied"
        FROM "MealItem"
        WHERE id = ANY($1::text[]);
        `,
        itemIds,
      );
      for (const row of itemRows) itemMetaMap.set(row.id, row);
    }
  } catch {
    // Graceful backward-compat khi DB chưa chạy migration cột mới
  }

  return meals.map((meal) =>
    mapMealToDto(meal, mealMetaMap.get(meal.id), itemMetaMap),
  );
}

export interface FindMealsFilter {
  startDate?: Date;
  endDate?: Date;
}

export const mealRepository = {
  async listByProfile(
    profileId: string,
    filter: FindMealsFilter = {},
  ): Promise<MealWithItems[]> {
    return prisma.mealLog.findMany({
      where: {
        profileId,
        ...(filter.startDate || filter.endDate
          ? {
              loggedAt: {
                ...(filter.startDate ? { gte: filter.startDate } : {}),
                ...(filter.endDate ? { lte: filter.endDate } : {}),
              },
            }
          : {}),
      },
      include: { items: true },
      orderBy: [{ loggedAt: "desc" }, { createdAt: "desc" }],
    });
  },

  async findByIdForProfile(
    profileId: string,
    mealId: string,
  ): Promise<MealWithItems | null> {
    return prisma.mealLog.findFirst({
      where: { id: mealId, profileId },
      include: { items: true },
    });
  },

  async create(
    profileId: string,
    input: CreateMealDto,
  ): Promise<MealWithItems> {
    const created = await prisma.mealLog.create({
      data: {
        profileId,
        title: input.title,
        mealSlot: input.mealSlot,
        loggedAt: input.loggedAt ? new Date(input.loggedAt) : new Date(),
        imageUrl: input.imageUrl ?? null,
        confidence:
          input.confidence !== undefined && input.confidence !== null
            ? Math.round(input.confidence)
            : null,
        contextTags: input.contextTags ?? [],
        note: input.note ?? null,
        portionMultiplier: input.portionMultiplier ?? 1,
        items: {
          create: input.items.map((item) => ({
            foodCatalogId: item.foodCatalogId ?? null,
            name: item.name,
            amountLabel: item.amountLabel,
            estimatedGrams: item.estimatedGrams ?? null,
            calories: Math.round(item.calories),
            protein: Math.round(item.protein),
            carbs: Math.round(item.carbs),
            fat: Math.round(item.fat),
            confidence:
              item.confidence !== undefined && item.confidence !== null
                ? Math.round(item.confidence)
                : null,
            isHiddenFat: Boolean(item.isHiddenFat),
          })),
        },
      },
      include: { items: true },
    });

    await persistPipelineMetadata(
      created.id,
      input.visualReasoning,
      created.items,
      input.items,
    );

    return created;
  },

  async update(
    profileId: string,
    mealId: string,
    patch: UpdateMealDto,
  ): Promise<MealWithItems | null> {
    const existing = await prisma.mealLog.findFirst({
      where: { id: mealId, profileId },
      select: { id: true },
    });
    if (!existing) return null;

    const updated = await prisma.$transaction(async (tx) => {
      if (patch.items) {
        await tx.mealItem.deleteMany({ where: { mealLogId: mealId } });
      }
      return tx.mealLog.update({
        where: { id: mealId },
        data: {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.mealSlot !== undefined ? { mealSlot: patch.mealSlot } : {}),
          ...(patch.loggedAt !== undefined
            ? { loggedAt: new Date(patch.loggedAt) }
            : {}),
          ...(patch.imageUrl !== undefined ? { imageUrl: patch.imageUrl } : {}),
          ...(patch.contextTags !== undefined
            ? { contextTags: patch.contextTags }
            : {}),
          ...(patch.note !== undefined ? { note: patch.note } : {}),
          ...(patch.portionMultiplier !== undefined
            ? { portionMultiplier: patch.portionMultiplier }
            : {}),
          ...(patch.items
            ? {
                items: {
                  create: patch.items.map((item) => ({
                    foodCatalogId: item.foodCatalogId ?? null,
                    name: item.name,
                    amountLabel: item.amountLabel,
                    estimatedGrams: item.estimatedGrams ?? null,
                    calories: Math.round(item.calories),
                    protein: Math.round(item.protein),
                    carbs: Math.round(item.carbs),
                    fat: Math.round(item.fat),
                    confidence:
                      item.confidence !== undefined && item.confidence !== null
                        ? Math.round(item.confidence)
                        : null,
                    isHiddenFat: Boolean(item.isHiddenFat),
                  })),
                },
              }
            : {}),
        },
        include: { items: true },
      });
    });

    if (patch.visualReasoning !== undefined || patch.items) {
      await persistPipelineMetadata(
        updated.id,
        patch.visualReasoning,
        updated.items,
        patch.items ?? [],
      );
    }

    return updated;
  },

  async remove(profileId: string, mealId: string): Promise<boolean> {
    const deleted = await prisma.mealLog.deleteMany({
      where: { id: mealId, profileId },
    });
    return deleted.count > 0;
  },

  /**
   * Lấy các mẫu `(aiEstimatedGrams thô, finalGrams đã xác nhận)` theo `foodGroup`
   * để tính Personal Bias Factor mà không cộng dồn bias qua các lần quét.
   */
  async getCalibrationSamples(
    profileId: string,
    limit = 120,
  ): Promise<CalibrationSample[]> {
    try {
      const rows = await prisma.$queryRawUnsafe<
        Array<{
          foodGroup: string;
          aiEstimatedGrams: number;
          finalGrams: number;
          loggedAt: Date;
        }>
      >(
        `
        SELECT
          mi."foodGroup"::text AS "foodGroup",
          mi."aiEstimatedGrams" AS "aiEstimatedGrams",
          (mi."estimatedGrams" * ml."portionMultiplier") AS "finalGrams",
          ml."loggedAt" AS "loggedAt"
        FROM "MealItem" mi
        INNER JOIN "MealLog" ml ON ml.id = mi."mealLogId"
        WHERE ml."profileId" = $1
          AND mi."isHiddenFat" = false
          AND mi."foodGroup" IS NOT NULL
          AND mi."aiEstimatedGrams" IS NOT NULL
          AND mi."estimatedGrams" IS NOT NULL
          AND mi."aiEstimatedGrams" >= 10
        ORDER BY ml."loggedAt" DESC
        LIMIT $2;
        `,
        profileId,
        limit,
      );

      return rows.map((row) => ({
        foodGroup: row.foodGroup as FoodGroup,
        aiEstimatedGrams: Number(row.aiEstimatedGrams),
        finalGrams: Number(row.finalGrams),
        loggedAt: row.loggedAt,
      }));
    } catch {
      return [];
    }
  },

  /**
   * Lấy tối đa 3 bữa đã sửa khẩu phần gần nhất (ưu tiên trùng contextTags hoặc
   * từ khóa ghi chú quán) để bơm gọn làm Dynamic Few-Shot Context cho Gemini Vision.
   */
  async getRecentFewShotExamples(
    profileId: string,
    contextTags: readonly string[],
    note: string | undefined,
    limit = 3,
  ): Promise<FewShotMealExample[]> {
    try {
      const rows = await prisma.$queryRawUnsafe<
        Array<{
          mealId: string;
          title: string;
          contextTags: string[];
          note: string | null;
          portionMultiplier: number;
          itemName: string;
          aiEstimatedGrams: number;
          estimatedGrams: number;
        }>
      >(
        `
        SELECT
          ml.id AS "mealId",
          ml.title AS title,
          ml."contextTags" AS "contextTags",
          ml.note AS note,
          ml."portionMultiplier" AS "portionMultiplier",
          mi.name AS "itemName",
          mi."aiEstimatedGrams" AS "aiEstimatedGrams",
          mi."estimatedGrams" AS "estimatedGrams"
        FROM "MealLog" ml
        INNER JOIN "MealItem" mi ON mi."mealLogId" = ml.id
        WHERE ml."profileId" = $1
          AND mi."isHiddenFat" = false
          AND mi."aiEstimatedGrams" IS NOT NULL
          AND mi."estimatedGrams" IS NOT NULL
          AND ABS((mi."estimatedGrams" * ml."portionMultiplier") - mi."aiEstimatedGrams") >= 10
        ORDER BY ml."loggedAt" DESC
        LIMIT 40;
        `,
        profileId,
      );

      if (rows.length === 0) return [];

      const byMeal = new Map<string, FewShotMealExample & { score: number }>();
      const tagSet = new Set(contextTags.map(normalizeVietnameseFoodKey));
      const noteKeywords = normalizeVietnameseFoodKey(note ?? "")
        .split(" ")
        .filter((w) => w.length >= 3);

      for (const row of rows) {
        let entry = byMeal.get(row.mealId);
        if (!entry) {
          let score = 0;
          for (const tag of row.contextTags ?? []) {
            if (tagSet.has(normalizeVietnameseFoodKey(tag))) score += 2;
          }
          const mealNoteNorm = normalizeVietnameseFoodKey(row.note ?? "");
          for (const kw of noteKeywords) {
            if (mealNoteNorm.includes(kw)) score += 3;
          }
          entry = {
            title: row.title,
            contextTags: row.contextTags ?? [],
            note: row.note ?? undefined,
            corrections: [],
            score,
          };
          byMeal.set(row.mealId, entry);
        }

        if (entry.corrections.length < 3) {
          const finalGrams = Math.round(
            row.estimatedGrams * row.portionMultiplier,
          );
          const aiGrams = Math.round(row.aiEstimatedGrams);
          entry.corrections.push(`${row.itemName}: ${aiGrams}g->${finalGrams}g`);
        }
      }

      return [...byMeal.values()]
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ title, contextTags: tags, note: mealNote, corrections }) => ({
          title,
          contextTags: tags,
          note: mealNote,
          corrections,
        }));
    } catch {
      return [];
    }
  },
};
