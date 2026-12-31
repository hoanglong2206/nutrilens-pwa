import { after, NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { analyzeMealRequestSchema } from "@/server/application/schemas/api.schemas";
import { analyzeMealImageUseCase } from "@/server/application/use-cases/analyze-meal-image.use-case";
import { getRuntimeAiConfig } from "@/server/infrastructure/ai/runtime-ai-config";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";
import { aiScanLogRepository } from "@/server/infrastructure/repositories/ai-scan-log.repository";

export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  let profileId: string | null = null;

  try {
    profileId = await resolveAuthenticatedProfileId(request);
    const body = analyzeMealRequestSchema.parse(await request.json());

    const { output, scanLog } = await analyzeMealImageUseCase({
      profileId,
      imageDataUrl: body.imageDataUrl,
      contextTags: body.contextTags,
      note: body.note,
      mode: body.mode,
    });

    // Next.js 16 `after()`: ghi log token, chi phí & groundingAudit an toàn sau response
    after(async () => {
      await aiScanLogRepository.record(scanLog);
    });

    return NextResponse.json(output, { status: 200 });
  } catch (error) {
    const response = handleApiError(error);
    const statusCode = response.status;
    const errMsg = error instanceof Error ? error.message : String(error);
    const latencyMs = Date.now() - startedAt;

    after(async () => {
      const cfg = await getRuntimeAiConfig().catch(() => null);
      await aiScanLogRepository.record({
        profileId,
        provider: cfg?.systemConfig.primaryVisionProvider ?? "gemini",
        modelId:
          cfg?.systemConfig.primaryVisionModel ?? "gemini-2.5-flash",
        latencyMs,
        statusCode,
        errorMessage: errMsg.slice(0, 400),
      });
    });

    return response;
  }
}
