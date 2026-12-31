import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function normalizeVietnameseKey(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface SeedFoodItem {
  nameVi: string;
  category: string;
  foodGroup?: "carb" | "protein" | "vegetable" | "fat_sauce" | "beverage" | "fruit" | "composite";
  unitLabel?: string;
  defaultGrams?: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  isHiddenFat?: boolean;
}

function inferFoodGroup(
  category: string,
  isHiddenFat?: boolean,
): NonNullable<SeedFoodItem["foodGroup"]> {
  if (isHiddenFat || category === "Calo ẩn") return "fat_sauce";
  if (category === "Tinh bột") return "carb";
  if (category === "Đạm động vật" || category === "Hải sản & Đạm" || category === "Trứng & Đậu") {
    return "protein";
  }
  if (category === "Rau củ") return "vegetable";
  if (category === "Trái cây") return "fruit";
  if (category === "Sữa & Đồ uống") return "beverage";
  return "composite";
}

const VIETNAMESE_FOOD_CATALOG: readonly SeedFoodItem[] = [
  // 1. Cơm, bún, phở, tinh bột chính (18)
  { nameVi: "Cơm trắng", category: "Tinh bột", unitLabel: "1 chén", defaultGrams: 150, kcalPer100g: 130, proteinPer100g: 2.7, carbsPer100g: 28.2, fatPer100g: 0.3 },
  { nameVi: "Cơm tấm trắng", category: "Tinh bột", unitLabel: "1 đĩa", defaultGrams: 160, kcalPer100g: 132, proteinPer100g: 2.8, carbsPer100g: 28.8, fatPer100g: 0.3 },
  { nameVi: "Cơm gạo lứt", category: "Tinh bột", unitLabel: "1 chén", defaultGrams: 150, kcalPer100g: 112, proteinPer100g: 2.6, carbsPer100g: 23.5, fatPer100g: 0.9 },
  { nameVi: "Cơm rang thập cẩm", category: "Tinh bột", unitLabel: "1 đĩa", defaultGrams: 260, kcalPer100g: 185, proteinPer100g: 5.5, carbsPer100g: 25, fatPer100g: 6.8 },
  { nameVi: "Bánh phở tươi", category: "Tinh bột", unitLabel: "1 tô", defaultGrams: 160, kcalPer100g: 145, proteinPer100g: 3.1, carbsPer100g: 32, fatPer100g: 0.3 },
  { nameVi: "Bún tươi", category: "Tinh bột", unitLabel: "1 tô", defaultGrams: 160, kcalPer100g: 110, proteinPer100g: 1.7, carbsPer100g: 25.5, fatPer100g: 0.2 },
  { nameVi: "Bún bò Huế (sợi to)", category: "Tinh bột", unitLabel: "1 tô", defaultGrams: 180, kcalPer100g: 115, proteinPer100g: 2, carbsPer100g: 26, fatPer100g: 0.2 },
  { nameVi: "Mì gói nấu", category: "Tinh bột", unitLabel: "1 gói", defaultGrams: 250, kcalPer100g: 142, proteinPer100g: 3.2, carbsPer100g: 19, fatPer100g: 5.8 },
  { nameVi: "Hủ tiếu tươi", category: "Tinh bột", unitLabel: "1 tô", defaultGrams: 160, kcalPer100g: 138, proteinPer100g: 2.8, carbsPer100g: 30, fatPer100g: 0.3 },
  { nameVi: "Miến dong chín", category: "Tinh bột", unitLabel: "1 tô", defaultGrams: 150, kcalPer100g: 108, proteinPer100g: 0.2, carbsPer100g: 26, fatPer100g: 0.1 },
  { nameVi: "Bánh mì Việt Nam", category: "Tinh bột", unitLabel: "1 ổ", defaultGrams: 85, kcalPer100g: 255, proteinPer100g: 8.5, carbsPer100g: 50, fatPer100g: 2.2 },
  { nameVi: "Bánh cuốn", category: "Tinh bột", unitLabel: "1 đĩa", defaultGrams: 180, kcalPer100g: 135, proteinPer100g: 4.5, carbsPer100g: 22, fatPer100g: 3.2 },
  { nameVi: "Xôi mặn", category: "Tinh bột", unitLabel: "1 hộp", defaultGrams: 180, kcalPer100g: 215, proteinPer100g: 6.5, carbsPer100g: 33, fatPer100g: 6.4 },
  { nameVi: "Xôi đậu xanh", category: "Tinh bột", unitLabel: "1 gói", defaultGrams: 150, kcalPer100g: 192, proteinPer100g: 5.2, carbsPer100g: 36, fatPer100g: 3 },
  { nameVi: "Khoai lang luộc", category: "Tinh bột", unitLabel: "1 củ", defaultGrams: 130, kcalPer100g: 86, proteinPer100g: 1.6, carbsPer100g: 20.1, fatPer100g: 0.1 },
  { nameVi: "Khoai tây luộc", category: "Tinh bột", unitLabel: "1 củ", defaultGrams: 130, kcalPer100g: 87, proteinPer100g: 1.9, carbsPer100g: 20.1, fatPer100g: 0.1 },
  { nameVi: "Bắp Mỹ luộc", category: "Tinh bột", unitLabel: "1 trái", defaultGrams: 140, kcalPer100g: 96, proteinPer100g: 3.4, carbsPer100g: 21, fatPer100g: 1.5 },
  { nameVi: "Yến mạch khô", category: "Tinh bột", unitLabel: "1 khẩu phần", defaultGrams: 40, kcalPer100g: 389, proteinPer100g: 16.9, carbsPer100g: 66.3, fatPer100g: 6.9 },

  // 2. Thịt heo, bò, gà & chế phẩm (20)
  { nameVi: "Sườn cốt lết nướng", category: "Đạm động vật", unitLabel: "1 miếng", defaultGrams: 130, kcalPer100g: 246, proteinPer100g: 25.4, carbsPer100g: 3.1, fatPer100g: 13.8 },
  { nameVi: "Thịt heo luộc (nạc vai)", category: "Đạm động vật", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 198, proteinPer100g: 26, carbsPer100g: 0, fatPer100g: 10 },
  { nameVi: "Thịt heo kho trứng", category: "Đạm động vật", unitLabel: "1 phần", defaultGrams: 150, kcalPer100g: 242, proteinPer100g: 15, carbsPer100g: 4.5, fatPer100g: 18 },
  { nameVi: "Ba chỉ nướng", category: "Đạm động vật", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 345, proteinPer100g: 16, carbsPer100g: 2, fatPer100g: 30 },
  { nameVi: "Thịt nạc dăm xào", category: "Đạm động vật", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 218, proteinPer100g: 22, carbsPer100g: 2, fatPer100g: 13.5 },
  { nameVi: "Bì heo trộn thính", category: "Đạm động vật", unitLabel: "40g", defaultGrams: 40, kcalPer100g: 212, proteinPer100g: 15, carbsPer100g: 12.5, fatPer100g: 10 },
  { nameVi: "Chả lụa", category: "Đạm động vật", unitLabel: "2 khoanh", defaultGrams: 60, kcalPer100g: 196, proteinPer100g: 18, carbsPer100g: 4.5, fatPer100g: 11.5 },
  { nameVi: "Nem nướng", category: "Đạm động vật", unitLabel: "2 cây", defaultGrams: 80, kcalPer100g: 258, proteinPer100g: 17, carbsPer100g: 8, fatPer100g: 17 },
  { nameVi: "Xúc xích heo", category: "Đạm động vật", unitLabel: "1 cây", defaultGrams: 50, kcalPer100g: 295, proteinPer100g: 12.5, carbsPer100g: 4, fatPer100g: 25 },
  { nameVi: "Thịt bò tái", category: "Đạm động vật", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 158, proteinPer100g: 26, carbsPer100g: 0, fatPer100g: 5.5 },
  { nameVi: "Thịt bò nạm chín", category: "Đạm động vật", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 215, proteinPer100g: 24, carbsPer100g: 0, fatPer100g: 12.5 },
  { nameVi: "Bò lúc lắc", category: "Đạm động vật", unitLabel: "1 phần", defaultGrams: 140, kcalPer100g: 204, proteinPer100g: 20, carbsPer100g: 5.5, fatPer100g: 11 },
  { nameVi: "Bò viên", category: "Đạm động vật", unitLabel: "4 viên", defaultGrams: 60, kcalPer100g: 178, proteinPer100g: 15, carbsPer100g: 7, fatPer100g: 9.5 },
  { nameVi: "Ức gà áp chảo", category: "Đạm động vật", unitLabel: "150g", defaultGrams: 150, kcalPer100g: 145, proteinPer100g: 27.5, carbsPer100g: 0, fatPer100g: 3.4 },
  { nameVi: "Ức gà luộc", category: "Đạm động vật", unitLabel: "150g", defaultGrams: 150, kcalPer100g: 133, proteinPer100g: 29, carbsPer100g: 0, fatPer100g: 1.9 },
  { nameVi: "Đùi gà chiên nước mắm", category: "Đạm động vật", unitLabel: "1 cái", defaultGrams: 150, kcalPer100g: 248, proteinPer100g: 19, carbsPer100g: 7, fatPer100g: 16 },
  { nameVi: "Gà xé phay (bỏ da)", category: "Đạm động vật", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 155, proteinPer100g: 25, carbsPer100g: 1.5, fatPer100g: 5 },
  { nameVi: "Cơm gà xối mỡ (bỏ da)", category: "Đạm động vật", unitLabel: "1 cái", defaultGrams: 140, kcalPer100g: 185, proteinPer100g: 24, carbsPer100g: 2, fatPer100g: 8.5 },
  { nameVi: "Chả trứng hấp", category: "Đạm động vật", unitLabel: "1 miếng", defaultGrams: 60, kcalPer100g: 225, proteinPer100g: 13.5, carbsPer100g: 10, fatPer100g: 15 },
  { nameVi: "Chà bông heo", category: "Đạm động vật", unitLabel: "20g", defaultGrams: 20, kcalPer100g: 365, proteinPer100g: 42, carbsPer100g: 22, fatPer100g: 12 },

  // 3. Cá, hải sản, trứng, đậu phụ (14)
  { nameVi: "Cá hồi áp chảo", category: "Hải sản & Đạm", unitLabel: "150g", defaultGrams: 150, kcalPer100g: 206, proteinPer100g: 22, carbsPer100g: 0, fatPer100g: 12.5 },
  { nameVi: "Cá basa kho tộ", category: "Hải sản & Đạm", unitLabel: "1 khứa", defaultGrams: 120, kcalPer100g: 175, proteinPer100g: 16, carbsPer100g: 6, fatPer100g: 9.5 },
  { nameVi: "Cá thu sốt cà", category: "Hải sản & Đạm", unitLabel: "1 khứa", defaultGrams: 120, kcalPer100g: 192, proteinPer100g: 19, carbsPer100g: 5, fatPer100g: 10.5 },
  { nameVi: "Cá lóc nướng trui", category: "Hải sản & Đạm", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 125, proteinPer100g: 21, carbsPer100g: 0, fatPer100g: 4 },
  { nameVi: "Chả cá chiên", category: "Hải sản & Đạm", unitLabel: "80g", defaultGrams: 80, kcalPer100g: 205, proteinPer100g: 15, carbsPer100g: 9, fatPer100g: 12 },
  { nameVi: "Tôm luộc", category: "Hải sản & Đạm", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 99, proteinPer100g: 21, carbsPer100g: 0.2, fatPer100g: 1.1 },
  { nameVi: "Tôm rim mặn ngọt", category: "Hải sản & Đạm", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 168, proteinPer100g: 19, carbsPer100g: 8.5, fatPer100g: 6 },
  { nameVi: "Mực xào cần tỏi", category: "Hải sản & Đạm", unitLabel: "120g", defaultGrams: 120, kcalPer100g: 118, proteinPer100g: 16, carbsPer100g: 4.5, fatPer100g: 3.8 },
  { nameVi: "Trứng gà luộc", category: "Trứng & Đậu", unitLabel: "1 quả", defaultGrams: 50, kcalPer100g: 155, proteinPer100g: 12.6, carbsPer100g: 1.1, fatPer100g: 10.6 },
  { nameVi: "Trứng ốp la", category: "Trứng & Đậu", unitLabel: "1 quả", defaultGrams: 50, kcalPer100g: 196, proteinPer100g: 12.5, carbsPer100g: 1.2, fatPer100g: 15.2 },
  { nameVi: "Trứng chiên hành", category: "Trứng & Đậu", unitLabel: "2 quả", defaultGrams: 100, kcalPer100g: 218, proteinPer100g: 11.8, carbsPer100g: 2.2, fatPer100g: 18 },
  { nameVi: "Đậu hũ trắng luộc", category: "Trứng & Đậu", unitLabel: "1 miếng", defaultGrams: 100, kcalPer100g: 76, proteinPer100g: 8.1, carbsPer100g: 1.9, fatPer100g: 4.8 },
  { nameVi: "Đậu hũ chiên", category: "Trứng & Đậu", unitLabel: "1 miếng", defaultGrams: 90, kcalPer100g: 165, proteinPer100g: 10.5, carbsPer100g: 4.2, fatPer100g: 12 },
  { nameVi: "Đậu hũ nhồi thịt sốt cà", category: "Trứng & Đậu", unitLabel: "2 miếng", defaultGrams: 140, kcalPer100g: 158, proteinPer100g: 11, carbsPer100g: 6, fatPer100g: 10 },

  // 4. Rau củ & Trái cây (18)
  { nameVi: "Đồ chua & dưa leo", category: "Rau củ", unitLabel: "40g", defaultGrams: 40, kcalPer100g: 38, proteinPer100g: 1.2, carbsPer100g: 7.5, fatPer100g: 0.2 },
  { nameVi: "Rau muống xào tỏi", category: "Rau củ", unitLabel: "1 đĩa", defaultGrams: 150, kcalPer100g: 72, proteinPer100g: 2.6, carbsPer100g: 4.5, fatPer100g: 5 },
  { nameVi: "Rau cải luộc", category: "Rau củ", unitLabel: "1 đĩa", defaultGrams: 120, kcalPer100g: 22, proteinPer100g: 1.9, carbsPer100g: 3.1, fatPer100g: 0.3 },
  { nameVi: "Bông cải xanh luộc", category: "Rau củ", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 35, proteinPer100g: 2.4, carbsPer100g: 7.2, fatPer100g: 0.4 },
  { nameVi: "Dưa leo tươi", category: "Rau củ", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 15, proteinPer100g: 0.7, carbsPer100g: 3.6, fatPer100g: 0.1 },
  { nameVi: "Cà chua tươi", category: "Rau củ", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 18, proteinPer100g: 0.9, carbsPer100g: 3.9, fatPer100g: 0.2 },
  { nameVi: "Xà lách & rau sống", category: "Rau củ", unitLabel: "60g", defaultGrams: 60, kcalPer100g: 17, proteinPer100g: 1.2, carbsPer100g: 2.9, fatPer100g: 0.2 },
  { nameVi: "Giá đỗ trụng", category: "Rau củ", unitLabel: "60g", defaultGrams: 60, kcalPer100g: 30, proteinPer100g: 3, carbsPer100g: 5.9, fatPer100g: 0.2 },
  { nameVi: "Canh chua cá", category: "Canh & Súp", unitLabel: "1 chén", defaultGrams: 220, kcalPer100g: 48, proteinPer100g: 3.8, carbsPer100g: 4.5, fatPer100g: 1.6 },
  { nameVi: "Canh bí đỏ thịt bằm", category: "Canh & Súp", unitLabel: "1 chén", defaultGrams: 200, kcalPer100g: 45, proteinPer100g: 2.5, carbsPer100g: 5.5, fatPer100g: 1.5 },
  { nameVi: "Canh rau ngót thịt bằm", category: "Canh & Súp", unitLabel: "1 chén", defaultGrams: 200, kcalPer100g: 32, proteinPer100g: 2.6, carbsPer100g: 3.2, fatPer100g: 1 },
  { nameVi: "Nước canh (nước dùng trong)", category: "Canh & Súp", unitLabel: "1 chén", defaultGrams: 180, kcalPer100g: 17, proteinPer100g: 0.8, carbsPer100g: 1.5, fatPer100g: 0.6 },
  { nameVi: "Chuối chín", category: "Trái cây", unitLabel: "1 quả", defaultGrams: 110, kcalPer100g: 89, proteinPer100g: 1.1, carbsPer100g: 22.8, fatPer100g: 0.3 },
  { nameVi: "Táo đỏ", category: "Trái cây", unitLabel: "1 quả", defaultGrams: 150, kcalPer100g: 52, proteinPer100g: 0.3, carbsPer100g: 13.8, fatPer100g: 0.2 },
  { nameVi: "Ổi tươi", category: "Trái cây", unitLabel: "1 quả", defaultGrams: 150, kcalPer100g: 68, proteinPer100g: 2.6, carbsPer100g: 14.3, fatPer100g: 1 },
  { nameVi: "Thanh long trắng", category: "Trái cây", unitLabel: "150g", defaultGrams: 150, kcalPer100g: 54, proteinPer100g: 1.1, carbsPer100g: 11.4, fatPer100g: 0.4 },
  { nameVi: "Bơ sáp", category: "Trái cây", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 160, proteinPer100g: 2, carbsPer100g: 8.5, fatPer100g: 14.7 },
  { nameVi: "Xoài chín", category: "Trái cây", unitLabel: "100g", defaultGrams: 100, kcalPer100g: 60, proteinPer100g: 0.8, carbsPer100g: 15, fatPer100g: 0.4 },

  // 5. Món ăn đường phố Việt Nam phổ biến (10)
  { nameVi: "Phở bò tái", category: "Món Việt", unitLabel: "1 tô", defaultGrams: 520, kcalPer100g: 85, proteinPer100g: 6.2, carbsPer100g: 9.8, fatPer100g: 2.3 },
  { nameVi: "Bún bò Huế", category: "Món Việt", unitLabel: "1 tô", defaultGrams: 580, kcalPer100g: 95, proteinPer100g: 5.8, carbsPer100g: 9.6, fatPer100g: 3.6 },
  { nameVi: "Bún thịt nướng", category: "Món Việt", unitLabel: "1 tô", defaultGrams: 420, kcalPer100g: 138, proteinPer100g: 7.2, carbsPer100g: 16.5, fatPer100g: 4.8 },
  { nameVi: "Bún chả Hà Nội", category: "Món Việt", unitLabel: "1 phần", defaultGrams: 450, kcalPer100g: 142, proteinPer100g: 7.5, carbsPer100g: 15, fatPer100g: 5.8 },
  { nameVi: "Gỏi cuốn tôm thịt", category: "Món Việt", unitLabel: "2 cuốn", defaultGrams: 160, kcalPer100g: 118, proteinPer100g: 6.8, carbsPer100g: 16.5, fatPer100g: 2.5 },
  { nameVi: "Bánh mì thịt chả", category: "Món Việt", unitLabel: "1 ổ", defaultGrams: 210, kcalPer100g: 235, proteinPer100g: 9.5, carbsPer100g: 28, fatPer100g: 9.5 },
  { nameVi: "Hủ tiếu Nam Vang", category: "Món Việt", unitLabel: "1 tô", defaultGrams: 520, kcalPer100g: 88, proteinPer100g: 5.5, carbsPer100g: 10.5, fatPer100g: 2.6 },
  { nameVi: "Cơm tấm sườn bì chả", category: "Món Việt", unitLabel: "1 đĩa", defaultGrams: 460, kcalPer100g: 178, proteinPer100g: 9.2, carbsPer100g: 19.5, fatPer100g: 7 },
  { nameVi: "Cháo gà", category: "Món Việt", unitLabel: "1 tô", defaultGrams: 400, kcalPer100g: 68, proteinPer100g: 4.5, carbsPer100g: 9, fatPer100g: 1.5 },
  { nameVi: "Bánh xèo miền Nam", category: "Món Việt", unitLabel: "1 cái", defaultGrams: 240, kcalPer100g: 198, proteinPer100g: 6.8, carbsPer100g: 21, fatPer100g: 9.8 },

  // 6. Calo ẩn: Dầu ăn, mỡ hành, nước sốt, gia vị (12)
  { nameVi: "Mỡ hành & dầu phết", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 12, kcalPer100g: 790, proteinPer100g: 0.5, carbsPer100g: 8, fatPer100g: 84, isHiddenFat: true },
  { nameVi: "Dầu ăn xào (dầu thực vật)", category: "Calo ẩn", unitLabel: "1 thìa canh", defaultGrams: 14, kcalPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100, isHiddenFat: true },
  { nameVi: "Dầu ô liu", category: "Calo ẩn", unitLabel: "1 thìa canh", defaultGrams: 14, kcalPer100g: 884, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 100, isHiddenFat: true },
  { nameVi: "Tóp mỡ", category: "Calo ẩn", unitLabel: "15g", defaultGrams: 15, kcalPer100g: 733, proteinPer100g: 13.3, carbsPer100g: 0, fatPer100g: 73.3, isHiddenFat: true },
  { nameVi: "Nước mắm pha đường", category: "Calo ẩn", unitLabel: "2 thìa", defaultGrams: 30, kcalPer100g: 133, proteinPer100g: 3.3, carbsPer100g: 30, fatPer100g: 0, isHiddenFat: true },
  { nameVi: "Nước tương (xì dầu)", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 15, kcalPer100g: 53, proteinPer100g: 8, carbsPer100g: 5, fatPer100g: 0, isHiddenFat: true },
  { nameVi: "Tương ớt ngọt", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 18, kcalPer100g: 194, proteinPer100g: 0.5, carbsPer100g: 46, fatPer100g: 0.2, isHiddenFat: true },
  { nameVi: "Tương đen ăn phở", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 18, kcalPer100g: 220, proteinPer100g: 4, carbsPer100g: 45, fatPer100g: 2.5, isHiddenFat: true },
  { nameVi: "Sốt mayonnaise", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 15, kcalPer100g: 680, proteinPer100g: 1, carbsPer100g: 2, fatPer100g: 75, isHiddenFat: true },
  { nameVi: "Pate gan heo", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 20, kcalPer100g: 319, proteinPer100g: 14, carbsPer100g: 1.5, fatPer100g: 28, isHiddenFat: true },
  { nameVi: "Bơ thực vật (margarine)", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 14, kcalPer100g: 717, proteinPer100g: 0.2, carbsPer100g: 0.7, fatPer100g: 80.7, isHiddenFat: true },
  { nameVi: "Đậu phộng rang giã", category: "Calo ẩn", unitLabel: "1 thìa", defaultGrams: 15, kcalPer100g: 585, proteinPer100g: 24, carbsPer100g: 18, fatPer100g: 49, isHiddenFat: true },

  // 7. Sữa, đồ uống & món phụ (10)
  { nameVi: "Sữa tươi không đường", category: "Sữa & Đồ uống", unitLabel: "1 hộp", defaultGrams: 220, kcalPer100g: 62, proteinPer100g: 3.1, carbsPer100g: 4.8, fatPer100g: 3.3 },
  { nameVi: "Sữa tươi ít đường", category: "Sữa & Đồ uống", unitLabel: "1 hộp", defaultGrams: 180, kcalPer100g: 73, proteinPer100g: 3, carbsPer100g: 7.5, fatPer100g: 3.3 },
  { nameVi: "Sữa chua uống ít đường", category: "Sữa & Đồ uống", unitLabel: "1 chai", defaultGrams: 180, kcalPer100g: 67, proteinPer100g: 2.8, carbsPer100g: 10.6, fatPer100g: 1.7 },
  { nameVi: "Sữa chua Hy Lạp không đường", category: "Sữa & Đồ uống", unitLabel: "1 hũ", defaultGrams: 100, kcalPer100g: 59, proteinPer100g: 10, carbsPer100g: 3.6, fatPer100g: 0.4 },
  { nameVi: "Sữa đậu nành ít đường", category: "Sữa & Đồ uống", unitLabel: "1 hộp", defaultGrams: 200, kcalPer100g: 54, proteinPer100g: 3.3, carbsPer100g: 6, fatPer100g: 1.8 },
  { nameVi: "Cà phê sữa đá", category: "Sữa & Đồ uống", unitLabel: "1 ly", defaultGrams: 250, kcalPer100g: 72, proteinPer100g: 1.5, carbsPer100g: 12, fatPer100g: 2 },
  { nameVi: "Bạc xỉu đá", category: "Sữa & Đồ uống", unitLabel: "1 ly", defaultGrams: 280, kcalPer100g: 86, proteinPer100g: 2, carbsPer100g: 14, fatPer100g: 2.5 },
  { nameVi: "Trà đào cam sả", category: "Sữa & Đồ uống", unitLabel: "1 ly", defaultGrams: 350, kcalPer100g: 42, proteinPer100g: 0.2, carbsPer100g: 10.2, fatPer100g: 0 },
  { nameVi: "Trà sữa trân châu (50% đường)", category: "Sữa & Đồ uống", unitLabel: "1 ly", defaultGrams: 500, kcalPer100g: 68, proteinPer100g: 1, carbsPer100g: 12, fatPer100g: 1.8 },
  { nameVi: "Whey Protein Isolate", category: "Sữa & Đồ uống", unitLabel: "1 muỗng", defaultGrams: 30, kcalPer100g: 370, proteinPer100g: 83, carbsPer100g: 4, fatPer100g: 1.5 },
];

async function main() {
  console.log(`Seeding ${VIETNAMESE_FOOD_CATALOG.length} Vietnamese food catalog items...`);

  for (const item of VIETNAMESE_FOOD_CATALOG) {
    const normalizedKey = normalizeVietnameseKey(item.nameVi);
    const foodGroup = item.foodGroup ?? inferFoodGroup(item.category, item.isHiddenFat);
    const record = await prisma.foodCatalog.upsert({
      where: { nameVi: item.nameVi },
      update: {
        normalizedKey,
        category: item.category,
        unitLabel: item.unitLabel ?? "100g",
        defaultGrams: item.defaultGrams ?? 100,
        kcalPer100g: item.kcalPer100g,
        proteinPer100g: item.proteinPer100g,
        carbsPer100g: item.carbsPer100g,
        fatPer100g: item.fatPer100g,
        isHiddenFat: item.isHiddenFat ?? false,
      },
      create: {
        nameVi: item.nameVi,
        normalizedKey,
        category: item.category,
        unitLabel: item.unitLabel ?? "100g",
        defaultGrams: item.defaultGrams ?? 100,
        kcalPer100g: item.kcalPer100g,
        proteinPer100g: item.proteinPer100g,
        carbsPer100g: item.carbsPer100g,
        fatPer100g: item.fatPer100g,
        isHiddenFat: item.isHiddenFat ?? false,
      },
    });
    await prisma.$executeRawUnsafe(
      `UPDATE "FoodCatalog" SET "foodGroup" = $1::"FoodGroup" WHERE id = $2`,
      foodGroup,
      record.id,
    );
  }

  console.log("Seeded FoodCatalog successfully!");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
