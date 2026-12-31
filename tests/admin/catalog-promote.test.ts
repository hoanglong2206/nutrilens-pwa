import { describe, expect, test } from "bun:test";
import { prepareCatalogPromotion } from "@/domain/catalog-promote";

describe("UserFoodCatalog -> FoodCatalog promotion normalization", () => {
  test("passes valid Vietnamese food and normalizes key + category", () => {
    const result = prepareCatalogPromotion({
      nameVi: "  Sườn cốt lết nướng  ",
      foodGroup: "protein",
      defaultGrams: 120.4,
      kcalPer100g: 235,
      proteinPer100g: 26,
      carbsPer100g: 4,
      fatPer100g: 13,
    });

    expect(result.nameVi).toBe("Sườn cốt lết nướng");
    expect(result.normalizedKey).toBe("suon cot let nuong");
    expect(result.category).toBe("Đạm động vật");
    expect(result.defaultGrams).toBe(120);
    expect(result.isHiddenFat).toBe(false);
    expect(result.validation.isSafeForUserCatalog).toBe(true);
  });

  test("auto-corrects hallucinated kcal via Atwater check when macros are valid", () => {
    const result = prepareCatalogPromotion({
      nameVi: "Gà nướng mật ong",
      foodGroup: "protein",
      kcalPer100g: 390, // Atwater = 26*4 + 8*4 + 7*9 = 199
      proteinPer100g: 26,
      carbsPer100g: 8,
      fatPer100g: 7,
    });

    expect(result.validation.wasCorrected).toBe(true);
    expect(result.kcalPer100g).toBe(199);
    expect(result.validation.isSafeForUserCatalog).toBe(true);
  });

  test("rejects physically impossible empty protein item", () => {
    expect(() =>
      prepareCatalogPromotion({
        nameVi: "Thịt lỗi",
        foodGroup: "protein",
        kcalPer100g: 0,
        proteinPer100g: 0,
        carbsPer100g: 0,
        fatPer100g: 0,
      }),
    ).toThrow();
  });

  test("marks fat_sauce items as hidden fat", () => {
    const result = prepareCatalogPromotion({
      nameVi: "Mỡ hành",
      foodGroup: "fat_sauce",
      kcalPer100g: 880,
      proteinPer100g: 0,
      carbsPer100g: 2,
      fatPer100g: 97,
    });

    expect(result.isHiddenFat).toBe(true);
    expect(result.category).toBe("Calo ẩn");
  });
});
