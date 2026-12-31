import { NextRequest, NextResponse } from "next/server";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import { adminTokensRepository } from "@/server/infrastructure/repositories/admin-tokens.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin(request);
    const { id } = await context.params;
    const detail = await adminTokensRepository.getLogDetail(id);
    if (!detail) {
      throw new AppDomainError("Không tìm thấy log quét AI.", 404, "NOT_FOUND");
    }
    return NextResponse.json(detail);
  } catch (error) {
    return handleApiError(error);
  }
}
