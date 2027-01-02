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
import {
  ADMIN_LOGIN_MAX_ATTEMPTS,
  ADMIN_LOGIN_WINDOW_MS,
  buildAdminLoginRateLimitKey,
  checkRateLimit,
  RateLimitExceededError,
  recordRateLimitFailure,
  resetRateLimit,
} from "@/server/infrastructure/security/rate-limiter";

const loginSchema = z.object({
  password: z.string().min(1, "Vui lòng nhập mật khẩu quản trị."),
});

export async function POST(request: NextRequest) {
  try {
    const rateLimitKey = buildAdminLoginRateLimitKey(request.headers);
    const rateLimitStatus = await checkRateLimit(rateLimitKey, {
      maxAttempts: ADMIN_LOGIN_MAX_ATTEMPTS,
      windowMs: ADMIN_LOGIN_WINDOW_MS,
    });
    if (!rateLimitStatus.allowed) {
      throw new RateLimitExceededError(rateLimitStatus.retryAfterSeconds);
    }

    const body = loginSchema.parse(await request.json());
    const ok = verifyAdminPassword(body.password);
    if (!ok) {
      await recordRateLimitFailure(rateLimitKey, {
        maxAttempts: ADMIN_LOGIN_MAX_ATTEMPTS,
        windowMs: ADMIN_LOGIN_WINDOW_MS,
      });
      throw new AppDomainError(
        "Mật khẩu quản trị không đúng.",
        401,
        "INVALID_ADMIN_PASSWORD",
      );
    }

    await resetRateLimit(rateLimitKey);

    const token = createAdminSessionToken();
    const response = NextResponse.json({ ok: true }, { status: 200 });
    attachAdminSessionCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
