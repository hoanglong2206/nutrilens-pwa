import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { adminCatalogRepository } from "@/server/infrastructure/repositories/admin-catalog.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const { id } = await context.params;
    await adminCatalogRepository.deleteUserItem(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
