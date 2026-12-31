import { beforeAll, describe, expect, test } from "bun:test";
import crypto from "node:crypto";
import {
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "@/server/infrastructure/security/admin-auth";

describe("Admin HMAC session auth", () => {
  beforeAll(() => {
    process.env.ADMIN_SESSION_SECRET = "unit-test-admin-hmac-secret-2026";
    process.env.ADMIN_PASSWORD = "correct-horse-battery-staple";
  });

  test("creates and verifies a valid session token", () => {
    const token = createAdminSessionToken();
    expect(token.includes(".")).toBe(true);
    expect(verifyAdminSessionToken(token)).toBe(true);
  });

  test("rejects tampered payload or signature", () => {
    const token = createAdminSessionToken();
    const [payload, sig] = token.split(".");
    const tamperedSig = `${sig.slice(0, -1)}${sig.endsWith("a") ? "b" : "a"}`;
    expect(verifyAdminSessionToken(`${payload}.${tamperedSig}`)).toBe(false);

    const forgedPayload = Buffer.from(
      JSON.stringify({ role: "admin", iat: 1, exp: 9_999_999_999 }),
      "utf8",
    ).toString("base64url");
    expect(verifyAdminSessionToken(`${forgedPayload}.${sig}`)).toBe(false);
  });

  test("rejects expired session tokens", () => {
    const secret = process.env.ADMIN_SESSION_SECRET!;
    const past = Math.floor(Date.now() / 1000) - 60;
    const encodedPayload = Buffer.from(
      JSON.stringify({ role: "admin", iat: past - 3600, exp: past }),
      "utf8",
    ).toString("base64url");
    const sig = crypto
      .createHmac("sha256", secret)
      .update(encodedPayload, "utf8")
      .digest("base64url");

    expect(verifyAdminSessionToken(`${encodedPayload}.${sig}`)).toBe(false);
  });

  test("verifies admin password safely", () => {
    expect(verifyAdminPassword("correct-horse-battery-staple")).toBe(true);
    expect(verifyAdminPassword("wrong-password")).toBe(false);
  });
});
