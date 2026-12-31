import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { cloneMealUseCase } from "@/server/application/use-cases/clone-meal.use-case";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const profileId = await resolveAuthenticatedProfileId(request);
    const cloned = await cloneMealUseCase(profileId, id);
    return NextResponse.json(cloned, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
