# Báo cáo Nghiệm thu Pipeline Chuẩn hóa Dinh dưỡng — NutriLens AI

> **Ngày nghiệm thu**: 2026-12-31  
> **Đặc tả gốc**: [`docs/NUTRITION_PIPELINE_SPEC.md`](NUTRITION_PIPELINE_SPEC.md)  
> **Phạm vi**: Triển khai hoàn chỉnh **T1 → T6** kèm 5 ràng buộc kỹ thuật bắt buộc (Next.js 16 `after()`, chống cộng dồn bias, `propertyOrdering` + `thinkingBudget: 0`, `SEMANTIC_SIMILARITY` + lọc `foodGroup` + ngưỡng `0.85`, HNSW index idempotent).

---

## 1. Bảng kiểm tra tuân thủ 5 ràng buộc kỹ thuật bắt buộc

| # | Ràng buộc | File triển khai | Trạng thái |
| :-: | :--- | :--- | :---: |
| **1** | Bọc tác vụ sinh embedding & upsert `UserFoodCatalog` trong **`after()`** từ `next/server` (không dùng fire-and-forget promise trần) | [`src/app/api/meals/route.ts`](../src/app/api/meals/route.ts), [`src/app/api/meals/[id]/route.ts`](../src/app/api/meals/[id]/route.ts), [`src/server/application/use-cases/sync-user-food-catalog.use-case.ts`](../src/server/application/use-cases/sync-user-food-catalog.use-case.ts) | `✅ Đạt` |
| **2** | `MealItem.aiEstimatedGrams` luôn lưu khối lượng **THÔ** trước khi nhân `biasFactorApplied`; sửa tên nguyên liệu tự reset `foodCatalogId`, `userFoodCatalogId`, `groundingSource = "manual"` | [`src/server/application/use-cases/analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts), [`src/features/meal-detail/hooks/useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts), [`src/features/meal-detail/components/breakdown/IngredientList.tsx`](../src/features/meal-detail/components/breakdown/IngredientList.tsx) | `✅ Đạt` |
| **3** | Khai báo tường minh `propertyOrdering: ["visualReasoning", "mealTitle", "items", "suggestedHiddenCalories"]` và `thinkingConfig: { thinkingBudget: 0 }` trên `gemini-2.5-flash` | [`src/server/infrastructure/ai/gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts) | `✅ Đạt` |
| **4** | Truyền `taskType: "SEMANTIC_SIMILARITY"` + `outputDimensionality: 768`; SQL cosine similarity lọc ưu tiên cùng `foodGroup` (cho phép `composite`), ngưỡng mặc định `0.85` đọc 100% từ `SystemConfig.vectorSimilarityThreshold` trên DB (quản trị tại `/admin/catalog`, không dùng `.env`); kiểm chứng 3 cặp đồng nghĩa + 2 cặp dễ nhầm cuối script backfill | [`src/server/infrastructure/ai/gemini-embedding.adapter.ts`](../src/server/infrastructure/ai/gemini-embedding.adapter.ts), [`src/server/infrastructure/repositories/food-catalog.repository.ts`](../src/server/infrastructure/repositories/food-catalog.repository.ts), [`src/server/infrastructure/repositories/user-food-catalog.repository.ts`](../src/server/infrastructure/repositories/user-food-catalog.repository.ts), [`prisma/backfill-embeddings.ts`](../prisma/backfill-embeddings.ts) | `✅ Đạt` |
| **5** | Chạy idempotent 2 câu `CREATE INDEX IF NOT EXISTS ... USING hnsw (embedding vector_cosine_ops)` bằng `prisma.$executeRawUnsafe` ngay trong `prisma/backfill-embeddings.ts` | [`prisma/backfill-embeddings.ts`](../prisma/backfill-embeddings.ts) | `✅ Đạt` |

---

## 2. Danh sách file đã tạo mới & sửa đổi (T1 → T6)

### T1 — Domain Pure Algorithms & Types
- **Sửa**: [`src/domain/nutrition.ts`](../src/domain/nutrition.ts) — bổ sung `CookingMethod`, `FoodGroup`, `GroundingSource`, `normalizeVietnameseFoodKey()`, và các trường optional mới trên `MealIngredientItem`.
- **Tạo mới**:
  - [`src/domain/atwater-validator.ts`](../src/domain/atwater-validator.ts) — kiểm định định luật Atwater (`4P+4C+9F`, dung sai `15%`), trần `P+C+F <= 100g/100g`, trần mật độ theo `foodGroup`/`cookingMethod`, hàm `isPhysicallyValidForCatalog()`.
  - [`src/domain/hidden-calorie-rules.ts`](../src/domain/hidden-calorie-rules.ts) — quy tắc calo ẩn xác định theo `cookingMethod`, `contextTags`, `autoHiddenCalorie`, chống trùng lặp bằng từ khóa không dấu.
  - [`src/domain/portion-calibrator.ts`](../src/domain/portion-calibrator.ts) — Personal Bias Factor (median, `>= 3` mẫu/nhóm, kẹp `[0.75, 1.35]`), `isUncertainIngredient()`, `getIngredientUncertaintyReason()`, `computeTokenJaccard()`.

### T2 — Prisma Schema, Embedding Adapter & Backfill Script
- **Sửa**: [`prisma/schema.prisma`](../prisma/schema.prisma) — thêm enums `CookingMethod`, `FoodGroup`, `GroundingSource`, `UserFoodSource`; bảng `UserFoodCatalog`; cột metadata optional trên `FoodCatalog`, `MealLog`, `MealItem`.
- **Sửa**: [`prisma/seed.ts`](../prisma/seed.ts) — gán `foodGroup` cho toàn bộ 102 món Việt qua SQL parameterized tương thích trước/sau `prisma generate`.
- **Tạo mới**:
  - [`src/server/infrastructure/ai/gemini-embedding.adapter.ts`](../src/server/infrastructure/ai/gemini-embedding.adapter.ts) — Batch Embedding 1 request (`timeout 1500ms`), `SEMANTIC_SIMILARITY`, `768` chiều, L2 normalize, fallback trả `null`.
  - [`prisma/backfill-embeddings.ts`](../prisma/backfill-embeddings.ts) — HNSW index idempotent, backfill vector theo batch `25`, bảng kiểm chứng 3 cặp đồng nghĩa + 2 cặp dễ nhầm.

### T3 — Hybrid Repositories & Feedback Loop
- **Sửa**: [`src/server/infrastructure/repositories/food-catalog.repository.ts`](../src/server/infrastructure/repositories/food-catalog.repository.ts) — Hybrid Search (exact `normalizedKey` → `pgvector >= 0.85` lọc `foodGroup` → strict Jaccard `>= 0.67`).
- **Tạo mới**: [`src/server/infrastructure/repositories/user-food-catalog.repository.ts`](../src/server/infrastructure/repositories/user-food-catalog.repository.ts) — Hybrid Search & upsert `ai_verified`/`user_manual` cô lập chặt theo `profileId`.
- **Sửa**: [`src/server/infrastructure/repositories/meal.repository.ts`](../src/server/infrastructure/repositories/meal.repository.ts) — lưu/trả metadata pipeline bằng parameterized SQL tương thích ngược; thêm `getCalibrationSamples()` và `getRecentFewShotExamples()`.

### T4 — Vision Adapter, Zod Schemas, Use Cases & Feature Flags
- **Sửa**: [`src/server/application/schemas/api.schemas.ts`](../src/server/application/schemas/api.schemas.ts), [`src/server/infrastructure/ai/gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts), [`src/server/application/use-cases/analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts), [`src/server/application/use-cases/log-meal.use-case.ts`](../src/server/application/use-cases/log-meal.use-case.ts).
- **Tạo mới**: [`src/server/application/use-cases/sync-user-food-catalog.use-case.ts`](../src/server/application/use-cases/sync-user-food-catalog.use-case.ts).
- **Sửa**: [`src/app/api/meals/route.ts`](../src/app/api/meals/route.ts), [`src/app/api/meals/[id]/route.ts`](../src/app/api/meals/[id]/route.ts) — bọc `syncUserFoodCatalogUseCase` trong `after()`.
- **Cấu hình runtime (đã chuyển 100% lên Admin DB)**: toàn bộ API Key (mã hóa AES-256-GCM trong `AiProviderConfig`), lựa chọn model (`primaryVisionModel`, `fallbackVisionModel`, `embeddingModel`) và cờ/ngưỡng (`vectorSimilarityThreshold`, `enableHybridGrounding`, `enableUserCatalogLearning`, `enablePersonalCalibration`) đọc trực tiếp từ PostgreSQL qua `runtime-ai-config.ts` — đã gỡ hoàn toàn khỏi `.env.example`. Scripts hỗ trợ trong `package.json`: `test`, `check`, `db:backfill-embeddings`.

### T5 — Bảo toàn metadata & UI độ bất định trên `meal-detail`
- **Sửa**: [`src/stores/useAppStore.ts`](../src/stores/useAppStore.ts), [`src/features/scan/types.ts`](../src/features/scan/types.ts), [`src/features/meal-detail/hooks/useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts), [`src/features/meal-detail/components/breakdown/IngredientList.tsx`](../src/features/meal-detail/components/breakdown/IngredientList.tsx), [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx).
- **Hành vi mới trên UI**: chấm vàng **`#F59E0B`** + dòng phụ `Món mới • ước lượng X–Yg` / `Ước lượng X–Yg` (`tabular-nums`) cho nguyên liệu biên độ rộng (`>= 35%`) hoặc ngoài catalog ở `mode === "create"`; thêm ô sửa tên nguyên liệu (`text-base`) khi mở rộng pill gram để tự reset `foodCatalogId`, `userFoodCatalogId`, `groundingSource = "manual"`.

### T6 — Bộ Test tự động (`bun test`)
- **Tạo mới**:
  - [`tests/domain/atwater-validator.test.ts`](../tests/domain/atwater-validator.test.ts) (`6` tests)
  - [`tests/domain/hidden-calorie-rules.test.ts`](../tests/domain/hidden-calorie-rules.test.ts) (`4` tests)
  - [`tests/domain/portion-calibrator.test.ts`](../tests/domain/portion-calibrator.test.ts) (`5` tests)
  - [`tests/server/grounding-fallback.test.ts`](../tests/server/grounding-fallback.test.ts) (`5` tests)
- **Cài thêm devDependency**: `@types/bun@1.5.0` qua `bun add -d @types/bun`.

---

## 3. Kết quả kiểm tra tự động

- `bunx prisma validate`: **PASS** (`The schema at prisma\schema.prisma is valid`).
- `bunx tsc --noEmit`: **PASS** (`0` errors).
- `bun run lint`: **PASS** (`0` errors, `0` warnings sau khi bổ sung `initial.visualReasoning` vào deps của `handleRepeatToday`).
- `bun test`: **PASS** (`20 pass, 0 fail, 54 expect()` across 4 test files).
- `bun run build`: **PASS** (18/18 routes compiled & generated cleanly, bao gồm `/api/analyze-meal`, `/api/meals`, `/api/meals/[id]`).

---

## 4. Các lệnh DB cần chạy sau khi dừng server local trên Windows

> Trên Windows, `next dev` khóa file `query_engine-windows.dll.node` nên cần **tạm dừng server local** (`Ctrl+C`) trước khi chạy 4 lệnh sau theo đúng thứ tự:

```powershell
# 1. Sinh lại Prisma Client với schema mới (UserFoodCatalog, enums & các cột metadata)
bunx prisma generate

# 2. Đẩy schema mới lên Supabase PostgreSQL (chỉ thêm bảng/cột optional, giữ nguyên dữ liệu cũ)
bunx prisma db push

# 3. Cập nhật trường foodGroup cho 102 món Việt trong FoodCatalog
bun prisma/seed.ts

# 4. Tạo HNSW indexes (idempotent), sinh 102/102 vector(768) và in bảng kiểm chứng similarity
bun prisma/backfill-embeddings.ts
```

> Sau khi chạy xong, khởi động lại `bun run dev`. Tinh chỉnh ngưỡng vector (`vectorSimilarityThreshold`), chạy backfill chunk có progress bar và kiểm thử top 5 cosine similarity trực tiếp trên trang **`/admin/catalog`** (không cần sửa `.env`).

---

## 5. Lưu ý kiểm tra tiếp theo với DB/AI thật
- Chạy bước 4 ở trên để xem điểm cosine thực tế của 3 cặp đồng nghĩa (*"sườn nướng"*, *"cơm tấm"*, *"trứng chiên"*) và 2 cặp dễ nhầm (*"bánh mì ốp la"*, *"cơm gà luộc"*).
- Ghi nhận thời gian phản hồi thực tế của `POST /api/analyze-meal` trên iPhone 4G (mục tiêu p50 `< 3.2s`, p95 `< 4.5s`).
- Chụp thử 1 món ngoài catalog (ví dụ *"Chả giò rế quán X"*), bấm `Lưu bữa ăn`, xác nhận bản ghi xuất hiện trong bảng `UserFoodCatalog` với `source = "ai_verified"` và có `embedding` khác `NULL`.
- Chỉnh nhanh gram 3 lần cùng nhóm (`carb` hoặc `protein`) để kiểm tra `biasFactorApplied` được kích hoạt trong khoảng `[0.75, 1.35]` mà không ghi đè `aiEstimatedGrams` gốc.

