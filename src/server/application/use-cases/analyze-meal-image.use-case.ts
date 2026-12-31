import { validateMealItemMacros } from "@/domain/atwater-validator";
import { inferMealSlotByHour } from "@/domain/date";
import { resolveHiddenCalories } from "@/domain/hidden-calorie-rules";
import type { MealIngredientItem } from "@/domain/nutrition";
import {
  applyPortionBias,
  computePersonalBiasByGroup,
} from "@/domain/portion-calibrator";
import { embedTextsBatch } from "@/server/infrastructure/ai/gemini-embedding.adapter";
import { analyzeMealWithGeminiDetailed } from "@/server/infrastructure/ai/gemini-vision.adapter";
import {
  type VisionExecutionResult,
  analyzeMealWithOpenAiCompatible,
} from "@/server/infrastructure/ai/openai-vision.adapter";
import {
  type AiProviderId,
  estimateScanCostUsd,
  getRuntimeAiConfig,
} from "@/server/infrastructure/ai/runtime-ai-config";
import type {
  GroundingAuditEntry,
  RecordAiScanLogInput,
} from "@/server/infrastructure/repositories/ai-scan-log.repository";
import {
  type CatalogMatchRecord,
  foodCatalogRepository,
} from "@/server/infrastructure/repositories/food-catalog.repository";
import {
  type FewShotMealExample,
  mealRepository,
} from "@/server/infrastructure/repositories/meal.repository";
import { profileRepository } from "@/server/infrastructure/repositories/profile.repository";
import {
  type UserCatalogMatchRecord,
  userFoodCatalogRepository,
} from "@/server/infrastructure/repositories/user-food-catalog.repository";
import { uploadMealPhotoToSupabase } from "@/server/infrastructure/storage/supabase-storage.adapter";
import { AppDomainError } from "../http/api-response";

export interface AnalyzeMealUseCaseInput {
  profileId: string;
  imageDataUrl: string;
  contextTags: readonly string[];
  note?: string;
  mode: "photo" | "barcode";
}

export interface AnalyzedHiddenItemDto extends MealIngredientItem {
  isHiddenFat: true;
  selected: boolean;
}

export interface AnalyzeMealUseCaseOutput {
  title: string;
  mealSlot: "breakfast" | "lunch" | "dinner" | "snack";
  confidence: number;
  imageUrl: string;
  contextTags: string[];
  note: string;
  visualReasoning: string;
  items: MealIngredientItem[];
  hiddenItems: AnalyzedHiddenItemDto[];
  createdAt: string;
  aiCreditsUsed: number;
}

export interface AnalyzeMealExecutionPackage {
  output: AnalyzeMealUseCaseOutput;
  scanLog: RecordAiScanLogInput;
}

function createItemId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}`;
}

interface ResolvedMatch {
  kind: "catalog" | "user_catalog";
  id: string;
  nameVi: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  similarity: number;
}

function pickBestCatalogMatch(
  systemMatch: CatalogMatchRecord | null,
  userMatch: UserCatalogMatchRecord | null,
): ResolvedMatch | null {
  if (!systemMatch && !userMatch) return null;
  if (systemMatch && !userMatch) return { kind: "catalog", ...systemMatch };
  if (!systemMatch && userMatch) return { kind: "user_catalog", ...userMatch };

  const sys = systemMatch!;
  const usr = userMatch!;
  if (usr.matchType === "exact" && sys.matchType !== "exact") {
    return { kind: "user_catalog", ...usr };
  }
  if (usr.similarity >= sys.similarity + 0.03) {
    return { kind: "user_catalog", ...usr };
  }
  return { kind: "catalog", ...sys };
}

function shouldTriggerFallback(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("500") ||
    msg.includes("502") ||
    msg.includes("503") ||
    msg.includes("504") ||
    msg.includes("timeout") ||
    msg.includes("quá thời gian") ||
    msg.includes("fetch failed") ||
    msg.includes("abort")
  );
}

async function runVisionProvider(params: {
  provider: AiProviderId;
  model: string;
  apiKey: string | null;
  baseUrl: string | null;
  imageDataUrl: string;
  contextTags: readonly string[];
  note?: string;
  fewShotExamples: readonly FewShotMealExample[];
}): Promise<VisionExecutionResult> {
  if (params.provider === "openai" || params.provider === "ollama") {
    return analyzeMealWithOpenAiCompatible({
      provider: params.provider,
      model: params.model,
      apiKey: params.apiKey,
      baseUrl: params.baseUrl,
      imageDataUrl: params.imageDataUrl,
      contextTags: params.contextTags,
      note: params.note,
      fewShotExamples: params.fewShotExamples,
    });
  }
  return analyzeMealWithGeminiDetailed({
    apiKey: params.apiKey,
    model: params.model,
    imageDataUrl: params.imageDataUrl,
    contextTags: params.contextTags,
    note: params.note,
    fewShotExamples: params.fewShotExamples,
  });
}

export async function analyzeMealImageUseCase(
  input: AnalyzeMealUseCaseInput,
): Promise<AnalyzeMealExecutionPackage> {
  const startedAt = Date.now();
  const [profile, runtimeConfig] = await Promise.all([
    profileRepository.findById(input.profileId),
    getRuntimeAiConfig(),
  ]);

  const { systemConfig, providers } = runtimeConfig;

  if (systemConfig.maintenanceMode) {
    throw new AppDomainError(
      "Hệ thống AI đang bảo trì ngắn hạn. Vui lòng thử lại sau ít phút.",
      503,
      "MAINTENANCE_MODE",
    );
  }

  if (!profile) {
    throw new AppDomainError("Không tìm thấy hồ sơ người dùng.", 404, "NOT_FOUND");
  }

  if (profile.aiCreditsUsed >= profile.aiCreditsLimit) {
    throw new AppDomainError(
      "Bạn đã dùng hết lượt quét AI trong tháng này.",
      429,
      "AI_CREDITS_EXHAUSTED",
    );
  }

  const [calibrationSamples, fewShotExamples, uploadedUrl] = await Promise.all([
    mealRepository.getCalibrationSamples(input.profileId),
    mealRepository.getRecentFewShotExamples(
      input.profileId,
      input.contextTags,
      input.note,
      3,
    ),
    uploadMealPhotoToSupabase({
      profileId: input.profileId,
      imageDataUrl: input.imageDataUrl,
    }),
  ]);

  const biasMap = systemConfig.enablePersonalCalibration
    ? computePersonalBiasByGroup(calibrationSamples)
    : {};

  // Vision chính -> tự fallback sang model dự phòng nếu 429 / 5xx / timeout
  const primaryProvider = systemConfig.primaryVisionProvider;
  const primaryModel = systemConfig.primaryVisionModel;
  const primaryEntry = providers[primaryProvider];

  if (primaryProvider !== "ollama" && !primaryEntry?.apiKey) {
    throw new AppDomainError(
      "Hệ thống chưa cấu hình AI API Key. Vui lòng thiết lập tại trang Quản trị.",
      503,
      "AI_KEY_MISSING",
    );
  }

  let visionExecution: VisionExecutionResult;
  let usedFallbackModel = false;

  try {
    visionExecution = await runVisionProvider({
      provider: primaryProvider,
      model: primaryModel,
      apiKey: primaryEntry?.apiKey ?? null,
      baseUrl: primaryEntry?.baseUrl ?? null,
      imageDataUrl: input.imageDataUrl,
      contextTags: input.contextTags,
      note: input.note,
      fewShotExamples,
    });
  } catch (primaryError) {
    const fbProvider = systemConfig.fallbackVisionProvider;
    const fbModel = systemConfig.fallbackVisionModel;

    if (fbProvider && fbModel && shouldTriggerFallback(primaryError)) {
      const fbEntry = providers[fbProvider];
      visionExecution = await runVisionProvider({
        provider: fbProvider,
        model: fbModel,
        apiKey: fbEntry?.apiKey ?? null,
        baseUrl: fbEntry?.baseUrl ?? null,
        imageDataUrl: input.imageDataUrl,
        contextTags: input.contextTags,
        note: input.note,
        fewShotExamples,
      });
      usedFallbackModel = true;
    } else {
      throw primaryError;
    }
  }

  const visionResult = visionExecution.result;
  const itemNames = visionResult.items.map((item) => item.name);
  const embeddingTokensEstimate = Math.max(
    0,
    Math.round(itemNames.join(" ").length / 3),
  );

  const geminiEmbeddingKey = providers.gemini?.apiKey ?? null;
  const embeddings = systemConfig.enableHybridGrounding
    ? await embedTextsBatch(itemNames, {
        timeoutMs: 1_500,
        apiKey: geminiEmbeddingKey,
        model: systemConfig.embeddingModel,
      })
    : null;

  const groundingAudit: GroundingAuditEntry[] = [];
  let catalogHits = 0;
  let userCatalogHits = 0;

  const groundedItems: MealIngredientItem[] = await Promise.all(
    visionResult.items.map(async (item, idx) => {
      const embedding = embeddings?.[idx] ?? null;

      let systemMatch: CatalogMatchRecord | null = null;
      let userMatch: UserCatalogMatchRecord | null = null;
      if (systemConfig.enableHybridGrounding) {
        try {
          [systemMatch, userMatch] = await Promise.all([
            foodCatalogRepository.findBestMatch(item.name, {
              foodGroup: systemConfig.preferSameFoodGroup
                ? item.foodGroup
                : undefined,
              embedding,
              threshold: systemConfig.vectorSimilarityThreshold,
            }),
            userFoodCatalogRepository.findBestMatch(input.profileId, item.name, {
              foodGroup: systemConfig.preferSameFoodGroup
                ? item.foodGroup
                : undefined,
              embedding,
              threshold: systemConfig.vectorSimilarityThreshold,
            }),
          ]);
        } catch {
          systemMatch = null;
          userMatch = null;
        }
      }

      const bestMatch = pickBestCatalogMatch(systemMatch, userMatch);
      const aiEstimatedGrams = Math.max(1, Math.round(item.estimatedGrams));

      const {
        calibratedGrams,
        calibratedMinGrams,
        calibratedMaxGrams,
        biasFactorApplied,
      } = applyPortionBias({
        estimatedGrams: aiEstimatedGrams,
        minGrams: item.minGrams,
        maxGrams: item.maxGrams,
        foodGroup: item.foodGroup,
        biasMap,
      });

      if (bestMatch) {
        if (bestMatch.kind === "catalog") catalogHits += 1;
        else userCatalogHits += 1;

        groundingAudit.push({
          name: bestMatch.nameVi,
          foodGroup: item.foodGroup,
          groundingSource: bestMatch.kind,
          similarity: Math.round(bestMatch.similarity * 1000) / 1000,
          aiEstimatedGrams,
          finalGrams: calibratedGrams,
        });

        const ratio = calibratedGrams / 100;
        return {
          id: createItemId("ai-ing", idx),
          name: bestMatch.nameVi,
          amountLabel: `${calibratedGrams}g`,
          calories: Math.round(bestMatch.kcalPer100g * ratio),
          protein: Math.round(bestMatch.proteinPer100g * ratio),
          carbs: Math.round(bestMatch.carbsPer100g * ratio),
          fat: Math.round(bestMatch.fatPer100g * ratio),
          confidence: Math.round(
            Math.max(item.confidence, Math.min(98, bestMatch.similarity * 100)),
          ),
          foodCatalogId: bestMatch.kind === "catalog" ? bestMatch.id : undefined,
          userFoodCatalogId:
            bestMatch.kind === "user_catalog" ? bestMatch.id : undefined,
          estimatedGrams: calibratedGrams,
          aiEstimatedGrams,
          minGrams: calibratedMinGrams,
          maxGrams: calibratedMaxGrams,
          cookingMethod: item.cookingMethod,
          foodGroup: item.foodGroup,
          groundingSource: bestMatch.kind,
          biasFactorApplied,
        };
      }

      const scaleRatio = calibratedGrams / Math.max(aiEstimatedGrams, 1);
      const { macros, density } = validateMealItemMacros({
        grams: calibratedGrams,
        macros: {
          calories: item.kcal * scaleRatio,
          protein: item.proteinG * scaleRatio,
          carbs: item.carbsG * scaleRatio,
          fat: item.fatG * scaleRatio,
        },
        foodGroup: item.foodGroup,
        cookingMethod: item.cookingMethod,
      });

      const groundingSource = density.wasCorrected
        ? "ai_atwater_checked"
        : "ai_raw";

      groundingAudit.push({
        name: item.name,
        foodGroup: item.foodGroup,
        groundingSource,
        similarity: null,
        aiEstimatedGrams,
        finalGrams: calibratedGrams,
      });

      return {
        id: createItemId("ai-ing", idx),
        name: item.name,
        amountLabel: `${calibratedGrams}g`,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
        confidence: Math.round(item.confidence),
        estimatedGrams: calibratedGrams,
        aiEstimatedGrams,
        minGrams: calibratedMinGrams,
        maxGrams: calibratedMaxGrams,
        cookingMethod: item.cookingMethod,
        foodGroup: item.foodGroup,
        groundingSource,
        biasFactorApplied,
      };
    }),
  );

  const resolvedHidden = resolveHiddenCalories({
    aiSuggested: visionResult.suggestedHiddenCalories,
    items: visionResult.items,
    contextTags: input.contextTags,
    autoHiddenCalorie: profile.autoHiddenCalorie,
  });

  const hiddenItems: AnalyzedHiddenItemDto[] = resolvedHidden.map((item, idx) => {
    const grams = item.estimatedGrams ?? 15;
    const { macros } = validateMealItemMacros({
      grams,
      macros: {
        calories: item.kcal,
        protein: item.proteinG,
        carbs: item.carbsG,
        fat: item.fatG,
      },
      foodGroup: "fat_sauce",
    });

    return {
      id: createItemId("ai-hid", idx),
      name: item.name,
      amountLabel: item.amountLabel,
      estimatedGrams: item.estimatedGrams,
      calories: macros.calories,
      protein: macros.protein,
      carbs: macros.carbs,
      fat: macros.fat,
      confidence: Math.round(item.confidence),
      foodGroup: "fat_sauce",
      groundingSource: "ai_atwater_checked",
      isHiddenFat: true,
      selected: Boolean(item.defaultSelected),
    };
  });

  const updatedProfile = await profileRepository.incrementAiCredits(
    input.profileId,
  );

  const avgConfidence =
    groundedItems.length > 0
      ? Math.round(
          groundedItems.reduce((sum, item) => sum + (item.confidence ?? 85), 0) /
            groundedItems.length,
        )
      : 85;

  const totalItems = groundedItems.length;
  const groundingParts: string[] = [];
  if (catalogHits > 0) groundingParts.push(`Catalog ${catalogHits}/${totalItems}`);
  if (userCatalogHits > 0) {
    groundingParts.push(`UserCatalog ${userCatalogHits}/${totalItems}`);
  }
  const groundingSummary =
    groundingParts.length > 0 ? groundingParts.join(", ") : "AI + Atwater";

  const latencyMs = Date.now() - startedAt;
  const estimatedCostUsd = estimateScanCostUsd({
    modelId: visionExecution.modelId,
    inputTokens: visionExecution.usage.inputTokens,
    outputTokens: visionExecution.usage.outputTokens,
    embeddingTokens: embeddings ? embeddingTokensEstimate : 0,
  });

  const now = new Date();
  const imageUrl = uploadedUrl ?? input.imageDataUrl;

  return {
    output: {
      title: visionResult.mealTitle,
      mealSlot: inferMealSlotByHour(now.getHours()),
      confidence: avgConfidence,
      imageUrl,
      contextTags: [...input.contextTags],
      note: input.note?.trim() ?? "",
      visualReasoning: visionResult.visualReasoning,
      items: groundedItems,
      hiddenItems,
      createdAt: now.toISOString(),
      aiCreditsUsed: updatedProfile.aiCreditsUsed,
    },
    scanLog: {
      profileId: input.profileId,
      provider: visionExecution.provider,
      modelId: visionExecution.modelId,
      mealTitle: visionResult.mealTitle,
      inputImageTokens: Math.min(260, visionExecution.usage.inputTokens),
      inputTextTokens: Math.max(0, visionExecution.usage.inputTokens - 260),
      outputTokens: visionExecution.usage.outputTokens,
      embeddingTokens: embeddings ? embeddingTokensEstimate : 0,
      totalTokens:
        visionExecution.usage.totalTokens +
        (embeddings ? embeddingTokensEstimate : 0),
      estimatedCostUsd,
      latencyMs,
      statusCode: 200,
      usedFallbackModel,
      groundingSummary,
      groundingAudit,
      visualReasoning: visionResult.visualReasoning,
      imageUrl: uploadedUrl ?? null,
    },
  };
}
