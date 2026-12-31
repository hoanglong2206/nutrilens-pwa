import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/server/application/http/api-response";
import {
  adminUsersRepository,
  type AdminUserFilter,
} from "@/server/infrastructure/repositories/admin-users.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const VALID_FILTERS: ReadonlyArray<AdminUserFilter> = [
  "all",
  "pro",
  "near_limit",
  "locked",
];

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q") || undefined;
    const rawFilter = sp.get("filter") || "all";
    const filter: AdminUserFilter = VALID_FILTERS.includes(
      rawFilter as AdminUserFilter,
    )
      ? (rawFilter as AdminUserFilter)
      : "all";
    const page = Number.parseInt(sp.get("page") || "1", 10) || 1;
    const limit = Number.parseInt(sp.get("limit") || "20", 10) || 20;

    const result = await adminUsersRepository.listUsers({
      q,
      filter,
      page,
      limit,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
