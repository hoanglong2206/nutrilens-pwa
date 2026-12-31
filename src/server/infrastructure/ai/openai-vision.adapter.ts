import type { FewShotMealExample } from "../repositories/meal.repository";
import {
  type GeminiVisionResult,
  type VisionTokenUsage,
  geminiVisionResultSchema,
} from "./gemini-vision.adapter";
import type { AiProviderId } from "./runtime-ai-config";

const OPENAI_TIMEOUT_MS = 25_000;

export interface OpenAiCompatibleVisionInput {
  provider: Extract<AiProviderId, "openai" | "ollama">;
  apiKey?: string | null;
  baseUrl?: string | null;
  model: string;
  imageDataUrl: string;
  contextTags: readonly string[];
  note?: string;
  fewShotExamples?: readonly FewShotMealExample[];
}

export interface VisionExecutionResult {
  result: GeminiVisionResult;
  usage: VisionTokenUsage;
  provider: AiProviderId;
  modelId: string;
}

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

const JSON_SYSTEM_PROMPT = [
  "Bạn là chuyên gia dinh dưỡng ẩm thực Việt Nam của NutriLens AI.",
  "Trả về DUY NHẤT JSON hợp lệ có đúng các trường theo thứ tự:",
  '{"visualReasoning":"<=2 câu tiếng Việt nêu vật đối chiếu","mealTitle":"tên món tiếng Việt","items":[{"name":"...","foodGroup":"carb|protein|vegetable|fat_sauce|beverage|fruit|composite","cookingMethod":"boiled|steamed|grilled|stir_fried|deep_fried|raw|broth|baked","estimatedGrams":150,"minGrams":130,"maxGrams":180,"kcal":195,"proteinG":4,"carbsG":43,"fatG":0.5,"confidence":90}],"suggestedHiddenCalories":[{"name":"...","amountLabel":"1 thìa","estimatedGrams":12,"kcal":95,"proteinG":0,"carbsG":1,"fatG":10,"confidence":80,"defaultSelected":true}]}',
  "Không giải thích thêm ngoài JSON.",
].join("\n");

export async function analyzeMealWithOpenAiCompatible(
  input: OpenAiCompatibleVisionInput,
): Promise<VisionExecutionResult> {
  const defaultRoot =
    input.provider === "ollama"
      ? "http://127.0.0.1:11434/v1"
      : "https://api.openai.com/v1";
  const rawRoot = (input.baseUrl || defaultRoot).replace(/\/$/, "");
  const endpointRoot =
    input.provider === "ollama" && !rawRoot.endsWith("/v1")
      ? `${rawRoot}/v1`
      : rawRoot;

  if (input.provider === "openai" && !input.apiKey) {
    throw new Error("Chưa cấu hình OpenAI API Key trong Admin.");
  }

  const fewShotLine =
    input.fewShotExamples && input.fewShotExamples.length > 0
      ? `Tham chiếu khẩu phần gần đây: ${input.fewShotExamples
          .slice(0, 3)
          .map((e) => `${e.title} (${e.corrections.join(", ")})`)
          .join("; ")}`
      : "";

  const userText = [
    input.contextTags.length > 0
      ? `Ngữ cảnh: ${input.contextTags.join(", ")}.`
      : "",
    input.note?.trim() ? `Ghi chú: ${input.note.trim()}.` : "",
    fewShotLine,
    "Hãy phân tích ảnh bữa ăn và trả JSON đúng cấu trúc.",
  ]
    .filter(Boolean)
    .join("\n");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (input.apiKey) {
    headers.Authorization = `Bearer ${input.apiKey}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS);

  try {
    const response = await fetch(`${endpointRoot}/chat/completions`, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: input.model,
        temperature: 0.15,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: JSON_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: userText },
              {
                type: "image_url",
                image_url: { url: input.imageDataUrl },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `${input.provider} Vision trả về HTTP ${response.status}.`,
      );
    }

    const json = (await response.json()) as OpenAiChatResponse;
    const rawContent = json.choices?.[0]?.message?.content?.trim() ?? "";
    if (!rawContent) {
      throw new Error(`${input.provider} không trả về nội dung phân tích.`);
    }

    const cleaned = rawContent
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const validated = geminiVisionResultSchema.safeParse(JSON.parse(cleaned));
    if (!validated.success) {
      throw new Error(
        `Kết quả từ ${input.provider} không khớp cấu trúc chuẩn.`,
      );
    }

    const promptTokens = json.usage?.prompt_tokens ?? 0;
    const completionTokens = json.usage?.completion_tokens ?? 0;
    const totalTokens = json.usage?.total_tokens ?? promptTokens + completionTokens;

    return {
      result: validated.data,
      usage: {
        inputTokens: promptTokens,
        outputTokens: completionTokens,
        totalTokens,
      },
      provider: input.provider,
      modelId: input.model,
    };
  } finally {
    clearTimeout(timer);
  }
}
