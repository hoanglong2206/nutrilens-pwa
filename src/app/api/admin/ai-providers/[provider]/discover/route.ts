import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import { discoverProviderModels } from "@/server/infrastructure/ai/provider-discovery.service";
import {
  AI_PROVIDER_IDS,
  type AiProviderId,
} from "@/server/infrastructure/ai/runtime-ai-config";
import { aiProviderConfigRepository } from "@/server/infrastructure/repositories/ai-provider-config.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const bodySchema = z
  .object({
    apiKey: z.string().max(400).optional(),
    baseUrl: z.string().url().max(300).nullable().optional(),
  })
  .optional();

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

    const rawBody = await request.json().catch(() => undefined);
    const parsedBody = bodySchema.parse(rawBody);

    const stored =
      await aiProviderConfigRepository.getDecryptedKeyForDiscovery(provider);
    const effectiveKey = parsedBody?.apiKey?.trim() || stored.apiKey;
    const effectiveBaseUrl = parsedBody?.baseUrl ?? stored.baseUrl;

    const discovery = await discoverProviderModels({
      provider,
      apiKey: effectiveKey,
      baseUrl: effectiveBaseUrl,
    });

    const statusLabel = discovery.ok
      ? `OK • ${discovery.models.length} model • ${discovery.latencyMs}ms`
      : `Lỗi HTTP ${discovery.statusCode} • ${discovery.errorMessage ?? ""}`.trim();

    await aiProviderConfigRepository
      .saveDiscoveryResult({
        provider,
        models: discovery.models,
        statusLabel,
        isEnabled: discovery.ok ? true : undefined,
      })
      .catch(() => {});

    const providers = await aiProviderConfigRepository.listAllSafe();
    return NextResponse.json({
      discovery,
      providers,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
