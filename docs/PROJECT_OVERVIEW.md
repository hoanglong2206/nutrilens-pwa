# Tổng quan dự án — NutriLens AI

**NutriLens AI** là Mobile Web App (PWA) tối ưu cho **iOS Safari**, giúp người dùng Việt Nam đo nhanh dinh dưỡng (**Calo, Đạm, Tinh bột, Chất béo**) từ ảnh chụp bữa ăn — đặc biệt tối ưu cho món ăn Việt Nam và bữa ăn ngoài hàng quán.

---

## 1. Luồng Onboarding (6 bước)

Thiết lập hồ sơ thể trạng và tính toán mục tiêu dinh dưỡng cá nhân hóa ngay lần đầu sử dụng:

1. **Welcome**: Giới thiệu nhanh NutriLens AI (*Chụp 1 tấm — tính xong calo*), CTA bắt đầu thiết lập 30 giây và liên kết *Đã có tài khoản? Đăng nhập* (`/login`).
2. **Mục tiêu**: Chọn mục tiêu chính (Giảm cân / Giữ cân / Tăng cơ - tăng cân).
3. **Giới tính & Chỉ số**: Giới tính, độ tuổi, chiều cao (`cm`) & cân nặng hiện tại (`kg`).
4. **Tần suất tập & Thói quen ăn ngoài**: Chọn mức độ vận động hằng ngày và thói quen ăn uống (nấu tại nhà / kết hợp / ăn ngoài quán).
5. **Kết quả Calo & Macro**: Hiển thị ngân sách **Calo/ngày**, BMR/TDEE và mục tiêu **Đạm / Tinh bột / Chất béo** (g) kèm sheet tùy chỉnh nhanh (`EditMacroSheet`).
6. **Cài đặt PWA & Camera**: Hướng dẫn thêm ứng dụng vào màn hình chính iOS Safari và cấp quyền Camera trước khi chụp bữa ăn đầu tiên.

---

## 2. Cấu trúc điều hướng chính (4 Tab + Nút Camera giữa)

Thanh điều hướng dưới cùng (`BottomTabBar`) cố định theo chuẩn iOS Safe Area gồm 5 điểm chạm:

| Vị trí | Tên mục | Chức năng chính |
| :--- | :--- | :--- |
| Tab 1 | **Hôm nay** | Dashboard trong ngày: ngân sách Calo (đã nạp / còn lại), thanh tiến độ Đạm - Tinh bột - Chất béo, và danh sách các bữa ăn hôm nay. |
| Tab 2 | **Nhật ký** | Gộp 2 chế độ xem trong cùng một tab: **Lịch sử** (tra cứu bữa ăn theo ngày, chọn tháng) và **Món quen** (tự động tổng hợp các món ăn lặp lại `>= 2` lần trong 30 ngày + món đã ghim từ `Chi tiết bữa ăn` để ghi nhanh 1 chạm — đã bỏ form nhập tay). |
| Giữa (CTA) | **Chụp** | Nút Camera nổi bật ở trung tâm: chụp ảnh mới hoặc chọn ảnh từ thư viện -> AI phân tích món & tách nguyên liệu -> mở màn `Chi tiết bữa ăn` (`mode="create"`). |
| Tab 3 | **Xu hướng** | Thống kê tiến độ theo thời gian (7 ngày / 30 ngày / 90 ngày): biểu đồ Calo nạp vào, tỷ lệ Đạm / Tinh bột / Chất béo và biến động cân nặng. |
| Tab 4 | **Hồ sơ** | Quản lý chỉ số cơ thể, cập nhật cân nặng mới, điều chỉnh mục tiêu dinh dưỡng và hướng dẫn/trạng thái cài đặt PWA lên màn hình chính iOS. |

---

## 3. Màn hình `Chi tiết bữa ăn` (Dùng chung 2 Mode)

Sử dụng duy nhất một màn hình/luồng giao diện cho 2 ngữ cảnh để đồng nhất trải nghiệm:

- **`create` mode (sau khi quét ảnh từ nút `Chụp`)**:
  - Hiển thị ảnh bữa ăn, tên món AI nhận diện, thời điểm bữa ăn (Sáng / Trưa / Tối / Bữa phụ) và danh sách nguyên liệu tách sẵn (`items`).
  - Người dùng chỉnh nhanh khối lượng (`g`), thêm/xóa nguyên liệu, bật lưu vào *Món quen* (nếu muốn) và bấm **Lưu bữa ăn**.
- **`edit` mode (mở từ danh sách ở `Hôm nay` hoặc `Nhật ký`)**:
  - Nạp lại dữ liệu bữa ăn đã lưu, cho phép điều chỉnh nguyên liệu (`items`), đổi buổi ăn, lưu cập nhật hoặc xóa bữa ăn.

> Tổng **Calo**, **Đạm**, **Tinh bột**, **Chất béo** trên màn hình luôn tự động tính lại theo thời gian thực khi danh sách `items` thay đổi.

---

## 4. Ba trạng thái rỗng (`Empty States`)

1. **Chưa có bữa ăn hôm nay (`Hôm nay`)**:
   - Hiển thị ngân sách ngày ở mốc khởi đầu (`0 kcal` đã nạp), lời nhắc thân thiện kèm nút hành động dẫn thẳng tới **Chụp bữa ăn đầu tiên** hoặc chọn nhanh từ **Món quen**.
2. **Nhật ký trống (`Nhật ký` — Lịch sử & Món quen)**:
   - *Lịch sử ngày trống*: Thông báo chưa có bữa ăn nào được ghi nhận trong ngày đang chọn.
   - *Món quen trống*: Hướng dẫn chụp/lưu cùng một món `>= 2` lần trong 30 ngày (hoặc ghim món từ màn `Chi tiết bữa ăn`) để hệ thống tự động tổng hợp vào danh sách **Món quen** cho lần ghi nhanh 1 chạm sau.
3. **Chưa đủ dữ liệu thống kê (`Xu hướng`)**:
   - Khi người dùng mới khởi tạo hoặc chưa có bản ghi đủ ngày để vẽ xu hướng, hiển thị khung biểu đồ trạng thái chờ cùng CTA khuyến khích ghi nhận bữa ăn đều đặn.

---

## 5. Desktop Admin Web (`1440x900` — `/admin/*`)

Hệ thống quản trị bảo vệ bằng cookie HMAC-SHA256 (`requireAdmin()`, độc lập hoàn toàn với `SINGLE_USER_MODE`), gồm màn `/admin/login` và 5 trang chính:

1. **Tổng quan & Hệ thống (`/admin`)**: KPI lượt quét, tỷ lệ lỗi, token/chi phí, p95 latency, cảnh báo fallback và công tắc vận hành nhanh (`SystemConfig`).
2. **AI Providers & Models (`/admin/ai-providers`)**: Nhập API Key mã hóa **AES-256-GCM** vào DB (không dùng `.env`), quét & lọc model tương thích (loại bỏ model ảnh/audio/TTS/robotics), kiểm thử sống từng model (`verify-model`), lọc theo Provider, phân trang `8` model/trang và định tuyến Vision chính / Fallback / Embedding.
3. **Token & Nhật ký Quét AI (`/admin/tokens`)**: Thống kê tiêu thụ token/chi phí theo ngày, cơ cấu 3 phần, bảng 5 cột 2 dòng, Drawer soi `visualReasoning` + `Grounding Audit (pgvector)` và xuất CSV UTF-8 BOM.
4. **Người dùng & Hạn mức (`/admin/users`)**: Tìm kiếm/lọc tài khoản, theo dõi quota lượt quét AI, cấp thêm lượt (`+50`, `+100`, `Không giới hạn`), đổi gói `Cá nhân / Pro`, khóa/mở khóa tài khoản và cấu hình hạn mức mặc định.
5. **Từ điển & Hiệu chỉnh (`/admin/catalog`)**: Duyệt đẩy món tự học (`UserFoodCatalog` → `FoodCatalog` qua kiểm định Atwater), thêm/sửa/xóa món chuẩn, chạy Backfill Embedding theo chunk có progress bar, chỉnh ngưỡng Cosine/Bias (`SystemConfig`) và kiểm thử nhanh Vector Similarity top 5.
