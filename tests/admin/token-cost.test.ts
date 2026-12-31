import { describe, expect, test } from "bun:test";
import {
  estimateScanCostUsd,
  getEstimatedModelPricing,
} from "@/server/infrastructure/ai/runtime-ai-config";

describe("Token cost estimation", () => {
  test("computes Gemini 2.5 Flash cost accurately including embedding tokens", () => {
    const pricing = getEstimatedModelPricing("gemini-2.5-flash");
    expect(pricing.inputPer1M).toBe(0.15);
    expect(pricing.outputPer1M).toBe(0.6);

    const cost = estimateScanCostUsd({
      modelId: "gemini-2.5-flash",
      inputTokens: 1000,
      outputTokens: 500,
      embeddingTokens: 100,
    });
    // 1000/1e6 * 0.15 + 500/1e6 * 0.60 + 100/1e6 * 0.15 = 0.00015 + 0.0003 + 0.000015 = 0.000465
    expect(cost).toBeCloseTo(0.000465, 6);
  });

  test("computes OpenAI gpt-4o cost accurately", () => {
    const pricing = getEstimatedModelPricing("gpt-4o");
    expect(pricing.inputPer1M).toBe(2.5);
    expect(pricing.outputPer1M).toBe(10);

    const cost = estimateScanCostUsd({
      modelId: "gpt-4o",
      inputTokens: 1000,
      outputTokens: 400,
    });
    // 0.0025 + 0.004 = 0.0065
    expect(cost).toBeCloseTo(0.0065, 6);
  });

  test("falls back safely for unknown model IDs", () => {
    const pricing = getEstimatedModelPricing("custom-unknown-vision-v9");
    expect(pricing.inputPer1M).toBe(0.2);
    expect(pricing.outputPer1M).toBe(0.8);

    const cost = estimateScanCostUsd({
      modelId: "custom-unknown-vision-v9",
      inputTokens: 500,
      outputTokens: 500,
    });
    expect(cost).toBeCloseTo(0.0005, 6);
  });
});
