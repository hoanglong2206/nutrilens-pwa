import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import { COOKING_METHODS, FOOD_GROUPS } from "@/domain/nutrition";
import type { FewShotMealExample } from "../repositories/meal.repository";

export const geminiCookingMethodSchema = z.enum(COOKING_METHODS);
export const geminiFoodGroupSchema = z.enum(FOOD_GROUPS);

export const geminiItemSchema = z
  .object({
    name: z.string().min(1),
    foodGroup: geminiFoodGroupSchema.catch("composite"),
    cookingMethod: geminiCookingMethodSchema.catch("raw"),
    estimatedGrams: z.number().positive(),
    minGrams: z.number().positive().optional(),
    maxGrams: z.number().positive().optional(),
    kcal: z.number().min(0),
    proteinG: z.number().min(0),
    carbsG: z.number().min(0),
    fatG: z.number().min(0),
    confidence: z.number().min(0).max(100),
  })
  .transform((item) => {
    const est = Math.max(1, item.estimatedGrams);
    const min =
      item.minGrams !== undefined && item.minGrams > 0
        ? Math.min(item.minGrams, est)
        : Math.max(1, Math.round(est * 0.85));
    const max =
      item.maxGrams !== undefined && item.maxGrams > 0
        ? Math.max(item.maxGrams, est)
        : Math.round(est * 1.15);
    return {
      ...item,
      estimatedGrams: est,
      minGrams: min,
      maxGrams: max,
    };
  });

export const geminiHiddenCalorieSchema = z.object({
  name: z.string().min(1),
  amountLabel: z.string().min(1),
  estimatedGrams: z.number().positive().optional(),
  kcal: z.number().min(0),
  proteinG: z.number().min(0),
  carbsG: z.number().min(0),
  fatG: z.number().min(0),
  confidence: z.number().min(0).max(100),
  defaultSelected: z.boolean().optional(),
});

export const geminiVisionResultSchema = z.object({
  visualReasoning: z.string().min(1).max(600).catch("Ước lượng dựa trên kích thước đĩa tiêu chuẩn."),
  mealTitle: z.string().min(1),
  items: z.array(geminiItemSchema).min(1),
  suggestedHiddenCalories: z.array(geminiHiddenCalorieSchema).default([]),
});

export type GeminiVisionResult = z.infer<typeof geminiVisionResultSchema>;

export interface VisionTokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface GeminiVisionDetailedResult {
  result: GeminiVisionResult;
  usage: VisionTokenUsage;
  provider: "gemini";
  modelId: string;
}

export interface AnalyzeMealWithGeminiInput {
  imageDataUrl: string;
  contextTags: readonly string[];
  note?: string;
  fewShotExamples?: readonly FewShotMealExample[];
  apiKey?: string | null;
  model?: string | null;
}

export const GEMINI_TOP_LEVEL_PROPERTY_ORDERING = [
  "visualReasoning",
  "mealTitle",
  "items",
  "suggestedHiddenCalories",
] as const;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  propertyOrdering: [...GEMINI_TOP_LEVEL_PROPERTY_ORDERING],
  properties: {
    visualReasoning: {
      type: Type.STRING,
      description:
        "Suy luận thị giác ngắn gọn <= 2 câu: nêu vật đối chiếu (đũa/muỗng/chén/lon), kích thước đĩa/tô và độ dày khẩu phần trước khi quy ra gram.",
    },
    mealTitle: { type: Type.STRING },
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        propertyOrdering: [
          "name",
          "foodGroup",
          "cookingMethod",
          "estimatedGrams",
          "minGrams",
          "maxGrams",
          "kcal",
          "proteinG",
          "carbsG",
          "fatG",
          "confidence",
        ],
        properties: {
          name: { type: Type.STRING },
          foodGroup: {
            type: Type.STRING,
            enum: [...FOOD_GROUPS],
          },
          cookingMethod: {
            type: Type.STRING,
            enum: [...COOKING_METHODS],
          },
          estimatedGrams: { type: Type.NUMBER },
          minGrams: { type: Type.NUMBER },
          maxGrams: { type: Type.NUMBER },
          kcal: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          confidence: { type: Type.NUMBER },
        },
        required: [
          "name",
          "foodGroup",
          "cookingMethod",
          "estimatedGrams",
          "minGrams",
          "maxGrams",
          "kcal",
          "proteinG",
          "carbsG",
          "fatG",
          "confidence",
        ],
      },
    },
    suggestedHiddenCalories: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        propertyOrdering: [
          "name",
          "amountLabel",
          "estimatedGrams",
          "kcal",
          "proteinG",
          "carbsG",
          "fatG",
          "confidence",
          "defaultSelected",
        ],
        properties: {
          name: { type: Type.STRING },
          amountLabel: { type: Type.STRING },
          estimatedGrams: { type: Type.NUMBER },
          kcal: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          confidence: { type: Type.NUMBER },
          defaultSelected: { type: Type.BOOLEAN },
        },
        required: [
          "name",
          "amountLabel",
          "kcal",
          "proteinG",
          "carbsG",
          "fatG",
          "confidence",
        ],
      },
    },
  },
  required: ["visualReasoning", "mealTitle", "items", "suggestedHiddenCalories"],
};

const SYSTEM_PROMPT = [
  "Bạn là chuyên gia dinh dưỡng ẩm thực Việt Nam của NutriLens AI.",
  "Hãy phân tích ảnh bữa ăn và trả về DUY NHẤT JSON đúng schema.",
  "Quy tắc bắt buộc:",
  "1. LUÔN điền `visualReasoning` đầu tiên (tối đa 2 câu ngắn gọn tiếng Việt): xác định vật đối chiếu trên bàn (đũa ~22-24cm, muỗng ~16-18cm, lon 330ml, chén cơm ~11-12cm) để suy ra đường kính đĩa/tô và độ dày khẩu phần.",
  "2. Phân rã món ăn thành NGUYÊN LIỆU NGUYÊN TỬ (Atomic Decomposition). Ví dụ Cơm tấm sườn bì chả -> tách riêng Cơm tấm trắng, Sườn cốt lết nướng, Bì heo trộn thính, Chả trứng hấp, Đồ chua & dưa leo.",
  "3. Gắn đúng `foodGroup` và `cookingMethod` cho từng nguyên liệu. Với ảnh mờ, đồ uống có đường/sữa đặc hoặc món nước sâu lòng, đặt khoảng `minGrams` - `maxGrams` rộng phản ánh đúng độ bất định.",
  "4. Tên món và nguyên liệu 100% tiếng Việt tự nhiên.",
  "5. Bóc tách riêng các nguồn năng lượng ẩn ngoài quán (mỡ hành, dầu xào, dầu chiên, nước mắm pha đường, tương đen, tóp mỡ, nước dùng) vào `suggestedHiddenCalories`.",
  "6. Tuân thủ định luật Atwater: `kcal` phải tương ứng hợp lý với `proteinG*4 + carbsG*4 + fatG*9`, tổng macro `proteinG+carbsG+fatG <= estimatedGrams`.",
].join("\n");

function extractBase64AndMime(dataUrl: string): {
  mimeType: string;
  base64Data: string;
} {
  const match = dataUrl.match(/^data:([^;]+);base64,([\s\S]+)$/);
  if (match) {
    return { mimeType: match[1], base64Data: match[2] };
  }
  return { mimeType: "image/jpeg", base64Data: dataUrl };
}

function formatFewShotBlock(examples?: readonly FewShotMealExample[]): string {
  if (!examples || examples.length === 0) return "";
  const lines = examples.slice(0, 3).map((ex) => {
    const tagPart = ex.contextTags.length > 0 ? ` [${ex.contextTags.join(", ")}]` : "";
    const notePart = ex.note ? ` ("${ex.note.slice(0, 40)}")` : "";
    return `- ${ex.title}${tagPart}${notePart}: ${ex.corrections.join("; ")}`;
  });
  return `Tham chiếu khẩu phần người dùng đã chỉnh gần đây:\n${lines.join("\n")}`;
}

const GEMINI_REQUEST_TIMEOUT_MS = 25_000;

export class GeminiTimeoutError extends Error {
  constructor(message = "Quá thời gian phân tích ảnh (25 giây). Vui lòng thử lại.") {
    super(message);
    this.name = "GeminiTimeoutError";
  }
}

export async function analyzeMealWithGeminiDetailed(
  input: AnalyzeMealWithGeminiInput,
): Promise<GeminiVisionDetailedResult> {
  const apiKey = input.apiKey?.trim();
  if (!apiKey) {
    throw new Error(
      "Hệ thống chưa cấu hình AI API Key. Vui lòng thiết lập tại trang Quản trị.",
    );
  }

  const model = input.model?.trim() || "gemini-2.5-flash";
  const ai = new GoogleGenAI({ apiKey });
  const { mimeType, base64Data } = extractBase64AndMime(input.imageDataUrl);
  const fewShotBlock = formatFewShotBlock(input.fewShotExamples);

  const userContext = [
    input.contextTags.length > 0
      ? `Ngữ cảnh người dùng chọn: ${input.contextTags.join(", ")}.`
      : "Ngữ cảnh: không có tag bổ sung.",
    input.note?.trim() ? `Ghi chú thêm: ${input.note.trim()}.` : "",
    fewShotBlock,
    "Hãy phân tích đĩa/tô thức ăn trong ảnh và trả JSON đúng thứ tự schema.",
  ]
    .filter(Boolean)
    .join("\n");

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const controller = new AbortController();

  const requestPromise = ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          { text: userContext },
        ],
      },
    ],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.15,
      thinkingConfig: { thinkingBudget: 0 },
      abortSignal: controller.signal,
    },
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new GeminiTimeoutError());
    }, GEMINI_REQUEST_TIMEOUT_MS);
  });

  let response: Awaited<typeof requestPromise>;
  try {
    response = await Promise.race([requestPromise, timeoutPromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const rawText = response.text?.trim() ?? "";
  if (!rawText) {
    throw new Error("Gemini không trả về kết quả phân tích.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error("Dữ liệu JSON từ Gemini không hợp lệ.");
  }

  const validated = geminiVisionResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error("Kết quả phân tích từ AI không khớp cấu trúc chuẩn.");
  }

  const usageMeta = response.usageMetadata;
  const inputTokens = usageMeta?.promptTokenCount ?? 0;
  const outputTokens = usageMeta?.candidatesTokenCount ?? 0;
  const totalTokens = usageMeta?.totalTokenCount ?? inputTokens + outputTokens;

  return {
    result: validated.data,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens,
    },
    provider: "gemini",
    modelId: model,
  };
}

export async function analyzeMealWithGemini(
  input: AnalyzeMealWithGeminiInput,
): Promise<GeminiVisionResult> {
  const detailed = await analyzeMealWithGeminiDetailed(input);
  return detailed.result;
}
