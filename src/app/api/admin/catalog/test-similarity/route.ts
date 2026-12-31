import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FOOD_GROUPS } from "@/domain/nutrition";
import { handleApiError } from "@/server/application/http/api-response";
import { adminCatalogRepository } from "@/server/infrastructure/repositories/admin-catalog.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const testSimilaritySchema = z.object({
  query: z.string().min(1).max(120),
  foodGroup: z.enum(FOOD_GROUPS).optional(),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const payload = testSimilaritySchema.parse(await request.json());
    const result = await adminCatalogRepository.testSimilarity(payload);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
