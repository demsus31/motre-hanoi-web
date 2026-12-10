# 🚆 Hanoi Motre — Hệ thống Đặt vé Tàu điện Đô thị Trực tuyến

![Node.js](https://img.shields.io/badge/Node.js-18.x+-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-4.x-000000?style=flat-square&logo=express&logoColor=white)
![EJS](https://img.shields.io/badge/Template-EJS-B4CA65?style=flat-square&logo=ejs&logoColor=black)
![SQLite](https://img.shields.io/badge/Database-SQLite3-003B57?style=flat-square&logo=sqlite&logoColor=white)
![Jest](https://img.shields.io/badge/Testing-Jest-C21325?style=flat-square&logo=jest&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

> **Hanoi Motre** là ứng dụng web mô phỏng hệ thống tra cứu tuyến đường sắt đô thị và đặt vé tàu điện trực tuyến tại Hà Nội (Tuyến 2A: Cát Linh – Hà Đông & Tuyến 3: Nhổn – Cầu Giấy). Dự án được xây dựng theo kiến trúc **MVC kết hợp Service Layer**, tích hợp kiểm thử tự động (**TDD / Unit Test**) và triển khai liên tục trên nền tảng đám mây.

🌐 **Trải nghiệm trực tuyến (Live Demo):** [https://motre-hanoi-web.vercel.app/](https://motre-hanoi-web.vercel.app/)

---

## ✨ Tính năng nổi bật

### 1. Dành cho Hành khách (Customer)
* **Tra cứu mạng lưới tuyến & nhà ga (`/lines`):** Xem thông tin chi tiết Tuyến 2A (12 ga) và Tuyến 3 (08 ga), lộ trình từng trạm, địa chỉ và trạng thái khai thác thực tế (*Hoạt động* / *Bảo trì*).
* **Đặt vé trực tuyến & Tính giá tự động (`/booking`):**
  * **Vé lượt (`SINGLE`):** Tự động tính giá bậc thang theo khoảng cách số trạm (`1–3 trạm`: 8.000đ | `4–7 trạm`: 10.000đ | `≥ 8 trạm`: 15.000đ).
  * **Vé ngày (`DAY`):** Đồng giá 30.000đ/vé, không giới hạn lượt đi trong ngày.
  * Tạm tính giá vé tức thì theo thời gian thực trên trình duyệt và cấp mã vé điện tử định dạng `HNM-XXXXXX`.
* **Quản lý vé & Mã QR soát vé (`/my-tickets`):** Lọc vé theo trạng thái (`ACTIVE`, `CANCELLED`, `USED`), tìm kiếm nhanh theo mã vé hoặc tên ga, hiển thị thẻ vé điện tử kèm mã QR và hỗ trợ hủy vé trực tuyến an toàn.
* **Quản lý tài khoản (`/login`, `/register`, `/profile`):** Đăng ký, đăng nhập bảo mật mật khẩu băm, quản lý phiên làm việc và đổi mật khẩu cá nhân.
* **Thông tin vận hành (`/news`, `/faq`):** Cập nhật tin tức chạy tàu, kết nối buýt nhanh BRT và giải đáp quy định sử dụng vé.

### 2. Dành cho Quản trị viên (Admin)
* **Bảng điều khiển & Thống kê (`/admin`):** Theo dõi tổng lượt đặt vé hợp lệ, tổng doanh thu toàn hệ thống và doanh thu tách riêng theo từng tuyến (tự động loại trừ vé đã hủy).
* **Quản lý danh mục nhà ga:** Thêm nhà ga mới vào cuối tuyến (tự động sinh mã ga & thứ tự trạm), chỉnh sửa tên/địa chỉ, bật/tắt trạng thái *Bảo trì* (đồng bộ trực tiếp sang luồng đặt vé) và xóa ga khi chưa phát sinh giao dịch.

---

## 🛠️ Công nghệ & Kiến trúc sử dụng

| Hạng mục | Công nghệ / Giải pháp | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| **Kiến trúc** | **MVC + Service Layer** | Tách biệt rõ tầng định tuyến/điều khiển (`Controllers`), dữ liệu (`Models`), giao diện (`Views`) và logic nghiệp vụ cốt lõi (`Services`). |
| **Backend** | **Node.js, Express.js** | Xử lý HTTP Request, định tuyến RESTful và điều phối nghiệp vụ phía máy chủ. |
| **Frontend** | **EJS, HTML5, CSS3, Vanilla JS** | Render giao diện động phía server, tối ưu hiển thị Responsive trên di động và tính giá vé real-time phía client. |
| **Database** | **SQLite3** | Lưu trữ dữ liệu quan hệ chuẩn 3NF (`users`, `lines`, `stations`, `tickets`), tự động khởi tạo schema và dữ liệu mẫu khi chạy lần đầu. |
| **Bảo mật** | **Express-Session, Middleware** | Quản lý phiên đăng nhập qua Cookie `HttpOnly`, băm mật khẩu một chiều và phân quyền truy cập 3 vai trò (`Guest`, `Customer`, `Admin`). |
| **Kiểm thử & CI** | **Jest, GitHub Actions** | Kiểm thử đơn vị (Unit Test) và giá trị biên cho thuật toán tính giá vé, sinh mã vé và điều kiện hủy vé mỗi khi push code. |
| **Triển khai** | **Vercel** | Đóng gói và vận hành ứng dụng web trực tuyến qua cấu hình `vercel.json`. |

---

## 📂 Cấu trúc thư mục dự án

```text
motre-hanoi-web/
├── config/
│   └── database.js            # Khởi tạo CSDL SQLite, schema 3NF & nạp dữ liệu mẫu (20 nhà ga)
├── controllers/
│   ├── AdminController.js     # Thống kê doanh thu & quản lý nhà ga (Admin)
│   ├── AuthController.js      # Đăng ký, đăng nhập, đăng xuất & cập nhật hồ sơ
│   ├── BookingController.js   # Xử lý đặt vé & kiểm tra ràng buộc nghiệp vụ
│   ├── LineController.js      # Hiển thị thông tin tuyến, nhà ga, tin tức & FAQ
│   └── TicketController.js    # Lịch sử vé, chi tiết thẻ vé QR & hủy vé
├── middleware/
│   └── authMiddleware.js      # Kiểm soát phiên đăng nhập & phân quyền (requireAuth, requireAdmin)
├── models/
│   ├── LineModel.js           # Truy vấn dữ liệu tuyến tàu
│   ├── StationModel.js        # Truy vấn & cập nhật danh mục nhà ga
│   ├── TicketModel.js         # Lưu trữ, lọc & thống kê vé điện tử
│   └── UserModel.js           # Quản lý thông tin người dùng
├── services/
│   └── TicketService.js       # Nghiệp vụ tính giá vé bậc thang, sinh mã HNM & quy tắc hủy vé
├── views/                     # Giao diện EJS (home, lines, booking, tickets, auth, admin, info)
├── public/                    # Tài nguyên tĩnh (CSS, JavaScript client-side)
├── tests/
│   └── ticketService.test.js  # Bộ kiểm thử tự động Jest (Unit Test & Boundary Testing)
├── .github/workflows/
│   └── ci.yml                 # Pipeline GitHub Actions tự động chạy kiểm thử
├── app.js                     # Điểm khởi chạy ứng dụng Express
├── package.json               # Khai báo thư viện & scripts (start, test)
└── vercel.json                # Cấu hình triển khai trên Vercel
```

---

## 🚀 Hướng dẫn cài đặt & Chạy trên máy cục bộ

### 1. Yêu cầu môi trường
* **Node.js** phiên bản `18.x` trở lên và **npm**.

### 2. Các bước cài đặt
```bash
# Bước 1: Clone mã nguồn về máy
git clone [https://github.com/demsus31/motre-hanoi-web.git](https://github.com/demsus31/motre-hanoi-web.git)
cd motre-hanoi-web

# Bước 2: Cài đặt các thư viện phụ thuộc
npm install

# Bước 3: Khởi chạy ứng dụng (mặc định tại cổng 3000)
npm start
```
Truy cập trình duyệt tại địa chỉ: `http://localhost:3000`

### 3. Chạy bộ kiểm thử tự động (Unit Test)
```bash
npm test
```

---

## 🔑 Tài khoản trải nghiệm mẫu (Seed Data)

Hệ thống tự động khởi tạo sẵn 02 tài khoản mẫu phục vụ kiểm thử các luồng phân quyền:

| Vai trò | Tên đăng nhập | Mật khẩu | Quyền hạn trải nghiệm |
| :--- | :--- | :--- | :--- |
| **Hành khách (Customer)** | `khachhang` | `123456` | Đặt vé trực tuyến, xem lịch sử vé, quét mã QR, hủy vé, đổi mật khẩu |
| **Quản trị viên (Admin)** | `admin` | `123456` | Toàn bộ quyền hành khách + Truy cập Dashboard `/admin`, xem doanh thu, quản lý nhà ga |

---

## 👥 Nhóm phát triển (Nhóm 7 — BTL Công nghệ Phần mềm)

* **Học phần:** Công nghệ Phần mềm (`SE302.04`) — **GVHD:** ThS. Phạm Ngọc Bích
* **Thành viên thực hiện:**
  1. **Nghiêm Đức Anh** (`A48415`) — *Nhóm trưởng* | Kiến trúc hệ thống, Trang chủ, Navbar phân quyền & Giao diện chung
  2. **Nông Thành Hưng** (`A46214`) — Xác thực người dùng, Phân quyền Middleware, Hồ sơ cá nhân & Triển khai Vercel
  3. **Nguyễn Bình Nguyên** (`A46487`) — Nghiệp vụ đặt vé trực tuyến, Thuật toán tính giá vé bậc thang & Sinh mã vé
  4. **Bùi Đức Hậu** (`A49024`) — Tra cứu tuyến 2A & 3, Danh mục 20 nhà ga, Tin tức vận hành & Hướng dẫn (FAQ)
  5. **Ngô Bảo Ngọc Gia Khánh** (`A51386`) — Lịch sử đặt vé, Lọc/Tìm kiếm mã vé, Thẻ vé QR & Nghiệp vụ hủy vé
  6. **Phùng Quang Dũng** (`A51468`) — Bảng điều khiển Quản trị (`/admin`), Quản lý nhà ga & Kiểm thử tự động (Jest CI)
