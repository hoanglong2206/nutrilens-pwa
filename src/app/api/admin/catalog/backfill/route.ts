import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/server/application/http/api-response";
import { adminCatalogRepository } from "@/server/infrastructure/repositories/admin-catalog.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const backfillBodySchema = z.object({
  chunkSize: z.number().int().min(1).max(40).optional(),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    let chunkSize = 20;
    try {
      const raw = await request.json();
      const parsed = backfillBodySchema.parse(raw);
      if (parsed.chunkSize) chunkSize = parsed.chunkSize;
    } catch {
      // Cho phép body rỗng
    }
    const result = await adminCatalogRepository.backfillChunk(chunkSize);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
