import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FOOD_GROUPS } from "@/domain/nutrition";
import { handleApiError } from "@/server/application/http/api-response";
import { adminCatalogRepository } from "@/server/infrastructure/repositories/admin-catalog.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const updateCatalogItemSchema = z.object({
  nameVi: z.string().min(1).max(160).optional(),
  foodGroup: z.enum(FOOD_GROUPS).optional(),
  unitLabel: z.string().min(1).max(40).optional(),
  defaultGrams: z.number().positive().max(2000).optional(),
  kcalPer100g: z.number().min(0).max(950).optional(),
  proteinPer100g: z.number().min(0).max(100).optional(),
  carbsPer100g: z.number().min(0).max(100).optional(),
  fatPer100g: z.number().min(0).max(100).optional(),
  isHiddenFat: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const { id } = await context.params;
    const patch = updateCatalogItemSchema.parse(await request.json());
    const result = await adminCatalogRepository.updateStandardItem(id, patch);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const { id } = await context.params;
    await adminCatalogRepository.deleteStandardItem(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
