import type { CompressedImageResult } from "../types";

const MAX_LONG_EDGE_PX = 1024;
const JPEG_QUALITY = 0.8;

function estimateDataUrlBytes(dataUrl: string): number {
  const base64Part = dataUrl.split(",")[1] ?? "";
  return Math.round((base64Part.length * 3) / 4);
}

function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  maxEdge: number,
): { width: number; height: number } {
  if (srcWidth <= 0 || srcHeight <= 0) {
    return { width: maxEdge, height: Math.round(maxEdge * 0.75) };
  }
  const longest = Math.max(srcWidth, srcHeight);
  if (longest <= maxEdge) {
    return { width: Math.round(srcWidth), height: Math.round(srcHeight) };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(srcWidth * scale)),
    height: Math.max(1, Math.round(srcHeight * scale)),
  };
}

function drawToJpegCanvas(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  originalBytes: number,
): CompressedImageResult {
  const { width, height } = computeTargetDimensions(
    srcWidth,
    srcHeight,
    MAX_LONG_EDGE_PX,
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Không khởi tạo được bộ xử lý ảnh trên trình duyệt.");
  }

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  const compressedBytes = estimateDataUrlBytes(dataUrl);
  const safeOriginal = Math.max(originalBytes, compressedBytes, 1);

  return {
    dataUrl,
    width,
    height,
    originalBytes: safeOriginal,
    compressedBytes,
    compressionRatio: Number((1 - compressedBytes / safeOriginal).toFixed(2)),
  };
}

/**
 * Nén trực tiếp một File/Blob ảnh từ máy hoặc thư viện bằng Canvas API:
 * resize cạnh dài nhất xuống 1024px và xuất JPEG quality 0.8.
 */
export async function compressImageFile(
  file: Blob,
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("Không đọc được tệp ảnh đã chọn."));
      element.src = objectUrl;
    });

    return drawToJpegCanvas(
      img,
      img.naturalWidth,
      img.naturalHeight,
      file.size,
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Chụp và nén frame hiện tại từ thẻ <video> Camera PWA.
 */
export function compressVideoFrame(
  video: HTMLVideoElement,
): CompressedImageResult {
  const width = video.videoWidth || 1024;
  const height = video.videoHeight || 768;
  // Ước lượng dung lượng bitmap thô trước khi nén JPEG
  const estimatedRawBytes = width * height * 3;
  return drawToJpegCanvas(video, width, height, estimatedRawBytes);
}
