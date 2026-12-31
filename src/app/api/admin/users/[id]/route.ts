import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/server/application/http/api-response";
import { adminUsersRepository } from "@/server/infrastructure/repositories/admin-users.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const patchUserSchema = z.object({
  planTier: z.enum(["personal", "pro"]).optional(),
  aiCreditsLimit: z.number().int().min(0).max(999999).optional(),
  allowPersonalCalibration: z.boolean().optional(),
  accountStatus: z.enum(["active", "locked"]).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin(request);
    const { id } = await context.params;
    const patch = patchUserSchema.parse(await request.json());
    const user = await adminUsersRepository.updateUser(id, patch);
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
