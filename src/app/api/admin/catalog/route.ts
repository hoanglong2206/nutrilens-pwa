import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FOOD_GROUPS } from "@/domain/nutrition";
import { handleApiError } from "@/server/application/http/api-response";
import { adminCatalogRepository } from "@/server/infrastructure/repositories/admin-catalog.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const createCatalogItemSchema = z.object({
  nameVi: z.string().min(1).max(160),
  foodGroup: z.enum(FOOD_GROUPS),
  unitLabel: z.string().min(1).max(40).optional(),
  defaultGrams: z.number().positive().max(2000).optional(),
  kcalPer100g: z.number().min(0).max(950),
  proteinPer100g: z.number().min(0).max(100),
  carbsPer100g: z.number().min(0).max(100),
  fatPer100g: z.number().min(0).max(100),
  isHiddenFat: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const sp = request.nextUrl.searchParams;
    const tab = sp.get("tab") === "standard" ? "standard" : "pending";
    const q = sp.get("q") || undefined;
    const page = Number.parseInt(sp.get("page") || "1", 10) || 1;
    const limit = Number.parseInt(sp.get("limit") || "20", 10) || 20;

    if (tab === "standard") {
      const data = await adminCatalogRepository.listStandard({ q, page, limit });
      return NextResponse.json({ tab, ...data });
    }
    const data = await adminCatalogRepository.listPending({ q, page, limit });
    return NextResponse.json({ tab, ...data });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const payload = createCatalogItemSchema.parse(await request.json());
    const result = await adminCatalogRepository.createStandardItem(payload);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
