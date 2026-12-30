# Tổng quan dự án — NutriLens AI

**NutriLens AI** là Mobile Web App (PWA) tối ưu cho **iOS Safari**, giúp người dùng Việt Nam đo nhanh dinh dưỡng (**Calo, Đạm, Tinh bột, Chất béo**) từ ảnh chụp bữa ăn — đặc biệt tối ưu cho món ăn Việt Nam và bữa ăn ngoài hàng quán.

---

## 1. Luồng Onboarding (6 bước)

Thiết lập hồ sơ thể trạng và tính toán mục tiêu dinh dưỡng cá nhân hóa ngay lần đầu sử dụng:

1. **Mục tiêu chính**: Chọn mục tiêu (Giảm cân / Giữ cân / Tăng cơ - tăng cân).
2. **Thông tin cơ bản**: Giới tính & Năm sinh (Độ tuổi).
3. **Chỉ số cơ thể**: Chiều cao (`cm`) & Cân nặng hiện tại (`kg`).
4. **Mức độ vận động**: Chọn tần suất vận động hằng ngày.
5. **Mục tiêu cân nặng & tốc độ**: Cân nặng mong muốn và nhịp độ thay đổi an toàn mỗi tuần.
6. **Kế hoạch dinh dưỡng cá nhân**: Hiển thị ngân sách **Calo/ngày** và mục tiêu **Đạm / Tinh bột / Chất béo** (g) tính từ BMR/TDEE -> Xác nhận bắt đầu.

---

## 2. Cấu trúc điều hướng chính (4 Tab + Nút Camera giữa)

Thanh điều hướng dưới cùng (`BottomTabBar`) cố định theo chuẩn iOS Safe Area gồm 5 điểm chạm:

| Vị trí | Tên mục | Chức năng chính |
| :--- | :--- | :--- |
| Tab 1 | **Hôm nay** | Dashboard trong ngày: ngân sách Calo (đã nạp / còn lại), thanh tiến độ Đạm - Tinh bột - Chất béo, và danh sách các bữa ăn hôm nay. |
| Tab 2 | **Nhật ký** | Gộp 2 chế độ xem trong cùng một tab: **Lịch sử** (tra cứu bữa ăn theo ngày) và **Món quen** (danh sách món hay ăn để ghi nhanh 1 chạm). |
| Giữa (CTA) | **Chụp** | Nút Camera nổi bật ở trung tâm: chụp ảnh mới hoặc chọn ảnh từ thư viện -> AI phân tích món & tách nguyên liệu -> mở màn `Chi tiết bữa ăn` (`mode="create"`). |
| Tab 3 | **Xu hướng** | Thống kê tiến độ theo thời gian (7 ngày / 30 ngày): biểu đồ Calo nạp vào, tỷ lệ Đạm / Tinh bột / Chất béo và biến động cân nặng. |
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
   - *Món quen trống*: Hướng dẫn đánh dấu món thường ăn khi lưu bữa để lần sau thêm nhanh không cần chụp lại.
3. **Chưa đủ dữ liệu thống kê (`Xu hướng`)**:
   - Khi người dùng mới khởi tạo hoặc chưa có bản ghi đủ ngày để vẽ xu hướng, hiển thị khung biểu đồ trạng thái chờ cùng CTA khuyến khích ghi nhận bữa ăn đều đặn.
