import { createClient } from "@supabase/supabase-js";

export interface UploadMealPhotoInput {
  profileId: string;
  imageDataUrl: string;
}

function parseImageDataUrl(dataUrl: string): {
  buffer: Buffer;
  contentType: string;
  extension: string;
} {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (!match) {
    throw new Error("Định dạng ảnh base64 không hợp lệ.");
  }
  const contentType = match[1];
  const buffer = Buffer.from(match[2], "base64");
  const extension = contentType.includes("png")
    ? "png"
    : contentType.includes("webp")
      ? "webp"
      : "jpg";
  return { buffer, contentType, extension };
}

/**
 * Upload ảnh bữa ăn đã nén lên Supabase Storage bucket.
 * Nếu chưa cấu hình biến môi trường Supabase, trả về `null` để caller giữ fallback an toàn.
 */
export async function uploadMealPhotoToSupabase(
  input: UploadMealPhotoInput,
): Promise<string | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "meal-photos";

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  if (!input.imageDataUrl.startsWith("data:image/")) {
    return input.imageDataUrl;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { buffer, contentType, extension } = parseImageDataUrl(
    input.imageDataUrl,
  );
  const filePath = `${input.profileId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(filePath, buffer, {
      contentType,
      upsert: false,
      cacheControl: "31536000",
    });

  if (error) {
    console.warn("Supabase Storage upload warning:", error.message);
    return null;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl ?? null;
}
