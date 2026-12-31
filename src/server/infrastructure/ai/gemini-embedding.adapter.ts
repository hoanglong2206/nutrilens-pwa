import { GoogleGenAI } from "@google/genai";

export const EMBEDDING_DIMENSION = 768;
export const EMBEDDING_TASK_TYPE = "SEMANTIC_SIMILARITY";
export const DEFAULT_EMBEDDING_TIMEOUT_MS = 1_500;

export function getEmbeddingModelName(model?: string | null): string {
  return model?.trim() || "gemini-embedding-001";
}

export function l2Normalize(values: readonly number[]): number[] {
  let sumSq = 0;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return values.map(() => 0);
  return values.map((v) => (Number.isFinite(v) ? v / norm : 0));
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Chuyển mảng float đã kiểm tra hữu hạn sang literal SQL `pgvector` an toàn.
 */
export function formatVectorSqlLiteral(vector: readonly number[]): string {
  if (vector.length !== EMBEDDING_DIMENSION) {
    throw new Error(
      `Vector phải có đúng ${EMBEDDING_DIMENSION} chiều (nhận ${vector.length}).`,
    );
  }
  const formatted = vector.map((n) => {
    if (!Number.isFinite(n)) {
      throw new Error("Vector chứa giá trị không hữu hạn (NaN/Infinity).");
    }
    return n.toFixed(6);
  });
  return `[${formatted.join(",")}]`;
}

export interface EmbedBatchOptions {
  timeoutMs?: number;
  apiKey?: string | null;
  model?: string | null;
}

/**
 * Sinh embedding theo batch trong 1 request duy nhất tới Gemini Embedding API.
 * Luôn truyền `taskType: "SEMANTIC_SIMILARITY"` và `outputDimensionality: 768`.
 * Trả về `null` khi lỗi / timeout / thiếu key để caller fallback an toàn.
 */
export async function embedTextsBatch(
  texts: readonly string[],
  options: EmbedBatchOptions = {},
): Promise<number[][] | null> {
  if (texts.length === 0) return [];

  const apiKey = options.apiKey?.trim();
  if (!apiKey) {
    return null;
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_EMBEDDING_TIMEOUT_MS;
  const model = getEmbeddingModelName(options.model);
  const ai = new GoogleGenAI({ apiKey });
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const requestPromise = ai.models.embedContent({
    model,
    contents: texts.map((text) => text.trim() || " "),
    config: {
      taskType: EMBEDDING_TASK_TYPE,
      outputDimensionality: EMBEDDING_DIMENSION,
      abortSignal: controller.signal,
    },
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new Error(`Gemini embedding timeout after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    const response = await Promise.race([requestPromise, timeoutPromise]);
    const embeddings = response.embeddings ?? [];
    if (embeddings.length !== texts.length) {
      console.warn(
        `[gemini-embedding] Số lượng vector trả về không khớp (${embeddings.length}/${texts.length}).`,
      );
      return null;
    }

    const result: number[][] = [];
    for (const entry of embeddings) {
      const values = entry.values;
      if (!values || values.length !== EMBEDDING_DIMENSION) {
        return null;
      }
      result.push(l2Normalize(values));
    }
    return result;
  } catch (error) {
    console.warn(
      "[gemini-embedding] Fallback sang normalizedKey/Jaccard do lỗi:",
      error instanceof Error ? error.message : String(error),
    );
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

