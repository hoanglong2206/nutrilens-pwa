# Quy trình làm việc của AI Agent (`AGENT_WORKFLOW.md`)

Mọi task phát triển tính năng, chỉnh sửa giao diện hoặc sửa lỗi trong dự án **NutriLens AI** đều phải thực hiện tuần tự đủ **4 bước** dưới đây. Không được bỏ qua bất kỳ bước nào trước khi báo hoàn thành.

---

## Bước 1: Đọc tài liệu quản trị & Đồng bộ thiết kế từ Stitch MCP

1. Đọc [`AGENT.md`](../AGENT.md) và đối chiếu các quy tắc trong:
   - [`docs/DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md)
   - [`docs/CODE_STANDARD.md`](CODE_STANDARD.md)
   - [`docs/PROJECT_OVERVIEW.md`](PROJECT_OVERVIEW.md)
2. Với mọi task liên quan đến UI/UX, gọi công cụ **Stitch MCP** để kéo đúng thiết kế màn hình, màu sắc, typography và cấu trúc thành phần. Không tự ý bịa layout hoặc lệch token thiết kế.

---

## Bước 2: Triển khai Code & Tái sử dụng Component

1. Kiểm tra các component sẵn có trong `src/components/ui/`, `src/components/layout/`, và `src/components/nutrition/` để tái sử dụng tối đa, tránh viết lặp UI.
2. Tuân thủ đúng chuẩn **Feature-Based** tại `src/features/<feature-name>/` (`<FeatureName>.tsx`, `index.ts`, `types.ts`, `hooks/`, `services/`, `stores/`, `components/<group>/`) và giữ `src/app/**/page.tsx` là vỏ định tuyến mỏng; tầng Backend đặt tại `src/server/{application,infrastructure}/`.
3. Rà soát nhanh 3 chốt chặn hiển thị trong lúc code:
   - Đã gắn `tabular-nums` cho mọi số liệu calo, gram, cân nặng.
   - 100% nhãn giao diện là tiếng Việt tự nhiên (**Đạm / Tinh bột / Chất béo**).
   - Tổng calo & macro được tính động hoàn toàn từ mảng `items`.

---

## Bước 3: Kiểm tra biên dịch & Kiểu tĩnh với Bun

Chạy kiểm tra toàn bộ dự án bằng lệnh `bun` / `bunx` (tuyệt đối không dùng `npm` / `npx`):

```bash
bun run check       # chạy trọn bộ: tsc --noEmit && lint && bun test && build
```

- Hoặc chạy lẻ từng lệnh khi cần (`bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`).
- Nếu phát sinh bất kỳ lỗi TypeScript, ESLint, unit test hoặc lỗi build của Next.js, phải xử lý triệt để và chạy lại cho đến khi pass hoàn toàn (`exit code 0`).

---

## Bước 4: Nghiệm thu trực quan trên Trình duyệt tích hợp (`390x844` / `1440x900`)

Khởi chạy ứng dụng bằng `bun run dev` và mở trình duyệt tích hợp ở đúng kích thước viewport chuẩn (**`390x844`** cho Mobile PWA, **`1440x900`** cho Desktop Admin `/admin/*`), kiểm tra trực quan từng tiêu chí sau trước khi báo xong:

- [ ] **Không tràn ngang**: Không có phần tử nào vượt quá chiều rộng `390px` (`scrollWidth === clientWidth`).
- [ ] **Không đè chữ / vỡ bố cục**: Tên món tiếng Việt dài và các con số calo/gram hiển thị rõ ràng, không chồng lấp, không lệch hàng (`tabular-nums`).
- [ ] **Đúng chuẩn Safe Area iOS**: Header và `BottomTabBar` tôn trọng `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`, phần nội dung cuối trang không bị thanh tab che khuất.
- [ ] **Đồng bộ số liệu thực tế**: Thử tương tác (nếu có) để xác nhận tổng Calo và Macro khớp chính xác với danh sách `items`.
