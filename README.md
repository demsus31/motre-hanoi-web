# Hanoi Motre Web - Hệ thống Đặt vé Tàu điện Đô thị Hà Nội

Giao diện và cấu trúc được thiết kế lấy cảm hứng đơn giản hóa từ cổng thông tin **metrohanoi.vn**, đổi tên đảo chữ vui vẻ thành **Hanoi Motre** (`motrehanoi.vn`) cho Tuyến 2A (Cát Linh – Hà Đông) & Tuyến 3 (Nhổn – Cầu Giấy), xây dựng theo kiến trúc **MVC** phục vụ Bài tập lớn Kỹ nghệ Phần mềm.

## 1. Công nghệ sử dụng
- **Backend:** Node.js + Express.js
- **View Engine:** EJS + CSS Theme Hanoi Motre (`public/css/style.css`)
- **Database:** SQLite (`database/motre_hanoi.db` - tự động khởi tạo & nạp dữ liệu 2 tuyến, 20 ga mẫu)
- **Kiểm thử & CI:** Jest + GitHub Actions (`.github/workflows/ci.yml`)

## 2. Hướng dẫn chạy trên máy cá nhân
```bash
npm install
npm test
npm start
```
Mở trình duyệt tại: `http://localhost:3000`
- Tài khoản Khách hàng mẫu: `khachhang` / `123456`
- Tài khoản Quản trị (Admin): `admin` / `123456`

## 3. Phân nhánh Git cho 06 thành viên
- `main`: Nhánh chính (khóa push trực tiếp, chỉ merge qua Pull Request)
- `feature/auth-deploy` (TV1): Đăng ký, Đăng nhập, Phân quyền & Deploy
- `feature/history-cancel` (TV2): Lịch sử vé & Hủy vé
- `feature/booking-tdd` (TV3): Đặt vé & Tính giá vé tự động theo TDD
- `feature/admin-panel` (TV4): Trang Admin quản lý ga/tuyến & Thống kê doanh thu
- `feature/unit-tests` (TV5): Mở rộng bộ Unit Test (Jest)
- `feature/home-ui` (TV6): Trang chủ Hanoi Motre, Sơ đồ tuyến/ga & Bảng giá vé
