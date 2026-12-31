import { z } from "zod";

export const mealSlotSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
export const genderSchema = z.enum(["male", "female"]);
export const goalTypeSchema = z.enum(["lose", "maintain", "gain"]);
export const activityLevelSchema = z.enum([
  "sedentary",
  "light",
  "moderate",
  "active",
]);
export const eatingHabitSchema = z.enum(["home", "mixed", "eating_out"]);
export const presetCategorySchema = z.enum(["breakfast", "local", "frequent"]);
export const cookingMethodSchema = z.enum([
  "boiled",
  "steamed",
  "grilled",
  "stir_fried",
  "deep_fried",
  "raw",
  "broth",
  "baked",
]);
export const foodGroupSchema = z.enum([
  "carb",
  "protein",
  "vegetable",
  "fat_sauce",
  "beverage",
  "fruit",
  "composite",
]);
export const groundingSourceSchema = z.enum([
  "catalog",
  "user_catalog",
  "ai_raw",
  "ai_atwater_checked",
  "manual",
]);

export const nutritionMacrosSchema = z.object({
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
});

export const mealItemInputSchema = z.object({
  id: z.string().optional(),
  foodCatalogId: z.string().nullable().optional(),
  userFoodCatalogId: z.string().nullable().optional(),
  name: z.string().min(1).max(160),
  amountLabel: z.string().min(1).max(60),
  estimatedGrams: z.number().positive().max(5000).nullable().optional(),
  aiEstimatedGrams: z.number().positive().max(5000).nullable().optional(),
  minGrams: z.number().positive().max(5000).nullable().optional(),
  maxGrams: z.number().positive().max(5000).nullable().optional(),
  cookingMethod: cookingMethodSchema.nullable().optional(),
  foodGroup: foodGroupSchema.nullable().optional(),
  groundingSource: groundingSourceSchema.nullable().optional(),
  biasFactorApplied: z.number().min(0.5).max(2).nullable().optional(),
  calories: z.number().min(0).max(10000),
  protein: z.number().min(0).max(1000),
  carbs: z.number().min(0).max(1000),
  fat: z.number().min(0).max(1000),
  confidence: z.number().min(0).max(100).nullable().optional(),
  isHiddenFat: z.boolean().optional(),
});

const ALLOWED_IMAGE_DATA_URL_REGEX =
  /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/;
const MAX_IMAGE_BINARY_BYTES = 2 * 1024 * 1024; // ~2MB

function estimateBase64DecodedBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return 0;
  const b64 = dataUrl.slice(commaIdx + 1).replace(/\s+/g, "");
  return Math.floor((b64.length * 3) / 4);
}

export const imageDataUrlSchema = z
  .string()
  .min(30, "Ảnh bữa ăn không hợp lệ.")
  .max(2_900_000, "Dung lượng ảnh vượt quá giới hạn 2MB.")
  .regex(
    ALLOWED_IMAGE_DATA_URL_REGEX,
    "Chỉ hỗ trợ định dạng ảnh JPEG, PNG hoặc WebP dạng base64.",
  )
  .refine(
    (val) => estimateBase64DecodedBytes(val) <= MAX_IMAGE_BINARY_BYTES,
    "Dung lượng ảnh sau giải mã phải nhỏ hơn hoặc bằng 2MB.",
  );

export const analyzeMealRequestSchema = z.object({
  imageDataUrl: imageDataUrlSchema,
  contextTags: z.array(z.string().max(60)).max(10).default([]),
  note: z.string().max(500).optional(),
  mode: z.enum(["photo", "barcode"]).default("photo"),
});

export const createMealRequestSchema = z.object({
  title: z.string().min(1).max(160),
  mealSlot: mealSlotSchema,
  loggedAt: z.string().datetime().optional(),
  imageUrl: z.string().max(2_000_000).nullable().optional(),
  confidence: z.number().min(0).max(100).nullable().optional(),
  contextTags: z.array(z.string().max(60)).max(12).default([]),
  note: z.string().max(500).nullable().optional(),
  visualReasoning: z.string().max(600).nullable().optional(),
  portionMultiplier: z.number().positive().max(10).default(1),
  items: z.array(mealItemInputSchema).min(1),
});

export const updateMealRequestSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  mealSlot: mealSlotSchema.optional(),
  loggedAt: z.string().datetime().optional(),
  imageUrl: z.string().max(2_000_000).nullable().optional(),
  contextTags: z.array(z.string().max(60)).max(12).optional(),
  note: z.string().max(500).nullable().optional(),
  visualReasoning: z.string().max(600).nullable().optional(),
  portionMultiplier: z.number().positive().max(10).optional(),
  items: z.array(mealItemInputSchema).min(1).optional(),
});

export const createPresetRequestSchema = z.object({
  title: z.string().min(1).max(160),
  placeTag: z.string().max(100).nullable().optional(),
  category: presetCategorySchema.default("frequent"),
  imageUrl: z.string().max(2_000_000).nullable().optional(),
  items: z.array(mealItemInputSchema).min(1),
});

export const createWeightRequestSchema = z.object({
  dateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(20).max(300),
});

export const updateProfileRequestSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  gender: genderSchema.optional(),
  age: z.number().int().min(12).max(110).optional(),
  heightCm: z.number().int().min(100).max(240).optional(),
  weightKg: z.number().min(20).max(300).optional(),
  goal: goalTypeSchema.optional(),
  activityLevel: activityLevelSchema.optional(),
  eatingHabit: eatingHabitSchema.optional(),
  dailyTarget: nutritionMacrosSchema.optional(),
  bmr: z.number().int().min(500).max(6000).optional(),
  tdee: z.number().int().min(500).max(10000).optional(),
  autoHiddenCalorie: z.boolean().optional(),
  workoutDayBoost: z.boolean().optional(),
  hasCompletedOnboarding: z.boolean().optional(),
});
