import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;

function getEncryptionKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error(
      "Thiếu biến môi trường APP_ENCRYPTION_KEY để mã hóa/giải mã API Key.",
    );
  }
  // Hash SHA-256 đảm bảo luôn nhận đúng khóa 32 bytes dù secret là base64 hay passphrase.
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

/**
 * Mã hóa chuỗi bí mật bằng AES-256-GCM.
 * Format lưu trữ: `iv:authTag:ciphertext` (base64).
 */
export function encryptSecret(plainText: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Giải mã chuỗi `iv:authTag:ciphertext` (AES-256-GCM).
 * Tuyệt đối chỉ gọi ở server-side trong RAM; KHÔNG trả giá trị giải mã ra API response.
 */
export function decryptSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Định dạng chuỗi mã hóa không hợp lệ.");
  }

  const [ivB64, tagB64, cipherB64] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(cipherB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

/**
 * Che mờ API Key chỉ giữ phần đầu và cuối để hiển thị an toàn trên UI Admin.
 * Ví dụ: `AIzaSy••••••7x9Q`
 */
export function maskApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) {
    return `••••••${trimmed.slice(-2)}`;
  }
  const prefix = trimmed.slice(0, 6);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••••${suffix}`;
}
