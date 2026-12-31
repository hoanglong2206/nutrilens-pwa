import { describe, expect, it } from "bun:test";
import { resolveHiddenCalories } from "@/domain/hidden-calorie-rules";

describe("hidden-calorie-rules", () => {
  it("adds deterministic stir-fried oil when eating out and AI omitted it", () => {
    const result = resolveHiddenCalories({
      aiSuggested: [],
      items: [{ name: "Rau muống xào tỏi", cookingMethod: "stir_fried" }],
      contextTags: ["Ăn ngoài quán"],
      autoHiddenCalorie: true,
    });

    const oil = result.find((item) => item.name.includes("Dầu ăn"));
    expect(oil).toBeDefined();
    expect(oil?.defaultSelected).toBe(true);
    expect(oil?.kcal).toBe(88);
  });

  it("scales oil by 1.3x when 'Nhiều dầu / Chiên' tag is active", () => {
    const result = resolveHiddenCalories({
      aiSuggested: [],
      items: [{ name: "Gà chiên giòn", cookingMethod: "deep_fried" }],
      contextTags: ["Ăn ngoài quán", "Nhiều dầu / Chiên"],
      autoHiddenCalorie: true,
    });

    const oil = result.find((item) => item.name.includes("Dầu chiên"));
    expect(oil).toBeDefined();
    expect(oil?.estimatedGrams).toBe(10); // round(8 * 1.3)
    expect(oil?.kcal).toBe(92); // round(71 * 1.3)
  });

  it("does not duplicate oil when AI already detected it", () => {
    const result = resolveHiddenCalories({
      aiSuggested: [
        {
          name: "Dầu ăn xào",
          amountLabel: "1 thìa",
          estimatedGrams: 12,
          kcal: 106,
          proteinG: 0,
          carbsG: 0,
          fatG: 12,
          confidence: 82,
        },
      ],
      items: [{ name: "Thịt bò xào hành", cookingMethod: "stir_fried" }],
      contextTags: ["Ăn ngoài quán"],
      autoHiddenCalorie: true,
    });

    const oilItems = result.filter((item) =>
      item.name.toLowerCase().includes("dầu"),
    );
    expect(oilItems).toHaveLength(1);
    expect(oilItems[0].kcal).toBe(106);
  });

  it("keeps broth unselected by default and respects autoHiddenCalorie=false", () => {
    const result = resolveHiddenCalories({
      aiSuggested: [],
      items: [
        { name: "Phở bò tái", cookingMethod: "broth" },
        { name: "Sườn cốt lết nướng", cookingMethod: "grilled" },
      ],
      contextTags: ["Ăn ngoài quán"],
      autoHiddenCalorie: false,
    });

    expect(result.every((item) => item.defaultSelected === false)).toBe(true);
  });
});

