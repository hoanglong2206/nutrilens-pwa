import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import {
  adminTokensRepository,
  type TokenRangeKey,
  type TokenStatusFilter,
} from "@/server/infrastructure/repositories/admin-tokens.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const sp = request.nextUrl.searchParams;
    const range: TokenRangeKey = sp.get("range") === "30d" ? "30d" : "7d";
    const model = sp.get("model") || "all";
    const rawStatus = sp.get("status");
    const status: TokenStatusFilter =
      rawStatus === "ok" || rawStatus === "error" ? rawStatus : "all";
    const page = Math.max(1, Number.parseInt(sp.get("page") || "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(sp.get("limit") || "20", 10) || 20),
    );

    const data = await adminTokensRepository.listLogs({
      range,
      model,
      status,
      page,
      limit,
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}
