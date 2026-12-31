import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/server/application/http/api-response";
import {
  AI_PROVIDER_IDS,
  getSystemConfigFromDb,
} from "@/server/infrastructure/ai/runtime-ai-config";
import { aiProviderConfigRepository } from "@/server/infrastructure/repositories/ai-provider-config.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const upsertProviderSchema = z.object({
  provider: z.enum(AI_PROVIDER_IDS),
  apiKey: z.string().max(400).optional(),
  clearApiKey: z.boolean().optional(),
  baseUrl: z.string().url().max(300).nullable().optional(),
  isEnabled: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const [providers, systemConfig] = await Promise.all([
      aiProviderConfigRepository.listAllSafe(),
      getSystemConfigFromDb(),
    ]);
    return NextResponse.json({ providers, systemConfig });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = upsertProviderSchema.parse(await request.json());
    await aiProviderConfigRepository.upsertConfig({
      provider: body.provider,
      rawApiKey: body.apiKey,
      clearApiKey: body.clearApiKey,
      baseUrl: body.baseUrl,
      isEnabled: body.isEnabled,
    });

    const providers = await aiProviderConfigRepository.listAllSafe();
    return NextResponse.json({ providers });
  } catch (error) {
    return handleApiError(error);
  }
}
