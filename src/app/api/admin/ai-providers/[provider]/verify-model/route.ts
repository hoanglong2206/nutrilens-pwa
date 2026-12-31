import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import { verifySingleModel } from "@/server/infrastructure/ai/provider-discovery.service";
import {
  AI_PROVIDER_IDS,
  type AiProviderId,
} from "@/server/infrastructure/ai/runtime-ai-config";
import { aiProviderConfigRepository } from "@/server/infrastructure/repositories/ai-provider-config.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const bodySchema = z.object({
  modelId: z.string().min(1).max(200),
});

interface RouteContext {
  params: Promise<{ provider: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin(request);
    const { provider: rawProvider } = await context.params;
    if (!(AI_PROVIDER_IDS as readonly string[]).includes(rawProvider)) {
      throw new AppDomainError(
        "Nhà cung cấp AI không hợp lệ.",
        400,
        "INVALID_PROVIDER",
      );
    }
    const provider = rawProvider as AiProviderId;
    const { modelId } = bodySchema.parse(await request.json());

    const [stored, allSafe] = await Promise.all([
      aiProviderConfigRepository.getDecryptedKeyForDiscovery(provider),
      aiProviderConfigRepository.listAllSafe(),
    ]);

    const providerEntry = allSafe.find((p) => p.provider === provider);
    const modelEntry = providerEntry?.discoveredModels.find(
      (m) => m.id === modelId,
    );

    const probe = await verifySingleModel({
      provider,
      modelId,
      capabilities: modelEntry?.capabilities ?? ["vision", "structured_json"],
      apiKey: stored.apiKey,
      baseUrl: stored.baseUrl,
    });

    await aiProviderConfigRepository.updateModelVerifyStatus({
      provider,
      modelId,
      verifyStatus: probe.verifyStatus,
      verifyLatencyMs: probe.latencyMs,
      verifyError: probe.errorMessage,
      verifiedAt: probe.verifiedAt,
    });

    const providers = await aiProviderConfigRepository.listAllSafe();
    return NextResponse.json({ probe, providers });
  } catch (error) {
    return handleApiError(error);
  }
}
