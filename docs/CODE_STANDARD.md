# Quy chuẩn Mã nguồn — NutriLens AI (`CODE_STANDARD.md`)

Tài liệu này quy định các nguyên tắc kỹ thuật và kiến trúc bắt buộc cho toàn bộ codebase **NutriLens AI**.

---

## 1. Kiến trúc Feature-Based & Phân tầng rõ ràng

### 1.1. Tầng định tuyến (`src/app/**/page.tsx`)
- **App Router (`src/app/**/page.tsx`)** chỉ đóng vai trò **vỏ định tuyến mỏng**:
  - Khai báo `metadata` (nếu cần), đọc params/searchParams, và `import` + render duy nhất Container Component từ `@/features/<feature-name>`.
  - Tuyệt đối không viết logic nghiệp vụ, gọi API hay nhồi JSX chi tiết trực tiếp trong `page.tsx`.

### 1.2. Chuẩn cấu trúc mỗi Feature (`src/features/<feature-name>/`)
Mỗi tính năng nghiệp vụ phải tuân thủ đúng cấu trúc sau:

```text
src/features/<feature-name>/
├── <FeatureName>.tsx        # Container Component: CHỈ nối hooks, stores và ghép layout
├── index.ts                 # Barrel export công khai của feature
├── types.ts                 # TypeScript types/interfaces riêng của feature
├── hooks/                   # Custom hooks tách riêng logic state, form, React Query
├── services/                # Tầng gọi API dùng @/lib/axios/client
├── stores/                  # Zustand store cục bộ (chỉ tạo khi feature cần)
└── components/
    └── <group>/             # Presentational components chia theo nhóm giao diện rõ ràng
```

- **`<FeatureName>.tsx`**: Chỉ đóng vai trò Container Component — gọi hooks/stores rồi truyền props xuống `components/<group>/`. Không nhồi JSX chi tiết hoặc logic tính toán nặng trực tiếp vào file này.
- **Cross-feature import**: Các feature chỉ được import từ barrel `@/features/<other-feature>` (`index.ts`), không chọc sâu vào file nội bộ của feature khác.

### 1.3. Tầng dùng chung toàn ứng dụng
- **`src/components/`**: Component UI dùng chung toàn app (`ui/` từ `shadcn/ui`, `layout/` như `MobileShell` & `BottomTabBar`, `nutrition/` như `MealCard`, `CalorieProgressRing`, `MacroProgressBars`, ...).
- **`src/domain/`**: Logic tính toán thuần túy (pure TypeScript) không phụ thuộc React/Next.js/hạ tầng, dùng chung giữa Frontend và Server.
- **`src/hooks/`**: Custom hooks dùng chung toàn app (ví dụ `useIsStandalonePwa`).
- **`src/constant/`**: Hằng số tập trung (`routes.ts`, `query-keys.ts`, `nutrition.ts`).
- **`src/lib/`**: Tiện ích và cấu hình client dùng chung (`utils.ts`, `axios/client.ts`, `react-query/query-client.ts`, `react-query/QueryProvider.tsx`).
- **`src/stores/`**: Global Zustand stores (chỉ đặt state thực sự dùng xuyên suốt nhiều trang).

### 1.4. Tầng Backend (`src/server/`)
- Tách rạch ròi khỏi tầng Frontend để phục vụ Server Actions / Route Handlers (từ Đợt 5):
  - **`src/server/application/`**: Use-cases, DTOs và Zod schemas kiểm tra dữ liệu đầu vào/đầu ra.
  - **`src/server/infrastructure/`**: Triển khai cụ thể cho Database (Prisma), AI Vision/LLM (Gemini SDK), Storage và dịch vụ ngoài.
- **CẤM TUYỆT ĐỐI**: Gọi hoặc import trực tiếp Prisma Client hay Gemini SDK bên trong bất kỳ UI Component, Feature hook hay Client Component nào.
- **Cấu hình AI & Pipeline 100% qua Database**: API Key (`AiProviderConfig` mã hóa AES-256-GCM), model routing và cờ/ngưỡng (`SystemConfig`) đọc duy nhất qua `src/server/infrastructure/ai/runtime-ai-config.ts`. Không đọc `GEMINI_API_KEY`, `GEMINI_VISION_MODEL`, `GEMINI_EMBEDDING_MODEL`, `VECTOR_SIMILARITY_THRESHOLD`, `ENABLE_HYBRID_GROUNDING`, `ENABLE_USER_CATALOG_LEARNING` từ `process.env`.
- **Next.js 16 `cacheComponents: true`**: Không gọi `cookies()`/`connection()` trực tiếp ngoài `<Suspense>` trong layout server (dùng pattern `<Suspense><AdminAuthGate>{children}</AdminAuthGate></Suspense>`), và dùng `after()` từ `next/server` cho các tác vụ nền sau response (ghi `AiScanLog`, đồng bộ `UserFoodCatalog`).

---

## 2. Package Manager (`bun` / `bunx`)

- **BẮT BUỘC** sử dụng **`bun`** và **`bunx`** cho mọi thao tác cài đặt thư viện (`bun add`, `bun remove`), chạy script (`bun run dev`, `bun run build`, `bun run lint`) và chạy CLI (`bunx tsc --noEmit`).
- **TUYỆT ĐỐI KHÔNG** dùng `npm`, `npx`, `yarn` hoặc `pnpm`, và không tạo lại `package-lock.json`.

---

## 3. Định dạng số liệu (`tabular-nums`)

- **BẮT BUỘC** gắn class Tailwind `tabular-nums` cho mọi phần tử hiển thị số liệu định lượng:
  - Năng lượng (`kcal`)
  - Khối lượng khẩu phần & nguyên liệu (`g`, `ml`)
  - Chỉ số đa lượng (Đạm, Tinh bột, Chất béo)
  - Cân nặng (`kg`), chiều cao (`cm`), tỷ lệ phần trăm (`%`), hệ số (`0.5x`–`1.5x`), ngày giờ đếm số

---

## 4. Giao diện 100% Tiếng Việt tự nhiên

- Toàn bộ văn bản hiển thị cho người dùng (nhãn, nút bấm, đơn vị, thông báo lỗi, empty states) phải dùng **100% tiếng Việt tự nhiên**, ngắn gọn, đúng ngữ cảnh ẩm thực Việt Nam.
- Bộ thuật ngữ chuẩn bắt buộc cho 3 nhóm chất đa lượng trên toàn ứng dụng:
  - **Đạm** (không dùng *Protein*)
  - **Tinh bột** (không dùng *Carbs* / *Carbohydrate*)
  - **Chất béo** (không dùng *Fat* / *Lipid*)

---

## 5. Tính động tổng dinh dưỡng từ `items` (Không Hardcode)

- Danh sách nguyên liệu thành phần (`items`) là **nguồn sự thật duy nhất (Single Source of Truth)** của mỗi bữa ăn.
- Tổng `calories`, `protein` (Đạm), `carbs` (Tinh bột), `fat` (Chất béo) của bữa ăn **BẮT BUỘC** phải tính động bằng hàm thuần trong `src/domain/nutrition.ts` từ mảng `items`.
- Tổng dinh dưỡng trong ngày trên màn `Hôm nay` và `Nhật ký` phải tính động từ danh sách các bữa ăn trong ngày đó.
- **CẤM TUYỆT ĐỐI**: Hardcode số tổng calo/macro hoặc để mock data lệch với tổng thực tế của `items`.

---

## 6. Quy tắc TypeScript & Tối ưu iOS Safari PWA

- Bật TypeScript `strict: true`; không dùng `any`. Mọi payload từ AI hoặc API phải qua Zod schema parse chặt chẽ.
- Mọi thẻ `<input>`, `<textarea>`, `<select>` phải có font-size tối thiểu `16px` (`text-base`) để ngăn iOS Safari tự động phóng to trang.
- Vùng chạm tương tác (nút bấm, tab item, nút cộng/trừ gram) đạt tối thiểu `44x44px`.

---

## 7. Hệ thống Loading UI 4 tầng (Zero CLS)

Toàn bộ primitive dùng chung đặt tại `src/components/loading/` (export qua barrel `@/components/loading`):
1. **Route Progress Bar** (`RouteProgressBar.tsx` + `useNavigationProgress`): thanh `#10B981` `2.5px` sát đỉnh màn hình, đã bọc `<Suspense>` trong `src/app/layout.tsx`.
2. **Route & Initial Skeletons** (`Skeleton.tsx`, `mobile-skeletons.tsx`, `admin-skeletons.tsx`): dùng `.skeleton-shimmer` (`#EEF1F5`, tôn trọng `prefers-reduced-motion`). Không dùng spinner toàn màn hình gây đơ giao diện.
3. **Background Refetch Strip** (`RefetchProgressBar.tsx`): thanh mảnh `2px` đặt sát mép trên card/danh sách khi `isFetching && !isLoading`.
4. **Mutation / Action Loading** (`LoadingButton.tsx`): mọi nút gọi API phải dùng `LoadingButton` nối `mutation.isPending` (chống double-click); danh sách có nhiều nút dùng `pendingItemId` để chỉ xoay spinner đúng item đang xử lý.

> **Đã triển khai trên Admin Web (`/admin/*`)**: Toàn bộ 5 trang quản trị đã tái sử dụng trực tiếp `AdminOverviewSkeleton`, `AdminTablePageSkeleton`, `AdminProvidersSkeleton`, và `AdminBatchProgressBanner` từ `@/components/loading`.

---

## 8. Quy chuẩn Animation Sheet & Dialog (`src/components/ui/`)

- **Bottom Sheet (`AnimatedBottomSheet.tsx`)**: Giữ DOM trong suốt pha đóng để animation chạy trọn vẹn (`translateY(100%) -> 0` mở `300ms`, đóng `220ms` với đường cong iOS `cubic-bezier(0.32, 0.72, 0, 1)`), hỗ trợ backdrop click, `Escape`, khóa cuộn body và `prefers-reduced-motion`.
- **Modal / Dialog (`AnimatedDialog.tsx`)**: Backdrop fade + hộp thoại `scale-95 opacity-0 -> scale-100 opacity-100` (`220ms` mở / `160ms` đóng).
- **Không dùng `<select>` thô của hệ điều hành**: Dùng pill selector cho `<= 4` lựa chọn hoặc dropdown/picker tùy biến đồng bộ Design System.
