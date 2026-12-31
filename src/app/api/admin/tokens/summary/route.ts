import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import {
  adminTokensRepository,
  type TokenRangeKey,
} from "@/server/infrastructure/repositories/admin-tokens.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const rawRange = request.nextUrl.searchParams.get("range");
    const range: TokenRangeKey = rawRange === "30d" ? "30d" : "7d";
    const model = request.nextUrl.searchParams.get("model") || "all";

    const summary = await adminTokensRepository.getSummary(range, model);
    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
