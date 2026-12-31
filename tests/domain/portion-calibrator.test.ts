import { describe, expect, it } from "bun:test";
import {
  applyPortionBias,
  computePersonalBiasByGroup,
  computeTokenJaccard,
  getIngredientUncertaintyReason,
  isUncertainIngredient,
} from "@/domain/portion-calibrator";

describe("portion-calibrator", () => {
  it("does not compute bias when fewer than 3 samples exist for a group", () => {
    const bias = computePersonalBiasByGroup([
      { foodGroup: "carb", aiEstimatedGrams: 150, finalGrams: 200 },
      { foodGroup: "carb", aiEstimatedGrams: 160, finalGrams: 210 },
    ]);

    expect(bias.carb).toBeUndefined();
  });

  it("uses median ratio resistant to outliers and clamps to [0.75, 1.35]", () => {
    const bias = computePersonalBiasByGroup([
      { foodGroup: "carb", aiEstimatedGrams: 100, finalGrams: 120 },
      { foodGroup: "carb", aiEstimatedGrams: 100, finalGrams: 125 },
      { foodGroup: "carb", aiEstimatedGrams: 100, finalGrams: 230 }, // outlier
      { foodGroup: "protein", aiEstimatedGrams: 100, finalGrams: 180 },
      { foodGroup: "protein", aiEstimatedGrams: 100, finalGrams: 190 },
      { foodGroup: "protein", aiEstimatedGrams: 100, finalGrams: 200 },
      { foodGroup: "vegetable", aiEstimatedGrams: 100, finalGrams: 50 },
      { foodGroup: "vegetable", aiEstimatedGrams: 100, finalGrams: 55 },
      { foodGroup: "vegetable", aiEstimatedGrams: 100, finalGrams: 60 },
    ]);

    expect(bias.carb).toBe(1.25);
    expect(bias.protein).toBe(1.35); // clamped upper bound
    expect(bias.vegetable).toBe(0.75); // clamped lower bound
  });

  it("scales est/min/max while skipping fat_sauce and isHiddenFat items", () => {
    const calibrated = applyPortionBias({
      estimatedGrams: 150,
      minGrams: 130,
      maxGrams: 180,
      foodGroup: "carb",
      biasMap: { carb: 1.2 },
    });

    expect(calibrated.biasFactorApplied).toBe(1.2);
    expect(calibrated.calibratedGrams).toBe(180);
    expect(calibrated.calibratedMinGrams).toBe(156);
    expect(calibrated.calibratedMaxGrams).toBe(216);

    const skipped = applyPortionBias({
      estimatedGrams: 15,
      foodGroup: "fat_sauce",
      isHiddenFat: true,
      biasMap: { fat_sauce: 1.35 },
    });
    expect(skipped.biasFactorApplied).toBe(1);
    expect(skipped.calibratedGrams).toBe(15);
  });

  it("flags uncatalogued and wide-range ingredients as uncertain", () => {
    expect(
      getIngredientUncertaintyReason({
        groundingSource: "ai_atwater_checked",
        estimatedGrams: 120,
        minGrams: 110,
        maxGrams: 130,
      }),
    ).toBe("new");

    expect(
      getIngredientUncertaintyReason({
        groundingSource: "catalog",
        estimatedGrams: 200,
        minGrams: 150,
        maxGrams: 240, // (240-150)/200 = 0.45 >= 0.35
      }),
    ).toBe("wide-range");

    expect(
      isUncertainIngredient({
        groundingSource: "catalog",
        estimatedGrams: 150,
        minGrams: 135,
        maxGrams: 165, // (165-135)/150 = 0.20 < 0.35
      }),
    ).toBe(false);
  });

  it("separates confusable Vietnamese pairs with strict token Jaccard", () => {
    expect(
      computeTokenJaccard("banh mi op la", "banh mi thit cha"),
    ).toBeLessThan(0.67);
    expect(
      computeTokenJaccard("com ga luoc", "com ga xoi mo"),
    ).toBeLessThan(0.67);
    expect(
      computeTokenJaccard("com tam trang", "com tam trang"),
    ).toBe(1);
  });
});

