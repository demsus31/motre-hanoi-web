# Hanoi Motre Web — Hướng dẫn Clone Code & Chia Branch Nhóm (BTL CNPM)

> **Lưu ý:** Đây là bảng hướng dẫn làm việc dành cho 06 thành viên nhóm phát triển hệ thống đặt vé tàu điện đô thị **Hanoi Motre** (Kiến trúc MVC: Node.js + Express + EJS + SQLite + Jest). Sau khi hoàn thiện sản phẩm, file `README.md` này sẽ được cập nhật thành tài liệu giới thiệu chính thức của website.

---

## 1. Chấp nhận lời mời & Cài đặt chạy thử trên máy
1. Kiểm tra email và bấm **Accept invitation** để tham gia repository `motre-hanoi-web`.
2. Mở **VS Code**, mở Terminal (`Ctrl + ~`), di chuyển tới thư mục lưu bài và chạy:
   ```bash
   git clone [https://github.com/demsus31/motre-hanoi-web.git](https://github.com/demsus31/motre-hanoi-web.git)
   cd motre-hanoi-web
   npm install
   npm start
   ```
3. Mở trình duyệt tại **`http://localhost:3000`** để xem giao diện Trang chủ & Theme chung.
   - **Tài khoản Khách hàng test:** `khachhang` / `123456`
   - **Tài khoản Quản trị (Admin):** `admin` / `123456`

---

## 2. Tạo Branch làm việc riêng (Tuyệt đối không code trên `main`)
Nhánh `main` đã bật chế độ bảo vệ (chỉ nhận code qua Pull Request). Mỗi thành viên chạy lệnh tạo đúng tên nhánh được giao:

```bash
git checkout main
git pull origin main
git checkout -b feature/ten-nhanh-cua-ban
```

| Thành viên | Tên Branch Git | File phụ trách chính |
| :--- | :--- | :--- |
| **TV1** | `feature/auth-deploy` | `controllers/AuthController.js`, `models/UserModel.js`, `views/auth/*` |
| **TV2** | `feature/history-cancel` | `controllers/TicketController.js`, `models/TicketModel.js`, `views/tickets/history.ejs` |
| **TV3** | `feature/booking-tdd` | `controllers/BookingController.js`, `services/TicketService.js`, `views/booking/*` |
| **TV4** | `feature/admin-panel` | `controllers/AdminController.js`, `models/StationModel.js`, `views/admin/dashboard.ejs` |
| **TV5** | `feature/unit-tests` | `tests/ticketService.test.js`, `tests/*.test.js` |
| **TV6 (Leader)** | `feature/home-ui` | `views/home/index.ejs`, `views/home/lines.ejs`, `public/css/style.css` |

---

## 3. Quy tắc tránh xung đột code (Conflict)
- Chỉ chỉnh sửa trong các file thuộc phần việc được phân công; không tự ý sửa cấu trúc bảng trong `config/database.js` hoặc xóa các class CSS dùng chung trong `public/css/style.css` (`.hm-card`, `.hm-btn`, `.hm-table`, `.hm-form-group`).
- **Quan trọng:** Khi chạy thử đặt vé/đăng ký trên máy cá nhân, file `database/motre_hanoi.db` sẽ bị thay đổi. Trước khi `git add`, hãy hoàn tác file database này để tránh lỗi xung đột khi merge:
  ```bash
  git checkout -- database/motre_hanoi.db
  ```

---

## 4. Kiểm thử & Gửi Pull Request để Leader Merge
Trước khi đẩy code lên GitHub, chạy `npm test` đảm bảo toàn bộ test case đạt **PASS**:

```bash
npm test
git add .
git commit -m "feat: mo ta ngan gon chuc nang vua hoan thanh"
git push -u origin feature/ten-nhanh-cua-ban
```

Sau khi push xong, truy cập `https://github.com/demsus31/motre-hanoi-web`, bấm nút màu xanh **Compare & pull request** $\rightarrow$ **Create pull request** để Leader kiểm tra và gộp vào `main`.
