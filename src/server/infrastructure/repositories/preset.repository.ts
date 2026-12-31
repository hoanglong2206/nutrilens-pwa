import type { MealPreset, PresetCategory, Prisma } from "@prisma/client";
import type { z } from "zod";
import { normalizeVietnameseFoodKey, type MealIngredientItem } from "@/domain/nutrition";
import {
  AUTO_PRESET_LOOKBACK_DAYS,
  mergeFrequentPresets,
  type PresetSource,
} from "@/domain/presets";
import type { createPresetRequestSchema } from "@/server/application/schemas/api.schemas";
import { prisma } from "../db/prisma";

export type CreatePresetDto = z.infer<typeof createPresetRequestSchema>;

export interface PresetResponseDto {
  id: string;
  title: string;
  normalizedKey: string;
  placeTag?: string;
  category: PresetCategory;
  imageUrl?: string;
  items: MealIngredientItem[];
  source: PresetSource;
  frequencyCount?: number;
}

export function mapPresetToDto(preset: MealPreset): PresetResponseDto {
  const items = Array.isArray(preset.itemsJson)
    ? (preset.itemsJson as unknown as MealIngredientItem[])
    : [];

  return {
    id: preset.id,
    title: preset.title,
    normalizedKey: normalizeVietnameseFoodKey(preset.title),
    placeTag: preset.placeTag ?? undefined,
    category: preset.category,
    imageUrl: preset.imageUrl ?? undefined,
    items,
    source: "pinned",
    frequencyCount: 0,
  };
}

export const presetRepository = {
  async listByProfile(profileId: string): Promise<MealPreset[]> {
    return prisma.mealPreset.findMany({
      where: { profileId },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Trả về danh sách hợp nhất (khử trùng lặp theo tên món chuẩn hóa):
   * - Món đã ghim từ `MealPreset` (`source: "pinned"`)
   * - Món tự động lặp lại >= 2 lần trong 30 ngày gần nhất từ `MealLog` (`source: "auto"`)
   */
  async listMergedByProfile(profileId: string): Promise<PresetResponseDto[]> {
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - AUTO_PRESET_LOOKBACK_DAYS);

    const [pinnedRows, recentMeals] = await Promise.all([
      prisma.mealPreset.findMany({
        where: { profileId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.mealLog.findMany({
        where: {
          profileId,
          loggedAt: { gte: sinceDate },
        },
        include: { items: true },
        orderBy: { loggedAt: "desc" },
      }),
    ]);

    const pinnedInputs = pinnedRows.map((p) => ({
      id: p.id,
      title: p.title,
      placeTag: p.placeTag ?? undefined,
      category: p.category,
      imageUrl: p.imageUrl ?? undefined,
      items: Array.isArray(p.itemsJson)
        ? (p.itemsJson as unknown as MealIngredientItem[])
        : [],
    }));

    const mealSnapshots = recentMeals.map((m) => ({
      id: m.id,
      title: m.title,
      mealSlot: m.mealSlot,
      loggedAt: m.loggedAt,
      imageUrl: m.imageUrl ?? undefined,
      contextTags: m.contextTags,
      items: m.items.map((item) => ({
        id: item.id,
        name: item.name,
        amountLabel: item.amountLabel,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        confidence: item.confidence ?? undefined,
        isHiddenFat: item.isHiddenFat || undefined,
      })),
    }));

    return mergeFrequentPresets(pinnedInputs, mealSnapshots).map((item) => ({
      id: item.id,
      title: item.title,
      normalizedKey: item.normalizedKey,
      placeTag: item.placeTag,
      category: item.category,
      imageUrl: item.imageUrl,
      items: item.items,
      source: item.source,
      frequencyCount: item.frequencyCount,
    }));
  },

  async create(profileId: string, input: CreatePresetDto): Promise<MealPreset> {
    const sanitizedItems = input.items.map((item, idx) => ({
      id: item.id ?? `preset-item-${Date.now()}-${idx}`,
      name: item.name,
      amountLabel: item.amountLabel,
      calories: Math.round(item.calories),
      protein: Math.round(item.protein),
      carbs: Math.round(item.carbs),
      fat: Math.round(item.fat),
      confidence: item.confidence ?? undefined,
      isHiddenFat: item.isHiddenFat || undefined,
    }));

    return prisma.mealPreset.create({
      data: {
        profileId,
        title: input.title,
        placeTag: input.placeTag ?? null,
        category: input.category,
        imageUrl: input.imageUrl ?? null,
        itemsJson: sanitizedItems as unknown as Prisma.InputJsonValue,
      },
    });
  },

  async remove(profileId: string, presetId: string): Promise<boolean> {
    const deleted = await prisma.mealPreset.deleteMany({
      where: { id: presetId, profileId },
    });
    return deleted.count > 0;
  },
};
