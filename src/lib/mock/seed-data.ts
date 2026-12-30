import { addDaysToDateKey, toLocalDateKey } from "@/domain/date";
import type { MealPreset, MealRecord, WeightLog } from "@/stores/useAppStore";

function atLocalTime(dateKey: string, hour: number, minute: number): string {
  const [y, m, d] = dateKey.split("-").map((v) => Number.parseInt(v, 10));
  return new Date(y, (m || 1) - 1, d || 1, hour, minute, 0, 0).toISOString();
}

function seedCreatedAt(referenceDate: Date, minutesAgo: number): string {
  return new Date(referenceDate.getTime() - minutesAgo * 60_000).toISOString();
}

/**
 * Tạo dữ liệu mẫu món ăn Việt Nam thực tế quanh ngày hiện tại.
 * Toàn bộ số liệu Calo/Đạm/Tinh bột/Chất béo của mỗi bữa sẽ được tính động
 * trực tiếp từ mảng `items` (Single Source of Truth).
 */
export function createSeedData(referenceDate = new Date()): {
  meals: MealRecord[];
  presets: MealPreset[];
  weightLogs: WeightLog[];
} {
  const todayKey = toLocalDateKey(referenceDate);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const twoDaysAgoKey = addDaysToDateKey(todayKey, -2);
  const threeDaysAgoKey = addDaysToDateKey(todayKey, -3);

  const meals: MealRecord[] = [
    // Hôm nay (4 bữa -> tổng động = 1,840 kcal | Đạm 142g | Tinh bột 186g | Chất béo 58g)
    {
      id: "seed-today-dinner",
      title: "Ức gà áp chảo & trứng",
      mealSlot: "dinner",
      loggedAt: atLocalTime(todayKey, 19, 10),
      createdAt: seedCreatedAt(referenceDate, 10),
      imageUrl: "/images/uc_ga_ap_chao.jpg",
      confidence: 95,
      contextTags: ["Giàu đạm", "Tự nấu tại nhà"],
      portionMultiplier: 1,
      items: [
        {
          id: "uc-ga-1",
          name: "Ức gà áp chảo",
          amountLabel: "180g",
          calories: 260,
          protein: 49,
          carbs: 0,
          fat: 6,
          confidence: 97,
        },
        {
          id: "khoai-trung-1",
          name: "Khoai lang & trứng gà",
          amountLabel: "180g",
          calories: 260,
          protein: 7,
          carbs: 42,
          fat: 8,
          confidence: 94,
        },
      ],
    },
    {
      id: "seed-today-snack",
      title: "Sữa tươi & chuối",
      mealSlot: "snack",
      loggedAt: atLocalTime(todayKey, 16, 0),
      createdAt: seedCreatedAt(referenceDate, 20),
      contextTags: ["Bữa phụ"],
      portionMultiplier: 1,
      items: [
        {
          id: "sua-tuoi-1",
          name: "Sữa tươi không đường",
          amountLabel: "220ml",
          calories: 145,
          protein: 11,
          carbs: 10,
          fat: 11,
        },
        {
          id: "chuoi-1",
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
      id: "seed-today-lunch",
      title: "Cơm tấm sườn nướng",
      mealSlot: "lunch",
      loggedAt: atLocalTime(todayKey, 12, 20),
      createdAt: seedCreatedAt(referenceDate, 30),
      imageUrl: "/images/com_tam_suon.jpg",
      confidence: 96,
      contextTags: ["Ăn ngoài quán", "Có calo ẩn"],
      portionMultiplier: 1,
      items: [
        {
          id: "suon-nuong-1",
          name: "Sườn cốt lết nướng",
          amountLabel: "170g",
          calories: 307,
          protein: 34,
          carbs: 0,
          fat: 19,
          confidence: 96,
        },
        {
          id: "com-tam-1",
          name: "Cơm tấm trắng",
          amountLabel: "160g",
          calories: 208,
          protein: 6,
          carbs: 56,
          fat: 0,
          confidence: 95,
        },
        {
          id: "mo-hanh-1",
          name: "Mỡ hành & dầu phết",
          amountLabel: "1 thìa",
          calories: 125,
          protein: 2,
          carbs: 12,
          fat: 3,
          confidence: 82,
          isHiddenFat: true,
        },
      ],
    },
    {
      id: "seed-today-breakfast",
      title: "Phở bò tái ít bánh",
      mealSlot: "breakfast",
      loggedAt: atLocalTime(todayKey, 7, 45),
      createdAt: seedCreatedAt(referenceDate, 40),
      imageUrl: "/images/pho_bo_tai.jpg",
      confidence: 94,
      contextTags: ["Ăn ngoài quán", "Ít tinh bột"],
      portionMultiplier: 1,
      items: [
        {
          id: "bo-tai-1",
          name: "Thịt bò tái & nước dùng",
          amountLabel: "220g",
          calories: 238,
          protein: 28,
          carbs: 4,
          fat: 11,
          confidence: 95,
        },
        {
          id: "banh-pho-1",
          name: "Bánh phở tươi",
          amountLabel: "130g",
          calories: 192,
          protein: 4,
          carbs: 44,
          fat: 0,
          confidence: 93,
        },
      ],
    },

    // Hôm qua (tổng động = 2,140 kcal -> đạt mục tiêu)
    {
      id: "seed-yest-dinner",
      title: "Cơm gà xối mỡ (bỏ da)",
      mealSlot: "dinner",
      loggedAt: atLocalTime(yesterdayKey, 19, 0),
      imageUrl: "/images/com_ga_xoi_mo.jpg",
      confidence: 93,
      contextTags: ["Ăn ngoài quán", "Giàu đạm"],
      portionMultiplier: 1,
      items: [
        {
          id: "dui-ga-1",
          name: "Đùi gà chiên bỏ da",
          amountLabel: "200g",
          calories: 410,
          protein: 42,
          carbs: 8,
          fat: 19,
          confidence: 94,
        },
        {
          id: "com-chien-1",
          name: "Cơm chiên tỏi",
          amountLabel: "190g",
          calories: 270,
          protein: 6,
          carbs: 64,
          fat: 1,
          confidence: 91,
        },
      ],
    },
    {
      id: "seed-yest-snack",
      title: "Sữa chua Hy Lạp & hạt",
      mealSlot: "snack",
      loggedAt: atLocalTime(yesterdayKey, 16, 15),
      contextTags: ["Giàu đạm"],
      portionMultiplier: 1,
      items: [
        {
          id: "sua-chua-1",
          name: "Sữa chua Hy Lạp không đường",
          amountLabel: "180g",
          calories: 220,
          protein: 24,
          carbs: 12,
          fat: 8,
        },
        {
          id: "hanh-nhan-1",
          name: "Hạnh nhân rang",
          amountLabel: "30g",
          calories: 190,
          protein: 6,
          carbs: 10,
          fat: 14,
        },
      ],
    },
    {
      id: "seed-yest-lunch",
      title: "Bún bò Huế tái nạm",
      mealSlot: "lunch",
      loggedAt: atLocalTime(yesterdayKey, 12, 30),
      imageUrl: "/images/bun_bo_hue.jpg",
      confidence: 92,
      contextTags: ["Ăn ngoài quán", "Có calo ẩn"],
      portionMultiplier: 1,
      items: [
        {
          id: "bo-nam-1",
          name: "Thịt bò tái nạm & nước lèo sa tế",
          amountLabel: "260g",
          calories: 342,
          protein: 32,
          carbs: 6,
          fat: 19,
          isHiddenFat: true,
        },
        {
          id: "bun-tuoi-1",
          name: "Bún sợi to",
          amountLabel: "180g",
          calories: 248,
          protein: 4,
          carbs: 56,
          fat: 0,
        },
      ],
    },
    {
      id: "seed-yest-breakfast",
      title: "Bánh mì ốp la 2 trứng",
      mealSlot: "breakfast",
      loggedAt: atLocalTime(yesterdayKey, 8, 0),
      imageUrl: "/images/banh_mi_op_la.jpg",
      confidence: 95,
      contextTags: ["Ăn ngoài quán", "Có calo ẩn"],
      portionMultiplier: 1,
      items: [
        {
          id: "trung-pate-1",
          name: "2 trứng ốp la & pate bơ",
          amountLabel: "120g",
          calories: 250,
          protein: 15,
          carbs: 2,
          fat: 20,
          isHiddenFat: true,
        },
        {
          id: "vo-banh-mi-1",
          name: "Ổ bánh mì giòn",
          amountLabel: "85g",
          calories: 210,
          protein: 7,
          carbs: 42,
          fat: 1,
        },
      ],
    },

    // 2 ngày trước (vượt nhẹ mục tiêu để minh họa chấm đỏ trên lịch tuần)
    {
      id: "seed-d2-lunch",
      title: "Cơm tấm sườn bì chả",
      mealSlot: "lunch",
      loggedAt: atLocalTime(twoDaysAgoKey, 12, 15),
      imageUrl: "/images/com_tam_suon.jpg",
      confidence: 91,
      contextTags: ["Ăn ngoài quán", "Có calo ẩn"],
      portionMultiplier: 1,
      items: [
        {
          id: "suon-bi-cha-1",
          name: "Sườn nướng, bì & chả trứng",
          amountLabel: "240g",
          calories: 620,
          protein: 44,
          carbs: 14,
          fat: 42,
          isHiddenFat: true,
        },
        {
          id: "com-tam-d2",
          name: "Cơm tấm",
          amountLabel: "220g",
          calories: 320,
          protein: 7,
          carbs: 72,
          fat: 1,
        },
      ],
    },
    {
      id: "seed-d2-dinner",
      title: "Bún bò Huế tái nạm & chả",
      mealSlot: "dinner",
      loggedAt: atLocalTime(twoDaysAgoKey, 19, 30),
      imageUrl: "/images/bun_bo_hue.jpg",
      confidence: 90,
      contextTags: ["Ăn ngoài quán", "Có calo ẩn"],
      portionMultiplier: 1,
      items: [
        {
          id: "bun-bo-full-1",
          name: "Bò tái nạm, giò heo & nước lèo",
          amountLabel: "340g",
          calories: 890,
          protein: 48,
          carbs: 72,
          fat: 44,
          isHiddenFat: true,
        },
      ],
    },
    {
      id: "seed-d2-breakfast",
      title: "Bánh mì ốp la 2 trứng",
      mealSlot: "breakfast",
      loggedAt: atLocalTime(twoDaysAgoKey, 7, 50),
      imageUrl: "/images/banh_mi_op_la.jpg",
      confidence: 94,
      contextTags: ["Ăn ngoài quán"],
      portionMultiplier: 1,
      items: [
        {
          id: "trung-pate-d2",
          name: "2 trứng ốp la & pate",
          amountLabel: "120g",
          calories: 320,
          protein: 16,
          carbs: 4,
          fat: 26,
          isHiddenFat: true,
        },
        {
          id: "vo-banh-mi-d2",
          name: "Ổ bánh mì giòn",
          amountLabel: "100g",
          calories: 250,
          protein: 8,
          carbs: 50,
          fat: 2,
        },
      ],
    },

    // 3 ngày trước (đạt mục tiêu)
    {
      id: "seed-d3-lunch",
      title: "Cơm gà xối mỡ (bỏ da)",
      mealSlot: "lunch",
      loggedAt: atLocalTime(threeDaysAgoKey, 12, 10),
      imageUrl: "/images/com_ga_xoi_mo.jpg",
      confidence: 94,
      contextTags: ["Ăn ngoài quán", "Giàu đạm"],
      portionMultiplier: 1,
      items: [
        {
          id: "ga-d3",
          name: "Đùi gà chiên bỏ da",
          amountLabel: "200g",
          calories: 410,
          protein: 42,
          carbs: 8,
          fat: 19,
        },
        {
          id: "com-d3",
          name: "Cơm trắng",
          amountLabel: "190g",
          calories: 270,
          protein: 6,
          carbs: 64,
          fat: 1,
        },
      ],
    },
    {
      id: "seed-d3-dinner",
      title: "Ức gà áp chảo & trứng",
      mealSlot: "dinner",
      loggedAt: atLocalTime(threeDaysAgoKey, 18, 50),
      imageUrl: "/images/uc_ga_ap_chao.jpg",
      confidence: 97,
      contextTags: ["Giàu đạm"],
      portionMultiplier: 1,
      items: [
        {
          id: "uc-ga-d3",
          name: "Ức gà áp chảo",
          amountLabel: "200g",
          calories: 320,
          protein: 56,
          carbs: 0,
          fat: 9,
        },
        {
          id: "khoai-d3",
          name: "Khoai lang luộc & trứng",
          amountLabel: "200g",
          calories: 300,
          protein: 10,
          carbs: 48,
          fat: 7,
        },
      ],
    },
  ];

  const presets: MealPreset[] = [
    {
      id: "preset-com-tam",
      title: "Cơm tấm sườn trứng",
      placeTag: "Quán đầu hẻm",
      category: "local",
      imageUrl: "/images/com_tam_suon.jpg",
      items: [
        {
          id: "p-suon-trung",
          name: "Sườn nướng & trứng ốp la",
          amountLabel: "190g",
          calories: 360,
          protein: 39,
          carbs: 2,
          fat: 18,
        },
        {
          id: "p-com-mo-hanh",
          name: "Cơm tấm & mỡ hành",
          amountLabel: "180g",
          calories: 280,
          protein: 7,
          carbs: 63,
          fat: 2,
          isHiddenFat: true,
        },
      ],
    },
    {
      id: "preset-pho-bo",
      title: "Phở bò tái ít bánh",
      placeTag: "Ăn sáng",
      category: "breakfast",
      imageUrl: "/images/pho_bo_tai.jpg",
      items: [
        {
          id: "p-bo-tai",
          name: "Thịt bò tái & nước dùng",
          amountLabel: "220g",
          calories: 238,
          protein: 28,
          carbs: 4,
          fat: 11,
        },
        {
          id: "p-banh-pho",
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
      id: "preset-uc-ga",
      title: "Ức gà áp chảo + 2 trứng",
      placeTag: "Ngày tập",
      category: "frequent",
      imageUrl: "/images/uc_ga_ap_chao.jpg",
      items: [
        {
          id: "p-uc-ga",
          name: "Ức gà áp chảo",
          amountLabel: "180g",
          calories: 280,
          protein: 44,
          carbs: 0,
          fat: 8,
        },
        {
          id: "p-2-trung",
          name: "2 trứng gà & rau củ",
          amountLabel: "150g",
          calories: 210,
          protein: 12,
          carbs: 12,
          fat: 14,
        },
      ],
    },
    {
      id: "preset-banh-mi",
      title: "Bánh mì ốp la 2 trứng",
      placeTag: "Quán quen",
      category: "breakfast",
      imageUrl: "/images/banh_mi_op_la.jpg",
      items: [
        {
          id: "p-trung-pate",
          name: "2 trứng ốp la & pate",
          amountLabel: "120g",
          calories: 250,
          protein: 15,
          carbs: 2,
          fat: 20,
          isHiddenFat: true,
        },
        {
          id: "p-banh-mi-vo",
          name: "Ổ bánh mì giòn",
          amountLabel: "85g",
          calories: 210,
          protein: 7,
          carbs: 42,
          fat: 1,
        },
      ],
    },
  ];

  const weightLogs: WeightLog[] = [
    { id: "wl-3", dateIso: threeDaysAgoKey, weightKg: 63.4 },
    { id: "wl-2", dateIso: twoDaysAgoKey, weightKg: 63.2 },
    { id: "wl-1", dateIso: yesterdayKey, weightKg: 63.1 },
    { id: "wl-0", dateIso: todayKey, weightKg: 63.0 },
  ];

  return { meals, presets, weightLogs };
}
