import { NextRequest, NextResponse } from "next/server";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import { updateProfileRequestSchema } from "@/server/application/schemas/api.schemas";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";
import {
  mapProfileToDto,
  profileRepository,
} from "@/server/infrastructure/repositories/profile.repository";

export async function GET(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const profile = await profileRepository.findById(profileId);
    if (!profile) {
      throw new AppDomainError("Không tìm thấy hồ sơ.", 404, "NOT_FOUND");
    }
    return NextResponse.json(mapProfileToDto(profile));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const patch = updateProfileRequestSchema.parse(await request.json());
    const updated = await profileRepository.update(profileId, patch);
    return NextResponse.json(mapProfileToDto(updated));
  } catch (error) {
    return handleApiError(error);
  }
}
