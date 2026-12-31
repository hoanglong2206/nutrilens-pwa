export interface BarcodeProductResult {
  barcode: string;
  name: string;
  brand?: string;
  servingLabel: string;
  servingGrams: number;
  imageUrl?: string;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
}

interface OpenFoodFactsResponse {
  status?: number;
  product?: {
    product_name?: string;
    product_name_vi?: string;
    brands?: string;
    image_front_small_url?: string;
    serving_size?: string;
    serving_quantity?: number | string;
    nutriments?: {
      "energy-kcal_serving"?: number;
      "energy-kcal_100g"?: number;
      proteins_serving?: number;
      proteins_100g?: number;
      carbohydrates_serving?: number;
      carbohydrates_100g?: number;
      fat_serving?: number;
      fat_100g?: number;
    };
  };
}

function toNumber(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/**
 * Tra cứu thông tin dinh dưỡng sản phẩm đóng gói từ API miễn phí Open Food Facts.
 * Trả về `null` nếu không tìm thấy sản phẩm.
 */
export async function lookupBarcodeProduct(
  rawBarcode: string,
): Promise<BarcodeProductResult | null> {
  const barcode = rawBarcode.trim().replace(/[^0-9]/g, "");
  if (barcode.length < 6) {
    throw new Error("Mã vạch cần có ít nhất 6 chữ số.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`,
      { signal: controller.signal },
    );
    if (!response.ok) return null;

    const json = (await response.json()) as OpenFoodFactsResponse;
    const p = json.product;
    if (json.status !== 1 || !p) return null;

    const name =
      (p.product_name_vi && p.product_name_vi.trim()) ||
      (p.product_name && p.product_name.trim()) ||
      "";
    if (!name) return null;

    const n = p.nutriments ?? {};
    const parsedServingQty = toNumber(p.serving_quantity, 100);
    const servingGrams = parsedServingQty > 0 ? Math.round(parsedServingQty) : 100;
    const ratio = servingGrams / 100;

    const caloriesPerServing = Math.round(
      toNumber(n["energy-kcal_serving"], toNumber(n["energy-kcal_100g"]) * ratio),
    );
    const proteinPerServing = Math.round(
      toNumber(n.proteins_serving, toNumber(n.proteins_100g) * ratio),
    );
    const carbsPerServing = Math.round(
      toNumber(n.carbohydrates_serving, toNumber(n.carbohydrates_100g) * ratio),
    );
    const fatPerServing = Math.round(
      toNumber(n.fat_serving, toNumber(n.fat_100g) * ratio),
    );

    return {
      barcode,
      name,
      brand: p.brands?.split(",")[0]?.trim() || undefined,
      servingLabel: p.serving_size?.trim() || `${servingGrams}g`,
      servingGrams,
      imageUrl: p.image_front_small_url || undefined,
      caloriesPerServing,
      proteinPerServing,
      carbsPerServing,
      fatPerServing,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Quá thời gian tra cứu Open Food Facts. Vui lòng thử lại.");
    }
    throw new Error("Không kết nối được cơ sở dữ liệu mã vạch.");
  } finally {
    clearTimeout(timer);
  }
}

interface NativeBarcodeDetector {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

export function isNativeBarcodeDetectorSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "BarcodeDetector" in window &&
    typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector ===
      "function"
  );
}

export async function detectBarcodeFromVideo(
  video: HTMLVideoElement,
): Promise<string | null> {
  if (!isNativeBarcodeDetectorSupported()) return null;
  try {
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector: new (opts?: { formats?: string[] }) => NativeBarcodeDetector;
      }
    ).BarcodeDetector;
    const detector = new DetectorCtor({
      formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
    });
    const results = await detector.detect(video);
    const value = results.find((item) => Boolean(item.rawValue))?.rawValue;
    return value?.trim() || null;
  } catch {
    return null;
  }
}
