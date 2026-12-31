import { beforeAll, describe, expect, test } from "bun:test";
import {
  decryptSecret,
  encryptSecret,
  maskApiKey,
} from "@/server/infrastructure/security/crypto";

describe("AES-256-GCM crypto", () => {
  beforeAll(() => {
    process.env.APP_ENCRYPTION_KEY = "unit-test-encryption-key-secret-value";
  });

  test("encrypts and decrypts secrets round-trip with unique IVs", () => {
    const plain = "AIzaSyTestSecretKey1234567890abcd";
    const c1 = encryptSecret(plain);
    const c2 = encryptSecret(plain);

    expect(c1).not.toBe(c2);
    expect(c1.split(":")).toHaveLength(3);
    expect(decryptSecret(c1)).toBe(plain);
    expect(decryptSecret(c2)).toBe(plain);
  });

  test("throws when authTag is tampered", () => {
    const encrypted = encryptSecret("sk-proj-secret-value-xyz");
    const [iv, tag, cipher] = encrypted.split(":");
    const tagBuf = Buffer.from(tag, "base64");
    tagBuf[0] ^= 0xff;
    const tampered = `${iv}:${tagBuf.toString("base64")}:${cipher}`;

    expect(() => decryptSecret(tampered)).toThrow();
  });

  test("throws when decrypted with a different key", () => {
    const encrypted = encryptSecret("sk-ant-api03-very-secret");
    const original = process.env.APP_ENCRYPTION_KEY;
    try {
      process.env.APP_ENCRYPTION_KEY = "completely-different-secret-key";
      expect(() => decryptSecret(encrypted)).toThrow();
    } finally {
      process.env.APP_ENCRYPTION_KEY = original;
    }
  });

  test("maskApiKey never exposes the middle of a key", () => {
    const key = "AIzaSyABCDEF1234567890XYZ7x9Q";
    const masked = maskApiKey(key);
    expect(masked).toBe("AIzaSy••••••7x9Q");
    expect(masked).not.toContain("ABCDEF1234567890");
    expect(maskApiKey("short")).toBe("••••••rt");
    expect(maskApiKey("")).toBe("");
  });
});
