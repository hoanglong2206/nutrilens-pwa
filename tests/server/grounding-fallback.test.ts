import { describe, expect, it } from "bun:test";
import {
  cosineSimilarity,
  EMBEDDING_DIMENSION,
  embedTextsBatch,
  formatVectorSqlLiteral,
  l2Normalize,
} from "@/server/infrastructure/ai/gemini-embedding.adapter";
import {
  GEMINI_TOP_LEVEL_PROPERTY_ORDERING,
  geminiItemSchema,
} from "@/server/infrastructure/ai/gemini-vision.adapter";
import { selectBestJaccardMatch } from "@/server/infrastructure/repositories/food-catalog.repository";

describe("grounding & AI pipeline helpers", () => {
  it("forces visualReasoning as the first property in Gemini responseSchema ordering", () => {
    expect(GEMINI_TOP_LEVEL_PROPERTY_ORDERING[0]).toBe("visualReasoning");
    expect([...GEMINI_TOP_LEVEL_PROPERTY_ORDERING]).toEqual([
      "visualReasoning",
      "mealTitle",
      "items",
      "suggestedHiddenCalories",
    ]);
  });

  it("sanitizes minGrams <= estimatedGrams <= maxGrams in geminiItemSchema", () => {
    const parsed = geminiItemSchema.parse({
      name: "Cơm tấm trắng",
      foodGroup: "carb",
      cookingMethod: "steamed",
      estimatedGrams: 160,
      minGrams: 200, // swapped
      maxGrams: 140, // swapped
      kcal: 211,
      proteinG: 4.5,
      carbsG: 46,
      fatG: 0.5,
      confidence: 92,
    });

    expect(parsed.minGrams).toBeLessThanOrEqual(parsed.estimatedGrams);
    expect(parsed.maxGrams).toBeGreaterThanOrEqual(parsed.estimatedGrams);
  });

  it("rejects confusable false positives in Jaccard fallback", () => {
    const catalog = [
      { normalizedKey: "banh mi thit cha", nameVi: "Bánh mì thịt chả" },
      { normalizedKey: "com ga xoi mo bo da", nameVi: "Cơm gà xối mỡ (bỏ da)" },
      { normalizedKey: "suon cot let nuong", nameVi: "Sườn cốt lết nướng" },
    ];

    expect(selectBestJaccardMatch("bánh mì ốp la", catalog)).toBeNull();
    expect(selectBestJaccardMatch("cơm gà luộc", catalog)).toBeNull();
  });

  it("normalizes vectors and formats 768-dim SQL vector literal safely", () => {
    const vec = Array.from({ length: EMBEDDING_DIMENSION }, (_, i) =>
      i === 0 ? 3 : i === 1 ? 4 : 0,
    );
    const norm = l2Normalize(vec);
    expect(norm[0]).toBeCloseTo(0.6, 5);
    expect(norm[1]).toBeCloseTo(0.8, 5);
    expect(cosineSimilarity(norm, vec)).toBeCloseTo(1, 5);

    const literal = formatVectorSqlLiteral(norm);
    expect(literal.startsWith("[0.600000,0.800000,")).toBe(true);
    expect(literal.endsWith("]")).toBe(true);

    expect(() => formatVectorSqlLiteral([0.1, 0.2])).toThrow();
  });

  it("returns null gracefully when apiKey is missing (embedding fallback)", async () => {
    const result = await embedTextsBatch(["sườn nướng", "cơm tấm"], {
      apiKey: null,
    });
    expect(result).toBeNull();
  });
});

