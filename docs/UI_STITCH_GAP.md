# Đối chiếu UI Mã nguồn vs Google Stitch — NutriLens AI (`UI_STITCH_GAP.md`)

> **Trạng thái cập nhật (2026-12-31 — Sau Đợt UI-1, UI-2 & UI-3)**:
> - **Stitch Project**: `Nutrition Tracker UI Design System` (`projects/14233245162964598330`)
> - Toàn bộ **3 lượt đồng bộ Stitch** (UI-1, UI-2, UI-3) đã được triển khai vào mã nguồn `src/` và tuân thủ Design System NutriLens (`#F7F8FA`, `#10B981`, `#4F46E5`, `#F59E0B`, `#F43F5E`, `tabular-nums`, `text-base >= 16px`, `rounded-t-[24px]`, 100% tiếng Việt, zero native `<select>`).

---

## Nhóm 1: Các Overlay / Sheet / Dialog từ mã nguồn đã đồng bộ Stitch (UI-1 & UI-2)

| Tên UI | Đường dẫn file | Trạng thái |
| :--- | :--- | :--- |
| **`CreatePresetSheet`** *(Tạo món quen mới)* | [`src/features/journal/components/presets/CreatePresetSheet.tsx`](../src/features/journal/components/presets/CreatePresetSheet.tsx) | ✅ Đồng bộ (drag handle, `rounded-t-[24px]`, Pill `Phân nhóm`, 3 thẻ màu macro) |
| **`PresetEmptyState`** *(Trạng thái trống Món quen)* | [`src/features/journal/components/presets/PresetEmptyState.tsx`](../src/features/journal/components/presets/PresetEmptyState.tsx) | ✅ Đồng bộ (card `20px`, `#ECFDF5`, CTA `Tạo món quen đầu tiên`) |
| **`EditGoalsSheet`** *(Chỉnh sửa hồ sơ & mục tiêu)* | [`src/features/profile/components/settings/EditGoalsSheet.tsx`](../src/features/profile/components/settings/EditGoalsSheet.tsx) | ✅ Đồng bộ (Pill `Mục tiêu`, lưới 2×2 `Tần suất tập`, zero `<select>`) |
| **`EditMacroSheet`** *(Tự chỉnh Macro ở Onboarding bước 5)* | [`src/features/onboarding/components/steps/EditMacroSheet.tsx`](../src/features/onboarding/components/steps/EditMacroSheet.tsx) | ✅ Đồng bộ (`rounded-t-[24px]`, 3 thẻ màu `#4F46E5` / `#F59E0B` / `#F43F5E`) |
| **`AddIngredientSheet`** *(Thêm thành phần bữa ăn)* | [`src/features/meal-detail/components/breakdown/AddIngredientSheet.tsx`](../src/features/meal-detail/components/breakdown/AddIngredientSheet.tsx) | ✅ Đồng bộ (quick pills, `rounded-t-[24px]`, `safe-area-inset-bottom`) |
| **`DeleteMealDialog`** *(Xác nhận xóa bữa ăn)* | [`src/features/meal-detail/components/actions/DeleteMealDialog.tsx`](../src/features/meal-detail/components/actions/DeleteMealDialog.tsx) | ✅ Đồng bộ (`rounded-[24px]`, `#FFECEC` / `#DC2626`) |
| **`LogWeightSheet`** *(Ghi nhận cân nặng hôm nay)* | [`src/features/trends/components/insights/LogWeightSheet.tsx`](../src/features/trends/components/insights/LogWeightSheet.tsx) | ✅ Đồng bộ (`rounded-t-[24px]`, `- 0.1 kg` / `+ 0.1 kg`, `tabular-nums`) |
| **`FallbackCaptureView`** *(Không mở được camera trực tiếp)* | [`src/features/scan/components/viewfinder/FallbackCaptureView.tsx`](../src/features/scan/components/viewfinder/FallbackCaptureView.tsx) | ✅ Đồng bộ (nền `#020617`, 2 CTA camera/thư viện) |
| **`AiScanningOverlay`** *(Chờ AI phân tích)* | [`src/features/scan/components/viewfinder/AiScanningOverlay.tsx`](../src/features/scan/components/viewfinder/AiScanningOverlay.tsx) | ✅ Đồng bộ (khung quét glow `#10B981`, chip ngữ cảnh) |
| **`AiScanErrorSheet`** *(Lỗi quét AI — 3 biến thể)* | [`src/features/scan/components/controls/AiScanErrorSheet.tsx`](../src/features/scan/components/controls/AiScanErrorSheet.tsx) | ✅ Đồng bộ (`offline` / `timeout` / `quota`, 3 CTA: `Thử phân tích lại`, `Dùng Món quen`, `Nhập thủ công`) |
| **Toast System (`AppToast` dùng chung)** | [`src/components/layout/ToastViewport.tsx`](../src/components/layout/ToastViewport.tsx) | ✅ Hợp nhất 1 component duy nhất cho `Dashboard`, `Journal`, `Trends`, `Profile`, `MealDetail` (`success` / `error` / `undo`) |
| **Meal Not Found & Skeleton** | [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx) | ✅ Đồng bộ (`SearchX` icon, card gọn `20px`) |

---

## Nhóm 2: Các màn chính đã đồng bộ lại giữa Stitch & Code (UI-1)

| Màn hình trên Stitch | File code tương ứng | Trạng thái đồng bộ |
| :--- | :--- | :--- |
| **`Camera Scanner`** *(Bản tiếng Việt vùng ngón cái)* | [`src/features/scan/MealScanner.tsx`](../src/features/scan/MealScanner.tsx), [`ContextTagBar.tsx`](../src/features/scan/components/controls/ContextTagBar.tsx), [`ShutterDock.tsx`](../src/features/scan/components/controls/ShutterDock.tsx) | ✅ Đồng bộ (dark frosted glass full-width note input, nút `Ghi chú` 4 trạng thái, chip Emerald ghim đầu hàng) |
| **`1. Sau khi chụp AI (Tạo mới)`** | [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx), [`MealNoteCard.tsx`](../src/features/meal-detail/components/breakdown/MealNoteCard.tsx), [`IngredientList.tsx`](../src/features/meal-detail/components/breakdown/IngredientList.tsx) | ✅ Đồng bộ (nhãn `Đạm` / `Tinh bột` / `Chất béo` đầy đủ, inline stepper `- / +`, `MealNoteCard`) |
| **`2. Mở từ danh sách (Xem & Sửa)`** | [`src/features/meal-detail/MealDetail.tsx`](../src/features/meal-detail/MealDetail.tsx), [`HiddenCalorieCard.tsx`](../src/features/meal-detail/components/breakdown/HiddenCalorieCard.tsx) | ✅ Đồng bộ (`Dầu ăn & Nước chấm` + badge `+xx kcal`, `MealNoteCard`) |
| **`Hồ sơ`** | [`src/features/profile/Profile.tsx`](../src/features/profile/Profile.tsx), [`AppDataGroup.tsx`](../src/features/profile/components/settings/AppDataGroup.tsx), [`LogoutCard.tsx`](../src/features/profile/components/settings/LogoutCard.tsx) | ✅ Đồng bộ (pill `Xuất JSON` / `Xuất CSV`, thẻ `Đăng xuất` tách riêng `#DC2626`, công tắc Dev chỉ hiện ở `development`) |
| **`Nhật ký — Lịch sử`** | [`src/features/journal/components/history/HistoryMealList.tsx`](../src/features/journal/components/history/HistoryMealList.tsx) | ✅ Đồng bộ (hiển thị dòng ghi chú nhỏ dưới `MealCard` khi có `note`) |
| **`1. Welcome — Chụp 1 tấm`** | [`src/features/onboarding/components/steps/Step1Welcome.tsx`](../src/features/onboarding/components/steps/Step1Welcome.tsx) | ✅ Đã nối link *"Đã có tài khoản? Đăng nhập"* sang `/login` |

---

## Nhóm 3: Các điểm chạm Stub / Toast đã thay bằng UI thật (UI-3)

| Vị trí kích hoạt | File triển khai mới | Trạng thái |
| :--- | :--- | :--- |
| **`Hồ sơ` → `Ghim app ra màn hình chính iPhone`** | [`PwaInstallGuideSheet.tsx`](../src/features/profile/components/settings/PwaInstallGuideSheet.tsx) | ✅ Hoàn tất (hướng dẫn 3 bước Safari trực quan, tự ẩn khi đã cài PWA standalone) |
| **`Hồ sơ` → `Nhắc ghi bữa ăn`** | [`MealReminderSheet.tsx`](../src/features/profile/components/settings/MealReminderSheet.tsx) | ✅ Hoàn tất UI & lưu `localStorage` qua `useAppStore` *(Web Push server-side dành cho giai đoạn thương mại)* |
| **`Hồ sơ` → `Ngôn ngữ & Đơn vị`** | [`LocaleUnitSheet.tsx`](../src/features/profile/components/settings/LocaleUnitSheet.tsx) | ✅ Hoàn tất UI (`Tiếng Việt`/`English`, `kcal`/`kJ`, `kg`/`lb`) & lưu `useAppStore` *(i18n toàn app là hạng mục mở rộng sau)* |
| **`Hồ sơ` → Badge `Gói Cá nhân`** | [`ProPaywallSheet.tsx`](../src/features/profile/components/settings/ProPaywallSheet.tsx) | ✅ Hoàn tất UI Paywall *(chờ nối cổng thanh toán Stripe / PayOS khi thương mại hóa)* |
| **`Nhật ký` → Pill `Tháng 12, 2026`** | [`MonthPickerSheet.tsx`](../src/features/journal/components/history/MonthPickerSheet.tsx) | ✅ Hoàn tất (lịch tháng có chấm màu đạt/vượt, đổi tháng `< >`, nút `Về hôm nay`, đồng bộ thanh tuần) |
| **`/scan` → Tab `Mã vạch`** | [`BarcodeResultSheet.tsx`](../src/features/scan/components/controls/BarcodeResultSheet.tsx), [`barcode.service.ts`](../src/features/scan/services/barcode.service.ts) | ✅ Hoàn tất (API miễn phí Open Food Facts + `BarcodeDetector` native + ô nhập tay mã vạch dự phòng iOS Safari + `Lưu vào Hôm nay`) |
| **Offline / Loading / Error toàn app** | [`OfflineBanner.tsx`](../src/components/layout/OfflineBanner.tsx), [`src/app/loading.tsx`](../src/app/loading.tsx), [`src/app/error.tsx`](../src/app/error.tsx) | ✅ Hoàn tất (lắng nghe `online`/`offline` gắn trong `MobileShell`, skeleton mobile, trang lỗi có `Tải lại trang`) |
| **Đăng nhập & Xác nhận Đăng xuất** | [`LoginScreen.tsx`](../src/features/auth/LoginScreen.tsx), [`LogoutConfirmDialog.tsx`](../src/features/auth/LogoutConfirmDialog.tsx), [`src/app/(auth)/login/page.tsx`](../src/app/(auth)/login/page.tsx) | ✅ Hoàn tất UI (ghi chú chế độ Cá nhân khi `SINGLE_USER_MODE=true`, nút vào thẳng app; *chờ bật Supabase Auth OAuth/OTP khi mở đa người dùng*) |

---

## Hạng mục sẵn sàng nối dịch vụ thương mại (Backlog P2)
1. **Thanh toán thực tế (`ProPaywallSheet`)**: nối Stripe / PayOS webhook cập nhật `aiCreditsLimit`.
2. **Auth đa người dùng (`LoginScreen`)**: bật `SINGLE_USER_MODE=false` + cấu hình Supabase Apple/Google OAuth & Email OTP + RLS PostgreSQL.
3. **Web Push (`MealReminderSheet`)**: đăng ký Service Worker Push Subscription gửi nhắc giờ ăn theo lịch người dùng.
4. **Đa ngôn ngữ (`LocaleUnitSheet`)**: nối dictionary `en` và hàm quy đổi hiển thị `kJ` / `lb` trên toàn bộ chart & card khi người dùng đổi cấu hình.
