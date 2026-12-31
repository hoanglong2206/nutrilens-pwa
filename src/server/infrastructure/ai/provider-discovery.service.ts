import {
  type AiProviderId,
  getEstimatedModelPricing,
} from "./runtime-ai-config";

export type DiscoveredModelCapability =
  | "vision"
  | "structured_json"
  | "embedding";

export type ModelVerifyStatus = "unverified" | "verified" | "failed";

export interface DiscoveredModelInfo {
  id: string;
  displayName: string;
  provider: AiProviderId;
  capabilities: DiscoveredModelCapability[];
  contextWindow?: number;
  inputCostPer1M: number;
  outputCostPer1M: number;
  isAvailable: boolean;
  verifyStatus?: ModelVerifyStatus;
  verifyLatencyMs?: number | null;
  verifyError?: string | null;
  verifiedAt?: string | null;
}

export interface DiscoveryResult {
  ok: boolean;
  provider: AiProviderId;
  statusCode: number;
  latencyMs: number;
  models: DiscoveredModelInfo[];
  errorMessage?: string;
}

export interface ModelProbeResult {
  ok: boolean;
  provider: AiProviderId;
  modelId: string;
  statusCode: number;
  latencyMs: number;
  verifyStatus: "verified" | "failed";
  errorMessage?: string | null;
  verifiedAt: string;
}

const DISCOVERY_TIMEOUT_MS = 10_000;
const PROBE_TIMEOUT_MS = 12_000;

/**
 * Loại bỏ các model KHÔNG phù hợp cho bài toán Vision -> Structured JSON hoặc Embedding.
 */
const EXCLUDED_MODEL_SUBSTRINGS = [
  "-image",
  "imagen",
  "veo",
  "transcribe",
  "tts",
  "audio",
  "lyria",
  "aqa",
  "robotics",
  "computer-use",
  "realtime",
  "whisper",
  "dall-e",
  "sora",
  "moderation",
  "babbage",
  "davinci",
  "live-",
  "-live",
] as const;

export function isExcludedModelId(id: string): boolean {
  const lower = id.toLowerCase();
  return EXCLUDED_MODEL_SUBSTRINGS.some((token) => lower.includes(token));
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DISCOVERY_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

interface GeminiModelsResponse {
  models?: Array<{
    name?: string;
    displayName?: string;
    inputTokenLimit?: number;
    supportedGenerationMethods?: string[];
  }>;
}

interface OpenAiModelsResponse {
  data?: Array<{
    id?: string;
  }>;
}

interface AnthropicModelsResponse {
  data?: Array<{
    id?: string;
    display_name?: string;
  }>;
}

interface OllamaTagsResponse {
  models?: Array<{
    name?: string;
    model?: string;
  }>;
}

export function normalizeGeminiModels(
  json: GeminiModelsResponse,
): DiscoveredModelInfo[] {
  const items = json.models ?? [];
  const results: DiscoveredModelInfo[] = [];

  for (const m of items) {
    const rawName = m.name ?? "";
    const id = rawName.replace(/^models\//, "").trim();
    if (!id || isExcludedModelId(id)) continue;

    const methods = m.supportedGenerationMethods ?? [];
    const canGenerate = methods.includes("generateContent");
    const canEmbed = methods.includes("embedContent");
    if (!canGenerate && !canEmbed) continue;

    const lower = id.toLowerCase();
    const isDedicatedEmbedding =
      lower.includes("embedding") || lower.includes("text-embedding");

    const capabilities: DiscoveredModelCapability[] = [];
    if (isDedicatedEmbedding && canEmbed) {
      capabilities.push("embedding");
    } else if (
      canGenerate &&
      !isDedicatedEmbedding &&
      (lower.startsWith("gemini-") || lower.startsWith("gemma-3")) &&
      !lower.includes("thinking-exp") &&
      !lower.includes("learnlm")
    ) {
      capabilities.push("vision", "structured_json");
    }

    if (capabilities.length === 0) continue;

    const pricing = getEstimatedModelPricing(id);
    results.push({
      id,
      displayName: m.displayName?.trim() || id,
      provider: "gemini",
      capabilities,
      contextWindow: m.inputTokenLimit,
      inputCostPer1M: pricing.inputPer1M,
      outputCostPer1M: pricing.outputPer1M,
      isAvailable: true,
      verifyStatus: "unverified",
    });
  }

  return results.sort((a, b) => a.id.localeCompare(b.id));
}

export function normalizeOpenAiModels(
  json: OpenAiModelsResponse,
): DiscoveredModelInfo[] {
  const list = json.data ?? [];
  const results: DiscoveredModelInfo[] = [];

  for (const entry of list) {
    const id = entry.id?.trim();
    if (!id || isExcludedModelId(id)) continue;
    const lower = id.toLowerCase();

    const capabilities: DiscoveredModelCapability[] = [];
    if (lower.includes("embedding") || lower.includes("text-embedding")) {
      capabilities.push("embedding");
    } else if (
      lower.includes("gpt-4o") ||
      lower.includes("gpt-4.1") ||
      lower.includes("gpt-5") ||
      lower.includes("o4")
    ) {
      capabilities.push("vision", "structured_json");
    } else {
      continue;
    }

    const pricing = getEstimatedModelPricing(id);
    results.push({
      id,
      displayName: id,
      provider: "openai",
      capabilities,
      inputCostPer1M: pricing.inputPer1M,
      outputCostPer1M: pricing.outputPer1M,
      isAvailable: true,
      verifyStatus: "unverified",
    });
  }

  return results.sort((a, b) => a.id.localeCompare(b.id));
}

export function normalizeAnthropicModels(
  json: AnthropicModelsResponse,
): DiscoveredModelInfo[] {
  const list = json.data ?? [];
  return list
    .map((entry): DiscoveredModelInfo | null => {
      const id = entry.id?.trim();
      if (!id || isExcludedModelId(id)) return null;
      const pricing = getEstimatedModelPricing(id);
      return {
        id,
        displayName: entry.display_name?.trim() || id,
        provider: "anthropic",
        capabilities: ["vision", "structured_json"],
        contextWindow: 200_000,
        inputCostPer1M: pricing.inputPer1M,
        outputCostPer1M: pricing.outputPer1M,
        isAvailable: true,
        verifyStatus: "unverified",
      };
    })
    .filter((item): item is DiscoveredModelInfo => item !== null)
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function normalizeOllamaModels(
  json: OllamaTagsResponse,
): DiscoveredModelInfo[] {
  const list = json.models ?? [];
  return list
    .map((entry): DiscoveredModelInfo | null => {
      const id = (entry.name || entry.model || "").trim();
      if (!id || isExcludedModelId(id)) return null;
      const lower = id.toLowerCase();
      const capabilities: DiscoveredModelCapability[] = [];
      if (lower.includes("embed")) {
        capabilities.push("embedding");
      } else if (
        lower.includes("vl") ||
        lower.includes("vision") ||
        lower.includes("llava") ||
        lower.includes("gemma3")
      ) {
        capabilities.push("vision", "structured_json");
      } else {
        return null;
      }
      return {
        id,
        displayName: id,
        provider: "ollama",
        capabilities,
        inputCostPer1M: 0,
        outputCostPer1M: 0,
        isAvailable: true,
        verifyStatus: "unverified",
      };
    })
    .filter((item): item is DiscoveredModelInfo => item !== null);
}

/**
 * Quét trực tiếp API nhà cung cấp để lấy danh sách model đang hoạt động
 * và đo độ trễ ping thực tế cho đúng API Key vừa nhập.
 */
export async function discoverProviderModels(input: {
  provider: AiProviderId;
  apiKey?: string | null;
  baseUrl?: string | null;
}): Promise<DiscoveryResult> {
  const startedAt = Date.now();
  const { provider, apiKey, baseUrl } = input;

  try {
    let response: Response;
    let models: DiscoveredModelInfo[] = [];

    if (provider === "gemini") {
      if (!apiKey) {
        return {
          ok: false,
          provider,
          statusCode: 400,
          latencyMs: 0,
          models: [],
          errorMessage: "Chưa có Gemini API Key để kiểm tra.",
        };
      }
      response = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      );
      if (response.ok) {
        const json = (await response.json()) as GeminiModelsResponse;
        models = normalizeGeminiModels(json);
      }
    } else if (provider === "openai") {
      if (!apiKey) {
        return {
          ok: false,
          provider,
          statusCode: 400,
          latencyMs: 0,
          models: [],
          errorMessage: "Chưa có OpenAI API Key để kiểm tra.",
        };
      }
      const root = (baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
      response = await fetchWithTimeout(`${root}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (response.ok) {
        const json = (await response.json()) as OpenAiModelsResponse;
        models = normalizeOpenAiModels(json);
      }
    } else if (provider === "anthropic") {
      if (!apiKey) {
        return {
          ok: false,
          provider,
          statusCode: 400,
          latencyMs: 0,
          models: [],
          errorMessage: "Chưa có Anthropic API Key để kiểm tra.",
        };
      }
      response = await fetchWithTimeout("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
      });
      if (response.ok) {
        const json = (await response.json()) as AnthropicModelsResponse;
        models = normalizeAnthropicModels(json);
      }
    } else {
      const root = (baseUrl || "http://127.0.0.1:11434").replace(/\/$/, "");
      response = await fetchWithTimeout(`${root}/api/tags`);
      if (response.ok) {
        const json = (await response.json()) as OllamaTagsResponse;
        models = normalizeOllamaModels(json);
      }
    }

    const latencyMs = Date.now() - startedAt;
    if (!response.ok) {
      return {
        ok: false,
        provider,
        statusCode: response.status,
        latencyMs,
        models: [],
        errorMessage: `Nhà cung cấp trả về lỗi HTTP ${response.status}. Kiểm tra lại API Key hoặc Endpoint.`,
      };
    }

    return {
      ok: true,
      provider,
      statusCode: response.status,
      latencyMs,
      models,
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const isAbort =
      error instanceof DOMException && error.name === "AbortError";
    return {
      ok: false,
      provider,
      statusCode: isAbort ? 504 : 503,
      latencyMs,
      models: [],
      errorMessage: isAbort
        ? "Quá thời gian kết nối (10s)."
        : error instanceof Error
          ? error.message
          : "Không kết nối được tới nhà cung cấp.",
    };
  }
}

/**
 * Gửi request tối thiểu thật (Live Model Probe) để kiểm chứng model
 * thực sự khả dụng với API Key đang lưu trong DB.
 */
export async function verifySingleModel(input: {
  provider: AiProviderId;
  modelId: string;
  capabilities: DiscoveredModelCapability[];
  apiKey?: string | null;
  baseUrl?: string | null;
}): Promise<ModelProbeResult> {
  const startedAt = Date.now();
  const verifiedAt = new Date().toISOString();
  const { provider, modelId, capabilities, apiKey, baseUrl } = input;
  const isEmbedding = capabilities.includes("embedding");

  if (provider !== "ollama" && !apiKey) {
    return {
      ok: false,
      provider,
      modelId,
      statusCode: 400,
      latencyMs: 0,
      verifyStatus: "failed",
      errorMessage: "Chưa cấu hình API Key trong Database cho Provider này.",
      verifiedAt,
    };
  }

  try {
    let response: Response;

    if (provider === "gemini") {
      const encodedModel = encodeURIComponent(modelId);
      if (isEmbedding) {
        response = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:embedContent?key=${encodeURIComponent(apiKey!)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: { parts: [{ text: "com" }] },
              taskType: "SEMANTIC_SIMILARITY",
              outputDimensionality: 768,
            }),
          },
          PROBE_TIMEOUT_MS,
        );
      } else {
        response = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent?key=${encodeURIComponent(apiKey!)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: 'Return JSON: {"ok":true}' }] }],
              generationConfig: {
                maxOutputTokens: 16,
                responseMimeType: "application/json",
              },
            }),
          },
          PROBE_TIMEOUT_MS,
        );
      }
    } else if (provider === "openai") {
      const root = (baseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
      if (isEmbedding) {
        response = await fetchWithTimeout(
          `${root}/embeddings`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey!}`,
            },
            body: JSON.stringify({ model: modelId, input: "com" }),
          },
          PROBE_TIMEOUT_MS,
        );
      } else {
        response = await fetchWithTimeout(
          `${root}/chat/completions`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey!}`,
            },
            body: JSON.stringify({
              model: modelId,
              max_tokens: 16,
              messages: [
                { role: "user", content: 'Return JSON: {"ok":true}' },
              ],
            }),
          },
          PROBE_TIMEOUT_MS,
        );
      }
    } else if (provider === "anthropic") {
      response = await fetchWithTimeout(
        "https://api.anthropic.com/v1/messages",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey!,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: modelId,
            max_tokens: 16,
            messages: [{ role: "user", content: 'Return JSON: {"ok":true}' }],
          }),
        },
        PROBE_TIMEOUT_MS,
      );
    } else {
      const root = (baseUrl || "http://127.0.0.1:11434").replace(/\/$/, "");
      if (isEmbedding) {
        response = await fetchWithTimeout(
          `${root}/api/embeddings`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: modelId, prompt: "com" }),
          },
          PROBE_TIMEOUT_MS,
        );
      } else {
        response = await fetchWithTimeout(
          `${root}/api/generate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: modelId,
              prompt: '{"ok":true}',
              stream: false,
            }),
          },
          PROBE_TIMEOUT_MS,
        );
      }
    }

    const latencyMs = Date.now() - startedAt;
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errJson = (await response.json()) as {
          error?: { message?: string } | string;
        };
        const msg =
          typeof errJson.error === "string"
            ? errJson.error
            : errJson.error?.message;
        if (msg) detail = `HTTP ${response.status}: ${msg.slice(0, 140)}`;
      } catch {
        // Ignore parse error
      }
      return {
        ok: false,
        provider,
        modelId,
        statusCode: response.status,
        latencyMs,
        verifyStatus: "failed",
        errorMessage: detail,
        verifiedAt,
      };
    }

    return {
      ok: true,
      provider,
      modelId,
      statusCode: response.status,
      latencyMs,
      verifyStatus: "verified",
      errorMessage: null,
      verifiedAt,
    };
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    const isAbort =
      error instanceof DOMException && error.name === "AbortError";
    return {
      ok: false,
      provider,
      modelId,
      statusCode: isAbort ? 504 : 503,
      latencyMs,
      verifyStatus: "failed",
      errorMessage: isAbort
        ? "Quá thời gian kiểm thử (12s)."
        : error instanceof Error
          ? error.message.slice(0, 140)
          : "Không kết nối được tới model.",
      verifiedAt,
    };
  }
}
