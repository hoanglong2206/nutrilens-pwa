import { describe, expect, it } from "bun:test";
import {
  computeAtwaterKcal,
  isPhysicallyValidForCatalog,
  validateDensityPer100g,
  validateMealItemMacros,
} from "@/domain/atwater-validator";

describe("atwater-validator", () => {
  it("keeps kcal unchanged when deviation from 4P+4C+9F is <= 15%", () => {
    // Sườn cốt lết nướng: 4*25.4 + 4*3.1 + 9*13.8 = 238.2 vs 246 (~3.3% diff)
    const res = validateDensityPer100g({
      kcalPer100g: 246,
      proteinPer100g: 25.4,
      carbsPer100g: 3.1,
      fatPer100g: 13.8,
      foodGroup: "protein",
      cookingMethod: "grilled",
    });

    expect(res.wasCorrected).toBe(false);
    expect(res.kcalPer100g).toBe(246);
    expect(res.isSafeForUserCatalog).toBe(true);
  });

  it("corrects kcal when LLM hallucinates > 15% deviation from Atwater", () => {
    // 4*20 + 4*10 + 9*5 = 165 kcal, LLM claimed 350 kcal
    const res = validateDensityPer100g({
      kcalPer100g: 350,
      proteinPer100g: 20,
      carbsPer100g: 10,
      fatPer100g: 5,
      foodGroup: "protein",
    });

    expect(res.wasCorrected).toBe(true);
    expect(res.kcalPer100g).toBe(165);
    expect(res.isSafeForUserCatalog).toBe(true);
  });

  it("scales macros proportionally when P + C + F > 100g per 100g", () => {
    const res = validateDensityPer100g({
      kcalPer100g: 600,
      proteinPer100g: 60,
      carbsPer100g: 40,
      fatPer100g: 20,
      foodGroup: "composite",
    });

    expect(res.wasCorrected).toBe(true);
    expect(res.proteinPer100g + res.carbsPer100g + res.fatPer100g).toBeLessThanOrEqual(
      100.1,
    );
  });

  it("enforces higher cap for stir_fried vegetables than boiled vegetables", () => {
    const boiled = validateDensityPer100g({
      kcalPer100g: 220,
      proteinPer100g: 3,
      carbsPer100g: 10,
      fatPer100g: 18.7, // 4*3 + 4*10 + 9*18.7 = 220.3
      foodGroup: "vegetable",
      cookingMethod: "boiled",
    });
    const stirFried = validateDensityPer100g({
      kcalPer100g: 220,
      proteinPer100g: 3,
      carbsPer100g: 10,
      fatPer100g: 18.7,
      foodGroup: "vegetable",
      cookingMethod: "stir_fried",
    });

    expect(boiled.kcalPer100g).toBeLessThanOrEqual(180);
    expect(boiled.wasCorrected).toBe(true);
    expect(stirFried.kcalPer100g).toBeCloseTo(220, 0);
    expect(stirFried.wasCorrected).toBe(false);
  });

  it("rejects physically impossible entries from UserFoodCatalog", () => {
    expect(
      isPhysicallyValidForCatalog(
        { kcalPer100g: 0, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 0 },
        "protein",
      ),
    ).toBe(false);

    expect(
      isPhysicallyValidForCatalog(
        { kcalPer100g: 950, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100 },
        "fat_sauce",
      ),
    ).toBe(false);
  });

  it("validates meal item totals consistently from grams", () => {
    const { macros, density } = validateMealItemMacros({
      grams: 150,
      macros: { calories: 500, protein: 6, carbs: 42, fat: 1 }, // real ~201 kcal
      foodGroup: "carb",
    });

    expect(density.wasCorrected).toBe(true);
    expect(macros.calories).toBeCloseTo(
      Math.round(computeAtwaterKcal(macros.protein, macros.carbs, macros.fat)),
      -1,
    );
  });
});

