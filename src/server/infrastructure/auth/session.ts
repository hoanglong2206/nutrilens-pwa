import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { getSystemConfigFromDb } from "../ai/runtime-ai-config";
import { prisma } from "../db/prisma";

export const DEFAULT_SINGLE_USER_PROFILE_ID = "default-single-user";

export class AuthUnauthorizedError extends Error {
  constructor(message = "Bạn cần đăng nhập để thực hiện thao tác này.") {
    super(message);
    this.name = "AuthUnauthorizedError";
  }
}

export class AccountLockedError extends Error {
  constructor(
    message = "Tài khoản của bạn đang tạm khóa. Vui lòng liên hệ quản trị viên.",
  ) {
    super(message);
    this.name = "AccountLockedError";
  }
}

export class MaintenanceModeError extends Error {
  constructor(
    message = "Hệ thống đang bảo trì ngắn hạn để nâng cấp. Vui lòng quay lại sau ít phút.",
  ) {
    super(message);
    this.name = "MaintenanceModeError";
  }
}

export function isSingleUserMode(): boolean {
  const flag = process.env.SINGLE_USER_MODE?.trim().toLowerCase();
  // Fail-closed trên production: bắt buộc khai báo tường minh SINGLE_USER_MODE="true"
  if (process.env.NODE_ENV === "production") {
    return flag === "true" || flag === "1";
  }
  if (!flag) return true;
  return flag === "true" || flag === "1";
}

async function enforceUserGuardsAndTouchActivity(
  profileId: string,
  request?: NextRequest,
): Promise<void> {
  const pathname = request?.nextUrl?.pathname ?? "";
  // Không bao giờ chặn các route quản trị
  if (pathname.startsWith("/api/admin")) return;

  const sysConfig = await getSystemConfigFromDb().catch(() => null);
  if (sysConfig?.maintenanceMode) {
    throw new MaintenanceModeError();
  }

  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ accountStatus: string }>>(
      `SELECT "accountStatus" FROM "Profile" WHERE id = $1 LIMIT 1;`,
      profileId,
    );
    if (rows[0]?.accountStatus === "locked") {
      throw new AccountLockedError();
    }

    // Cập nhật lastActiveAt nhẹ nhàng (không fail nếu cột chưa đẩy)
    void prisma
      .$executeRawUnsafe(
        `UPDATE "Profile" SET "lastActiveAt" = NOW() WHERE id = $1;`,
        profileId,
      )
      .catch(() => {});
  } catch (error) {
    if (error instanceof AccountLockedError) {
      throw error;
    }
    // Bỏ qua nếu DB chưa chạy migration các cột mới
  }
}

/**
 * Xác định profile hiện tại cho mọi API Route Handler người dùng.
 * - Thực thi chặn 403 nếu `accountStatus === "locked"`.
 * - Thực thi chặn 503 nếu `SystemConfig.maintenanceMode === true` (trừ `/api/admin/*`).
 * - Cập nhật `lastActiveAt` khi user tương tác app.
 */
export async function resolveAuthenticatedProfileId(
  request?: NextRequest,
): Promise<string> {
  if (isSingleUserMode()) {
    const profile = await prisma.profile.upsert({
      where: { id: DEFAULT_SINGLE_USER_PROFILE_ID },
      update: {},
      create: {
        id: DEFAULT_SINGLE_USER_PROFILE_ID,
        displayName: "Hoàng Long",
      },
      select: { id: true },
    });
    await enforceUserGuardsAndTouchActivity(profile.id, request);
    return profile.id;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new AuthUnauthorizedError(
      "Thiếu cấu hình Supabase Auth khi tắt SINGLE_USER_MODE.",
    );
  }

  const authHeader = request?.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!token) {
    throw new AuthUnauthorizedError();
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    throw new AuthUnauthorizedError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
  }

  const profile = await prisma.profile.upsert({
    where: { authUserId: data.user.id },
    update: {},
    create: {
      authUserId: data.user.id,
      displayName:
        (typeof data.user.user_metadata?.full_name === "string" &&
          data.user.user_metadata.full_name.trim()) ||
        data.user.email?.split("@")[0] ||
        "Người dùng",
    },
    select: { id: true },
  });

  await enforceUserGuardsAndTouchActivity(profile.id, request);
  return profile.id;
}
