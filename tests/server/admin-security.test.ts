import { describe, expect, it } from "bun:test";
import {
  decryptSecret,
  encryptSecret,
  maskApiKey,
} from "@/server/infrastructure/security/crypto";
import {
  createAdminSessionToken,
  verifyAdminPassword,
  verifyAdminSessionToken,
} from "@/server/infrastructure/security/admin-auth";

describe("admin security modules", () => {
  it("encrypts and decrypts secrets round-trip with AES-256-GCM and unique IVs", () => {
    const prev = process.env.APP_ENCRYPTION_KEY;
    process.env.APP_ENCRYPTION_KEY = "test-encryption-key-nutrilens-2026";
    try {
      const secret = "AIzaSyExampleSecretKey1234567890";
      const enc1 = encryptSecret(secret);
      const enc2 = encryptSecret(secret);

      expect(enc1).not.toBe(secret);
      expect(enc1).not.toBe(enc2); // random IV
      expect(enc1.split(":")).toHaveLength(3);
      expect(decryptSecret(enc1)).toBe(secret);
      expect(decryptSecret(enc2)).toBe(secret);
    } finally {
      if (prev === undefined) delete process.env.APP_ENCRYPTION_KEY;
      else process.env.APP_ENCRYPTION_KEY = prev;
    }
  });

  it("masks API keys safely for UI display", () => {
    expect(maskApiKey("AIzaSyABCDEF1234567x9Q")).toBe("AIzaSy••••••7x9Q");
    expect(maskApiKey("short12")).toBe("••••••12");
    expect(maskApiKey("")).toBe("");
  });

  it("signs and verifies HMAC admin session tokens and rejects tampered tokens", () => {
    const prevSecret = process.env.ADMIN_SESSION_SECRET;
    const prevPw = process.env.ADMIN_PASSWORD;
    process.env.ADMIN_SESSION_SECRET = "test-hmac-secret-2026";
    process.env.ADMIN_PASSWORD = "SuperStrongPassword!99";
    try {
      expect(verifyAdminPassword("SuperStrongPassword!99")).toBe(true);
      expect(verifyAdminPassword("wrong-password")).toBe(false);

      const token = createAdminSessionToken();
      expect(verifyAdminSessionToken(token)).toBe(true);
      expect(verifyAdminSessionToken(`${token}x`)).toBe(false);
      expect(verifyAdminSessionToken(undefined)).toBe(false);
    } finally {
      if (prevSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
      else process.env.ADMIN_SESSION_SECRET = prevSecret;
      if (prevPw === undefined) delete process.env.ADMIN_PASSWORD;
      else process.env.ADMIN_PASSWORD = prevPw;
    }
  });
});
