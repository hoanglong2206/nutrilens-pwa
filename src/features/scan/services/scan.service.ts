import { ENABLE_MOCK_AI } from "@/constant/env";
import { inferMealSlotByHour } from "@/domain/date";
import type { MealIngredientItem } from "@/domain/nutrition";
import { ApiClientError, apiClient } from "@/lib/axios/client";
import type {
  ScanDraftResult,
  ScanErrorKind,
  ScanHiddenItemDraft,
  ScanMode,
} from "../types";

export interface AnalyzeMealPayload {
  imageDataUrl: string;
  contextTags: readonly string[];
  note: string;
  mode: ScanMode;
}

export class ScanAnalyzeError extends Error {
  public readonly kind: ScanErrorKind;

  constructor(kind: ScanErrorKind, message: string) {
    super(message);
    this.name = "ScanAnalyzeError";
    this.kind = kind;
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

async function buildMockAnalysis(
  payload: AnalyzeMealPayload,
): Promise<ScanDraftResult> {
  await wait(800);

  const hasLessRice = payload.contextTags.includes("Ít cơm");
  const hasExtraOil = payload.contextTags.includes("Nhiều dầu / Chiên");
  const hasSauce = payload.contextTags.includes("Có nước sốt");
  const isEatingOut = payload.contextTags.includes("Ăn ngoài quán");

  const items: MealIngredientItem[] = [
    {
      id: createId("ing-rice"),
      name: hasLessRice ? "Cơm trắng (ít cơm)" : "Cơm trắng",
      amountLabel: hasLessRice ? "100g" : "150g",
      calories: hasLessRice ? 130 : 195,
      protein: hasLessRice ? 3 : 4,
      carbs: hasLessRice ? 29 : 43,
      fat: 0,
      confidence: 96,
    },
    {
      id: createId("ing-pork"),
      name: "Sườn cốt lết nướng",
      amountLabel: "130g",
      calories: 320,
      protein: 33,
      carbs: 4,
      fat: 18,
      confidence: 94,
    },
    {
      id: createId("ing-veggies"),
      name: "Đồ chua & dưa leo",
      amountLabel: "40g",
      calories: 15,
      protein: 1,
      carbs: 3,
      fat: 0,
      confidence: 91,
    },
  ];

  const hiddenItems: ScanHiddenItemDraft[] = [
    {
      id: createId("hid-oil"),
      name: "Mỡ hành & dầu phết",
      amountLabel: hasExtraOil ? "1.5 thìa" : "1 thìa",
      calories: hasExtraOil ? 140 : 95,
      protein: 0,
      carbs: 1,
      fat: hasExtraOil ? 15 : 10,
      confidence: 84,
      isHiddenFat: true,
      selected: true,
    },
    {
      id: createId("hid-sauce"),
      name: "Nước mắm pha đường",
      amountLabel: "2 thìa",
      calories: 40,
      protein: 1,
      carbs: 10,
      fat: 0,
      confidence: 82,
      isHiddenFat: true,
      selected: hasSauce || isEatingOut || payload.contextTags.length === 0,
    },
    {
      id: createId("hid-broth"),
      name: "Nước canh",
      amountLabel: "1 chén",
      calories: 30,
      protein: 1,
      carbs: 3,
      fat: 1,
      confidence: 78,
      isHiddenFat: true,
      selected: false,
    },
  ];

  const now = new Date();
  return {
    title:
      payload.mode === "barcode"
        ? "Sữa chua uống ít đường"
        : "Cơm tấm sườn nướng",
    mealSlot: inferMealSlotByHour(now.getHours()),
    confidence: 94,
    imageUrl: payload.imageDataUrl,
    contextTags: [...payload.contextTags],
    note: payload.note.trim(),
    items:
      payload.mode === "barcode"
        ? [
            {
              id: createId("ing-barcode"),
              name: "Sữa chua uống ít đường",
              amountLabel: "180ml",
              calories: 120,
              protein: 5,
              carbs: 19,
              fat: 3,
              confidence: 99,
            },
          ]
        : items,
    hiddenItems: payload.mode === "barcode" ? [] : hiddenItems,
    createdAt: now.toISOString(),
  };
}

function mapAnalyzeError(error: unknown): ScanAnalyzeError {
  if (error instanceof ScanAnalyzeError) return error;

  if (error instanceof ApiClientError) {
    if (
      error.code === "TIMEOUT" ||
      error.code === "ECONNABORTED" ||
      error.status === 408 ||
      error.status === 504
    ) {
      return new ScanAnalyzeError(
        "timeout",
        "Quá thời gian phân tích ảnh (25 giây). Vui lòng thử lại.",
      );
    }
    if (error.status === 429 || error.code === "AI_CREDITS_EXHAUSTED") {
      return new ScanAnalyzeError(
        "quota",
        "Bạn đã dùng hết lượt quét AI trong tháng này.",
      );
    }
    if (error.status === 401) {
      return new ScanAnalyzeError(
        "unknown",
        "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      );
    }
    if (error.status === 400) {
      return new ScanAnalyzeError(
        "unknown",
        error.message || "Ảnh gửi lên chưa đúng định dạng hoặc vượt quá 2MB.",
      );
    }
    if (!error.status || error.code === "ERR_NETWORK") {
      return new ScanAnalyzeError(
        "offline",
        "Không có kết nối mạng. Kiểm tra Wi-Fi hoặc 4G rồi thử lại.",
      );
    }
    return new ScanAnalyzeError(
      "unknown",
      error.message || "Không thể phân tích ảnh lúc này. Vui lòng thử lại.",
    );
  }

  return new ScanAnalyzeError(
    "offline",
    "Không có kết nối mạng. Kiểm tra Wi-Fi hoặc 4G rồi thử lại.",
  );
}

/**
 * Gọi API `/api/analyze-meal` (Gemini Flash Vision + FoodCatalog grounding).
 * Chỉ trả mock khi bật tường minh `NEXT_PUBLIC_ENABLE_MOCK_AI === "true"`.
 */
export async function analyzeMealImage(
  payload: AnalyzeMealPayload,
): Promise<ScanDraftResult> {
  if (ENABLE_MOCK_AI) {
    return buildMockAnalysis(payload);
  }

  try {
    const response = await apiClient.post<ScanDraftResult>("/analyze-meal", {
      imageDataUrl: payload.imageDataUrl,
      contextTags: [...payload.contextTags],
      note: payload.note,
      mode: payload.mode === "barcode" ? "barcode" : "photo",
    });
    return response.data;
  } catch (error) {
    throw mapAnalyzeError(error);
  }
}
