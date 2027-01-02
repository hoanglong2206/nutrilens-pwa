import { prisma } from "@/server/infrastructure/db/prisma";

export const ADMIN_LOGIN_MAX_ATTEMPTS = 5;
export const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 phút

const MAX_IN_MEMORY_KEYS = 500;
const MAX_IP_LENGTH = 100;

export interface RateLimitEntry {
  count: number;
  resetAt: Date;
}

export interface RateLimitStore {
  get(key: string): Promise<RateLimitEntry | null>;
  increment(key: string, windowMs: number, now: Date): Promise<RateLimitEntry>;
  reset(key: string): Promise<void>;
}

export interface RateLimitOptions {
  maxAttempts?: number;
  windowMs?: number;
  now?: () => Date;
  store?: RateLimitStore;
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: Date;
}

export function formatWaitTimeVi(totalSeconds: number): string {
  const safeSeconds = Math.max(1, Math.ceil(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  if (minutes > 0 && seconds > 0) {
    return `${minutes} phút ${seconds} giây`;
  }
  if (minutes > 0) {
    return `${minutes} phút`;
  }
  return `${seconds} giây`;
}

export class RateLimitExceededError extends Error {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number, message?: string) {
    const safeRetry = Math.max(1, Math.ceil(retryAfterSeconds));
    super(
      message ??
        `Bạn đã thử sai mật khẩu quá nhiều lần. Vui lòng thử lại sau ${formatWaitTimeVi(safeRetry)}.`,
    );
    this.name = "RateLimitExceededError";
    this.retryAfterSeconds = safeRetry;
  }
}

export function getClientIp(headers: Pick<Headers, "get">): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first.slice(0, MAX_IP_LENGTH);
    }
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp.slice(0, MAX_IP_LENGTH);
  }

  return "unknown";
}

export function createInMemoryRateLimitStore(): RateLimitStore {
  const buckets = new Map<string, RateLimitEntry>();

  const pruneExpired = (now: Date) => {
    if (buckets.size < MAX_IN_MEMORY_KEYS) return;
    const nowMs = now.getTime();
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt.getTime() <= nowMs) {
        buckets.delete(key);
      }
    }
  };

  return {
    async get(key: string): Promise<RateLimitEntry | null> {
      const entry = buckets.get(key);
      return entry ? { count: entry.count, resetAt: new Date(entry.resetAt) } : null;
    },

    async increment(
      key: string,
      windowMs: number,
      now: Date,
    ): Promise<RateLimitEntry> {
      pruneExpired(now);
      const existing = buckets.get(key);
      if (!existing || existing.resetAt.getTime() <= now.getTime()) {
        const fresh: RateLimitEntry = {
          count: 1,
          resetAt: new Date(now.getTime() + windowMs),
        };
        buckets.set(key, fresh);
        return { count: fresh.count, resetAt: new Date(fresh.resetAt) };
      }

      const updated: RateLimitEntry = {
        count: existing.count + 1,
        resetAt: existing.resetAt,
      };
      buckets.set(key, updated);
      return { count: updated.count, resetAt: new Date(updated.resetAt) };
    },

    async reset(key: string): Promise<void> {
      buckets.delete(key);
    },
  };
}

export function createPostgresRateLimitStore(): RateLimitStore {
  return {
    async get(key: string): Promise<RateLimitEntry | null> {
      const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
        SELECT "count", "resetAt"
        FROM "RateLimitBucket"
        WHERE "key" = ${key}
        LIMIT 1
      `;
      const row = rows[0];
      if (!row) return null;
      return {
        count: Number(row.count),
        resetAt: new Date(row.resetAt),
      };
    },

    async increment(
      key: string,
      windowMs: number,
      now: Date,
    ): Promise<RateLimitEntry> {
      const nextResetAt = new Date(now.getTime() + windowMs);
      const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
        INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
        VALUES (${key}, 1, ${nextResetAt}, ${now})
        ON CONFLICT ("key") DO UPDATE
        SET
          "count" = CASE
            WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1
            ELSE "RateLimitBucket"."count" + 1
          END,
          "resetAt" = CASE
            WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${nextResetAt}
            ELSE "RateLimitBucket"."resetAt"
          END,
          "updatedAt" = ${now}
        RETURNING "count", "resetAt"
      `;
      const row = rows[0];
      return {
        count: Number(row?.count ?? 1),
        resetAt: row?.resetAt ? new Date(row.resetAt) : nextResetAt,
      };
    },

    async reset(key: string): Promise<void> {
      await prisma.$executeRaw`
        DELETE FROM "RateLimitBucket"
        WHERE "key" = ${key}
      `;
    },
  };
}

const globalForRateLimit = globalThis as unknown as {
  __nutrilensInMemoryRateLimitStore?: RateLimitStore;
  __nutrilensRateLimitFallbackWarned?: boolean;
};

function getSharedInMemoryStore(): RateLimitStore {
  if (!globalForRateLimit.__nutrilensInMemoryRateLimitStore) {
    globalForRateLimit.__nutrilensInMemoryRateLimitStore =
      createInMemoryRateLimitStore();
  }
  return globalForRateLimit.__nutrilensInMemoryRateLimitStore;
}

function warnFallbackOnce(error: unknown): void {
  if (globalForRateLimit.__nutrilensRateLimitFallbackWarned) return;
  globalForRateLimit.__nutrilensRateLimitFallbackWarned = true;
  console.warn(
    "RateLimiter fallback sang bộ nhớ RAM (chưa kết nối DB hoặc chưa push bảng RateLimitBucket):",
    error instanceof Error ? error.message : String(error),
  );
}

export function createHybridRateLimitStore(
  primary: RateLimitStore,
  fallback: RateLimitStore,
): RateLimitStore {
  return {
    async get(key: string): Promise<RateLimitEntry | null> {
      try {
        return await primary.get(key);
      } catch (error) {
        warnFallbackOnce(error);
        return fallback.get(key);
      }
    },

    async increment(
      key: string,
      windowMs: number,
      now: Date,
    ): Promise<RateLimitEntry> {
      try {
        return await primary.increment(key, windowMs, now);
      } catch (error) {
        warnFallbackOnce(error);
        return fallback.increment(key, windowMs, now);
      }
    },

    async reset(key: string): Promise<void> {
      try {
        await primary.reset(key);
      } catch (error) {
        warnFallbackOnce(error);
      }
      await fallback.reset(key);
    },
  };
}

function getDefaultStore(): RateLimitStore {
  const memoryStore = getSharedInMemoryStore();
  if (process.env.NODE_ENV === "test") {
    return memoryStore;
  }
  return createHybridRateLimitStore(createPostgresRateLimitStore(), memoryStore);
}

function buildResult(
  entry: RateLimitEntry | null,
  maxAttempts: number,
  windowMs: number,
  now: Date,
): RateLimitResult {
  if (!entry || entry.resetAt.getTime() <= now.getTime()) {
    return {
      allowed: true,
      count: 0,
      remaining: maxAttempts,
      retryAfterSeconds: 0,
      resetAt: new Date(now.getTime() + windowMs),
    };
  }

  const remaining = Math.max(0, maxAttempts - entry.count);
  const allowed = entry.count < maxAttempts;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((entry.resetAt.getTime() - now.getTime()) / 1000));

  return {
    allowed,
    count: entry.count,
    remaining,
    retryAfterSeconds,
    resetAt: entry.resetAt,
  };
}

export async function checkRateLimit(
  key: string,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const maxAttempts = options.maxAttempts ?? ADMIN_LOGIN_MAX_ATTEMPTS;
  const windowMs = options.windowMs ?? ADMIN_LOGIN_WINDOW_MS;
  const now = (options.now ?? (() => new Date()))();
  const store = options.store ?? getDefaultStore();

  const entry = await store.get(key);
  return buildResult(entry, maxAttempts, windowMs, now);
}

export async function recordRateLimitFailure(
  key: string,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const maxAttempts = options.maxAttempts ?? ADMIN_LOGIN_MAX_ATTEMPTS;
  const windowMs = options.windowMs ?? ADMIN_LOGIN_WINDOW_MS;
  const now = (options.now ?? (() => new Date()))();
  const store = options.store ?? getDefaultStore();

  const entry = await store.increment(key, windowMs, now);
  return buildResult(entry, maxAttempts, windowMs, now);
}

export async function resetRateLimit(
  key: string,
  options: Pick<RateLimitOptions, "store"> = {},
): Promise<void> {
  const store = options.store ?? getDefaultStore();
  await store.reset(key);
}

export function buildAdminLoginRateLimitKey(headers: Pick<Headers, "get">): string {
  return `admin-login:${getClientIp(headers)}`;
}
