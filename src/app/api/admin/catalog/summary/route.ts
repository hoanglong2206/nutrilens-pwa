import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { adminCatalogRepository } from "@/server/infrastructure/repositories/admin-catalog.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const summary = await adminCatalogRepository.getSummary();
    return NextResponse.json(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
