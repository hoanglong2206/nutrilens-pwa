import { after, NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { createMealRequestSchema } from "@/server/application/schemas/api.schemas";
import { logMealUseCase } from "@/server/application/use-cases/log-meal.use-case";
import { syncUserFoodCatalogUseCase } from "@/server/application/use-cases/sync-user-food-catalog.use-case";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";
import {
  mapMealsWithMetadataToDtos,
  mealRepository,
} from "@/server/infrastructure/repositories/meal.repository";

function parseDateBoundary(
  dateKey: string | null,
  endOfDay: boolean,
): Date | undefined {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return undefined;
  const [y, m, d] = dateKey.split("-").map((v) => Number.parseInt(v, 10));
  return endOfDay
    ? new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999)
    : new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export async function GET(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const searchParams = request.nextUrl.searchParams;
    const singleDate = searchParams.get("date");
    const startParam = searchParams.get("startDate");
    const endParam = searchParams.get("endDate");

    const startDate = parseDateBoundary(singleDate ?? startParam, false);
    const endDate = parseDateBoundary(singleDate ?? endParam, true);

    const meals = await mealRepository.listByProfile(profileId, {
      startDate,
      endDate,
    });

    return NextResponse.json({
      meals: await mapMealsWithMetadataToDtos(meals),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const body = createMealRequestSchema.parse(await request.json());
    const created = await logMealUseCase(profileId, body);

    // Next.js 16 `after()`: đảm bảo tác vụ sinh embedding & upsert UserFoodCatalog
    // hoàn tất an toàn sau khi trả response (không dùng fire-and-forget promise trần).
    after(async () => {
      try {
        await syncUserFoodCatalogUseCase(profileId, body.items);
      } catch (error) {
        console.warn(
          "[POST /api/meals] after() syncUserFoodCatalog failed:",
          error instanceof Error ? error.message : String(error),
        );
      }
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
