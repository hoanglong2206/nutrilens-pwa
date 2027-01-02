import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { GeminiTimeoutError } from "@/server/infrastructure/ai/gemini-vision.adapter";
import {
  AccountLockedError,
  AuthUnauthorizedError,
  MaintenanceModeError,
} from "@/server/infrastructure/auth/session";
import {
  AdminConfigError,
  AdminUnauthorizedError,
} from "@/server/infrastructure/security/admin-auth";
import { RateLimitExceededError } from "@/server/infrastructure/security/rate-limiter";

export class AppDomainError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "AppDomainError";
    this.status = status;
    this.code = code;
  }
}

export function handleApiError(error: unknown): NextResponse {
  unstable_rethrow(error);

  if (error instanceof GeminiTimeoutError) {
    return NextResponse.json(
      { message: error.message, code: "TIMEOUT" },
      { status: 504 },
    );
  }

  if (
    error instanceof AuthUnauthorizedError ||
    error instanceof AdminUnauthorizedError
  ) {
    return NextResponse.json(
      { message: error.message, code: "UNAUTHORIZED" },
      { status: 401 },
    );
  }

  if (error instanceof AccountLockedError) {
    return NextResponse.json(
      { message: error.message, code: "ACCOUNT_LOCKED" },
      { status: 403 },
    );
  }

  if (error instanceof MaintenanceModeError) {
    return NextResponse.json(
      { message: error.message, code: "MAINTENANCE_MODE" },
      { status: 503 },
    );
  }

  if (error instanceof AdminConfigError) {
    return NextResponse.json(
      { message: error.message, code: "ADMIN_CONFIG_ERROR" },
      { status: 503 },
    );
  }

  if (error instanceof RateLimitExceededError) {
    return NextResponse.json(
      {
        message: error.message,
        code: "RATE_LIMITED",
        retryAfterSeconds: error.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(error.retryAfterSeconds),
        },
      },
    );
  }

  if (error instanceof AppDomainError) {
    return NextResponse.json(
      { message: error.message, code: error.code },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        message: "Dữ liệu gửi lên chưa hợp lệ.",
        code: "VALIDATION_ERROR",
        details: error.issues,
      },
      { status: 400 },
    );
  }

  console.error("API route error:", error);
  return NextResponse.json(
    {
      message: "Hệ thống đang bận hoặc chưa kết nối được cơ sở dữ liệu.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 },
  );
}
