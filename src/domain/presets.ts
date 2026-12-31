import {
  type MealIngredientItem,
  normalizeVietnameseFoodKey,
} from "./nutrition";

export type PresetSource = "pinned" | "auto";
export type PresetCategoryKey = "breakfast" | "local" | "frequent";

export interface PinnedPresetInput {
  id: string;
  title: string;
  placeTag?: string;
  category: PresetCategoryKey;
  imageUrl?: string;
  items: MealIngredientItem[];
}

export interface MealSnapshotForPreset {
  id: string;
  title: string;
  mealSlot: "breakfast" | "lunch" | "dinner" | "snack";
  loggedAt: Date | string;
  imageUrl?: string;
  contextTags: readonly string[];
  items: MealIngredientItem[];
}

export interface MergedPresetItem {
  id: string;
  title: string;
  normalizedKey: string;
  placeTag?: string;
  category: PresetCategoryKey;
  imageUrl?: string;
  items: MealIngredientItem[];
  source: PresetSource;
  frequencyCount: number;
}

export const AUTO_PRESET_MIN_FREQUENCY = 2;
export const AUTO_PRESET_LOOKBACK_DAYS = 30;

/**
 * Hợp nhất danh sách `Món quen` từ 2 nguồn (khử trùng lặp theo tên món chuẩn hóa):
 * 1. Món đã ghim thủ công từ `MealPreset` (`source: "pinned"`).
 * 2. Món tự động từ `MealLog` 30 ngày gần nhất có số lần ăn `>= 2` (`source: "auto"`).
 * Sắp xếp ưu tiên tần suất giảm dần -> món đã ghim -> tên món.
 */
export function mergeFrequentPresets(
  pinnedPresets: readonly PinnedPresetInput[],
  recentMeals: readonly MealSnapshotForPreset[],
  minFrequency = AUTO_PRESET_MIN_FREQUENCY,
): MergedPresetItem[] {
  const frequencyByKey = new Map<
    string,
    {
      count: number;
      latestMeal: MealSnapshotForPreset;
      latestTimestamp: number;
      latestImageUrl?: string;
    }
  >();

  for (const meal of recentMeals) {
    const key = normalizeVietnameseFoodKey(meal.title);
    if (!key) continue;
    const ts = new Date(meal.loggedAt).getTime();
    const existing = frequencyByKey.get(key);
    if (!existing) {
      frequencyByKey.set(key, {
        count: 1,
        latestMeal: meal,
        latestTimestamp: ts,
        latestImageUrl: meal.imageUrl,
      });
    } else {
      existing.count += 1;
      if (ts > existing.latestTimestamp) {
        existing.latestMeal = meal;
        existing.latestTimestamp = ts;
        if (meal.imageUrl) {
          existing.latestImageUrl = meal.imageUrl;
        }
      } else if (!existing.latestImageUrl && meal.imageUrl) {
        existing.latestImageUrl = meal.imageUrl;
      }
    }
  }

  const result: MergedPresetItem[] = [];
  const seenKeys = new Set<string>();

  for (const pinned of pinnedPresets) {
    const key = normalizeVietnameseFoodKey(pinned.title);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    const freq = frequencyByKey.get(key);
    result.push({
      id: pinned.id,
      title: pinned.title,
      normalizedKey: key,
      placeTag: pinned.placeTag,
      category: pinned.category,
      imageUrl: pinned.imageUrl ?? freq?.latestImageUrl,
      items: pinned.items,
      source: "pinned",
      frequencyCount: freq?.count ?? 0,
    });
  }

  for (const [key, entry] of frequencyByKey.entries()) {
    if (seenKeys.has(key) || entry.count < minFrequency) continue;
    seenKeys.add(key);

    const latest = entry.latestMeal;
    const isEatingOut = latest.contextTags.some((tag) =>
      tag.toLowerCase().includes("ngoài quán"),
    );
    const category: PresetCategoryKey =
      latest.mealSlot === "breakfast"
        ? "breakfast"
        : isEatingOut
          ? "local"
          : "frequent";

    result.push({
      id: `auto:${key}`,
      title: latest.title,
      normalizedKey: key,
      placeTag: isEatingOut ? "Quán quen" : undefined,
      category,
      imageUrl: latest.imageUrl,
      items: latest.items.map((item) => ({ ...item })),
      source: "auto",
      frequencyCount: entry.count,
    });
  }

  return result.sort((a, b) => {
    if (b.frequencyCount !== a.frequencyCount) {
      return b.frequencyCount - a.frequencyCount;
    }
    if (a.source !== b.source) {
      return a.source === "pinned" ? -1 : 1;
    }
    return a.title.localeCompare(b.title, "vi");
  });
}
