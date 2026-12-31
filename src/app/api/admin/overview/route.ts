import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { getSystemConfigFromDb } from "@/server/infrastructure/ai/runtime-ai-config";
import { aiScanLogRepository } from "@/server/infrastructure/repositories/ai-scan-log.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const rawRange = request.nextUrl.searchParams.get("range");
    const range: "24h" | "7d" | "30d" =
      rawRange === "7d" || rawRange === "30d" ? rawRange : "24h";

    const [stats, systemConfig] = await Promise.all([
      aiScanLogRepository.getOverviewStats(range),
      getSystemConfigFromDb(),
    ]);

    return NextResponse.json({
      ...stats,
      systemConfig,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
