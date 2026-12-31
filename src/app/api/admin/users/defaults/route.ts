import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/server/application/http/api-response";
import { adminUsersRepository } from "@/server/infrastructure/repositories/admin-users.repository";
import { requireAdmin } from "@/server/infrastructure/security/admin-auth";

const defaultQuotaSchema = z.object({
  defaultMonthlyAiQuota: z.number().int().min(1).max(999999),
});

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = defaultQuotaSchema.parse(await request.json());
    const defaultMonthlyAiQuota = await adminUsersRepository.updateDefaultQuota(
      body.defaultMonthlyAiQuota,
    );
    return NextResponse.json({ defaultMonthlyAiQuota });
  } catch (error) {
    return handleApiError(error);
  }
}
