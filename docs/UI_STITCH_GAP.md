# Đối chiếu UI Mã nguồn vs Google Stitch — NutriLens AI (`UI_STITCH_GAP.md`)

> **Lần đối chiếu gần nhất**: `2026-12-31` (sau Đợt UI-1, UI-2, UI-3, Món quen tự động, Loading UI 4 tầng và Desktop Admin 5 trang)
> - **Stitch Project**: `Nutrition Tracker UI Design System` (`projects/14233245162964598330`)
> - **Tổng số màn hình trên Stitch**: **44 màn** (36 Mobile `390px` + 8 Desktop Admin / Loading `1440px`).
> - **Chuẩn thiết kế thực tế trong code**: `#F7F8FA`, `#FFFFFF`, `#EAECEF`, `#10B981`, `#ECFDF5`, `#006C49`, `#4F46E5`, `#F59E0B`, `#F43F5E`, `tabular-nums`, `text-base >= 16px`, `AnimatedBottomSheet` / `AnimatedDialog`, zero native `<select>`.

---

## 1. Mobile PWA — Các màn chính (`390x844`)

| Màn hình trên Stitch | Đường dẫn file thực tế | Trạng thái | Ghi chú chênh lệch |
| :--- | :--- | :--- | :--- |
| **`NutriLens UI Kit Showcase`** | [`src/app/dev/ui-kit/page.tsx`](../src/app/dev/ui-kit/page.tsx) | ✅ Đồng bộ | Chỉ render khi `NODE_ENV === "development"` |
| **`1. Welcome — Chụp 1 tấm`** → **`6. Cài đặt PWA & Camera`** | [`src/features/onboarding/Onboarding.tsx`](../src/features/onboarding/Onboarding.tsx), `components/steps/Step1Welcome.tsx` → `Step6PwaInstall.tsx` | ✅ Đồng bộ | Bước 1 đã nối link *"Đã có tài khoản? Đăng nhập"* → `/login` |
| **`Daily Dashboard`** + **`Hôm nay (Trạng thái trống)`** | [`src/features/dashboard/Dashboard.tsx`](../src/features/dashboard/Dashboard.tsx) | ✅ Đồng bộ | Có `DashboardSkeleton`, `RefetchProgressBar`, `QuickLogStrip` có spinner theo item |
| **`Nhật ký — Lịch sử`** + **`Nhật ký (Trạng thái trống)`** | [`src/features/journal/Journal.tsx`](../src/features/journal/Journal.tsx), `components/history/*` | ✅ Đồng bộ | Hiển thị dòng `note` nhỏ dưới `MealCard`, nối `MonthPickerSheet` |
| **`Món quen của bạn`** + **`PresetEmptyState`** | [`src/features/journal/components/presets/PresetList.tsx`](../src/features/journal/components/presets/PresetList.tsx), `PresetEmptyState.tsx` | ⚠️ **Khác chủ đích** | **Code đã nâng cấp sang Món quen tự động theo tần suất (`>= 2` lần/30 ngày + món đã ghim)**; đã xóa `CreatePresetSheet.tsx` & nút `+ Tạo món quen`. Stitch vẫn còn node `1. CreatePresetSheet` cũ (có thể lưu trữ/archive trên Stitch) |
| **`Xu hướng`** + **`Xu hướng (Trạng thái trống)`** | [`src/features/trends/Trends.tsx`](../src/features/trends/Trends.tsx) | ✅ Đồng bộ | Có `keepPreviousData`, `RefetchProgressBar`, `GhostTrendsCard` khi `< 3` ngày |
| **`Hồ sơ`** | [`src/features/profile/Profile.tsx`](../src/features/profile/Profile.tsx) | ✅ Đồng bộ | Pill `Xuất JSON` / `Xuất CSV`, thẻ `Đăng xuất` tách riêng `#DC2626`, công tắc Dev chỉ hiện ở `development` |
| **`Camera Scanner`** | [`src/features/scan/MealScanner.tsx`](../src/features/scan/MealScanner.tsx) | ✅ Đồng bộ | Input ghi chú dark frosted glass full-width, nút `Ghi chú` 4 trạng thái, chip Emerald |
| **`1. Sau khi chụp AI (Tạo mới)`** & **`2. Mở từ danh sách (Xem & Sửa)`** | [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx) | ✅ Đồng bộ | Đã bổ sung chấm vàng bất định `#F59E0B` (`minGrams–maxGrams`), ô sửa tên nguyên liệu inline, `MealNoteCard` và `Dầu ăn & Nước chấm` |

---

## 2. Mobile PWA — Overlays, Sheets, Dialogs & States

| Màn hình trên Stitch | Đường dẫn file thực tế | Trạng thái | Ghi chú |
| :--- | :--- | :--- | :--- |
| **`1. CreatePresetSheet`** | *(Đã xóa chủ đích)* | 🗑️ Deprecated | Thay bằng cơ chế tự động tính món quen từ `MealLog` (`src/domain/presets.ts`) |
| **`3. EditGoalsSheet`** | [`src/features/profile/components/settings/EditGoalsSheet.tsx`](../src/features/profile/components/settings/EditGoalsSheet.tsx) | ✅ Đồng bộ | Dùng `AnimatedBottomSheet`, pill selector (zero `<select>`) |
| **`4. EditMacroSheet`** | [`src/features/onboarding/components/steps/EditMacroSheet.tsx`](../src/features/onboarding/components/steps/EditMacroSheet.tsx) | ✅ Đồng bộ | Dùng `AnimatedBottomSheet`, 3 thẻ `#4F46E5` / `#F59E0B` / `#F43F5E` |
| **`1. AddIngredientSheet`** | [`src/features/meal-detail/components/breakdown/AddIngredientSheet.tsx`](../src/features/meal-detail/components/breakdown/AddIngredientSheet.tsx) | ✅ Đồng bộ | Dùng `AnimatedBottomSheet` |
| **`2. DeleteMealDialog`** | [`src/features/meal-detail/components/actions/DeleteMealDialog.tsx`](../src/features/meal-detail/components/actions/DeleteMealDialog.tsx) | ✅ Đồng bộ | Dùng `AnimatedDialog` |
| **`3. LogWeightSheet`** | [`src/features/trends/components/insights/LogWeightSheet.tsx`](../src/features/trends/components/insights/LogWeightSheet.tsx) | ✅ Đồng bộ | Dùng `AnimatedBottomSheet` |
| **`4. Toast & Feedback Showcase`** | [`src/components/layout/ToastViewport.tsx`](../src/components/layout/ToastViewport.tsx) | ✅ Đồng bộ | 3 biến thể `success` / `error` / `undo` dùng chung |
| **`1. Camera Fallback State`** | [`src/features/scan/components/viewfinder/FallbackCaptureView.tsx`](../src/features/scan/components/viewfinder/FallbackCaptureView.tsx) | ✅ Đồng bộ | Fallback `<input capture>` cho iOS Safari |
| **`2. AI Scanning Overlay`** & **`2. Inline API Mutation & Stepped AI`** | [`src/features/scan/components/viewfinder/AiScanningOverlay.tsx`](../src/features/scan/components/viewfinder/AiScanningOverlay.tsx) | ✅ Đồng bộ | 3 chặng trực quan (`Nén ảnh` → `AI Vision` → `Chuẩn hóa & Calo ẩn`) |
| **`3. AI Scan Error Bottom Sheet`** | [`src/features/scan/components/controls/AiScanErrorSheet.tsx`](../src/features/scan/components/controls/AiScanErrorSheet.tsx) | ✅ Đồng bộ | 3 biến thể `offline` / `timeout` / `quota` |
| **`1. Barcode Scanner & Result`** | [`src/features/scan/components/controls/BarcodeResultSheet.tsx`](../src/features/scan/components/controls/BarcodeResultSheet.tsx) | ✅ Đồng bộ | Open Food Facts + `BarcodeDetector` + nhập mã tay |
| **`2. iOS PWA Install Guide`** | [`src/features/profile/components/settings/PwaInstallGuideSheet.tsx`](../src/features/profile/components/settings/PwaInstallGuideSheet.tsx) | ✅ Đồng bộ | Dùng `AnimatedBottomSheet`, tự ẩn khi standalone |
| **`3. Profile Settings Sheets`** | [`MealReminderSheet.tsx`](../src/features/profile/components/settings/MealReminderSheet.tsx), [`LocaleUnitSheet.tsx`](../src/features/profile/components/settings/LocaleUnitSheet.tsx) | ✅ Đồng bộ UI | State đang lưu cục bộ `useAppStore` (xem mục P2) |
| **`4. MonthPickerSheet`** | [`src/features/journal/components/history/MonthPickerSheet.tsx`](../src/features/journal/components/history/MonthPickerSheet.tsx) | ✅ Đồng bộ | Lịch tháng có chấm trạng thái + `Về hôm nay` |
| **`1. Đăng nhập & Đồng bộ`** | [`src/features/auth/LoginScreen.tsx`](../src/features/auth/LoginScreen.tsx), [`LogoutConfirmDialog.tsx`](../src/features/auth/LogoutConfirmDialog.tsx) | ✅ Đồng bộ UI | Có nhánh ghi chú `SINGLE_USER_MODE=true` |
| **`2. Nâng cấp Gói Pro`** | [`src/features/profile/components/settings/ProPaywallSheet.tsx`](../src/features/profile/components/settings/ProPaywallSheet.tsx) | ✅ Đồng bộ UI | Chờ nối cổng thanh toán khi thương mại hóa |
| **`3. Offline & Error States`** | [`OfflineBanner.tsx`](../src/components/layout/OfflineBanner.tsx), [`src/app/loading.tsx`](../src/app/loading.tsx), [`src/app/error.tsx`](../src/app/error.tsx) | ✅ Đồng bộ | Gắn `OfflineBanner` trong `MobileShell` |
| **`1. Mobile — Route Transition & Dashboard Skeleton`** | [`src/components/loading/RouteProgressBar.tsx`](../src/components/loading/RouteProgressBar.tsx), [`mobile-skeletons.tsx`](../src/components/loading/mobile-skeletons.tsx) | ✅ Đồng bộ | Shimmer `.skeleton-shimmer` + thanh `#10B981` `2.5px` |

---

## 3. Desktop Admin Web (`1440x900`) — 5 Trang + Skeletons

| Màn hình trên Stitch | Đường dẫn file thực tế | Trạng thái | Ghi chú chênh lệch / Cải tiến thực tế |
| :--- | :--- | :--- | :--- |
| **`NutriLens Admin — Tổng quan vận hành`** | [`src/features/admin/overview/AdminOverview.tsx`](../src/features/admin/overview/AdminOverview.tsx) | ✅ Đồng bộ | KPI thật từ `AiScanLog`, Recharts `ComposedChart`, công tắc `SystemConfig` |
| **`NutriLens Admin — AI Providers & Models`** | [`src/features/admin/ai-providers/AdminAiProviders.tsx`](../src/features/admin/ai-providers/AdminAiProviders.tsx) | ✅ Nâng cấp hơn Stitch | Bổ sung lọc Provider (`Tất cả`, `Gemini`, `OpenAI`, `Anthropic`, `Ollama`), lọc `Đã kiểm chứng`, Live Model Probe (`Kiểm thử` từng dòng + `Kiểm thử trang này`) và phân trang `8` model/trang; bỏ hoàn toàn `.env fallback` |
| **`NutriLens Admin — Token & Nhật ký Quét AI`** | [`src/features/admin/tokens/AdminTokens.tsx`](../src/features/admin/tokens/AdminTokens.tsx) | ✅ Đồng bộ | Bảng 5 cột 2 dòng, Recharts stacked bar `72%/28%`, Drawer `Chi tiết lần quét #...`, xuất CSV UTF-8 BOM |
| **`NutriLens Admin — Người dùng & Hạn mức`** | [`src/features/admin/users/AdminUsers.tsx`](../src/features/admin/users/AdminUsers.tsx) | ✅ Đồng bộ | Tìm kiếm debounce, 4 chip lọc, modal `Cấp hạn mức & Gói cước` (`+50`/`+100`/`∞`), modal hạn mức mặc định |
| **`NutriLens Admin — Từ điển & Hiệu chỉnh`** | [`src/features/admin/catalog/AdminCatalog.tsx`](../src/features/admin/catalog/AdminCatalog.tsx) | ✅ Đồng bộ | 2 cột `items-stretch` (`7` món/trang + footer cố định), modal thêm/sửa có Atwater live preview, `AdminBatchProgressBanner` backfill theo chunk, Vector Tester top 5 |
| **`3. Desktop Admin — Loading & Skeleton States`** | [`src/components/loading/admin-skeletons.tsx`](../src/components/loading/admin-skeletons.tsx) | ✅ Đồng bộ | Đã gắn vào các file `loading.tsx` của cả 5 route `/admin/*` |
| *(Chưa có màn trên Stitch)* **`Admin Login`** | [`src/features/admin/login/AdminLogin.tsx`](../src/features/admin/login/AdminLogin.tsx) | ⚠️ Thiếu mockup Stitch | UI code đã hoàn thiện, gọn sạch đúng phong cách Clean Emerald ở `1440x900` |

---

## 4. Tóm tắt chênh lệch còn lại (rất nhỏ)
1. **Archive / cập nhật trên Stitch**: Ẩn hoặc ghi chú deprecated cho màn `1. CreatePresetSheet` (đã thay bằng *Món quen tự động*).
2. **Tùy chọn bổ sung mockup Stitch**: Có thể thêm mockup `Admin Login` và cập nhật ảnh `AI Providers` (có chip Provider + nút `Kiểm thử` + phân trang `8/trang`) nếu muốn đồng bộ tài liệu thiết kế 100%.
3. **Tinh chỉnh UI rất nhỏ ở code**: Trên `/admin/ai-providers`, nút `Chính` ngắn hơn `Đặt chính` nên làm nút `Kiểm thử` của dòng active lệch nhẹ sang phải; có thể cố định `min-w-[74px]` cho nút trạng thái nếu muốn thẳng cột tuyệt đối.
