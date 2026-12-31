import crypto from "node:crypto";
import { cookies } from "next/headers";
import { connection, type NextRequest, type NextResponse } from "next/server";

export const ADMIN_SESSION_COOKIE = "nutrilens_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 giờ

export class AdminUnauthorizedError extends Error {
  constructor(message = "Bạn cần đăng nhập quản trị để truy cập tài nguyên này.") {
    super(message);
    this.name = "AdminUnauthorizedError";
  }
}

export class AdminConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminConfigError";
  }
}

interface AdminSessionPayload {
  role: "admin";
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) {
    throw new AdminConfigError(
      "Thiếu biến môi trường ADMIN_SESSION_SECRET trên máy chủ.",
    );
  }
  return secret;
}

function signHmac(data: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(data, "utf8")
    .digest("base64url");
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Xác thực mật khẩu quản trị theo hằng thời gian (`timingSafeEqual`).
 * Độc lập hoàn toàn với `SINGLE_USER_MODE`.
 */
export function verifyAdminPassword(candidate: string): boolean {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured || !configured.trim()) {
    throw new AdminConfigError(
      "Thiếu biến môi trường ADMIN_PASSWORD trên máy chủ.",
    );
  }
  return safeEqualStrings(candidate, configured);
}

export function createAdminSessionToken(): string {
  const secret = getSessionSecret();
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    role: "admin",
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signHmac(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret) return false;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;

  const encodedPayload = token.slice(0, dotIdx);
  const signature = token.slice(dotIdx + 1);
  if (!signature) return false;

  const expectedSig = signHmac(encodedPayload, secret);
  if (!safeEqualStrings(signature, expectedSig)) return false;

  try {
    const raw = Buffer.from(encodedPayload, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Partial<AdminSessionPayload>;
    if (parsed.role !== "admin") return false;
    if (typeof parsed.exp !== "number") return false;
    const nowSec = Math.floor(Date.now() / 1000);
    return parsed.exp > nowSec;
  } catch {
    return false;
  }
}

export function attachAdminSessionCookie(
  response: NextResponse,
  token: string,
): void {
  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

/**
 * Kiểm tra phiên Admin cho Route Handlers (`request`) hoặc Server Components/Layouts (không truyền `request`).
 */
export async function isAdminAuthenticated(
  request?: NextRequest,
): Promise<boolean> {
  if (request) {
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    return verifyAdminSessionToken(token);
  }
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Guard bắt buộc cho mọi route `/api/admin/*`.
 * Ném `AdminUnauthorizedError` (HTTP 401) khi không hợp lệ.
 */
export async function requireAdmin(request?: NextRequest): Promise<void> {
  const authed = await isAdminAuthenticated(request);
  if (!authed) {
    throw new AdminUnauthorizedError();
  }
}
