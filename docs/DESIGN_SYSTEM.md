# Hệ thống Thiết kế — NutriLens AI (`DESIGN_SYSTEM.md`)

> **Phiên bản khóa chính thức (Đợt 1)** — Đồng bộ từ Stitch MCP (`NutriLens — iOS Design System` & `NutriLens UI Kit Showcase`).
> Phong cách chủ đạo: Tối giản, độ tương phản cao, lấy cảm hứng từ Apple Health, tối ưu cho iOS Safari PWA (`390x844`).

---

## 1. Color Tokens

| Nhóm | Token / CSS Variable | Mã màu (Hex) | Mục đích sử dụng |
| :--- | :--- | :--- | :--- |
| **Canvas** | `--background` | `#F7F8FA` | Nền tổng thể PWA & thanh trạng thái iOS |
| **Surface** | `--card` | `#FFFFFF` | Nền thẻ nội dung chính và thẻ con |
| **Surface Muted** | `--secondary` / `--muted` | `#F1F5F9` | Nền rãnh `SegmentedControl`, `PortionMultiplier`, chip chưa chọn |
| **Border / Outline** | `--border` / `--input` | `#EAECEF` | Viền mảnh `1px` phân tách thẻ, header, input |
| **Primary Emerald** | `--primary` | `#10B981` | CTA chính, vòng tiến độ Calo, nút Camera nổi (`Chụp`) |
| **Soft Emerald** | `--emerald-soft` / `--emerald-border` | `#ECFDF5` / `#A7F3D0` | Nền & viền cho chip đang chọn, badge độ tin cậy, nút `↻ Ăn lại` |
| **Emerald Deep Ink** | `--emerald-deep` | `#006C49` | Chữ xanh đậm đảm bảo tương phản AA trên nền sáng / Soft Emerald |
| **Text Primary** | `--foreground` | `#0F172A` | Tiêu đề, tên món ăn, số liệu Calo/Macro chính |
| **Text Secondary** | `--muted-foreground` | `#64748B` | Nhãn phụ, thời gian bữa ăn, đơn vị đi kèm |
| **Macro — Đạm** | `--macro-protein` / `--macro-protein-soft` | `#4F46E5` / `#F2EFFF` | Chấm màu, thanh tiến độ và nền thẻ **Đạm** |
| **Macro — Tinh bột** | `--macro-carbs` / `--macro-carbs-soft` | `#F59E0B` / `#FFEEDE` | Chấm màu, thanh tiến độ và nền thẻ **Tinh bột** |
| **Macro — Chất béo** | `--macro-fat` / `--macro-fat-soft` | `#F43F5E` / `#FFECEC` | Chấm màu, thanh tiến độ, badge *Calo ẩn* và nền thẻ **Chất béo** |
| **Semantic Error** | `--destructive` | `#BA1A1A` | Cảnh báo lỗi, hành động xóa bữa ăn |

---

## 2. Typography

- **Font Family**: `Inter` (`subsets: ["latin", "vietnamese"]`, weights `400`, `500`, `600`, `700`).
- **Quy tắc số liệu bắt buộc**: Mọi số đo (`kcal`, `g`, `kg`, `cm`, `%`, hệ số `0.5x`–`1.5x`, thời gian) **BẮT BUỘC** dùng class `tabular-nums` (`font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1`).

| Cấp chữ | Kích thước / Dòng | Độ đậm | Letter Spacing | Ngữ cảnh sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Display Mobile** | `32px / 36px` | `700` (Bold) | `-0.5px` | Số Calo lớn còn lại hoặc tổng Calo bữa ăn |
| **Headline LG** | `24px / 30px` | `700` (Bold) | `-0.4px` | Tiêu đề trang (`Hôm nay`, `Nhật ký`, `Xu hướng`) |
| **Headline MD** | `20px / 26px` | `600`–`700` | `-0.25px` | Số Calo trung tâm vòng `CalorieProgressRing` |
| **Title LG** | `17px / 22px` | `600` (Semibold) | `-0.15px` | Tiêu đề từng khu vực / Card section |
| **Title MD** | `15px / 20px` | `600` (Semibold) | `-0.1px` | Tên món ăn trên `MealCard` & tổng `kcal` từng món |
| **Body / Input** | `16px` (input) / `14px` (body) | `400` | `0px` | Nội dung mô tả; ô `<input>` tối thiểu `16px` tránh iOS tự zoom |
| **Label LG** | `14px / 18px` | `600` (Semibold) | `0px` | Nhãn nút CTA chính, tên nhóm chất (`Đạm`, `Tinh bột`, `Chất béo`) |
| **Label MD** | `12px / 16px` | `500`–`600` | `0.1px` | Chỉ số `142g / 160g`, nhãn chip, tab chuyển đổi |
| **Label SM** | `12px / 14px` | `600` | `0.2px` | Nhãn `BottomTabBar`, dòng phụ `MealCard`, badge độ tin cậy |

---

## 3. Radius & Spacing

- **Border Radius**:
  - **Card chính**: `20px` (`rounded-[20px]` / `rounded-card`)
  - **Card con (`MealCard`)**: `16px` (`rounded-[16px]` / `rounded-subcard`)
  - **Chip / Input / Thumbnail món ăn**: `12px` (`rounded-[12px]` / `rounded-control`)
  - **Nút con trong `PortionMultiplier`**: `8px` (`rounded-[8px]`)
  - **Pill (CTA, thanh tiến độ, badge, `SegmentedControl`)**: `9999px` (`rounded-full`)
- **Spacing & Layout**:
  - Khung ứng dụng (`MobileShell`): `max-w-[430px] mx-auto min-h-dvh bg-[#F7F8FA]`, kiểm thử chuẩn tại `390x844`.
  - Lề ngang trang (`page-margin`): `16px` (`px-4`).
  - Khoảng cách giữa các section: `20px`–`24px`; khoảng cách giữa các thẻ con: `12px`; padding trong Card chính: `16px` (`p-4`).
- **Elevation**:
  - Card Shadow: `0 2px 10px rgba(15, 23, 42, 0.04)` (`shadow-card`) kèm viền `1px solid #EAECEF`.
  - Camera FAB Shadow: `0 6px 18px rgba(16, 185, 129, 0.32)` (`shadow-fab`).
- **iOS Safe Area**:
  - Đỉnh trang: `pt-safe` (`padding-top: max(env(safe-area-inset-top, 0px), 12px)`).
  - Đáy thanh tab: `pb-[env(safe-area-inset-bottom)]`.

---

## 4. Shared Components (`src/components/nutrition/`)

1. **`CalorieProgressRing`**:
   - Vòng SVG mượt (`viewBox="0 0 112 112"`, `strokeWidth=10`, `strokeLinecap="round"`), màu tiến độ `#10B981`, rãnh nền `#F1F5F9`.
   - Hỗ trợ trạng thái Empty State `0%` (`consumed = 0`): ẩn cung xanh để không lộ chấm đầu mút tròn, rãnh nền `#E2E8F0`, hiển thị `0` và `kcal đã nạp` ở tâm.
2. **`MacroProgressBars`**:
   - 3 hàng ngang cố định theo thứ tự: **Đạm** (`#4F46E5`), **Tinh bột** (`#F59E0B`), **Chất béo** (`#F43F5E`).
   - Mỗi hàng gồm chấm tròn màu `10px`, tên tiếng Việt, định lượng `<strong class="text-[#0F172A]">{current}g</strong> / {target}g` (`tabular-nums`), và thanh pill cao `10px` trên nền màu soft tương ứng.
3. **`ContextTagChip`**:
   - Bo góc `12px`, chuyển trạng thái tức thời (`120ms`).
   - Đang chọn: nền `#ECFDF5`, viền `#10B981` / `#A7F3D0`, chữ `#006C49`, kèm icon `Check`.
   - Chưa chọn: nền `#F1F5F9`, viền `#EAECEF`, chữ `#0F172A`.
4. **`PortionMultiplier`**:
   - 5 mức khóa chuẩn: `0.5x`, `0.75x`, `1x`, `1.25x`, `1.5x` trên rãnh `grid-cols-5` bo góc `12px`.
   - Mức đang chọn nổi nền trắng `#FFFFFF` có bóng nhẹ, chữ đậm `tabular-nums`.
5. **`MealCard`**:
   - Thẻ con bo góc `16px`, thumbnail vuông `56x56px` (`w-14 h-14`) bo góc `12px` (có icon fallback khi không có ảnh).
   - Hiển thị tên món, badge độ tin cậy tùy chọn (`96%`), dòng phụ buổi • giờ • macro (`Đ ...g • B ...g • Béo ...g`), số `kcal` (`tabular-nums`), và hỗ trợ 2 chế độ hành động: mũi tên `>` (`chevron`) hoặc nút pill `↻ Ăn lại` (`repeat`).
6. **`SegmentedControl`**:
   - Thanh chuyển đổi dạng pill `9999px` (`bg-[#F1F5F9] p-1 border border-[#EAECEF]`), dùng chung cho chuyển đổi `Lịch sử` / `Món quen` và bộ lọc khung thời gian (`7 ngày` / `30 ngày` / `90 ngày`).

---

## 5. BottomTabBar Spec (`src/components/layout/BottomTabBar.tsx`)

- **Cố định 5 mục theo đúng thứ tự**:
  1. `Hôm nay` — Icon `Calendar` (`lucide-react`) -> `/`
  2. `Nhật ký` — Icon `UtensilsCrossed` -> `/journal`
  3. `Chụp` — Nút tròn nổi ở giữa (`-mt-7`, `56x56px`, màu `#10B981`, viền trắng `4px`, `shadow-fab`), Icon `Camera` -> `/scan`
  4. `Xu hướng` — Icon `TrendingUp` -> `/trends`
  5. `Hồ sơ` — Icon `User` -> `/profile`
- **Bề mặt & Safe Area**:
  - Kính mờ `bg-white/92 backdrop-blur-md`, viền trên `1px solid #EAECEF`, giới hạn chiều rộng khớp `MobileShell` (`max-w-[430px]`).
  - Bắt buộc có `pb-[env(safe-area-inset-bottom)]` để tương thích thanh Home Indicator trên iOS Safari.
- **Trạng thái Active / Inactive**:
  - Tab đang chọn: màu `#006C49` / `#10B981`, chữ `font-semibold`.
  - Tab thường: màu `#64748B`, hover `#0F172A`.

---

## 6. Overlay, Loading & Desktop Admin Tokens

- **Overlay & Animation (`src/components/ui/`)**:
  - `AnimatedBottomSheet` (bo góc trên `24px`, drag handle, iOS slide curve `cubic-bezier(0.32, 0.72, 0, 1)`, giữ DOM khi đóng).
  - `AnimatedDialog` (bo góc `24px`, backdrop mờ, scale fade mượt).
- **Hệ thống Loading UI 4 tầng (`src/components/loading/`)**:
  - `RouteProgressBar` (`2.5px` `#10B981` cố định sát đỉnh), `Skeleton` (`.skeleton-shimmer` nền `#EEF1F5`), `RefetchProgressBar` (`2px`), `LoadingButton` (chặn double-click, giữ icon & nhãn trên cùng 1 hàng).
- **Desktop Admin Web (`1440x900`)**:
  - Dùng chung bảng màu Clean Emerald (`#F7F8FA`, `#FFFFFF`, `#EAECEF`, `#10B981`, `#ECFDF5`, `#006C49`, `#4F46E5`, `#F59E0B`, `#F43F5E`).
  - Sidebar trái cố định `240px` (`Tổng quan & Hệ thống`, `AI Providers & Models`, `Token & Nhật ký Quét`, `Người dùng & Hạn mức`, `Từ điển & Hiệu chỉnh`).
  - Bộ skeleton riêng: `AdminOverviewSkeleton`, `AdminTablePageSkeleton`, `AdminProvidersSkeleton`, `AdminBatchProgressBanner`.
