import { describe, expect, it } from "bun:test";
import { mergeFrequentPresets } from "@/domain/presets";

const SAMPLE_ITEM = {
  id: "i1",
  name: "Cơm trắng",
  amountLabel: "150g",
  calories: 195,
  protein: 4,
  carbs: 43,
  fat: 0,
};

describe("mergeFrequentPresets", () => {
  it("auto-creates presets only for meals eaten >= 2 times and sorts by frequency", () => {
    const merged = mergeFrequentPresets(
      [],
      [
        {
          id: "m1",
          title: "Phở bò tái",
          mealSlot: "breakfast",
          loggedAt: "2026-12-28T07:30:00Z",
          contextTags: ["Ăn ngoài quán"],
          items: [SAMPLE_ITEM],
        },
        {
          id: "m2",
          title: "pho bo tai",
          mealSlot: "breakfast",
          loggedAt: "2026-12-30T07:45:00Z",
          contextTags: ["Ăn ngoài quán"],
          items: [{ ...SAMPLE_ITEM, calories: 420 }],
        },
        {
          id: "m3",
          title: "Bún chả",
          mealSlot: "lunch",
          loggedAt: "2026-12-29T12:00:00Z",
          contextTags: [],
          items: [SAMPLE_ITEM],
        },
      ],
    );

    expect(merged).toHaveLength(1);
    expect(merged[0].source).toBe("auto");
    expect(merged[0].frequencyCount).toBe(2);
    expect(merged[0].items[0].calories).toBe(420); // latest snapshot
    expect(merged[0].placeTag).toBe("Quán quen");
  });

  it("merges pinned preset and auto frequency into 1 deduplicated card", () => {
    const merged = mergeFrequentPresets(
      [
        {
          id: "p1",
          title: "Cơm tấm sườn nướng",
          placeTag: "Quán Chị Ba",
          category: "local",
          items: [SAMPLE_ITEM],
        },
      ],
      [
        {
          id: "m1",
          title: "Cơm tấm sườn nướng",
          mealSlot: "lunch",
          loggedAt: "2026-12-28T12:00:00Z",
          contextTags: ["Ăn ngoài quán"],
          imageUrl: "/images/com_tam.jpg",
          items: [SAMPLE_ITEM],
        },
        {
          id: "m2",
          title: "com tam suon nuong",
          mealSlot: "lunch",
          loggedAt: "2026-12-29T12:15:00Z",
          contextTags: ["Ăn ngoài quán"],
          items: [SAMPLE_ITEM],
        },
      ],
    );

    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe("p1");
    expect(merged[0].source).toBe("pinned");
    expect(merged[0].frequencyCount).toBe(2);
    expect(merged[0].placeTag).toBe("Quán Chị Ba");
    expect(merged[0].imageUrl).toBe("/images/com_tam.jpg");
  });
});
