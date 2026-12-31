import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import { createPresetRequestSchema } from "@/server/application/schemas/api.schemas";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";
import {
  mapPresetToDto,
  presetRepository,
} from "@/server/infrastructure/repositories/preset.repository";

const deletePresetSchema = z.object({ id: z.string().min(1) });

export async function GET(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const presets = await presetRepository.listMergedByProfile(profileId);
    return NextResponse.json({ presets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const body = createPresetRequestSchema.parse(await request.json());
    const created = await presetRepository.create(profileId, body);
    return NextResponse.json(mapPresetToDto(created), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const idFromQuery = request.nextUrl.searchParams.get("id");
    let presetId = idFromQuery;

    if (!presetId) {
      const body = deletePresetSchema.parse(await request.json());
      presetId = body.id;
    }

    const removed = await presetRepository.remove(profileId, presetId);
    if (!removed) {
      throw new AppDomainError("Không tìm thấy món quen.", 404, "NOT_FOUND");
    }

    return NextResponse.json({ deleted: true, id: presetId });
  } catch (error) {
    return handleApiError(error);
  }
}
