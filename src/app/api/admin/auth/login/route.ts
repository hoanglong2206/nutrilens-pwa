import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AppDomainError,
  handleApiError,
} from "@/server/application/http/api-response";
import {
  attachAdminSessionCookie,
  createAdminSessionToken,
  verifyAdminPassword,
} from "@/server/infrastructure/security/admin-auth";

const loginSchema = z.object({
  password: z.string().min(1, "Vui lòng nhập mật khẩu quản trị."),
});

export async function POST(request: NextRequest) {
  try {
    const body = loginSchema.parse(await request.json());
    const ok = verifyAdminPassword(body.password);
    if (!ok) {
      throw new AppDomainError(
        "Mật khẩu quản trị không đúng.",
        401,
        "INVALID_ADMIN_PASSWORD",
      );
    }

    const token = createAdminSessionToken();
    const response = NextResponse.json({ ok: true }, { status: 200 });
    attachAdminSessionCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
