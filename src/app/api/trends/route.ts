import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import {
  getTrendsUseCase,
  type TrendsRange,
} from "@/server/application/use-cases/get-trends.use-case";
import { resolveAuthenticatedProfileId } from "@/server/infrastructure/auth/session";

const VALID_RANGES: readonly TrendsRange[] = ["7d", "30d", "90d"];

export async function GET(request: NextRequest) {
  try {
    const profileId = await resolveAuthenticatedProfileId(request);
    const rawRange = request.nextUrl.searchParams.get("range") ?? "7d";
    const range: TrendsRange = VALID_RANGES.includes(rawRange as TrendsRange)
      ? (rawRange as TrendsRange)
      : "7d";

    const result = await getTrendsUseCase(profileId, range);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
