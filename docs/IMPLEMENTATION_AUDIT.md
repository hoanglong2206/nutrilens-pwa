# Báo cáo Kiểm kê Thực tế Mã nguồn — NutriLens AI (`IMPLEMENTATION_AUDIT.md`)

> **Thời điểm kiểm kê**: 2026-12-31  
> **Nguyên tắc**: Chỉ phản ánh đúng code đang tồn tại trong `package.json`, `prisma/`, `src/`, và `public/`. Không suy đoán, không sao chép kế hoạch từ `docs/PROJECT_OVERVIEW.md`.  
> **Môi trường hiện tại**: **Chưa có file `.env` / `.env.local`** (chỉ có [`.env.example`](../.env.example)), nên DB PostgreSQL, Supabase Storage/Auth và Gemini API chưa được kết nối thực tế ở môi trường local.

---

## 1. Bản đồ Tính năng & Trạng thái thật (Feature Inventory)

Chú thích trạng thái:
- `✅ Chạy thật (DB/AI)`: UI đọc/ghi trực tiếp qua API + PostgreSQL/Gemini thật.
- `⚠️ Chạy một phần / Còn Mock`: Có đủ UI và/hoặc code API/backend, nhưng dữ liệu hiển thị hiện vẫn lấy từ `localStorage`/`useAppStore`, `useQuery` chưa được nối vào state render, hoặc còn fallback mock.
- `❌ Chưa làm / Stub`: Chưa có logic thực thi thật.

| Màn hình / Luồng | Route & Feature Container | Trạng thái thực tế | Nơi lưu & nguồn dữ liệu thật | Ghi chú code thực tế |
| :--- | :--- | :--- | :--- | :--- |
| **Onboarding (6 bước)** | `/onboarding` → [`src/app/(onboarding)/onboarding/page.tsx`](../src/app/(onboarding)/onboarding/page.tsx)<br>[`src/features/onboarding/Onboarding.tsx`](../src/features/onboarding/Onboarding.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore`) + gọi nền `PATCH /api/profile` | Tính BMR/TDEE/Macro thật từ [`src/domain/tdee-calculator.ts`](../src/domain/tdee-calculator.ts). [`useOnboardingFlow.ts`](../src/features/onboarding/hooks/useOnboardingFlow.ts) gửi `saveProfileMutation.mutate(nextProfile)` nhưng `onError` bỏ qua và không chặn UI; link *"Đã có tài khoản? Đăng nhập"* chỉ mở modal thông báo chuyển thẳng về `/` (chưa có Auth thật). |
| **Hôm nay (Dashboard)** | `/` → [`src/app/(main)/page.tsx`](../src/app/(main)/page.tsx)<br>[`src/features/dashboard/Dashboard.tsx`](../src/features/dashboard/Dashboard.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore` + seed [`src/lib/mock/seed-data.ts`](../src/lib/mock/seed-data.ts)) | [`useDashboard.ts`](../src/features/dashboard/hooks/useDashboard.ts) có gọi `useQuery` (`GET /api/meals?date=...`) nhưng **bỏ qua kết quả** (`void mealsQuery;` dòng 109), UI vẫn đọc hoàn toàn từ `rawMeals` của `useAppStore`. Ghi nhanh/Hoàn tác cập nhật optimistic vào store và bắn `POST/DELETE /api/meals` nền. |
| **Nhật ký — Lịch sử** | `/journal` → [`src/app/(main)/journal/page.tsx`](../src/app/(main)/journal/page.tsx)<br>[`src/features/journal/Journal.tsx`](../src/features/journal/Journal.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore` + seed `seed-data.ts`) | [`useJournal.ts`](../src/features/journal/hooks/useJournal.ts) đọc hoàn toàn `rawMeals` từ `useAppStore`. Nút `↻ Ăn lại` gọi `POST /api/meals` (không gọi route `/api/meals/[id]/clone` đã dựng). Chưa có `useQuery` lấy danh sách meals theo tuần từ API. |
| **Nhật ký — Món quen** | `/journal` (tab `presets`) → [`src/features/journal/Journal.tsx`](../src/features/journal/Journal.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore` + seed `seed-data.ts`) | Có `useQuery` (`GET /api/presets`) nhưng **chưa gắn vào UI** (`void presetsQuery;` dòng 94 trong [`useJournal.ts`](../src/features/journal/hooks/useJournal.ts)). **Lỗi thực tế**: [`useJournal.ts`](../src/features/journal/hooks/useJournal.ts) không đọc query param `?tab=presets`, nên chuyển từ `/scan` nút *Món quen* (`/journal?tab=presets`) vẫn mở tab `Lịch sử`. |
| **Camera / Scan (Chụp món)** | `/scan` → [`src/app/scan/page.tsx`](../src/app/scan/page.tsx)<br>[`src/features/scan/MealScanner.tsx`](../src/features/scan/MealScanner.tsx) | `⚠️ Chạy một phần / Còn Mock` | Draft tạm trong **`sessionStorage`** ([`useScanDraftStore.ts`](../src/features/scan/stores/useScanDraftStore.ts)) + backend [`/api/analyze-meal`](../src/app/api/analyze-meal/route.ts) | Nén ảnh client thật qua Canvas ([`image-compressor.ts`](../src/features/scan/services/image-compressor.ts)). Gọi `POST /api/analyze-meal` thật, **nhưng** [`scan.service.ts`](../src/features/scan/services/scan.service.ts) bắt mọi lỗi `catch {}` rồi tự động trả về `buildMockAnalysis()` (*Cơm tấm sườn nướng*) mà không phân biệt lỗi mạng/429/401/thiếu key. |
| **Quét Mã vạch** | `/scan` (mode `barcode`) → [`src/features/scan/components/controls/ScanModeSwitcher.tsx`](../src/features/scan/components/controls/ScanModeSwitcher.tsx) | `❌ Chưa làm / Stub` | Không có thư viện giải mã mã vạch / không có Open Food Facts | UI chỉ đổi khung viền xanh ngang trong [`CameraViewfinder.tsx`](../src/features/scan/components/viewfinder/CameraViewfinder.tsx). `POST /api/analyze-meal` nhận `mode: "barcode"` nhưng [`analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts) **không đọc `input.mode`**, vẫn gửi ảnh sang Gemini Vision như ảnh món ăn thường. Mock fallback trả cứng *"Sữa chua uống ít đường"* `120 kcal`. |
| **Chi tiết bữa ăn (Create)** | `/meals/new` → [`src/app/meals/[id]/page.tsx`](../src/app/meals/[id]/page.tsx)<br>[`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx) | `⚠️ Chạy một phần / Còn Mock` | Draft từ **`sessionStorage`** (hoặc fallback `createFallbackCreateDraft()` hardcode) → lưu vào **`localStorage`** + `POST /api/meals` nền | Tính tổng `kcal` / `Đạm` / `Tinh bột` / `Chất béo` động thật bằng [`calculateNutritionFromItems()`](../src/domain/nutrition.ts). Nếu mở thẳng `/meals/new` không qua `/scan` sẽ nạp draft cứng *Cơm tấm sườn nướng* `665 kcal` ([`useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts)). |
| **Chi tiết bữa ăn (Edit)** | `/meals/[id]` → [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore`) + `PATCH/DELETE /api/meals/[id]` nền | Chưa có `useQuery` gọi `GET /api/meals/[id]`; nếu mở ID chỉ có trong DB mà chưa có trong `localStorage` sẽ báo *Không tìm thấy bữa ăn*. Nút *Ăn lại hôm nay* gọi `POST /api/meals` thay vì `POST /api/meals/[id]/clone`. |
| **Xu hướng** | `/trends` → [`src/app/(main)/trends/page.tsx`](../src/app/(main)/trends/page.tsx)<br>[`src/features/trends/Trends.tsx`](../src/features/trends/Trends.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore` + seed `seed-data.ts`) | Có `useQuery` (`GET /api/trends?range=...`) nhưng **chưa gắn vào UI** (`void trendsQuery;` dòng 63 trong [`useTrends.ts`](../src/features/trends/hooks/useTrends.ts)). Biểu đồ Recharts (`CalorieBarChart`, `WeightTrendCard`) tính động từ `rawMeals` & `rawWeightLogs` của store. Ghi cân mới gọi `POST /api/weight` nền. |
| **Hồ sơ** | `/profile` → [`src/app/(main)/profile/page.tsx`](../src/app/(main)/profile/page.tsx)<br>[`src/features/profile/Profile.tsx`](../src/features/profile/Profile.tsx) | `⚠️ Chạy một phần / Còn Mock` | **`localStorage`** (`useAppStore`) + `PATCH /api/profile` nền | `profileQuery` chưa được gắn vào UI (`void profileQuery;` dòng 84). **`aiScansUsed` bị hardcode** `30 + scannedCount` trong [`useProfile.ts`](../src/features/profile/hooks/useProfile.ts) (không đọc `aiCreditsUsed` từ DB). Xuất JSON/CSV chạy thật ở client từ `useAppStore` (chưa có `/api/profile/export`). *Nhắc ghi bữa ăn* và *Ngôn ngữ & Đơn vị* chỉ hiện toast tĩnh. *Đăng xuất* gọi `resetApp()` và về `/onboarding` (chưa có Auth signOut). `handleSaveGoals` ghi cân nặng vào store nhưng **không gọi** `POST /api/weight`. |
| **Empty States (3 màn)** | `/?viewMode=empty`, `/journal?viewMode=empty`, `/trends?viewMode=empty` | `⚠️ Chạy một phần / Còn Mock` | Cờ `viewMode: "mock" \| "empty"` trong **`localStorage`** (`useAppStore`) | Các component `DashboardEmptyState`, `JournalEmptyState`, `PresetEmptyState`, `GhostTrendsCard` đều render thật và hoạt động tốt, nhưng chỉ kích hoạt thông qua cờ dev `viewMode` (công tắc *Chế độ kiểm thử* ở Hồ sơ) hoặc query `?viewMode=empty`, chưa tự đồng bộ 100% từ dữ liệu rỗng của DB. |
| **Dev UI Kit** | `/dev/ui-kit` → [`src/app/dev/ui-kit/page.tsx`](../src/app/dev/ui-kit/page.tsx) | `✅ Chạy thật (UI Dev)` | Static/Client showcase (chỉ chạy khi `NODE_ENV === "development"`) | Bọc `notFound()` khi chạy production. |

---

## 2. Kiến trúc & Kỹ thuật đang sử dụng (Tech Stack & Engineering)

### 2.1. Thư viện thực tế trong [`package.json`](../package.json)
- **Framework & Ngôn ngữ**: `next@16.5.3` (App Router, `cacheComponents: true`, `partialPrefetching: true` trong [`next.config.ts`](../next.config.ts)), `react@19.3.1`, `react-dom@19.3.1`, `typescript@^5`, `bun` (`bun.lock`).
- **Styling & UI**: `tailwindcss@4.3.3`, `@tailwindcss/turbopack@4.3.3`, `@base-ui/react@^1.10.0`, `shadcn@^4.24.1`, `class-variance-authority@^0.7.1`, `cn@^0.5.2`, `lucide-react@^1.97.0`, `tw-animate-css@^1.5.0`, `recharts@^3.11.3`.
- **State, HTTP & Validation**: `zustand@^5.1.1`, `@tanstack/react-query@^5.109.0`, `axios@^1.23.0`, `zod@^4.6.7`.
- **Backend, AI & Storage**: `prisma@6`, `@prisma/client@6` (cài thực tế `6.19.3`), `@google/genai@^3.12.0`, `@supabase/supabase-js@^2.121.0`.
- **Lint**: `eslint@^10`, `eslint-config-next@16.5.3`.
- **Chưa có thư viện**: test runner (`vitest`/`jest`/`playwright`), barcode scanner (`@zxing`/`html5-qrcode`), rate limiter (`@upstash/ratelimit`), service worker (`next-pwa`/`serwist`), hay logger/monitoring (`sentry`).

### 2.2. Tuân thủ Clean Architecture & Feature-Based
- **Tách tầng UI khỏi Backend**: Đã quét toàn bộ `src/features/` và `src/components/` — **0 file** import trực tiếp `@/server`, `@prisma/client`, `@google/genai`, hay `@supabase/supabase-js`.
- **Độ mỏng của `src/app/**/page.tsx`**: Toàn bộ route app đều mỏng, chỉ khai báo `metadata` và render Container Component từ `@/features/*`:
  - `src/app/(main)/page.tsx` → `<Dashboard />`
  - `src/app/(main)/journal/page.tsx` → `<Journal />`
  - `src/app/(main)/trends/page.tsx` → `<Trends />`
  - `src/app/(main)/profile/page.tsx` → `<Profile />`
  - `src/app/(onboarding)/onboarding/page.tsx` → `<Onboarding />`
  - `src/app/scan/page.tsx` → `<MealScanner />`
  - `src/app/meals/[id]/page.tsx` → `<Suspense><MealDetail mealId={id} /></Suspense>`
- **Cross-feature imports**: `meal-detail` chỉ import `useScanDraftStore` & types qua barrel `@/features/scan` ([`src/features/scan/index.ts`](../src/features/scan/index.ts)).
- **Backend Routes (`src/app/api/`)**: 8 route mỏng, toàn bộ parse/validate bằng Zod ([`src/server/application/schemas/api.schemas.ts`](../src/server/application/schemas/api.schemas.ts)) và gọi Use Case/Repository trong `src/server/`:
  - `POST /api/analyze-meal`
  - `GET, POST /api/meals`
  - `GET, PATCH, DELETE /api/meals/[id]`
  - `POST /api/meals/[id]/clone`
  - `GET, POST, DELETE /api/presets`
  - `GET, POST /api/weight`
  - `GET, PATCH /api/profile`
  - `GET /api/trends`
- **Tầng tính toán thuần**: [`src/domain/nutrition.ts`](../src/domain/nutrition.ts), [`src/domain/tdee-calculator.ts`](../src/domain/tdee-calculator.ts), [`src/domain/date.ts`](../src/domain/date.ts). Mọi tổng calo & macro trên `Dashboard`, `Journal`, `Trends`, `MealDetail` đều tính động từ `items` × `portionMultiplier`.

### 2.3. Luồng thực tế của Pipeline AI hiện tại
1. **Nén ảnh Client** ([`src/features/scan/services/image-compressor.ts`](../src/features/scan/services/image-compressor.ts)):
   - Resize cạnh dài nhất xuống `1024px`, xuất `image/jpeg` quality `0.8` bằng HTML5 Canvas API (hỗ trợ cả `File/Blob` và frame `<video>`).
2. **Gửi API** ([`src/features/scan/services/scan.service.ts`](../src/features/scan/services/scan.service.ts)):
   - Gọi `apiClient.post("/analyze-meal", { imageDataUrl, contextTags, note, mode })` (Axios `timeout: 30000` tại [`src/lib/axios/client.ts`](../src/lib/axios/client.ts)).
   - **Lưu ý**: Nếu bất kỳ lỗi nào xảy ra, `catch` nuốt lỗi và trả về `buildMockAnalysis()` (mock cứng).
3. **Route & Validate** ([`src/app/api/analyze-meal/route.ts`](../src/app/api/analyze-meal/route.ts)):
   - Gọi `resolveAuthenticatedProfileId(request)` rồi validate bằng `analyzeMealRequestSchema` (`imageDataUrl` chỉ kiểm tra `z.string().min(20)`, **chưa giới hạn dung lượng tối đa / mime type**).
4. **Use Case** ([`src/server/application/use-cases/analyze-meal-image.use-case.ts`](../src/server/application/use-cases/analyze-meal-image.use-case.ts)):
   - Kiểm tra `profile.aiCreditsUsed >= profile.aiCreditsLimit` (429 nếu vượt).
   - Chạy `Promise.all` gọi **song song**:
     - **Gemini Vision** ([`src/server/infrastructure/ai/gemini-vision.adapter.ts`](../src/server/infrastructure/ai/gemini-vision.adapter.ts)): dùng SDK `@google/genai`, model đọc từ `process.env.GEMINI_VISION_MODEL || "gemini-2.5-flash"`, `responseMimeType: "application/json"`, `responseSchema`, `temperature: 0.2`. System Prompt nhắc tận dụng đũa/muỗng/lon nước/chén cơm làm vật đối chiếu. Kết quả parse qua `geminiVisionResultSchema` (`mealTitle`, `items[]`, `suggestedHiddenCalories[]`).
     - **Supabase Storage** ([`src/server/infrastructure/storage/supabase-storage.adapter.ts`](../src/server/infrastructure/storage/supabase-storage.adapter.ts)): upload Buffer lên bucket `process.env.SUPABASE_STORAGE_BUCKET || "meal-photos"` và trả `publicUrl`. Nếu thiếu env hoặc upload lỗi sẽ trả `null` (không fail request, caller giữ nguyên base64 `imageDataUrl`).
5. **Grounding với `FoodCatalog`**:
   - **CHƯA dùng `pgvector`!** Cột `embedding Unsupported("vector(768)")?` có trong [`prisma/schema.prisma`](../prisma/schema.prisma) nhưng **không có bất kỳ code nào sinh embedding hay chạy vector similarity query**.
   - Thực tế [`foodCatalogRepository.findBestMatch()`](../src/server/infrastructure/repositories/food-catalog.repository.ts) chỉ tìm kiếm chuỗi tiếng Việt không dấu (`normalizedKey`) bằng `equals` rồi `contains` (`firstToken`).
   - Nếu khớp catalog: chuẩn hóa tên sang `catalogMatch.nameVi`, nhưng **chỉ** ghi đè calo/macro bằng công thức catalog khi `item.confidence < 75`.
6. **Cập nhật lượt quét**: Gọi `profileRepository.incrementAiCredits(profileId)` sau khi thành công.

---

## 3. Kiểm tra Lỗi tiềm ẩn, Mock sót & Độ sẵn sàng iOS PWA

### 3.1. Kết quả quét `TODO`, `FIXME`, `mock`, `seed`, `placeholder` trong `src/`
- **`TODO` / `FIXME`**: **0 kết quả** trong `src/`.
- **Mock / Seed còn sót trong runtime**:
  - [`src/lib/mock/seed-data.ts`](../src/lib/mock/seed-data.ts): dữ liệu mẫu 4 ngày bữa ăn Việt + presets + weightLogs, nạp tự động bởi `useAppStore.ensureSeeded()`.
  - [`src/features/scan/services/scan.service.ts`](../src/features/scan/services/scan.service.ts) (dòng 23, 138, 152): hàm `buildMockAnalysis()` vẫn chạy làm fallback vô điều kiện khi `/api/analyze-meal` lỗi.
  - [`src/features/meal-detail/hooks/useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts) (dòng 77): `createFallbackCreateDraft()` hardcode *Cơm tấm sườn nướng* `665 kcal` khi mở `/meals/new` trực tiếp không có draft.
  - [`src/features/profile/hooks/useProfile.ts`](../src/features/profile/hooks/useProfile.ts) (dòng 103–115): `aiScansUsed` hardcode công thức `30 + scannedCount` thay vì đọc từ DB.
  - [`src/features/profile/components/settings/AppDataGroup.tsx`](../src/features/profile/components/settings/AppDataGroup.tsx) (dòng 127): công tắc UI *Chế độ kiểm thử (`mock` / `empty`)* đang hiện trực tiếp trong app chính (chưa ẩn theo `NODE_ENV === "development"`).
  - [`src/features/profile/Profile.tsx`](../src/features/profile/Profile.tsx) (dòng 67, 78): *Ngôn ngữ & Đơn vị* và *Nhắc ghi bữa ăn* chỉ hiện toast cứng.
  - [`src/stores/useAppStore.ts`](../src/stores/useAppStore.ts): `INITIAL_PROFILE` hardcode `"Hoàng Long"`, `27 tuổi`, `175 cm`, `63 kg`.
- **Hardcode URL/Key**: Không phát hiện API key hay secret cứng trong `src/`. `apiClient` dùng relative `baseURL: "/api"`.
- **Bug điều hướng nhỏ phát hiện khi kiểm kê**:
  - [`src/features/scan/hooks/useCameraCapture.ts`](../src/features/scan/hooks/useCameraCapture.ts) điều hướng sang `/journal?tab=presets`, nhưng [`src/features/journal/hooks/useJournal.ts`](../src/features/journal/hooks/useJournal.ts) không đọc `?tab=`.
  - 4 hook `useDashboard`, `useJournal`, `useTrends`, `useProfile` gọi `useQuery` nhưng không tiêu thụ `data` (`void mealsQuery;` / `void presetsQuery;` / `void trendsQuery;` / `void profileQuery;`).
  - [`src/features/profile/hooks/useProfile.ts`](../src/features/profile/hooks/useProfile.ts) `handleSaveGoals` không gọi `POST /api/weight` khi đổi cân nặng.
  - [`src/features/meal-detail/hooks/useMealDetail.ts`](../src/features/meal-detail/hooks/useMealDetail.ts) và [`src/features/journal/hooks/useJournal.ts`](../src/features/journal/hooks/useJournal.ts) đều chưa gọi `POST /api/meals/[id]/clone`.

### 3.2. Độ sẵn sàng iOS Safari PWA
| Hạng mục | Trạng thái | Bằng chứng file |
| :--- | :---: | :--- |
| `public/manifest.json` (`standalone`, `#F7F8FA`, `NutriLens AI`) | `✅` | [`public/manifest.json`](../public/manifest.json) |
| Icons (`192`, `512`, `apple-touch-icon 180`) | `⚠️` | Tồn tại đủ 3 file trong `public/icons/`, nhưng manifest thiếu icon `purpose: "maskable"` và chưa có Splash Screen iOS. |
| `viewportFit: "cover"`, `maximumScale: 1`, `userScalable: false` | `✅` | [`src/app/layout.tsx`](../src/app/layout.tsx) dòng 19–26 |
| `appleWebApp` (`capable: true`, `statusBarStyle: "default"`) | `✅` | [`src/app/layout.tsx`](../src/app/layout.tsx) dòng 34–38 |
| `safe-area-inset-bottom` ở `BottomTabBar`, Footer, Sheet | `✅` | [`src/components/layout/BottomTabBar.tsx`](../src/components/layout/BottomTabBar.tsx) dòng 55, `MealDetailFooter.tsx`, các bottom sheets |
| `<video playsInline autoPlay muted>` | `✅` | [`src/features/scan/components/viewfinder/CameraViewfinder.tsx`](../src/features/scan/components/viewfinder/CameraViewfinder.tsx) dòng 18–23 |
| Fallback `<input type="file" accept="image/*" capture="environment" />` | `✅` | [`src/features/scan/MealScanner.tsx`](../src/features/scan/MealScanner.tsx) dòng 54–62 |
| Font-size `<input>` / `<select>` `>= 16px` (`text-base`) | `✅` | Toàn bộ form inputs/selects trong `src/features/` đều đặt `text-base`. Lưu ý [`src/components/ui/input.tsx`](../src/components/ui/input.tsx) có `md:text-sm` (trên `<768px` vẫn là `16px`). |
| Service Worker / Offline Cache / Web Push | `❌` | Chưa có `public/sw.js` hoặc cấu hình offline caching; chưa có Notification API cho nhắc bữa ăn. |

### 3.3. Kiểm tra Bảo mật cơ bản
- **Lộ secret qua `NEXT_PUBLIC_`**: **An toàn** — chỉ `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` có tiền tố `NEXT_PUBLIC_`. `GEMINI_API_KEY` và `SUPABASE_SERVICE_ROLE_KEY` chỉ được đọc trong `src/server/infrastructure/`.
- **Validate đầu vào API**: Tốt (dùng Zod `safeParse`/`parse` trên toàn bộ route `src/app/api/`), **nhưng thiếu**:
  - Giới hạn kích thước tối đa và kiểm tra prefix MIME `data:image/(jpeg|png|webp);base64,` cho `imageDataUrl` trong [`api.schemas.ts`](../src/server/application/schemas/api.schemas.ts).
  - Kiểm tra `imageUrl` (chấp nhận tới `2_000_000` ký tự để tạm giữ base64 khi chưa có Supabase Storage — có thể làm phình PostgreSQL nhanh nếu upload Storage fail).
- **Cơ chế `SINGLE_USER_MODE`**: Tại [`src/server/infrastructure/auth/session.ts`](../src/server/infrastructure/auth/session.ts) dòng 15–19, nếu biến môi trường `SINGLE_USER_MODE` bị bỏ trống hoặc không đặt, hàm trả về **`true`** (*fail-open*). Rủi ro cao nếu deploy production mà quên khai báo `SINGLE_USER_MODE="false"`.
- **Chưa có Rate Limit & Timeout server-side**: Route `POST /api/analyze-meal` chưa có giới hạn tần suất theo IP/user và chưa bọc `AbortSignal.timeout(...)` quanh cuộc gọi Gemini Vision.
- **Chưa có CSRF / Auth Cookie / RLS**: Nhánh `SINGLE_USER_MODE=false` hiện chỉ đọc header `Authorization: Bearer <token>`, trong khi Axios client ([`src/lib/axios/client.ts`](../src/lib/axios/client.ts)) chưa có request interceptor đính kèm token Supabase.

---

## 4. Danh sách Gap (Khoảng trống để dùng thật / thương mại)

1. **Chưa nối dữ liệu thật từ TanStack Query vào UI**: `useDashboard`, `useJournal`, `useTrends`, `useProfile` vẫn đọc từ `useAppStore` (`localStorage`); `useMealDetail` chưa fetch `GET /api/meals/[id]` khi thiếu cache local.
2. **Chưa có `.env` & chưa chạy DB migration/seed thật**: Chưa kiểm chứng runtime thực tế với Supabase PostgreSQL (`pgvector`), Supabase Storage bucket `meal-photos`, và Gemini Flash API key thật.
3. **Fallback mock im lặng ở `/scan`**: [`scan.service.ts`](../src/features/scan/services/scan.service.ts) nuốt lỗi thật từ `/api/analyze-meal` và trả về *Cơm tấm sườn nướng*, khiến người dùng tưởng AI nhận diện sai thay vì báo mất mạng / hết lượt / lỗi server.
4. **Chưa sinh & truy vấn embedding thật cho `pgvector`**: `FoodCatalog.embedding` chỉ là cột rỗng trong schema; grounding hiện mới dừng ở string matching `contains`.
5. **Tab `Mã vạch` chưa hoạt động**: Thiếu decoder mã vạch client (`BarcodeDetector` / `@zxing`) và thiếu tích hợp API Open Food Facts.
6. **Bug nhỏ & chỗ còn hardcode**: `?tab=presets` chưa được xử lý ở `useJournal`; `aiScansUsed` hardcode `30 + scannedCount`; `handleSaveGoals` chưa gọi `POST /api/weight`; `clone` route chưa được frontend gọi; công tắc Dev `mock/empty` còn hiển thị trực tiếp ở Hồ sơ.
7. **Không có Authentication & RLS đa người dùng hoàn chỉnh**: Thiếu trang Đăng nhập/Đăng ký Supabase Auth, thiếu Bearer token interceptor trong Axios client, thiếu policy Supabase RLS theo `auth.uid()`, và `SINGLE_USER_MODE` đang *fail-open* khi thiếu biến môi trường.
8. **Chưa có Rate Limit, Quota atomic & Error Telemetry**: `aiCreditsUsed` có thể bị race condition khi gửi 2 request song song; `imageDataUrl` chưa chặn dung lượng lớn; chưa có logging/monitoring lỗi production (Sentry/Logs).
9. **Thiếu Offline Service Worker, Web Push & Maskable icon**: *Nhắc ghi bữa ăn* chỉ là toast tĩnh; chưa cache tài nguyên tĩnh / hàng đợi offline khi chụp ở tầng hầm/quán sóng yếu.
10. **Chưa có automated tests**: Chưa có unit test cho `src/domain/` (`nutrition.ts`, `tdee-calculator.ts`), API route integration test, hay E2E test tự động.
11. **Lưu ảnh fallback base64 vào PostgreSQL**: Nếu Supabase Storage lỗi hoặc chưa cấu hình, `MealLog.imageUrl` có nguy cơ lưu chuỗi dataURL 100–300KB thẳng vào DB.
12. **Cảnh báo Prisma 6 deprecation nhỏ**: `package.json#prisma` bị Prisma báo sẽ gỡ ở Prisma 7 (nên chuyển sang `prisma.config.ts` khi nâng cấp sau này).

---

## 5. Lộ trình Việc cần làm tiếp theo (Ưu tiên P0 → P2)

### P0 — Bắt buộc sửa để tự dùng hằng ngày trên iPhone
1. **Cấu hình `.env` thật & khởi tạo DB**: Điền Supabase PostgreSQL, Supabase Storage (`meal-photos`), `GEMINI_API_KEY`, đặt rõ `SINGLE_USER_MODE="true"`, chạy `bunx prisma db push && bun prisma/seed.ts`.
2. **Đọc dữ liệu thật từ `useQuery` trong các hook chính**: Thay `void mealsQuery/presetsQuery/trendsQuery/profileQuery` bằng đọc `query.data` (có hydration/fallback rõ ràng), thêm `useQuery` cho `GET /api/meals/[id]` trong `useMealDetail`, và đọc `profile.aiCreditsUsed` thật thay cho `30 + scannedCount` trong [`useProfile.ts`](../src/features/profile/hooks/useProfile.ts).
3. **Sửa fallback mock im lặng ở [`scan.service.ts`](../src/features/scan/services/scan.service.ts)**: Chỉ cho phép mock khi bật cờ env dev tường minh (VD: `NEXT_PUBLIC_ENABLE_MOCK_AI === "true"`); khi chạy thật phải hiện lỗi tiếng Việt rõ ràng (*Mất kết nối*, *Quá thời gian chờ*, *Hết lượt quét*) kèm nút *Thử lại*.
4. **Sửa 3 bug luồng nhỏ**:
   - Đọc `?tab=presets` trong [`useJournal.ts`](../src/features/journal/hooks/useJournal.ts).
   - Gọi `POST /api/weight` trong `handleSaveGoals` ([`useProfile.ts`](../src/features/profile/hooks/useProfile.ts)).
   - Nối nút *Ăn lại* sang `POST /api/meals/[id]/clone`.
5. **Chốt an toàn `POST /api/analyze-meal`**: Kiểm tra định dạng MIME & giới hạn kích thước `imageDataUrl` (VD: `< 2MB`), thêm timeout cho cuộc gọi Gemini, và kiểm tra không lưu chuỗi base64 thô quá lớn vào PostgreSQL khi upload Storage lỗi.
6. **Ẩn chế độ Dev**: Chỉ hiển thị công tắc `Dữ liệu mẫu / Trống` trong [`AppDataGroup.tsx`](../src/features/profile/components/settings/AppDataGroup.tsx) khi `process.env.NODE_ENV === "development"`.

### P1 — Cải thiện độ chính xác AI & trải nghiệm sau 1 tuần tự dùng
1. **Triển khai `pgvector` embedding thật cho `FoodCatalog`**: Viết script sinh embedding `768` chiều cho 102+ món Việt trong `prisma/seed.ts` (và mở rộng catalog lên 300–500 món), cập nhật `foodCatalogRepository.findBestMatch()` chạy cosine similarity SQL (`<=>`).
2. **Hoàn thiện chế độ `Mã vạch`**: Tích hợp decoder (`BarcodeDetector` / `@zxing/browser`) + tra cứu Open Food Facts API (và fallback lưu mã vạch riêng cho đồ Việt Nam).
3. **Hợp nhất `create` / `edit` draft & xóa mock seed tự động**: Tách rõ dữ liệu dev seed khỏi trải nghiệm người dùng mới (tránh tự bơm 4 ngày bữa ăn mẫu vào DB/tài khoản thật).
4. **Nâng cấp UX iOS PWA**: Bổ sung icon `maskable` trong `manifest.json`, Service Worker nhẹ (offline shell + retry queue khi mất sóng), và nhắc ghi bữa ăn (Web Push hoặc shortcut Apple Reminders/Calendar).
5. **Test tự động cốt lõi**: Viết unit test bằng `bun test` cho `src/domain/nutrition.ts`, `src/domain/tdee-calculator.ts`, và `food-catalog.repository.ts`.

### P2 — Chuẩn bị khi mở bán thương mại
1. **Bật Supabase Auth & đổi fail-closed**: Chuyển mặc định `isSingleUserMode()` sang `false` khi `NODE_ENV === "production"`, xây màn Đăng nhập/Đăng ký (Apple Sign-In / Google / Email OTP), gắn Bearer token interceptor trong [`src/lib/axios/client.ts`](../src/lib/axios/client.ts), và bật RLS theo `auth.uid()`.
2. **Rate Limit & Atomic AI Credits**: Thêm rate-limit (Upstash Redis) cho `/api/analyze-meal`, trừ lượt quét atomically bằng transaction (hoặc hoàn lượt nếu Gemini lỗi), và hỗ trợ reset quota theo chu kỳ tháng.
3. **Xuất dữ liệu server-side & Quyền riêng tư**: Dựng `GET /api/profile/export` (stream JSON/CSV chuẩn), thêm luồng *Xóa tài khoản & toàn bộ dữ liệu* (bắt buộc cho App Store / thương mại).
4. **Observability & Billing**: Tích hợp Sentry / structured logging (theo dõi latency, tỷ lệ lỗi, chi phí token Gemini theo từng model) và cổng thanh toán / quản lý gói cước (Stripe / PayOS / Polar) cho `aiCreditsLimit`.
