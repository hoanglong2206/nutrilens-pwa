import { after, NextRequest, NextResponse } from "next/server";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import { updateMealRequestSchema } from "@/server/application/schemas/api.schemas";
import { syncUserFoodCatalogUseCase } from "@/server/application/use-cases/sync-user-food-catalog.use-case";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";
import {
  mapMealsWithMetadataToDtos,
  mealRepository,
} from "@/server/infrastructure/repositories/meal.repository";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const profileId = await resolveAuthenticatedProfileId(request);
    const meal = await mealRepository.findByIdForProfile(profileId, id);
    if (!meal) {
      throw new AppDomainError("Không tìm thấy bữa ăn.", 404, "MEAL_NOT_FOUND");
    }
    const [dto] = await mapMealsWithMetadataToDtos([meal]);
    return NextResponse.json(dto);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const profileId = await resolveAuthenticatedProfileId(request);
    const patch = updateMealRequestSchema.parse(await request.json());
    const updated = await mealRepository.update(profileId, id, patch);
    if (!updated) {
      throw new AppDomainError("Không tìm thấy bữa ăn.", 404, "MEAL_NOT_FOUND");
    }

    if (patch.items && patch.items.length > 0) {
      const updatedItems = patch.items;
      after(async () => {
        try {
          await syncUserFoodCatalogUseCase(profileId, updatedItems);
        } catch (error) {
          console.warn(
            "[PATCH /api/meals/[id]] after() syncUserFoodCatalog failed:",
            error instanceof Error ? error.message : String(error),
          );
        }
      });
    }

    const [dto] = await mapMealsWithMetadataToDtos([updated]);
    return NextResponse.json(dto);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const profileId = await resolveAuthenticatedProfileId(request);
    const removed = await mealRepository.remove(profileId, id);
    if (!removed) {
      throw new AppDomainError("Không tìm thấy bữa ăn.", 404, "MEAL_NOT_FOUND");
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
