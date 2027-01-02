# Đặc tả Kỹ thuật Nâng cấp Pipeline Chuẩn hóa Dinh dưỡng — NutriLens AI

> **Phạm vi tài liệu**: Giai đoạn 1 → 4 (**Analysis → Requirement Definition → Solution Design → Implementation Planning**).  
> **Trạng thái**: **ĐÃ HOÀN THÀNH** — toàn bộ pipeline (Giai đoạn 1 → 6 + 5 ràng buộc kỹ thuật bổ sung tại §5) đã triển khai và chạy 100% theo cấu hình Database (`SystemConfig` & `AiProviderConfig`).  
> **Ngày lập**: 2026-12-31  
> **Tài liệu liên quan**: [`AGENT.md`](../AGENT.md), [`docs/CODE_STANDARD.md`](CODE_STANDARD.md), [`docs/IMPLEMENTATION_AUDIT.md`](IMPLEMENTATION_AUDIT.md).

---

## Giai đoạn 1 — Analysis (Phân tích hiện trạng)

### 1.1. Hiện trạng pipeline thực tế trong mã nguồn

Chuỗi xử lý hiện tại đi qua 6 mắt xích:
1. Client nén ảnh JPEG `1024px`, quality `0.8` tại `src/features/scan/services/image-compressor.ts`.
2. `POST /api/analyze-meal` ([`src/app/api/analyze-meal/route.ts`](../src/app/api/analyze-meal/route.ts)) xác thực và validate bằng `analyzeMealRequestSchema` ([`src/server/application/schemas/api.schemas.ts`](../src/server/application/schemas/api.schemas.ts)).
3. [`analyzeMealImageUseCase()`](../src/server/application/use-cases/analyze-meal-image.use-case.ts) gọi song song `analyzeMealWithGemini()` và `uploadMealPhotoToSupabase()`.
4. [`gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts) gọi `gemini-2.5-flash` (`temperature: 0.2`, `responseSchema` cứng, timeout `25s`).
5. [`foodCatalogRepository.findBestMatch()`](../src/server/infrastructure/repositories/food-catalog.repository.ts) đối chiếu chuỗi `normalizedKey` với bảng `FoodCatalog` (102 món Việt từ [`prisma/seed.ts`](../prisma/seed.ts)).
6. [`useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts) nhận draft, người dùng chỉnh sửa, rồi gọi `POST /api/meals` → [`logMealUseCase()`](../src/server/application/use-cases/log-meal.use-case.ts) → [`meal.repository.ts`](../src/server/infrastructure/repositories/meal.repository.ts).

### 1.2. Các điểm yếu cốt lõi & tác động tới sai số

| # | Điểm yếu thực tế | Bằng chứng file | Hậu quả thực tế |
| :--- | :--- | :--- | :--- |
| **W1** | **Chỉ so khớp chuỗi con `normalizedKey` ngây thơ** (lấy 2 từ đầu `firstToken` + chọn độ dài gần nhất) | [`food-catalog.repository.ts`](../src/server/infrastructure/repositories/food-catalog.repository.ts#L29-L48) | Dễ khớp nhầm nguy hiểm: `"Bánh mì ốp la"` chung `"banh mi"` với `"Bánh mì thịt chả"` (`235 kcal/100g`); `"Cơm gà luộc"` chung `"com ga"` với `"Cơm gà xối mỡ"` (`185 kcal/100g`). Không hiểu từ đồng nghĩa (`"sườn nướng"` vs `"sườn cốt lết nướng"`). |
| **W2** | **Cột `embedding vector(768)` bỏ không hoàn toàn** | [`prisma/schema.prisma`](../prisma/schema.prisma#L87) | Không có adapter sinh embedding, không có backfill cho 102 món seed, không có index vector (`hnsw`/`ivfflat`), không có truy vấn cosine similarity. |
| **W3** | **Điều kiện ghi đè ngược đời `item.confidence < 75`** | [`analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts#L81) | Vision LLM thường rất tự tin giả (`confidence = 90–96`) ngay cả khi ước lượng sai mật độ năng lượng. Kết quả là mật độ chuẩn `/100g` trong `FoodCatalog` gần như không bao giờ được áp dụng cho các món phổ biến. |
| **W4** | **Thiếu `visualReasoning`, `cookingMethod`, khoảng bất định `minGrams`/`maxGrams`** | [`gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts#L39-L97) | Trong JSON autoregressive, `estimatedGrams` được sinh trực tiếp sau `name` mà chưa buộc mô hình suy luận vật đối chiếu (đũa/muỗng/chén) trước. Không biết cách chế biến (`chiên`, `xào`, `luộc`, `nước dùng`) nên không thể tự suy calo dầu ẩn. |
| **W5** | **Không có kiểm định định luật Atwater & trần vật lý** | [`analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts#L84-L108) | Nếu AI trả `kcal = 350` nhưng `P=20g, C=10g, F=5g` (thực tế chỉ `165 kcal`), hoặc `P+C+F > 100g/100g`, dữ liệu ảo giác đi thẳng ra UI và lưu vào DB. |
| **W6** | **Mất dấu dữ liệu phản hồi người dùng (`Feedback Loop` đứt gãy)** | [`useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts#L166-L194), [`meal.repository.ts`](../src/server/infrastructure/repositories/meal.repository.ts#L22-L35) | `buildMealItemsPayload()` làm rơi `foodCatalogId` và `estimatedGrams`; `MealItem` không lưu `aiEstimatedGrams` gốc trước khi người dùng sửa. Do đó không thể tính tỷ lệ `finalGrams / aiEstimatedGrams` hay học từ lịch sử sửa khẩu phần. |
| **W7** | **Catalog tĩnh không thể bao phủ món ngoài quán** | [`prisma/schema.prisma`](../prisma/schema.prisma#L76-L95) | Các món đặc thù quán quen (vd: `"Chả giò rế"`, `"Sốt me"`, `"Gà nướng mật ong quán X"`) luôn bị coi là món lạ ở mỗi lần chụp tiếp theo. |
| **W8** | **Chưa tận dụng `profile.autoHiddenCalorie` & quy tắc xác định** | [`analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts#L112-L125) | `defaultSelected` hoàn toàn phó mặc cho LLM (`idx < 2`), không kết hợp cờ `autoHiddenCalorie` của hồ sơ, `cookingMethod`, và `contextTags` (`Ăn ngoài quán`, `Nhiều dầu / Chiên`). |
| **W9** | **N+1 DB query khi grounding nguyên liệu** | [`analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts#L69-L76) | Mỗi nguyên liệu chạy riêng 1–2 query Prisma; nếu thêm gọi embedding từng món riêng lẻ sẽ làm tăng mạnh độ trễ và dễ chạm rate limit. |
| **W10** | **Không có `User` calibration / Dynamic Few-Shot context** | [`gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts#L140-L148) | Người dùng hay sửa `"Cơm trắng: AI đoán 150g → thực tế 210g"` ở quán cơm tấm quen, nhưng lần chụp sau hệ thống vẫn lặp lại đúng sai số đó. |

### 1.3. Phân tích chi phí token, độ trễ (mục tiêu `< 4.5s`) và rủi ro lỗi

#### Ngân sách độ trễ (Latency Budget — Target p50 `< 3.2s`, p95 `< 4.5s`)

| Bước xử lý | Ước lượng p50 | Ước lượng p95 | Chiến lược tối ưu để giữ `< 4.5s` |
| :--- | :---: | :---: | :--- |
| 1. Nạp hồ sơ + Dynamic Few-Shot + Bias Factors từ PostgreSQL | `60 ms` | `150 ms` | Gộp 1 `Promise.all` (3 query có index gọn, limit nhỏ). |
| 2. Upload ảnh Supabase Storage | `350 ms` | `1200 ms` | Chạy **song song** với Gemini Vision (không chặn critical path nếu xong sớm). |
| 3. Gemini Flash Vision (`gemini-2.5-flash`) | `1600 ms` | `2900 ms` | Ảnh nén `<= 1024px`, `temperature: 0.15`, `visualReasoning` giới hạn ≤ 2 câu (`maxOutputTokens` hợp lý), cấu hình tắt/giảm thinking token (`thinkingBudget: 0` hoặc tối thiểu trên model hỗ trợ). |
| 4. Batch Gemini Embedding (1 HTTP call cho tất cả tên nguyên liệu) | `220 ms` | `600 ms` | **Bắt buộc batch** toàn bộ `items[].name` trong **1 request duy nhất**, timeout cứng `1500 ms`. Bỏ qua hoàn toàn nếu toàn bộ món đã exact-match `normalizedKey`. |
| 5. Hybrid SQL Search (`FoodCatalog` + `UserFoodCatalog`) | `25 ms` | `80 ms` | Index `hnsw` (`vector_cosine_ops`) + index `normalizedKey`, gộp 1 query/bảng. |
| 6. Atwater Validator + Hidden Calorie Rules + Portion Calibration (pure TS) | `< 2 ms` | `< 5 ms` | Chạy CPU thuần trong `src/domain/`. |
| **Tổng cộng** | **`~1.9s – 2.3s`** | **`~3.8s – 4.3s`** | Đạt mục tiêu **`< 4.5s`** (chỉ cần fallback khi embedding chậm). |

#### Phân tích chi phí token / bữa ăn
- **Input ảnh** (`1024px` JPEG): ~`258–516` tokens cố định (không đổi).
- **Dynamic Few-Shot context** (tối đa 3 bữa rút gọn, mỗi bữa ~35–50 tokens): **+`120–160` tokens** input (rẻ, không đáng kể trên Flash).
- **Output bổ sung** (`visualReasoning` ~40–60 tokens + `cookingMethod`, `minGrams`, `maxGrams`, `foodGroup` ~18 tokens/món × 4 món): **+`120–140` tokens** output.
- **Batch Embedding** (`3–6` cụm từ ngắn, ~25 tokens tổng): chi phí gần như `$0.00001`/bữa (rẻ hơn hàng chục lần so với Vision).
- **Kết luận**: Tổng chi phí mỗi bữa chỉ tăng khoảng **+8% đến +12%**, đổi lại giảm mạnh sai số ảo giác và tăng tốc độ tự học cá nhân hóa.

#### Rủi ro lỗi & phương án phòng vệ

| Rủi ro | Biểu hiện | Cơ chế phòng vệ |
| :--- | :--- | :--- |
| **Gemini Embedding API lỗi / timeout / 429** | Không tạo được vector `768` chiều | Bọc `AbortController` timeout `1.5s`. Khi lỗi, **tự động rơi về `normalizedKey` exact/strict-token match** (không làm fail `/api/analyze-meal`, ghi log cảnh báo nội bộ). |
| **Món hỗn hợp** (phở, bún bò, lẩu, cơm trộn) | Khó tách riêng sợi phở / thịt / nước dùng béo | Prompt yêu cầu phân rã nguyên liệu nguyên tử khi nhìn rõ; với món nước chấp nhận 1 item `"Nước dùng phở/bún"` riêng biệt và gắn `cookingMethod: "broth"` kèm biên độ `minGrams`/`maxGrams` rộng hơn. |
| **Đồ uống & món đóng gói** (trà sữa, cà phê sữa đá, nước ngọt) | Không thấy lượng đường/sữa đặc bên trong | Cho phép `foodGroup: "beverage"`, `cookingMethod: "raw"`, gắn biên độ bất định rộng (`±25%–35%`) để UI nhắc người dùng kiểm tra mức đường/size ly; hướng dẫn chuyển sang tab `Mã vạch` nếu là đồ đóng chai. |
| **Ảnh mờ / thiếu sáng / góc chụp xiên** | Không thấy vật đối chiếu, dễ đoán sai kích thước | Mô hình ghi rõ trong `visualReasoning` + trả `maxGrams - minGrams` rộng & `confidence` thấp (`< 70`). Hệ thống **không** áp Personal Bias lệch quá mạnh nếu ảnh chất lượng thấp và hiển thị badge kiểm tra trên UI `Chi tiết bữa ăn`. |
| **Ô nhiễm `UserFoodCatalog`** (người dùng nhập sai 1000g cơm = 50 kcal) | Lần sau tự lấy dữ liệu rác làm chuẩn | Bắt buộc đi qua **Atwater Sanity Check + trần mật độ theo `foodGroup`** trước khi upsert vào `UserFoodCatalog`. Chỉ cho phép `source: "ai_verified"` khi dữ liệu hợp lệ vật lý. |
| **Seed cũ chứa vài mục lệch nhẹ Atwater** | `kcal` seed khác nhẹ `4P+4C+9F` do chất xơ | Đã kiểm tra [`prisma/seed.ts`](../prisma/seed.ts): độ lệch phần lớn `< 10%` (ví dụ `Sườn cốt lết nướng` lệch ~3.2%, `Đậu hũ trắng luộc` ~9.5%). Ngưỡng Atwater đặt `> 15%` để không làm méo dữ liệu dinh dưỡng chuẩn đã tính cả chất xơ. |

---

## Giai đoạn 2 — Requirement Definition (Định nghĩa yêu cầu)

### 2.1. Functional Requirements (FR)

#### FR1 — Phân rã nguyên liệu nguyên tử & Structured Reasoning
- Output JSON từ Gemini Vision **phải đặt `visualReasoning` ở vị trí đầu tiên** trước `items` để mô hình buộc quan sát vật đối chiếu (đũa ~22–24 cm, muỗng ~16–18 cm, chén ~11–12 cm, lon 330 ml), kích thước đĩa/tô và độ dày thực phẩm trước khi lượng hóa gram.
- Phân rã món ăn thành **nguyên liệu nguyên tử (Atomic Decomposition)** thay vì gộp chung (vd: *"Cơm tấm sườn bì chả"* → `Cơm tấm trắng`, `Sườn cốt lết nướng`, `Bì heo trộn thính`, `Chả trứng hấp`, `Đồ chua & dưa leo`).
- Mỗi item trả về thêm:
  - `cookingMethod`: `"boiled" | "steamed" | "grilled" | "stir_fried" | "deep_fried" | "raw" | "broth" | "baked"`.
  - `foodGroup`: `"carb" | "protein" | "vegetable" | "fat_sauce" | "beverage" | "fruit" | "composite"` (phục vụ trần vật lý & nhóm hiệu chỉnh khẩu phần).
  - `minGrams` & `maxGrams`: khoảng dao động thực tế (`minGrams <= estimatedGrams <= maxGrams`).

#### FR2 — Grounding 3 cấp cho mật độ dinh dưỡng (`/100g`)
- **Cấp 1 — Hybrid Search (`normalizedKey` + `pgvector` cosine similarity `>= 0.85`)**:
  - Tìm đồng thời trên **`FoodCatalog`** (chuẩn hệ thống) và **`UserFoodCatalog`** (của riêng `profileId`).
  - Quy tắc ưu tiên:
    1. Exact match `normalizedKey` trên `UserFoodCatalog` (nếu đã được xác nhận `verifiedCount >= 1`) hoặc `FoodCatalog` (`similarity = 1.0`).
    2. Vector cosine similarity **`>= 0.85`** (mặc định lưu trong `SystemConfig.vectorSimilarityThreshold` — chỉnh trực tiếp tại `/admin/catalog`, không dùng `.env`; lọc ưu tiên cùng `foodGroup` và cho phép `"composite"`; nếu chênh lệch `< 0.03`, ưu tiên `FoodCatalog` hệ thống).
    3. Strict token fallback (chỉ dùng khi Embedding lỗi/timeout): yêu cầu **Jaccard token overlap `>= 0.67`** (loại bỏ triệt để lỗi khớp 2 từ đầu `"bánh mì ốp la"` → `"bánh mì thịt chả"`).
  - **Quan trọng**: Khi đã khớp Cấp 1, **LUÔN** tính lại dinh dưỡng theo công thức `mật_độ_catalog_per_100g × (calibratedGrams / 100)` (**bỏ** điều kiện `confidence < 75`).
  - Gắn `groundingSource = "catalog" | "user_catalog"`.
- **Cấp 2 — Món ngoài catalog + Atwater Sanity Check**:
  - Khi không khớp Cấp 1, giữ ước lượng từ Gemini nhưng bắt buộc đi qua kiểm định thuần tại `src/domain/atwater-validator.ts`:
    - **Trần vật lý trên 100g**: `P_100 + C_100 + F_100 <= 100g` (nếu vượt, co tỷ lệ đều về `<= 100g`).
    - **Trần mật độ theo `foodGroup`**: vd `vegetable` ≤ `180 kcal/100g` (trừ rau chiên/xào dầu), `beverage` ≤ `160 kcal/100g`, `carb` (chín) ≤ `400 kcal/100g`, `protein` ≤ `420 kcal/100g`, `fat_sauce` ≤ `900 kcal/100g`.
    - **Định luật Atwater**: tính $kcal_{atwater} = 4P + 4C + 9F$. Nếu `|kcal - kcal_atwater| / max(kcal_atwater, 1) > 0.15` (lệch `> 15%`), tự động hiệu chỉnh `kcal = round(kcal_atwater)` (bảo toàn 3 giá trị macro đã qua trần vật lý).
  - Gắn `groundingSource = "ai_atwater_checked"` (nếu đã sửa) hoặc `"ai_raw"` (nếu đạt sẵn).
- **Cấp 3 — `UserFoodCatalog` tự lớn (Feedback Persistence)**:
  - Khi người dùng bấm **`Lưu bữa ăn`** (`POST /api/meals`) hoặc **`Cập nhật`** (`PATCH /api/meals/[id]`), với mỗi nguyên liệu có `groundingSource` thuộc `ai_raw | ai_atwater_checked` (tức ngoài catalog) và đã qua kiểm định Atwater + trần vật lý:
    - Tự động lưu/upsert vào **`UserFoodCatalog`** của `profileId` với `source: "ai_verified"` (hoặc `"user_manual"` nếu người dùng thêm tay), mật độ `/100g` tính từ giá trị người dùng đã xác nhận, kèm sinh `embedding vector(768)` chạy trong **`after()`** từ `next/server` (tuyệt đối không dùng fire-and-forget promise trần để tránh bị kill trên Vercel Serverless).
    - Lần quét sau gặp lại đúng món quán quen đó sẽ khớp ngay **Cấp 1**!

#### FR3 — Portion Calibration & Quy tắc Calo ẩn xác định
- **Quy tắc Calo ẩn xác định (`src/domain/hidden-calorie-rules.ts`)**:
  - Kết hợp `cookingMethod` + `contextTags` (`"Ăn ngoài quán"`, `"Nhiều dầu / Chiên"`, `"Có nước sốt"`, `"Ít cơm"`) + cờ `profile.autoHiddenCalorie`.
  - Gợi ý/bổ sung dầu ăn, mỡ hành, nước sốt chuẩn xác theo từng phương pháp nấu nếu AI chưa liệt kê (tránh nhân đôi trùng lặp bằng kiểm tra từ khóa chuẩn hóa).
  - `defaultSelected` tuân theo cờ `profile.autoHiddenCalorie` và ngữ cảnh thay vì phó mặc `idx < 2`.
- **Personal Bias Factor (`src/domain/portion-calibrator.ts`)**:
  - Từ lịch sử các bữa ăn đã lưu có đủ `aiEstimatedGrams` và `estimatedGrams` (khối lượng cuối cùng người dùng xác nhận):
    - Tính trung bình (hoặc trung vị/trimmed mean cho bền với outlier) của tỷ lệ `ratio = finalGrams / aiEstimatedGrams` trên **tối đa 15 lần sửa gần nhất** theo từng `foodGroup`.
    - Chỉ kích hoạt khi có **`>= 3` mẫu** trong cùng `foodGroup`.
    - Kẹp cứng hệ số trong khoảng an toàn **`[0.75, 1.35]`**.
    - Nhân vào `estimatedGrams`, `minGrams`, `maxGrams` **trước** khi nhân mật độ dinh dưỡng `/100g` để đảm bảo tính đồng nhất (`Single Source of Truth`).
    - Bỏ qua calibration cho các bữa nhập tay (`aiEstimatedGrams == null`) hoặc món người dùng đã gắn `0.5x/1.5x` toàn đĩa làm lệch tỷ lệ (dùng `finalItemGrams * portionMultiplier` làm `finalGrams` thực tế).
- **Dynamic Few-Shot Context**:
  - Trước khi gọi Gemini Vision, lấy **tối đa 3 bữa ăn gần nhất** của `profileId` mà người dùng có chỉnh sửa gram/nguyên liệu (ưu tiên bữa có trùng `contextTags` hoặc từ khóa trong `note`, ví dụ cùng ghi tên quán).
  - Nén thành 3 dòng văn bản cực gọn (≤ 150 tokens) nhúng vào prompt người dùng làm tham chiếu khẩu phần thực tế của riêng người dùng.

#### FR4 — Hiển thị độ bất định nhẹ trên UI `Chi tiết bữa ăn`
- Trên màn `Chi tiết bữa ăn` ([`IngredientList.tsx`](../src/features/meal-detail/components/breakdown/IngredientList.tsx)), giữ giao diện thoáng sạch, **không** hiển thị thuật ngữ kỹ thuật hay công thức.
- Đánh dấu nhẹ các nguyên liệu cần người dùng liếc kiểm tra nhanh khi thỏa 1 trong 2 điều kiện:
  - **Biên độ rộng**: `(maxGrams - minGrams) / max(estimatedGrams, 1) >= 0.35` (chênh lệch ≥ 35%).
  - **Ngoài catalog**: `groundingSource` là `"ai_raw"` hoặc `"ai_atwater_checked"` (chưa có trong catalog).
- Cách hiển thị đúng Design System NutriLens:
  - Chấm trạng thái đổi sang màu vàng hổ phách **`#F59E0B`** (thay vì xanh `#10B981`).
  - Dòng phụ nhỏ gọn `11px` ngay dưới tên món (chỉ hiện ở `mode === "create"`): vd `Ước lượng 120–190g` (`tabular-nums`) hoặc chip nhỏ `Món mới` để người dùng chỉ cần rà đúng 1–2 món dễ lệch nhất.
  - Khi bấm vào pill gram mở inline stepper `- / +`, hiện luôn khoảng tham khảo nhỏ nếu có `minGrams`/`maxGrams`.

### 2.2. Non-Functional Requirements (NFR)

| Hạng mục | Yêu cầu | Chỉ số đo lường |
| :--- | :--- | :--- |
| **Độ trễ (Latency)** | Toàn bộ `POST /api/analyze-meal` phản hồi nhanh trên mạng 4G di động | p50 `< 3.2s`, p95 `< 4.5s` |
| **Khả năng chịu lỗi (Resilience)** | Embedding API lỗi, timeout hoặc DB thiếu vector index không bao giờ làm crash quét ảnh | Tự rơi về `normalizedKey` + strict Jaccard fallback; lỗi storage ảnh không fail request |
| **Tương thích ngược (Backward Compatibility)** | Không phá vỡ bất kỳ bản ghi `MealLog` / `MealItem` / `MealPreset` cũ nào và không làm gãy frontend cũ | Toàn bộ cột mới trên `MealItem` / `MealLog` đều nullable/có default; DTO giữ nguyên các trường hiện tại |
| **Chi phí AI** | Không gọi LLM lần 2 để kiểm định hay sinh embedding từng món rời rạc | Tối đa 1 Vision call + 1 Batch Embedding call/lần quét; chi phí tăng ≤ `15%` |
| **Chuẩn hóa dữ liệu** | Mọi tổng calo & macro tiếp tục tính động từ `items` × `portionMultiplier` | 100% tuân thủ `docs/CODE_STANDARD.md` §5 |
| **Bảo mật & Multi-tenant** | `UserFoodCatalog` và Dynamic Few-Shot bắt buộc cô lập theo `profileId` | Không rò rỉ dữ liệu món quen hay ghi chú quán giữa các user khi tắt `SINGLE_USER_MODE` |
| **Ngôn ngữ & UI** | Giữ 100% tiếng Việt tự nhiên (`Đạm` / `Tinh bột` / `Chất béo`), mọi số liệu gắn `tabular-nums` | Đạt chuẩn `docs/DESIGN_SYSTEM.md` trên viewport `390x844` |

---

## Giai đoạn 3 — Solution Design (Thiết kế giải pháp kỹ thuật)

### 3.1. Sơ đồ luồng dữ liệu End-to-End

```mermaid
flowchart TD
    A["Ảnh nén Client (JPEG <= 1024px) + contextTags + note"] --> B["POST /api/analyze-meal"]
    B --> C{"Kiểm tra quota & Zod"}
    C --> D["Song song: Load Profile + Dynamic Few-Shot (<=3) + Personal Bias Map"]
    C --> E["Song song: Upload Supabase Storage"]
    D --> F["Gemini Flash Vision (visualReasoning -> Atomic Items + cookingMethod + min/maxGrams)"]
    F --> G["Batch Gemini Embedding (1 call, timeout 1.5s)"]
    G -->|OK| H["Hybrid Search Cấp 1: FoodCatalog + UserFoodCatalog (exact / cosine >= 0.85)"]
    G -->|Timeout / Lỗi| H2["Fallback Cấp 1: normalizedKey exact / Jaccard >= 0.67"]
    H --> I{"Khớp Catalog?"}
    H2 --> I
    I -->|Có| J["Lấy mật độ chuẩn /100g (luôn áp dụng, bỏ điều kiện confidence < 75)"]
    I -->|Không| K["Cấp 2: Atwater Sanity Check (4P+4C+9F, trần 100g & trần nhóm)"]
    J --> L["Portion Calibrator (Personal Bias Factor [0.75, 1.35] khi n >= 3)"]
    K --> L
    L --> M["Hidden Calorie Rules (cookingMethod + contextTags + autoHiddenCalorie)"]
    E --> N["Trả AnalyzeMealResponse (kèm groundingSource, min/maxGrams, aiEstimatedGrams)"]
    M --> N
    N --> O["UI Chi tiết bữa ăn (chấm #F59E0B cho món bất định / ngoài catalog)"]
    O -->|"Người dùng sửa gram & bấm Lưu"| P["POST /api/meals (lưu aiEstimatedGrams + final estimatedGrams)"]
    P --> Q["Cấp 3 (async non-blocking): Upsert UserFoodCatalog (source=ai_verified + embedding)"]
    Q -->|"Cập nhật lịch sử sửa"| D
```

### 3.2. Thiết kế thay đổi `prisma/schema.prisma`

> **Quyết định thiết kế: Tách riêng `UserFoodCatalog` thay vì gộp vào `FoodCatalog`**  
> Lý do: (1) `FoodCatalog` là dữ liệu chuẩn dùng chung toàn hệ thống (admin/seed kiểm soát, không bị user ghi đè nhầm khi nhập tay), (2) Cô lập hoàn toàn theo `profileId` (sẵn sàng cho RLS đa người dùng khi thương mại hóa), (3) Dễ dàng dọn dẹp/kiểm duyệt món `ai_verified` mà không ảnh hưởng bảng chuẩn.

Các thay đổi đề xuất (tương thích 100% dữ liệu cũ):

```prisma
enum CookingMethod {
  boiled
  steamed
  grilled
  stir_fried
  deep_fried
  raw
  broth
  baked
}

enum FoodGroup {
  carb
  protein
  vegetable
  fat_sauce
  beverage
  fruit
  composite
}

enum GroundingSource {
  catalog
  user_catalog
  ai_raw
  ai_atwater_checked
  manual
}

enum UserFoodSource {
  ai_verified
  user_manual
}

// 1. Bổ sung trường metadata trên FoodCatalog (nullable/default để tương thích cũ)
model FoodCatalog {
  id             String                       @id @default(cuid())
  nameVi         String                       @unique
  normalizedKey  String
  category       String
  foodGroup      FoodGroup                    @default(composite)
  unitLabel      String                       @default("100g")
  defaultGrams   Float                        @default(100)
  kcalPer100g    Float
  proteinPer100g Float
  carbsPer100g   Float
  fatPer100g     Float
  isHiddenFat    Boolean                      @default(false)
  embedding      Unsupported("vector(768)")?
  embeddingModel String?
  createdAt      DateTime                     @default(now())
  updatedAt      DateTime                     @updatedAt

  mealItems MealItem[]

  @@index([normalizedKey])
  @@index([category])
  @@index([foodGroup])
}

// 2. Bảng mới: UserFoodCatalog — Cấp 3 tự lớn theo từng người dùng
model UserFoodCatalog {
  id             String                       @id @default(cuid())
  profileId      String
  nameVi         String
  normalizedKey  String
  foodGroup      FoodGroup                    @default(composite)
  cookingMethod  CookingMethod?
  unitLabel      String                       @default("100g")
  defaultGrams   Float                        @default(100)
  kcalPer100g    Float
  proteinPer100g Float
  carbsPer100g   Float
  fatPer100g     Float
  isHiddenFat    Boolean                      @default(false)
  source         UserFoodSource               @default(ai_verified)
  verifiedCount  Int                          @default(1)
  lastUsedAt     DateTime                     @default(now())
  embedding      Unsupported("vector(768)")?
  embeddingModel String?
  createdAt      DateTime                     @default(now())
  updatedAt      DateTime                     @updatedAt

  profile Profile @relation(fields: [profileId], references: [id], onDelete: Cascade)

  @@unique([profileId, normalizedKey])
  @@index([profileId, normalizedKey])
  @@index([profileId, lastUsedAt])
}

// 3. Mở rộng MealLog để lưu suy luận thị giác phục vụ audit & debug
model MealLog {
  // ... các cột cũ giữ nguyên ...
  visualReasoning String?
}

// 4. Mở rộng MealItem để phục vụ Feedback Loop & độ bất định
model MealItem {
  // ... các cột cũ giữ nguyên ...
  userFoodCatalogId String?
  aiEstimatedGrams  Float?
  minGrams          Float?
  maxGrams          Float?
  cookingMethod     CookingMethod?
  foodGroup         FoodGroup?
  groundingSource   GroundingSource?
  biasFactorApplied Float?
}
```

#### SQL Migration bổ sung cho Vector Index (`pgvector`)
Do Prisma chưa tự sinh DDL cho `hnsw`, chạy kèm migration SQL:

```sql
-- HNSW phù hợp nhất cho tập dữ liệu tăng dần từ 100 -> 50.000 món (không cần bước train như ivfflat)
CREATE INDEX IF NOT EXISTS food_catalog_embedding_hnsw_idx
  ON "FoodCatalog"
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS user_food_catalog_embedding_hnsw_idx
  ON "UserFoodCatalog"
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
```

> Lưu ý: truy vấn cosine similarity trên `pgvector` dùng công thức `1 - (embedding <=> $1::vector) AS similarity` và lọc theo `SystemConfig.vectorSimilarityThreshold` (mặc định **`0.85`**). Với `UserFoodCatalog`, luôn lọc chặt `WHERE "profileId" = $2 AND embedding IS NOT NULL`.

### 3.3. Hợp đồng TypeScript & Zod Schema mới (Tương thích ngược)

#### Mở rộng `src/domain/nutrition.ts` (giữ nguyên toàn bộ trường cũ, thêm trường optional)

```ts
export type CookingMethod =
  | "boiled"
  | "steamed"
  | "grilled"
  | "stir_fried"
  | "deep_fried"
  | "raw"
  | "broth"
  | "baked";

export type FoodGroup =
  | "carb"
  | "protein"
  | "vegetable"
  | "fat_sauce"
  | "beverage"
  | "fruit"
  | "composite";

export type GroundingSource =
  | "catalog"
  | "user_catalog"
  | "ai_raw"
  | "ai_atwater_checked"
  | "manual";

export interface MealIngredientItem extends NutritionMacros {
  id: string;
  name: string;
  amountLabel: string;
  confidence?: number;
  isHiddenFat?: boolean;
  // Các trường mới (toàn bộ optional để tương thích ngược dữ liệu cũ)
  foodCatalogId?: string;
  userFoodCatalogId?: string;
  estimatedGrams?: number;
  aiEstimatedGrams?: number;
  minGrams?: number;
  maxGrams?: number;
  cookingMethod?: CookingMethod;
  foodGroup?: FoodGroup;
  groundingSource?: GroundingSource;
  biasFactorApplied?: number;
}
```

#### Schema Gemini Vision mới (`src/server/infrastructure/ai/gemini-vision.adapter.ts`)

```ts
// Thứ tự property trong RESPONSE_SCHEMA bắt buộc đặt `visualReasoning` ĐẦU TIÊN
export const geminiItemSchema = z.object({
  name: z.string().min(1),
  foodGroup: foodGroupSchema,
  cookingMethod: cookingMethodSchema,
  estimatedGrams: z.number().positive(),
  minGrams: z.number().positive(),
  maxGrams: z.number().positive(),
  kcal: z.number().min(0),
  proteinG: z.number().min(0),
  carbsG: z.number().min(0),
  fatG: z.number().min(0),
  confidence: z.number().min(0).max(100),
});

export const geminiVisionResultSchema = z.object({
  visualReasoning: z.string().min(1).max(600), // ĐỨNG ĐẦU JSON
  mealTitle: z.string().min(1),
  items: z.array(geminiItemSchema).min(1),
  suggestedHiddenCalories: z.array(geminiHiddenCalorieSchema).default([]),
});
```

#### Mở rộng `src/server/application/schemas/api.schemas.ts`
- Thêm `cookingMethodSchema`, `foodGroupSchema`, `groundingSourceSchema`.
- Mở rộng `mealItemInputSchema` thêm các field optional: `userFoodCatalogId`, `aiEstimatedGrams`, `minGrams`, `maxGrams`, `cookingMethod`, `foodGroup`, `groundingSource`, `biasFactorApplied`.
- Mở rộng `createMealRequestSchema` & `updateMealRequestSchema` thêm `visualReasoning: z.string().max(600).nullable().optional()`.
- Giữ nguyên toàn bộ ràng buộc `imageDataUrlSchema` (MIME JPEG/PNG/WebP, `<= 2MB`).

### 3.4. Thiết kế 3 module thuật toán thuần trong `src/domain/`

Toàn bộ không phụ thuộc React/Prisma/SDK để dễ unit test bằng `bun test` và dùng chung nếu cần.

#### 1. `src/domain/atwater-validator.ts`
- **Hằng số trần vật lý theo `FoodGroup`** (`kcalPer100g` tối đa & dung sai Atwater `ATWATER_MAX_DEVIATION = 0.15`):
  - `carb`: `420`, `protein`: `420`, `vegetable`: `180`, `fruit`: `200`, `beverage`: `180`, `fat_sauce`: `900`, `composite`: `500`.
  - Lưu ý ngoại lệ: nếu `cookingMethod` là `"deep_fried"` hoặc `"stir_fried"`, nới trần `vegetable` lên `260 kcal/100g`.
- **Hàm `validateAndNormalizePer100g(input)`**:
  1. Quy đổi về mật độ `/100g` từ `(grams, kcal, protein, carbs, fat)`.
  2. Kẹp `>= 0` và loại `NaN`/`Infinity`.
  3. Kiểm tra trần tổng khối lượng chất đa lượng: nếu `P_100 + C_100 + F_100 > 100`, co đều theo hệ số `100 / sum`.
  4. Kiểm tra trần năng lượng theo `foodGroup` + `cookingMethod`: nếu `atwaterKcal = 4P_100 + 4C_100 + 9F_100` vượt trần nhóm, co tỷ lệ đều về đúng trần nhóm.
  5. Kiểm tra định luật Atwater: nếu `|inputKcal_100 - atwaterKcal| / max(atwaterKcal, 1) > 0.15`, đặt `kcal_100 = atwaterKcal` và gắn cờ `wasCorrected = true`.
  6. Trả về `{ kcalPer100g, proteinPer100g, carbsPer100g, fatPer100g, wasCorrected, isSafeForUserCatalog }`.
- **Hàm `isPhysicallyValidForCatalog(densityPer100g, foodGroup)`**: dùng làm chốt chặn trước khi upsert vào `UserFoodCatalog` (từ chối các giá trị quá bất thường như `0 kcal` cho thịt/cơm hoặc `> 900 kcal/100g`).

#### 2. `src/domain/hidden-calorie-rules.ts`
- **Ma trận quy tắc xác định** dựa trên `cookingMethod` của các item chính + `contextTags`:
  - Có item `stir_fried` + tag `"Ăn ngoài quán"`: gợi ý `"Dầu ăn xào (dầu thực vật)"` (`10g`, `88 kcal`, `fat: 10g`).
  - Có item `deep_fried`: gợi ý `"Dầu chiên bám bề mặt"` (`8g`, `71 kcal`, `fat: 8g`).
  - Có item `grilled` + `"Ăn ngoài quán"` (tên gợi nhớ thịt/sườn/bún): gợi ý `"Mỡ hành & dầu phết"` (`8g`, `63 kcal`, `fat: 6.7g`).
  - Có tag `"Nhiều dầu / Chiên"`: nâng định lượng dầu ẩn gợi ý × `1.3` và tự bật `defaultSelected = profile.autoHiddenCalorie`.
  - Có tag `"Có nước sốt"`: gợi ý `"Nước mắm pha / nước sốt"` (`20g`, `27 kcal`, `carbs: 6g`).
  - Có item `broth`: gợi ý `"Nước dùng (váng béo)"` (`180ml`, `30 kcal`, `defaultSelected = false`).
- **Chống trùng lặp**: so khớp từ khóa chuẩn hóa (`"dau"`, `"mo hanh"`, `"nuoc mam"`, `"nuoc sot"`, `"nuoc dung"`) giữa các mục AI trả về và quy tắc xác định. Nếu AI đã nhận diện mục tương đương, giữ mục AI (đã qua Atwater check) và chỉ áp `defaultSelected` theo cờ `profile.autoHiddenCalorie`.

#### 3. `src/domain/portion-calibrator.ts`
- **Hàm `computePersonalBiasByGroup(samples)`**:
  - Đầu vào: mảng `{ foodGroup, aiEstimatedGrams, finalGrams, loggedAt }` (lấy tối đa 15 mẫu gần nhất mỗi nhóm có `aiEstimatedGrams >= 10` và `finalGrams > 0`).
  - Nếu `samples.length < 3` → trả về `1.0` (chưa đủ dữ liệu cá nhân).
  - Loại bỏ outlier quá cực đoan (`ratio < 0.4` hoặc `ratio > 2.5`) trước khi tính trung bình có trọng số (hoặc **median** để ổn định với 1 lần user sửa nhầm).
  - Kẹp cứng kết quả trong **`[0.75, 1.35]`**.
- **Hàm `applyPortionBias(item, biasMap)`**:
  - Nhân `bias` vào `estimatedGrams`, `minGrams`, `maxGrams` (đảm bảo `minGrams <= estimatedGrams <= maxGrams`).
  - Không áp bias cho mục `isHiddenFat: true` hoặc `foodGroup === "beverage"` trừ khi đủ mẫu riêng.
- **Hàm `isUncertainIngredient(item)`** (dùng chung cho UI `IngredientList.tsx`):
  - Trả về `true` khi:
    - `groundingSource === "ai_raw" || groundingSource === "ai_atwater_checked"`, **hoặc**
    - `minGrams && maxGrams && estimatedGrams && (maxGrams - minGrams) / estimatedGrams >= 0.35`.

### 3.5. Thiết kế Adapter mới: `gemini-embedding.adapter.ts`
- Model cấu hình qua **`SystemConfig.embeddingModel`** (mặc định `"gemini-embedding-001"`) và API Key giải mã AES-256-GCM từ **`AiProviderConfig`** trong Database (không đọc `process.env.*`), với `taskType: "SEMANTIC_SIMILARITY"` và `outputDimensionality: 768`.
- **Batch function `embedTextsBatch(texts: string[])`**:
  - Gọi 1 request batch duy nhất với `AbortController` timeout **`1500 ms`**.
  - Normalize L2 vector trả về để đảm bảo cosine similarity nhất quán trên `pgvector`.
  - Khi lỗi/timeout/thiếu key → trả về `null` (caller fallback về `normalizedKey` + Jaccard `>= 0.67`).
- Chế độ dùng cho backfill script (`prisma/backfill-embeddings.ts`):
  - Tự chạy **2 câu `CREATE INDEX IF NOT EXISTS ... USING hnsw (embedding vector_cosine_ops)`** bằng `prisma.$executeRawUnsafe` để idempotent ngay sau `bunx prisma db push`.
  - Cuối script tự kiểm chứng 3 cặp đồng nghĩa (*"sườn nướng"* → *"Sườn cốt lết nướng"*, *"cơm tấm"* → *"Cơm tấm trắng"*, *"trứng chiên"* → *"Trứng gà ốp la"*) và 2 cặp dễ nhầm (*"bánh mì ốp la"* vs *"Bánh mì thịt chả"*, *"cơm gà luộc"* vs *"Cơm gà xối mỡ"*), in bảng similarity ra console.

---

## Giai đoạn 4 — Implementation Planning (Lập kế hoạch triển khai)

Các task được chia nhỏ theo thứ tự phụ thuộc rõ ràng; mỗi task có thể kiểm thử và rollback độc lập.

| Task | Phạm vi & File tạo mới / sửa đổi | Tiêu chí nghiệm thu (Acceptance Criteria) | Kế hoạch Rollback |
| :--- | :--- | :--- | :--- |
| **T1 — Domain Pure Algorithms & Types** | - Tạo [`src/domain/atwater-validator.ts`](../src/domain/atwater-validator.ts)<br>- Tạo [`src/domain/hidden-calorie-rules.ts`](../src/domain/hidden-calorie-rules.ts)<br>- Tạo [`src/domain/portion-calibrator.ts`](../src/domain/portion-calibrator.ts)<br>- Sửa [`src/domain/nutrition.ts`](../src/domain/nutrition.ts) (thêm types & optional fields) | - 100% pure TS, không import server/React.<br>- `bun test` phủ hết case Atwater lệch `> 15%`, trần `P+C+F > 100g`, bias kẹp `[0.75, 1.35]` với `< 3` mẫu vs `>= 3` mẫu, chống trùng hidden calories.<br>- `bunx tsc --noEmit` exit `0`. | `git revert` commit T1; chưa đụng DB hay API. |
| **T2 — Prisma Schema, Vector Index & Backfill Embeddings** | - Sửa [`prisma/schema.prisma`](../prisma/schema.prisma) (thêm enums, `UserFoodCatalog`, cột optional trên `FoodCatalog`, `MealLog`, `MealItem`)<br>- Thêm SQL migration tạo index `hnsw` cho `FoodCatalog` & `UserFoodCatalog`<br>- Tạo `src/server/infrastructure/ai/gemini-embedding.adapter.ts`<br>- Sửa [`prisma/seed.ts`](../prisma/seed.ts) (gắn `foodGroup` cho 102 món)<br>- Tạo `prisma/backfill-embeddings.ts` (chạy bằng `bun prisma/backfill-embeddings.ts`) | - `bunx prisma validate` & `bunx prisma db push` thành công không mất dữ liệu cũ.<br>- Chạy `bun prisma/seed.ts && bun prisma/backfill-embeddings.ts` sinh đủ `102/102` vector `768` chiều và kiểm tra câu SQL cosine similarity trả đúng món đồng nghĩa (`"sườn nướng"` → `"Sườn cốt lết nướng"`). | Các cột mới đều nullable/default; drop `UserFoodCatalog` & HNSW index nếu cần quay về schema cũ (bảng `MealLog`/`MealItem` cũ giữ nguyên). |
| **T3 — Repositories & Feedback Loop Storage** | - Sửa [`food-catalog.repository.ts`](../src/server/infrastructure/repositories/food-catalog.repository.ts) (Hybrid Search: exact `normalizedKey` → `pgvector >= 0.85` → strict Jaccard `>= 0.67`)<br>- Tạo `src/server/infrastructure/repositories/user-food-catalog.repository.ts` (Hybrid Search theo `profileId`, upsert `ai_verified`, cập nhật `verifiedCount`)<br>- Sửa [`meal.repository.ts`](../src/server/infrastructure/repositories/meal.repository.ts) (lưu/trả đủ `visualReasoning`, `aiEstimatedGrams`, `minGrams`, `maxGrams`, `cookingMethod`, `foodGroup`, `groundingSource`, `biasFactorApplied`; thêm hàm lấy `<= 3` bữa Few-Shot và mẫu calibration theo nhóm) | - Đảm bảo `"Bánh mì ốp la"` KHÔNG còn khớp nhầm `"Bánh mì thịt chả"`.<br>- Mọi truy vấn `UserFoodCatalog` và Few-Shot đều có điều kiện `profileId`.<br>- Có test/script kiểm tra fallback Jaccard hoạt động khi embedding = `null`. | Giữ nhánh fallback `normalizedKey` cũ qua cờ DB **`SystemConfig.enableHybridGrounding = false`** (bật/tắt tại `/admin`) để tắt nhanh vector search khi cần. |
| **T4 — Nâng cấp Gemini Vision, Schemas & Use Cases** | - Sửa [`api.schemas.ts`](../src/server/application/schemas/api.schemas.ts)<br>- Sửa [`gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts) (`visualReasoning` đầu JSON, `cookingMethod`, `foodGroup`, `minGrams`/`maxGrams`, Dynamic Few-Shot block)<br>- Sửa [`analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts) (Grounding 3 cấp không còn `confidence < 75`, Batch Embedding 1 call, Atwater Validator, Personal Bias, Hidden Calorie Rules)<br>- Sửa [`log-meal.use-case.ts`](../src/server/application/use-cases/log-meal.use-case.ts) & `PATCH /api/meals/[id]` (kích hoạt async non-blocking upsert `UserFoodCatalog` khi lưu/sửa bữa ăn) | - `POST /api/analyze-meal` luôn trả đúng JSON tương thích ngược + trường mới.<br>- Đo độ trễ thực tế với ảnh thật: p50 `< 3.2s`, p95 `< 4.5s`.<br>- Giả lập Embedding timeout → request vẫn `200 OK` bằng fallback `normalizedKey`/Jaccard.<br>- Lưu bữa có món ngoài catalog đã kiểm định → xuất hiện bản ghi `UserFoodCatalog` với `source = "ai_verified"`. | Cờ DB **`SystemConfig.enableHybridGrounding = false`** & **`SystemConfig.enableUserCatalogLearning = false`** (chỉnh trực tiếp tại `/admin`) để tắt tức thì từng lớp mà không cần deploy lại. |
| **T5 — Bảo toàn metadata & UI độ bất định trên `meal-detail`** | - Sửa [`src/features/meal-detail/types.ts`](../src/features/meal-detail/types.ts)<br>- Sửa [`src/features/meal-detail/hooks/useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts) (giữ `foodCatalogId`, `userFoodCatalogId`, `estimatedGrams`, `aiEstimatedGrams`, `minGrams`, `maxGrams`, `cookingMethod`, `foodGroup`, `groundingSource`, `biasFactorApplied` trong `buildMealItemsPayload` và khi chỉnh stepper `- / +`)<br>- Sửa [`src/features/meal-detail/components/breakdown/IngredientList.tsx`](../src/features/meal-detail/components/breakdown/IngredientList.tsx) (chấm vàng `#F59E0B` + dòng `Ước lượng X–Yg` / `Món mới` khi `isUncertainIngredient(item)`) | - Toàn bộ số liệu có `tabular-nums`, tiếng Việt 100%, không tràn ngang trên `390x844`.<br>- Sửa gram bằng stepper rồi bấm `Lưu bữa ăn` gửi đúng cặp `(aiEstimatedGrams, estimatedGrams)` lên DB.<br>- Các món khớp catalog có biên độ hẹp vẫn giữ chấm xanh `#10B981` gọn gàng. | `git revert` commit T5; backend vẫn hoạt động bình thường vì các trường gửi lên đều optional. |
| **T6 — Bộ Test & Đánh giá sai số thực tế** | - Tạo `tests/domain/atwater-validator.test.ts`<br>- Tạo `tests/domain/hidden-calorie-rules.test.ts`<br>- Tạo `tests/domain/portion-calibrator.test.ts`<br>- Tạo `tests/server/grounding-fallback.test.ts` (mock Prisma + embedding failure)<br>- Cập nhật [`docs/IMPLEMENTATION_AUDIT.md`](IMPLEMENTATION_AUDIT.md) | - `bun test` pass 100%.<br>- `bunx prisma validate`, `bunx tsc --noEmit`, `bun run lint`, `bun run build` đều exit `0`.<br>- Chụp thử 3–5 món Việt thực tế ở `390x844` xác nhận thời gian phản hồi `< 4.5s`, hiển thị chấm bất định đúng, lưu được `UserFoodCatalog`. | Chỉ thêm file test & cập nhật docs; không ảnh hưởng runtime. |

---

## 5. Ràng buộc kỹ thuật bắt buộc bổ sung (Đã duyệt 2026-12-31)

1. **Post-response an toàn trên Next.js 16 (`after()`)**: Tác vụ sinh embedding & upsert `UserFoodCatalog` trong `POST /api/meals` và `PATCH /api/meals/[id]` **BẮT BUỘC** bọc trong `after()` từ `next/server` (không dùng fire-and-forget promise trần).
2. **Chống cộng dồn Bias**: `MealItem.aiEstimatedGrams` luôn lưu khối lượng **THÔ** từ Gemini Vision **trước khi** nhân `biasFactorApplied`. Công thức calibration luôn dùng `finalGrams / aiEstimatedGrams` gốc. Khi người dùng tự sửa tên nguyên liệu ở màn `Chi tiết bữa ăn`, reset `foodCatalogId = null`, `userFoodCatalogId = null`, `groundingSource = "manual"`.
3. **Ép thứ tự JSON & giảm độ trễ Gemini**: Trong `gemini-vision.adapter.ts`, khai báo tường minh `propertyOrdering: ["visualReasoning", "mealTitle", "items", "suggestedHiddenCalories"]` trong `responseSchema` và cấu hình `thinkingConfig: { thinkingBudget: 0 }` trên `gemini-2.5-flash`.
4. **Siết độ chính xác `pgvector`**:
   - `gemini-embedding.adapter.ts` truyền nhất quán `taskType: "SEMANTIC_SIMILARITY"` cùng `outputDimensionality: 768`.
   - Câu SQL cosine similarity lọc ưu tiên cùng `foodGroup` (cho phép `"composite"`), ngưỡng khởi điểm **`0.85`** (đọc từ **`SystemConfig.vectorSimilarityThreshold`** trong Database, chỉnh trực tiếp tại `/admin/catalog`).
   - Cuối `prisma/backfill-embeddings.ts` tự chạy kiểm chứng 3 cặp đồng nghĩa + 2 cặp dễ nhầm và in bảng similarity ra console.
5. **HNSW Index idempotent**: Chạy thẳng 2 câu `CREATE INDEX IF NOT EXISTS ... USING hnsw (embedding vector_cosine_ops)` bằng `prisma.$executeRawUnsafe` ngay trong `prisma/backfill-embeddings.ts`.

---

## Tóm tắt các quyết định thiết kế cần duyệt trước Giai đoạn 5

1. **Tách bảng `UserFoodCatalog` riêng** (cô lập theo `profileId`, có `source: "ai_verified" | "user_manual"` và `embedding vector(768)`) thay vì nhồi dữ liệu AI vào bảng chuẩn `FoodCatalog`.
2. **Dùng HNSW index** cho `pgvector(768)` + model `gemini-embedding-001` (`outputDimensionality: 768`) với **1 batch call duy nhất** (timeout cứng `1.5s`, tự fallback về `normalizedKey` + strict Jaccard `>= 0.67`).
3. **Bỏ hẳn điều kiện `confidence < 75`**: khi đã khớp Cấp 1 (exact hoặc cosine `>= 0.85`), luôn dùng mật độ chuẩn `/100g` từ catalog × khối lượng đã calibrate.
4. **Thêm `aiEstimatedGrams` trên `MealItem`** để đo thật `finalGrams / aiEstimatedGrams` (chỉ calibrate khi `>= 3` mẫu/nhóm, kẹp `[0.75, 1.35]`, dùng median chống outlier).
5. **Đặt `visualReasoning` đứng đầu JSON schema** và thêm `cookingMethod` + `foodGroup` + `minGrams`/`maxGrams` để kết hợp quy tắc calo ẩn xác định & chấm vàng `#F59E0B` nhẹ trên UI `Chi tiết bữa ăn`.
6. **Gắn feature flags trong Database (`SystemConfig.enableHybridGrounding`, `SystemConfig.enableUserCatalogLearning`, `SystemConfig.enablePersonalCalibration`)** cùng API Key mã hóa trong `AiProviderConfig` để quản lý và rollback nhanh từng tầng trực tiếp trên `/admin` mà không dùng `process.env.*`.
