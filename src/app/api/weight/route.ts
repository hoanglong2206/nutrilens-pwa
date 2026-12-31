import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import { createWeightRequestSchema } from "@/server/application/schemas/api.schemas";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";
import {
  mapWeightToDto,
  weightRepository,
} from "@/server/infrastructure/repositories/weight.repository";

export async function GET(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const logs = await weightRepository.listByProfile(profileId);
    return NextResponse.json({
      weightLogs: logs.map(mapWeightToDto),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const body = createWeightRequestSchema.parse(await request.json());
    const saved = await weightRepository.upsert(
      profileId,
      body.dateIso,
      body.weightKg,
    );
    return NextResponse.json(mapWeightToDto(saved), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
