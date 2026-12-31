# Báo cáo Kiểm kê Thực tế Mã nguồn — NutriLens AI (`IMPLEMENTATION_AUDIT.md`)

> **Ngày kiểm kê**: `2026-12-31`  
> **Nguyên tắc**: Chỉ ghi nhận những gì **thực sự tồn tại trong codebase** (`package.json`, `prisma/`, `src/`, `public/`, `tests/`, `next.config.ts`). Mọi nhận định đều kèm đường dẫn file thực tế.  
> **Kết quả kiểm tra tự động gần nhất (`bun run check`)**: `tsc --noEmit` **0 lỗi**, `eslint` **0 lỗi/cảnh báo**, `bun test` **40/40 pass (116 assertions across 10 files)**, `next build` **39/39 routes**.

---

## 1. Bản đồ Tính năng & Trạng thái thật (Feature Inventory)

| Màn hình / Luồng | Route & Feature Container | Trạng thái thực tế | Nơi lưu trữ dữ liệu |
| :--- | :--- | :---: | :--- |
| **Onboarding (6 bước)** | `/onboarding` → [`src/features/onboarding/Onboarding.tsx`](../src/features/onboarding/Onboarding.tsx) | `✅ Chạy thật (DB)` | `PATCH /api/profile` (PostgreSQL `Profile`) + `useAppStore` (`localStorage` chỉ fallback khi `NEXT_PUBLIC_ENABLE_MOCK_DATA=true`) |
| **Hôm nay (Dashboard)** | `/` → [`src/features/dashboard/Dashboard.tsx`](../src/features/dashboard/Dashboard.tsx) | `✅ Chạy thật (DB)` | `GET /api/profile`, `GET /api/meals`, `GET /api/presets` (PostgreSQL) |
| **Nhật ký — Lịch sử** | `/journal` → [`src/features/journal/Journal.tsx`](../src/features/journal/Journal.tsx) | `✅ Chạy thật (DB)` | `GET /api/meals`, `POST /api/meals/[id]/clone`, `MonthPickerSheet` |
| **Nhật ký — Món quen (tự động)** | `/journal?tab=presets` → [`PresetList.tsx`](../src/features/journal/components/presets/PresetList.tsx) | `✅ Chạy thật (DB)` | Hợp nhất tự động từ `MealLog` (`count >= 2` trong 30 ngày) + `MealPreset` đã ghim (`src/domain/presets.ts`, `GET /api/presets`); đã bỏ form tạo tay |
| **Camera / Quét AI** | `/scan` → [`src/features/scan/MealScanner.tsx`](../src/features/scan/MealScanner.tsx) | `✅ Chạy thật (DB/AI)` | Nén ảnh client → `POST /api/analyze-meal` → đọc key/model/flags 100% từ DB (`AiProviderConfig` + `SystemConfig`), ghi `AiScanLog` trong `after()` |
| **Quét Mã vạch** | `/scan` (mode `barcode`) → [`BarcodeResultSheet.tsx`](../src/features/scan/components/controls/BarcodeResultSheet.tsx) | `✅ Chạy thật (API ngoài)` | `BarcodeDetector` native + nhập tay → API công cộng Open Food Facts (`barcode.service.ts`) → lưu `POST /api/meals` |
| **Chi tiết bữa ăn (Create / Edit)** | `/meals/[id]` → [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx) | `✅ Chạy thật (DB)` | `GET/POST/PATCH/DELETE /api/meals`, `POST /api/meals/[id]/clone`; đồng bộ `UserFoodCatalog` qua `after()` |
| **Xu hướng** | `/trends` → [`src/features/trends/Trends.tsx`](../src/features/trends/Trends.tsx) | `✅ Chạy thật (DB)` | `GET /api/trends`, `POST /api/weight` (PostgreSQL `MealLog`, `WeightLog`) |
| **Hồ sơ & Cài đặt** | `/profile` → [`src/features/profile/Profile.tsx`](../src/features/profile/Profile.tsx) | `⚠️ Chạy thật + một phần local` | Chỉ số/mục tiêu/Switch/quota đọc & ghi thật `PATCH /api/profile` + `POST /api/weight`; **riêng `MealReminderSheet` & `LocaleUnitSheet` lưu `localStorage` (`useAppStore`), `ProPaywallSheet` là UI chờ cổng thanh toán** |
| **Đăng nhập / Tài khoản** | `/login` → [`src/features/auth/LoginScreen.tsx`](../src/features/auth/LoginScreen.tsx) | `⚠️ Chạy một phần` | Chế độ cá nhân `SINGLE_USER_MODE=true` vào thẳng app; khi `false` API backend đã sẵn `supabase.auth.getUser(token)` (`session.ts`) nhưng UI chưa nối OAuth/OTP flow đầy đủ |
| **Empty States (3 màn + Presets)** | `DashboardEmptyState`, `JournalEmptyState`, `PresetEmptyState`, `GhostTrendsCard` | `✅ Chạy thật` | Điều kiện động từ dữ liệu API thật (công tắc Dev `mock/empty` chỉ render khi `NODE_ENV === "development"`) |
| **Admin — Đăng nhập** | `/admin/login` → [`src/features/admin/login/AdminLogin.tsx`](../src/features/admin/login/AdminLogin.tsx) | `✅ Chạy thật (Auth)` | `POST /api/admin/auth/login` (`timingSafeEqual` với `ADMIN_PASSWORD` + cookie `HttpOnly` HMAC-SHA256) |
| **Admin — Tổng quan & Hệ thống** | `/admin` → [`src/features/admin/overview/AdminOverview.tsx`](../src/features/admin/overview/AdminOverview.tsx) | `✅ Chạy thật (DB)` | `GET /api/admin/overview`, `PATCH /api/admin/system-config` |
| **Admin — AI Providers & Models** | `/admin/ai-providers` → [`src/features/admin/ai-providers/AdminAiProviders.tsx`](../src/features/admin/ai-providers/AdminAiProviders.tsx) | `✅ Chạy thật (DB/Live API)` | Mã hóa AES-256-GCM trong `AiProviderConfig`, lọc model chặt, Live Model Probe `POST .../verify-model`, phân trang 8/trang, định tuyến Vision/Fallback/Embedding |
| **Admin — Token & Nhật ký Quét** | `/admin/tokens` → [`src/features/admin/tokens/AdminTokens.tsx`](../src/features/admin/tokens/AdminTokens.tsx) | `✅ Chạy thật (DB)` | `GET /api/admin/tokens/{summary,logs,logs/[id],export}` (CSV UTF-8 BOM) |
| **Admin — Người dùng & Hạn mức** | `/admin/users` → [`src/features/admin/users/AdminUsers.tsx`](../src/features/admin/users/AdminUsers.tsx) | `✅ Chạy thật (DB)` | `GET /api/admin/users`, `PATCH /api/admin/users/[id]`, `PATCH /api/admin/users/defaults`; thực thi chặn `403` (khóa) & `503` (bảo trì) trong `session.ts` |
| **Admin — Từ điển & Hiệu chỉnh** | `/admin/catalog` → [`src/features/admin/catalog/AdminCatalog.tsx`](../src/features/admin/catalog/AdminCatalog.tsx) | `✅ Chạy thật (DB/Vector)` | `GET/POST/PATCH/DELETE /api/admin/catalog`, `promote`, chunked `backfill`, `test-similarity`, `HNSW` index check |

---

## 2. Kiến trúc & Kỹ thuật đang sử dụng (Tech Stack & Engineering)

### 2.1. Dependencies thực tế ([`package.json`](../package.json))
- **Core**: `next@16.5.3` (`cacheComponents: true`, `partialPrefetching: true`, Turbopack), `react@19.3.1`, `typescript@5`, `tailwindcss@4.3.3`
- **State / Data**: `@tanstack/react-query@^5.109.0`, `zustand@^5.1.1`, `axios@^1.23.0`, `zod@^4.6.7`
- **UI / Charts**: `@base-ui/react@^1.10.0`, `lucide-react@^1.97.0`, `recharts@^3.11.3`, `shadcn@^4.24.1`, `tw-animate-css@^1.5.0`
- **Backend / AI / DB**: `prisma@6`, `@prisma/client@6`, `@google/genai@^3.12.0`, `@supabase/supabase-js@^2.121.0`
- **Testing**: `bun test` — **10 file / 40 tests** (`tests/domain/`, `tests/server/`, `tests/admin/`).

### 2.2. Tuân thủ Clean Architecture & Feature-Based
- **`src/app/**/page.tsx`**: toàn bộ đều là vỏ định tuyến mỏng, chỉ khai báo `metadata` và render Container từ `@/features/*`.
- **Cô lập tầng Server**: Quét tự động toàn bộ `src/features/` và `src/components/` xác nhận **0 import** `@prisma/client`, `@google/genai`, hoặc `@supabase/supabase-js`.
- **Next.js 16 Compatibility**:
  - Admin layout ([`src/app/admin/(dashboard)/layout.tsx`](../src/app/admin/(dashboard)/layout.tsx)) bọc `<AdminAuthGate>` trong `<Suspense fallback={<AdminOverviewSkeleton />}>` → hết sạch lỗi `blocking-prerender-dynamic`.
  - Tác vụ nền sau response (`AiScanLog`, `UserFoodCatalog`) đều bọc trong `after()` từ `next/server`.
- **Loading UI 4 tầng**: `RouteProgressBar`, route skeletons (`mobile-skeletons.tsx`, `admin-skeletons.tsx`), `RefetchProgressBar`, `LoadingButton` (icon & text thẳng hàng).

### 2.3. Pipeline AI thực tế (100% DB-driven)
1. Client nén ảnh JPEG `1024px`, quality `0.8` ([`image-compressor.ts`](../src/features/scan/services/image-compressor.ts)).
2. `POST /api/analyze-meal` validate `imageDataUrl` đúng MIME & dung lượng tối đa (~2MB), gọi [`analyzeMealImageUseCase()`](../src/server/application/use-cases/analyze-meal-image.use-case.ts).
3. Đọc **100% từ PostgreSQL** qua [`runtime-ai-config.ts`](../src/server/infrastructure/ai/runtime-ai-config.ts) (cache RAM `30s`, tự xóa cache khi Admin lưu): API Key giải mã AES-256-GCM từ `AiProviderConfig`, model routing & cờ/ngưỡng từ `SystemConfig`. **Đã gỡ bỏ hoàn toàn 6 biến AI/pipeline khỏi mã nguồn và `.env.example`.**
4. Chạy Vision model chính (Gemini `propertyOrdering` + `thinkingBudget: 0`, timeout `25s`, hoặc OpenAI-compatible/Ollama) — tự fallback sang `fallbackVisionModel` nếu gặp `429`/`5xx`/timeout. Song song upload ảnh Supabase Storage (nếu có cấu hình).
5. Grounding 3 cấp:
   - Cấp 1: Batch Gemini Embedding (`SEMANTIC_SIMILARITY`, `768d`, timeout `1.5s`) → Hybrid SQL (`normalizedKey` → `pgvector` cosine `>= SystemConfig.vectorSimilarityThreshold` lọc `foodGroup` → fallback Jaccard `>= 0.67`).
   - Cấp 2: Kiểm định Atwater (`4P + 4C + 9F`, dung sai `15%`) + trần vật lý (`src/domain/atwater-validator.ts`) + quy tắc Calo ẩn xác định (`src/domain/hidden-calorie-rules.ts`).
   - Cấp 3: Khi lưu/cập nhật bữa ăn (`POST/PATCH /api/meals`), đồng bộ món mới hợp lệ vào `UserFoodCatalog` kèm embedding trong `after()`.
6. Personal Bias Factor (`src/domain/portion-calibrator.ts`): tính từ `finalGrams / aiEstimatedGrams` gốc (chống cộng dồn bias), kẹp `[0.75, 1.35]`, yêu cầu tối thiểu `minBiasSamples` mẫu/nhóm.
7. Ghi `AiScanLog` (token thật từ `usageMetadata`, chi phí USD ước tính, `latencyMs`, `groundingAuditJson`, `visualReasoning`) trong `after()`.

---

## 3. Kiểm tra Lỗi tiềm ẩn, Mock sót & Độ sẵn sàng iOS PWA

### 3.1. Quét mã nguồn tự động (`src/`)
- **`TODO` / `FIXME`**: **0 kết quả**.
- **Thẻ `<select>` gốc của trình duyệt**: **0 kết quả** (1 hit duy nhất là comment giải thích trong `AdminTokens.tsx`).
- **Mock flags sót**: Chỉ còn cờ tường minh `NEXT_PUBLIC_ENABLE_MOCK_DATA === "true"` và `NEXT_PUBLIC_ENABLE_MOCK_AI === "true"` tại [`src/constant/env.ts`](../src/constant/env.ts). Mặc định `false`, không còn nuốt lỗi trả mock ngầm.
- **File seed mẫu**: `src/lib/mock/seed-data.ts` chỉ được gọi khi người dùng chủ động bật cờ Dev mock.

### 3.2. Độ sẵn sàng iOS Safari PWA
- [`public/manifest.json`](../public/manifest.json): `display: "standalone"`, `theme_color: "#F7F8FA"`, `background_color: "#F7F8FA"`, `lang: "vi"`, icons `192x192` & `512x512`.
- `public/icons/apple-touch-icon.png` (`180x180`) đã cấu hình trong [`src/app/layout.tsx`](../src/app/layout.tsx).
- `viewport`: `viewportFit: "cover"`, `maximumScale: 1`, `userScalable: false`, `appleWebApp: { capable: true, statusBarStyle: "default" }`.
- Camera PWA: `<video playsInline autoPlay muted>` + fallback `<input type="file" capture="environment">` (`FallbackCaptureView.tsx`).
- `next.config.ts`: đã khai báo `allowedDevOrigins: ["*.trycloudflare.com"]` phục vụ test qua Cloudflare Tunnel.

### 3.3. Kiểm tra Bảo mật cơ bản
- **Lộ secret qua `NEXT_PUBLIC_`**: **Không**. `APP_ENCRYPTION_KEY`, `ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY` chỉ được đọc ở server-side.
- **Bảo vệ Admin API**: 100% route `/api/admin/*` gọi `requireAdmin()` (độc lập `SINGLE_USER_MODE`); kiểm thử thực tế trả **HTTP `401`** khi chưa đăng nhập.
- **Mã hóa API Key AI**: AES-256-GCM (`iv:authTag:ciphertext`), API chỉ trả `keyHint` che mờ (`AIzaSy••••••7x9Q`).
- **`SINGLE_USER_MODE` fail-closed**: Trên `production`, bắt buộc khai báo tường minh `SINGLE_USER_MODE="true"`, mặc định trả `false` (`session.ts:34-41`).
- **Tài khoản bị khóa & Bảo trì**: Đã thực thi chặn `403` (`AccountLockedError`) và `503` (`MaintenanceModeError`) trên API người dùng (không chặn `/api/admin/*`).
- **Lưu ý `.gitignore`**: Quy tắc `.env*` đang ignore cả `.env` lẫn `.env.example` (nên cân nhắc thêm `!.env.example` nếu muốn chia sẻ template qua Git).

---

## 4. Danh sách Gap thực tế còn lại (So với mục tiêu dùng thật & thương mại)

1. **Vận hành DB local/production**: Trên trang `/admin/catalog`, `HNSW Index` hiện báo *Chưa tạo* (do DB chưa chạy backfill/push đầy đủ) và cache `/admin/ai-providers` vẫn giữ 37 model từ lần quét cũ trước khi bổ sung bộ lọc chặt — cần bấm **Kiểm tra & Quét Model** ở `/admin/ai-providers` và **Chạy Backfill Embedding** ở `/admin/catalog` (sau khi chắc chắn đã chạy `bunx prisma generate && bunx prisma db push`).
2. **Đồng bộ server-side cho Cài đặt phụ**: `MealReminderSheet` (Web Push nhắc giờ ăn) và `LocaleUnitSheet` (đa ngôn ngữ `en`, quy đổi `kJ` / `lb` toàn app) mới lưu `localStorage`, chưa nối Web Push subscription hoặc i18n dictionary.
3. **Auth đa người dùng & RLS**: Backend `session.ts` đã kiểm Supabase JWT, nhưng UI `LoginScreen.tsx` chưa nối luồng đăng nhập OAuth/Email OTP thật và `prisma/schema.prisma` chưa kèm SQL Row-Level Security (RLS) policies khi mở đa người dùng (`SINGLE_USER_MODE=false`).
4. **Rate-limit / Chống lạm dụng API**: Chưa có rate-limit theo IP/user (vd Upstash Redis) trên `/api/analyze-meal` và `/api/admin/auth/login`.
5. **Thanh toán thương mại**: `ProPaywallSheet.tsx` chưa nối Stripe / PayOS webhook để tự nâng `planTier` & `aiCreditsLimit`.
6. **Cảnh báo a11y nhỏ từ DevTools**: Còn 1 thông báo `form field missing id or name` ở một số input nhỏ trên `/admin/catalog` (4 field modal/slider) và nút `Chính` ngắn hơn `Đặt chính` làm lệch nhẹ vị trí nút `Kiểm thử` ở `/admin/ai-providers`.

---

## 5. Lộ trình Việc cần làm tiếp theo (P0 → P2)

### P0 — Để vận hành chuẩn 100% hằng ngày trên iPhone
- [ ] Dừng server local Windows (nếu cần), xác nhận `bunx prisma generate && bunx prisma db push && bun prisma/seed.ts`.
- [ ] Vào `/admin/ai-providers` bấm **Kiểm tra & Quét Model** để lọc sạch danh sách model cũ, sau đó bấm **Kiểm thử** trên `gemini-2.5-flash` và `gemini-embedding-001`.
- [ ] Vào `/admin/catalog` bấm **Chạy Backfill Embedding** để tạo HNSW index (chuyển badge sang xanh `HNSW Index • Đang bật`) và kiểm thử `"sườn nướng"` / `"cơm tấm"` / `"bánh mì ốp la"`.

### P1 — Cải thiện chất lượng & trải nghiệm sau 1–2 tuần tự dùng
- [ ] Cố định `min-w-[74px]` cho nút `Chính` / `Đặt chính` trên `/admin/ai-providers` và bổ sung `id`/`name` còn thiếu ở modal `/admin/catalog`.
- [ ] Chụp thử món quán quen ngoài catalog để theo dõi `UserFoodCatalog` tự lớn và điều chỉnh `vectorSimilarityThreshold` / `minBiasSamples` dựa trên bảng `Grounding Audit` ở `/admin/tokens`.
- [ ] Bổ sung `!.env.example` vào `.gitignore` nếu muốn quản lý template biến môi trường trong Git.

### P2 — Chuẩn bị mở bán thương mại (SaaS đa người dùng)
- [ ] Bật `SINGLE_USER_MODE=false`, nối Supabase Google/Apple OAuth + Email OTP trong `LoginScreen.tsx`, và áp dụng RLS PostgreSQL.
- [ ] Nối cổng thanh toán (Stripe / PayOS) vào `ProPaywallSheet.tsx`.
- [ ] Thêm rate-limit trên `/api/analyze-meal` và `/api/admin/auth/login`.
- [ ] Nối Service Worker Web Push cho `MealReminderSheet.tsx` và i18n / quy đổi đơn vị (`kJ`, `lb`) cho `LocaleUnitSheet.tsx`.
