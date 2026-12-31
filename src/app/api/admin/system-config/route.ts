import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/server/application/http/api-response";
import {
  AI_PROVIDER_IDS,
  updateSystemConfig,
} from "@/server/infrastructure/ai/runtime-ai-config";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const providerEnum = z.enum(AI_PROVIDER_IDS);

const patchSystemConfigSchema = z.object({
  primaryVisionProvider: providerEnum.optional(),
  primaryVisionModel: z.string().min(1).max(160).optional(),
  fallbackVisionProvider: providerEnum.nullable().optional(),
  fallbackVisionModel: z.string().max(160).nullable().optional(),
  embeddingProvider: providerEnum.optional(),
  embeddingModel: z.string().min(1).max(160).optional(),
  enableHybridGrounding: z.boolean().optional(),
  enableUserCatalogLearning: z.boolean().optional(),
  enablePersonalCalibration: z.boolean().optional(),
  singleUserModeOverride: z.boolean().nullable().optional(),
  maintenanceMode: z.boolean().optional(),
  vectorSimilarityThreshold: z.number().min(0.5).max(0.99).optional(),
  preferSameFoodGroup: z.boolean().optional(),
  minBiasSamples: z.number().int().min(1).max(20).optional(),
  biasMin: z.number().min(0.5).max(1).optional(),
  biasMax: z.number().min(1).max(2).optional(),
  defaultMonthlyAiQuota: z.number().int().min(1).max(10000).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin(request);
    const patch = patchSystemConfigSchema.parse(await request.json());
    const updated = await updateSystemConfig(patch);
    return NextResponse.json({ systemConfig: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
