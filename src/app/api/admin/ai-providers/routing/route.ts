import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/server/application/http/api-response";
import {
  AI_PROVIDER_IDS,
  updateSystemConfig,
} from "@/server/infrastructure/ai/runtime-ai-config";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const providerEnum = z.enum(AI_PROVIDER_IDS);

const routingSchema = z.object({
  primaryVisionProvider: providerEnum.optional(),
  primaryVisionModel: z.string().min(1).max(160).optional(),
  fallbackVisionProvider: providerEnum.nullable().optional(),
  fallbackVisionModel: z.string().max(160).nullable().optional(),
  embeddingProvider: providerEnum.optional(),
  embeddingModel: z.string().min(1).max(160).optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = routingSchema.parse(await request.json());
    const systemConfig = await updateSystemConfig(body);
    return NextResponse.json({ systemConfig });
  } catch (error) {
    return handleApiError(error);
  }
}
