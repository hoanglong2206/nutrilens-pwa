"use client";

import { CheckCircle2, Coffee, Droplets } from "lucide-react";
import { useState } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import {
  CalorieProgressRing,
  ContextTagChip,
  MacroProgressBars,
  MealCard,
  PortionMultiplier,
  SegmentedControl,
} from "@/components/nutrition";
import {
  calculateNutritionFromItems,
  type MealIngredientItem,
  type PortionMultiplierValue,
} from "@/domain/nutrition";

const DAILY_GOALS = {
  calories: 2200,
  protein: 160,
  carbs: 220,
  fat: 70,
} as const;

const SWATCHES = [
  { name: "Nền", hex: "#F7F8FA", bgClass: "bg-[#F7F8FA] border border-[#EAECEF]" },
  { name: "Thẻ", hex: "#FFFFFF", bgClass: "bg-white border border-[#EAECEF]" },
  { name: "Chủ đạo", hex: "#10B981", bgClass: "bg-[#10B981]" },
  { name: "Đạm", hex: "#4F46E5", bgClass: "bg-[#4F46E5]" },
  { name: "Tinh bột", hex: "#F59E0B", bgClass: "bg-[#F59E0B]" },
  { name: "Chất béo", hex: "#F43F5E", bgClass: "bg-[#F43F5E]" },
] as const;

const CONTEXT_TAGS = [
  "Ăn ngoài quán",
  "Ít cơm",
  "Nhiều dầu / Chiên",
  "Giàu đạm",
  "Có nước sốt",
] as const;

function makeFoodThumbnail(emoji: string, bg: string, ring: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 112 112"><rect width="112" height="112" rx="24" fill="${bg}"/><circle cx="56" cy="56" r="36" fill="${ring}"/><text x="56" y="69" font-size="40" text-anchor="middle">${emoji}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const COM_TAM_ITEMS: readonly MealIngredientItem[] = [
  {
    id: "suon-nuong",
    name: "Sườn cốt lết nướng",
    amountLabel: "170g",
    calories: 307,
    protein: 34,
    carbs: 0,
    fat: 19,
    confidence: 96,
  },
  {
    id: "com-tam",
    name: "Cơm tấm trắng",
    amountLabel: "160g",
    calories: 208,
    protein: 6,
    carbs: 56,
    fat: 0,
    confidence: 95,
  },
  {
    id: "mo-hanh",
    name: "Mỡ hành & dầu phết",
    amountLabel: "1 thìa",
    calories: 125,
    protein: 2,
    carbs: 12,
    fat: 3,
    confidence: 82,
    isHiddenFat: true,
  },
];

interface SampleMeal {
  id: string;
  title: string;
  mealSlot: string;
  time: string;
  confidence?: number;
  imageUrl?: string;
  items: readonly MealIngredientItem[];
}

const SAMPLE_TODAY_MEALS: readonly SampleMeal[] = [
  {
    id: "com-tam-suon",
    title: "Cơm tấm sườn nướng",
    mealSlot: "Trưa",
    time: "12:20",
    confidence: 96,
    imageUrl: makeFoodThumbnail("🍛", "#FFF7ED", "#FFEDD5"),
    items: COM_TAM_ITEMS,
  },
  {
    id: "pho-bo-tai",
    title: "Phở bò tái ít bánh",
    mealSlot: "Sáng",
    time: "07:45",
    imageUrl: makeFoodThumbnail("🍜", "#ECFDF5", "#D1FAE5"),
    items: [
      {
        id: "bo-tai-nuoc-dung",
        name: "Thịt bò tái & nước dùng",
        amountLabel: "220g",
        calories: 238,
        protein: 28,
        carbs: 4,
        fat: 11,
      },
      {
        id: "banh-pho",
        name: "Bánh phở tươi",
        amountLabel: "130g",
        calories: 192,
        protein: 4,
        carbs: 44,
        fat: 0,
      },
    ],
  },
  {
    id: "sua-tuoi-chuoi",
    title: "Sữa tươi & chuối",
    mealSlot: "Ăn nhẹ",
    time: "16:00",
    items: [
      {
        id: "sua-tuoi",
        name: "Sữa tươi không đường",
        amountLabel: "220ml",
        calories: 145,
        protein: 11,
        carbs: 10,
        fat: 11,
      },
      {
        id: "chuoi",
        name: "Chuối chín",
        amountLabel: "110g",
        calories: 105,
        protein: 1,
        carbs: 18,
        fat: 0,
      },
    ],
  },
  {
    id: "uc-ga-ap-chao",
    title: "Ức gà áp chảo & trứng",
    mealSlot: "Tối",
    time: "19:10",
    imageUrl: makeFoodThumbnail("🥗", "#EEF2FF", "#E0E7FF"),
    items: [
      {
        id: "uc-ga",
        name: "Ức gà áp chảo",
        amountLabel: "180g",
        calories: 260,
        protein: 49,
        carbs: 0,
        fat: 6,
      },
      {
        id: "khoai-trung",
        name: "Khoai lang & trứng gà",
        amountLabel: "180g",
        calories: 260,
        protein: 7,
        carbs: 42,
        fat: 8,
      },
    ],
  },
];

const HISTORY_REPEAT_MEAL: SampleMeal = {
  id: "bun-bo-hue",
  title: "Bún bò Huế tái nạm",
  mealSlot: "Trưa",
  time: "12:30",
  imageUrl: makeFoodThumbnail("🍲", "#FFF1F2", "#FFE4E6"),
  items: [
    {
      id: "bo-tai-nam",
      name: "Bò tái nạm & nước lèo",
      amountLabel: "260g",
      calories: 342,
      protein: 32,
      carbs: 6,
      fat: 19,
    },
    {
      id: "bun-tuoi",
      name: "Bún tươi",
      amountLabel: "180g",
      calories: 248,
      protein: 4,
      carbs: 56,
      fat: 0,
    },
  ],
};

export function UiKitShowcase() {
  const [ringMode, setRingMode] = useState<"active" | "empty">("active");
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "Ăn ngoài quán",
    "Ít cơm",
  ]);
  const [multiplier, setMultiplier] = useState<PortionMultiplierValue>(1);
  const [journalTab, setJournalTab] = useState<"history" | "favorites">(
    "history",
  );
  const [rangeTab, setRangeTab] = useState<"7d" | "30d" | "90d">("7d");
  const [repeatedCount, setRepeatedCount] = useState(0);

  // Tính động toàn bộ số liệu bữa ăn từ mảng `items` (không hardcode tổng)
  const computedMeals = SAMPLE_TODAY_MEALS.map((meal) => ({
    ...meal,
    totals: calculateNutritionFromItems(meal.items),
  }));

  const dailyTotals =
    ringMode === "empty"
      ? { calories: 0, protein: 0, carbs: 0, fat: 0 }
      : calculateNutritionFromItems(computedMeals.map((m) => m.totals));

  const remainingCalories = Math.max(
    0,
    DAILY_GOALS.calories - dailyTotals.calories,
  );
  const goalPct = Math.round(
    (dailyTotals.calories / DAILY_GOALS.calories) * 100,
  );

  const scaledPortionTotals = calculateNutritionFromItems(
    COM_TAM_ITEMS,
    multiplier,
  );

  const repeatMealTotals = calculateNutritionFromItems(
    HISTORY_REPEAT_MEAL.items,
  );

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  return (
    <MobileShell
      activeTab="today"
      header={
        <header className="sticky top-0 z-20 border-b border-[#EAECEF] bg-[#F7F8FA]/95 px-4 pb-3 pt-safe backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex flex-col">
              <span className="text-[12px] leading-[14px] font-semibold tracking-[0.4px] text-[#006C49] uppercase tabular-nums">
                iOS PWA · 390×844
              </span>
              <h1 className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A]">
                NutriLens UI Kit
              </h1>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[12px] leading-[14px] font-semibold text-[#006C49]">
              <span
                className="size-2 rounded-full bg-[#10B981]"
                aria-hidden="true"
              />
              <span>Vùng an toàn</span>
            </span>
          </div>
        </header>
      }
      mainClassName="gap-6"
    >
      {/* 1. Màu sắc & Chữ viết */}
      <section aria-labelledby="sec-tokens" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2
            id="sec-tokens"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            1. Màu sắc & Chữ viết
          </h2>
          <span className="text-[12px] leading-4 font-medium text-[#64748B]">
            Inter · tabular-nums
          </span>
        </div>

        <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="grid grid-cols-3 gap-2.5">
            {SWATCHES.map((swatch) => (
              <div key={swatch.hex} className="flex flex-col gap-1">
                <div className={`h-10 rounded-[12px] ${swatch.bgClass}`} />
                <span className="text-[12px] leading-[14px] font-semibold text-[#0F172A]">
                  {swatch.name}
                </span>
                <span className="text-[12px] leading-[14px] font-medium text-[#64748B] tabular-nums">
                  {swatch.hex}
                </span>
              </div>
            ))}
          </div>

          <div className="h-px bg-[#EAECEF]" />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[32px] leading-[36px] font-bold tracking-[-0.5px] text-[#0F172A] tabular-nums">
                1,840 kcal
              </span>
              <span className="text-[12px] leading-[14px] font-semibold text-[#64748B] tabular-nums">
                Lớn · 32px
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[20px] leading-[26px] font-semibold tracking-[-0.25px] text-[#0F172A]">
                Cân bằng dinh dưỡng
              </span>
              <span className="text-[12px] leading-[14px] font-semibold text-[#64748B] tabular-nums">
                Tiêu đề · 20px
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[15px] leading-5 font-semibold tracking-[-0.1px] text-[#0F172A]">
                Cơm tấm sườn nướng
              </span>
              <span className="text-[12px] leading-[14px] font-semibold text-[#64748B] tabular-nums">
                Món ăn · 15px
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[14px] leading-5 text-[#64748B]">
                Chữ rõ nét, dễ đọc nhanh
              </span>
              <span className="text-[12px] leading-[14px] font-semibold text-[#64748B] tabular-nums">
                Nội dung · 14px
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
                142g / 160g · Khớp 96%
              </span>
              <span className="text-[12px] leading-[14px] font-semibold text-[#64748B] tabular-nums">
                Nhãn · 12px
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* 2. CalorieProgressRing & MacroProgressBars */}
      <section aria-labelledby="sec-macros" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="sec-macros"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            2. Vòng Calo & Đa lượng
          </h2>
          <SegmentedControl
            ariaLabel="Trạng thái dữ liệu vòng Calo"
            variant="emerald"
            size="sm"
            value={ringMode}
            onChange={setRingMode}
            options={[
              { value: "active", label: `${goalPct || 84}%` },
              { value: "empty", label: "0% Trống" },
            ]}
          />
        </div>

        <article className="flex flex-col gap-4 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex items-center gap-4">
            <CalorieProgressRing
              consumed={dailyTotals.calories}
              target={DAILY_GOALS.calories}
            />

            <div className="flex flex-1 flex-col gap-2">
              <div className="flex flex-col">
                <span className="text-[12px] leading-4 font-medium text-[#64748B]">
                  Còn lại
                </span>
                <span className="text-[24px] leading-[30px] font-bold tracking-[-0.4px] text-[#0F172A] tabular-nums">
                  {remainingCalories.toLocaleString("en-US")} kcal
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 border-t border-[#EAECEF] pt-1.5">
                <span className="text-[12px] leading-[14px] font-medium text-[#64748B]">
                  Mục tiêu ngày:
                </span>
                <span className="text-[12px] leading-4 font-semibold text-[#0F172A] tabular-nums">
                  {DAILY_GOALS.calories.toLocaleString("en-US")} kcal
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-[#EAECEF] pt-3">
            <MacroProgressBars
              protein={{
                current: dailyTotals.protein,
                target: DAILY_GOALS.protein,
              }}
              carbs={{
                current: dailyTotals.carbs,
                target: DAILY_GOALS.carbs,
              }}
              fat={{
                current: dailyTotals.fat,
                target: DAILY_GOALS.fat,
              }}
            />
          </div>
        </article>
      </section>

      {/* 3. SegmentedControl */}
      <section aria-labelledby="sec-segmented" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2
            id="sec-segmented"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            3. Thanh chuyển đổi
          </h2>
          <span className="text-[12px] leading-4 font-medium text-[#64748B]">
            Pill 9999px
          </span>
        </div>

        <article className="flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] leading-4 font-medium text-[#64748B]">
              Chuyển chế độ Nhật ký
            </span>
            <SegmentedControl
              ariaLabel="Chế độ xem nhật ký"
              value={journalTab}
              onChange={setJournalTab}
              options={[
                { value: "history", label: "Lịch sử" },
                { value: "favorites", label: "Món quen" },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#EAECEF] pt-3">
            <span className="text-[12px] leading-4 font-medium text-[#64748B]">
              Khung thời gian
            </span>
            <SegmentedControl
              ariaLabel="Khoảng thời gian thống kê"
              variant="emerald"
              size="sm"
              value={rangeTab}
              onChange={setRangeTab}
              options={[
                { value: "7d", label: "7 ngày" },
                { value: "30d", label: "30 ngày" },
                { value: "90d", label: "90 ngày" },
              ]}
            />
          </div>
        </article>
      </section>

      {/* 4. ContextTagChip */}
      <section aria-labelledby="sec-chips" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2
            id="sec-chips"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            4. Thẻ ngữ cảnh
          </h2>
          <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
            Đã chọn {selectedTags.length}
          </span>
        </div>

        <article className="flex flex-wrap items-center gap-2 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          {CONTEXT_TAGS.map((tag) => (
            <ContextTagChip
              key={tag}
              label={tag}
              selected={selectedTags.includes(tag)}
              onToggle={() => toggleTag(tag)}
            />
          ))}
        </article>
      </section>

      {/* 5. PortionMultiplier + Dynamic Items Calculation */}
      <section aria-labelledby="sec-portion" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2
            id="sec-portion"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            5. Hệ số khẩu phần
          </h2>
          <span className="text-[13px] leading-4 font-semibold text-[#006C49] tabular-nums">
            {scaledPortionTotals.calories.toLocaleString("en-US")} kcal
          </span>
        </div>

        <article className="flex flex-col gap-3.5 rounded-[20px] border border-[#EAECEF] bg-white p-4 shadow-card">
          <PortionMultiplier value={multiplier} onChange={setMultiplier} />

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[12px] bg-[#F2EFFF] px-2 py-2">
              <span className="block text-[12px] leading-[14px] font-semibold text-[#0F0069]">
                Đạm
              </span>
              <span className="text-[15px] leading-5 font-semibold text-[#0F0069] tabular-nums">
                {scaledPortionTotals.protein}g
              </span>
            </div>
            <div className="rounded-[12px] bg-[#FFEEDE] px-2 py-2">
              <span className="block text-[12px] leading-[14px] font-semibold text-[#2A1700]">
                Tinh bột
              </span>
              <span className="text-[15px] leading-5 font-semibold text-[#2A1700] tabular-nums">
                {scaledPortionTotals.carbs}g
              </span>
            </div>
            <div className="rounded-[12px] bg-[#FFECEC] px-2 py-2">
              <span className="block text-[12px] leading-[14px] font-semibold text-[#40000D]">
                Chất béo
              </span>
              <span className="text-[15px] leading-5 font-semibold text-[#40000D] tabular-nums">
                {scaledPortionTotals.fat}g
              </span>
            </div>
          </div>

          <div className="divide-y divide-[#EAECEF] border-t border-[#EAECEF] pt-1">
            {COM_TAM_ITEMS.map((item) => {
              const scaledItem = calculateNutritionFromItems([item], multiplier);
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 py-2.5 first:pt-2 last:pb-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[14px] leading-5 font-semibold text-[#0F172A]">
                        {item.name}
                      </span>
                      {item.isHiddenFat ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFECEC] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#40000D]">
                          <Droplets className="size-3" aria-hidden="true" />
                          <span>Calo ẩn</span>
                        </span>
                      ) : null}
                      {typeof item.confidence === "number" ? (
                        item.confidence >= 90 ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#006C49] tabular-nums">
                            <CheckCircle2
                              className="size-3 text-[#10B981]"
                              aria-hidden="true"
                            />
                            <span>{item.confidence}%</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-[#FFEEDE] px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-[#2A1700] tabular-nums">
                            {item.confidence}% ước tính
                          </span>
                        )
                      ) : null}
                    </div>
                    <span className="shrink-0 text-[14px] leading-5 font-semibold text-[#0F172A] tabular-nums">
                      {scaledItem.calories} kcal
                    </span>
                  </div>
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] leading-4 text-[#64748B] tabular-nums">
                    <span className="whitespace-nowrap">{item.amountLabel}</span>
                    <span aria-hidden="true">•</span>
                    <span className="whitespace-nowrap">
                      Đạm {scaledItem.protein}g
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className="whitespace-nowrap">
                      Tinh bột {scaledItem.carbs}g
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className="whitespace-nowrap">
                      Chất béo {scaledItem.fat}g
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* 6. MealCard (Biến thể > và ↻ Ăn lại) */}
      <section aria-labelledby="sec-mealcards" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2
            id="sec-mealcards"
            className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
          >
            6. Thẻ bữa ăn
          </h2>
          <span className="text-[12px] leading-4 font-medium text-[#64748B] tabular-nums">
            {repeatedCount > 0
              ? `Đã ăn lại +${repeatedCount} lần`
              : "56×56 · Bo góc 16px"}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <MealCard
            title={computedMeals[0].title}
            mealSlot={computedMeals[0].mealSlot}
            time={computedMeals[0].time}
            confidence={computedMeals[0].confidence}
            imageUrl={computedMeals[0].imageUrl}
            calories={computedMeals[0].totals.calories}
            protein={computedMeals[0].totals.protein}
            carbs={computedMeals[0].totals.carbs}
            fat={computedMeals[0].totals.fat}
            actionType="chevron"
          />

          <MealCard
            title={computedMeals[2].title}
            mealSlot={computedMeals[2].mealSlot}
            time={computedMeals[2].time}
            fallbackIcon={<Coffee className="size-6 text-[#006C49]" />}
            calories={computedMeals[2].totals.calories}
            protein={computedMeals[2].totals.protein}
            carbs={computedMeals[2].totals.carbs}
            fat={computedMeals[2].totals.fat}
            actionType="chevron"
          />

          <MealCard
            title={HISTORY_REPEAT_MEAL.title}
            mealSlot={HISTORY_REPEAT_MEAL.mealSlot}
            time={HISTORY_REPEAT_MEAL.time}
            imageUrl={HISTORY_REPEAT_MEAL.imageUrl}
            calories={repeatMealTotals.calories}
            protein={repeatMealTotals.protein}
            carbs={repeatMealTotals.carbs}
            fat={repeatMealTotals.fat}
            actionType="repeat"
            onRepeat={() => setRepeatedCount((c) => c + 1)}
          />
        </div>
      </section>

      {/* 7. BottomTabBar Info */}
      <section aria-labelledby="sec-nav" className="flex flex-col gap-1">
        <h2
          id="sec-nav"
          className="text-[17px] leading-[22px] font-semibold tracking-[-0.15px] text-[#0F172A]"
        >
          7. Thanh điều hướng & Nút Chụp
        </h2>
        <p className="text-[13px] leading-[18px] text-[#64748B]">
          Cố định 5 mục dưới cùng màn hình với lớp kính mờ, vùng an toàn iOS và
          nút Chụp màu ngọc lục bảo nổi bật ở trung tâm.
        </p>
      </section>
    </MobileShell>
  );
}
