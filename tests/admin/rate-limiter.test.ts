import { describe, expect, test } from "bun:test";
import {
  ADMIN_LOGIN_MAX_ATTEMPTS,
  ADMIN_LOGIN_WINDOW_MS,
  buildAdminLoginRateLimitKey,
  checkRateLimit,
  createHybridRateLimitStore,
  createInMemoryRateLimitStore,
  formatWaitTimeVi,
  getClientIp,
  RateLimitExceededError,
  recordRateLimitFailure,
  resetRateLimit,
  type RateLimitStore,
} from "@/server/infrastructure/security/rate-limiter";

describe("Admin login rate limiter", () => {
  test("extracts client IP from x-forwarded-for, x-real-ip, and fallback", () => {
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" })),
    ).toBe("203.0.113.10");
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe(
      "198.51.100.7",
    );
    expect(getClientIp(new Headers())).toBe("unknown");
    expect(
      buildAdminLoginRateLimitKey(
        new Headers({ "x-forwarded-for": "203.0.113.20" }),
      ),
    ).toBe("admin-login:203.0.113.20");
  });

  test("caps overly long IP headers to avoid bloating storage keys", () => {
    const longIp = "1".repeat(200);
    expect(
      getClientIp(new Headers({ "x-forwarded-for": longIp })).length,
    ).toBe(100);
  });

  test("blocks after 5 failed attempts within 15 minutes and unblocks after window expires", async () => {
    const store = createInMemoryRateLimitStore();
    let currentTime = new Date("2027-01-02T10:00:00.000Z");
    const opts = {
      maxAttempts: ADMIN_LOGIN_MAX_ATTEMPTS,
      windowMs: ADMIN_LOGIN_WINDOW_MS,
      now: () => currentTime,
      store,
    };
    const key = "admin-login:203.0.113.5";

    for (let i = 1; i <= 4; i += 1) {
      const before = await checkRateLimit(key, opts);
      expect(before.allowed).toBe(true);
      const afterFail = await recordRateLimitFailure(key, opts);
      expect(afterFail.count).toBe(i);
      expect(afterFail.allowed).toBe(true);
      expect(afterFail.remaining).toBe(5 - i);
    }

    // 5th failed attempt hits the threshold
    const fifth = await recordRateLimitFailure(key, opts);
    expect(fifth.count).toBe(5);
    expect(fifth.remaining).toBe(0);
    expect(fifth.allowed).toBe(false);

    // 6th attempt 2 minutes later is blocked with retryAfterSeconds = 13 min
    currentTime = new Date("2027-01-02T10:02:00.000Z");
    const blocked = await checkRateLimit(key, opts);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(13 * 60);

    // After 15 minutes from first failure, bucket resets cleanly
    currentTime = new Date("2027-01-02T10:15:01.000Z");
    const unblocked = await checkRateLimit(key, opts);
    expect(unblocked.allowed).toBe(true);
    expect(unblocked.count).toBe(0);
    expect(unblocked.remaining).toBe(5);
  });

  test("isolates rate limit counters per IP and resets on successful login", async () => {
    const store = createInMemoryRateLimitStore();
    const now = () => new Date("2027-01-02T10:00:00.000Z");
    const ipA = "admin-login:10.0.0.1";
    const ipB = "admin-login:10.0.0.2";

    for (let i = 0; i < 5; i += 1) {
      await recordRateLimitFailure(ipA, { store, now });
    }

    expect((await checkRateLimit(ipA, { store, now })).allowed).toBe(false);
    expect((await checkRateLimit(ipB, { store, now })).allowed).toBe(true);

    // Reset IP A after valid password login
    await resetRateLimit(ipA, { store });
    const afterReset = await checkRateLimit(ipA, { store, now });
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.count).toBe(0);
  });

  test("falls back to in-memory store when primary Postgres store fails", async () => {
    const failingPrimary: RateLimitStore = {
      async get() {
        throw new Error("relation RateLimitBucket does not exist");
      },
      async increment() {
        throw new Error("relation RateLimitBucket does not exist");
      },
      async reset() {
        throw new Error("relation RateLimitBucket does not exist");
      },
    };
    const fallback = createInMemoryRateLimitStore();
    const hybrid = createHybridRateLimitStore(failingPrimary, fallback);
    const now = () => new Date("2027-01-02T10:00:00.000Z");
    const key = "admin-login:198.51.100.42";

    for (let i = 0; i < 5; i += 1) {
      await recordRateLimitFailure(key, { store: hybrid, now });
    }
    const status = await checkRateLimit(key, { store: hybrid, now });
    expect(status.allowed).toBe(false);
    expect(status.count).toBe(5);

    await resetRateLimit(key, { store: hybrid });
    expect((await checkRateLimit(key, { store: hybrid, now })).allowed).toBe(
      true,
    );
  });

  test("formats Vietnamese wait time and RateLimitExceededError message", () => {
    expect(formatWaitTimeVi(900)).toBe("15 phút");
    expect(formatWaitTimeVi(125)).toBe("2 phút 5 giây");
    expect(formatWaitTimeVi(45)).toBe("45 giây");
    expect(formatWaitTimeVi(0)).toBe("1 giây");

    const error = new RateLimitExceededError(95);
    expect(error.retryAfterSeconds).toBe(95);
    expect(error.message).toContain("1 phút 35 giây");
  });
});
