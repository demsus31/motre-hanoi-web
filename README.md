<div align="center">

# 🚆 HANOI MOTRE
### Hệ thống Tra cứu Tuyến & Đặt vé Tàu điện Đô thị Trực tuyến

[![Node.js](https://img.shields.io/badge/Node.js-18.x%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-1E293B?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![EJS](https://img.shields.io/badge/Template-EJS-B4CA65?style=for-the-badge&logo=ejs&logoColor=black)](https://ejs.co/)
[![SQLite](https://img.shields.io/badge/Database-SQLite3-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Jest](https://img.shields.io/badge/Jest-15%2F15%20Passing-C21325?style=for-the-badge&logo=jest&logoColor=white)](https://jestjs.io/)
[![CI Pipeline](https://github.com/demsus31/motre-hanoi-web/actions/workflows/ci.yml/badge.svg?style=for-the-badge)](https://github.com/demsus31/motre-hanoi-web/actions/workflows/ci.yml)
[![Vercel](https://img.shields.io/badge/Vercel-Live%20Demo-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://motre-hanoi-web.vercel.app/)

<p align="center">
  Ứng dụng web mô phỏng hệ thống tra cứu mạng lưới đường sắt đô thị và đặt vé điện tử trực tuyến tại Thủ đô Hà Nội (<b>Tuyến 2A: Cát Linh – Hà Đông</b> & <b>Tuyến 3: Nhổn – Ga Hà Nội</b>).<br/>
  Được xây dựng bài bản theo quy trình <b>Công nghệ Phần mềm</b>: kiến trúc phân tầng <b>MVC + Service Layer</b>, phát triển hướng kiểm thử <b>TDD (Jest)</b>, tích hợp liên tục <b>GitHub Actions CI</b> và triển khai tự động trên <b>Vercel Cloud</b>.
</p>

**[🌐 Trải nghiệm Live Demo](https://motre-hanoi-web.vercel.app/)** • **[✨ Tính năng](#-tính-năng-cốt-lõi)** • **[🏗️ Kiến trúc](#%EF%B8%8F-kiến-trúc-hệ-thống--công-nghệ)** • **[🧪 Kiểm thử & CI/CD](#-kiểm-thử-tự-động-tdd--quy-trình-cicd)** • **[🚀 Cài đặt](#-hướng-dẫn-cài-đặt--chạy-cục-bộ)** • **[👥 Nhóm phát triển](#-nhóm-phát-triển-nhóm-7)**

</div>

---

## 📌 Tổng quan Dự án

**Hanoi Motre** là sản phẩm Bài tập lớn học phần **Công nghệ Phần mềm (`SE302.04`)** tại **Trường Đại học Thăng Long**, giải quyết bài toán số hóa quy trình tra cứu lộ trình, tính giá vé tự động và quản lý vé điện tử QR cho hành khách sử dụng tàu điện đô thị tại Hà Nội.

Dự án áp dụng chuẩn mực các nguyên lý kỹ nghệ phần mềm hiện đại xuyên suốt vòng đời phát triển:
- **Quy trình phát triển:** Mô hình lặp tăng trưởng **Agile / Scrum** gồm 02 Sprint, kết hợp **Feature Branch Workflow** (07 nhánh tính năng độc lập, khóa đẩy trực tiếp vào `main`, bắt buộc Code Review và Pass CI trước khi Merge).
- **Đặc tả & Thiết kế:** Đặc tả yêu cầu theo chuẩn **IEEE 830** (22 yêu cầu chức năng `FR` & 12 yêu cầu phi chức năng `NFR`), mô hình hóa hướng đối tượng bằng **UML** và chuẩn hóa cơ sở dữ liệu quan hệ đạt chuẩn **3NF**.
- **Đảm bảo chất lượng:** Cô lập lõi nghiệp vụ vào lớp dịch vụ thuần túy (`TicketService.js`) để áp dụng **Test-Driven Development (TDD)** với 15 ca kiểm thử đơn vị & phân tích giá trị biên bằng **Jest**.

---

## ✨ Tính năng Cốt lõi

### 1. Phân hệ Hành khách (Customer)
| Phân hệ | Route chính | Mô tả chức năng & Quy tắc nghiệp vụ |
| :--- | :--- | :--- |
| **Trang chủ & Điều hướng** | `/` | Giới thiệu mạng lưới Metro Hà Nội, thanh điều hướng phân quyền động theo vai trò (`Guest` / `Customer` / `Admin`) và khối tìm kiếm nhanh hành trình. |
| **Tra cứu Tuyến & Nhà ga** | `/lines` | Hiển thị trực quan **Tuyến 2A (12 ga)** và **Tuyến 3 (08 ga)** với bảng màu nhận diện riêng, huy hiệu ga trung chuyển (Cát Linh), địa chỉ từng trạm và trạng thái khai thác (*Hoạt động* / *Bảo trì*). |
| **Đặt vé & Tính giá tự động** | `/booking` | • **Vé lượt (`SINGLE`):** Tính giá bậc thang theo khoảng cách số trạm $d = \lvert\text{order}_{\text{đến}} - \text{order}_{\text{đi}}\rvert$: `1–3 trạm` (**8.000đ**), `4–7 trạm` (**10.000đ**), `≥ 8 trạm` (**15.000đ**).<br/>• **Vé ngày (`DAY`):** Đồng giá **30.000đ/vé**, không giới hạn lượt đi trong ngày.<br/>• Tạm tính tổng tiền theo thời gian thực trên trình duyệt, kiểm tra ràng buộc (cùng tuyến, khác ga đi/đến, ga đang hoạt động, `1–10` vé/lần) và cấp mã vé duy nhất định dạng `HNM-XXXXXX`. |
| **Quản lý Vé & Thẻ QR** | `/my-tickets`<br/>`/tickets/:id` | Lọc vé theo trạng thái (`ACTIVE`, `USED`, `CANCELLED`), tìm kiếm nhanh theo mã vé/tuyến/ga, hiển thị thẻ vé điện tử kèm **mã QR** soát vé tại cổng ga và hỗ trợ **hủy vé trực tuyến** an toàn. |
| **Xác thực & Hồ sơ cá nhân** | `/register`, `/login`<br/>`/profile` | Đăng ký, đăng nhập bảo mật mật khẩu băm một chiều, quản lý phiên làm việc bằng Cookie `HttpOnly` và cập nhật thông tin / đổi mật khẩu cá nhân. |
| **Thông tin Vận hành** | `/news`, `/faq` | Cập nhật tin tức chạy tàu, kết nối xe buýt nhanh BRT và giải đáp quy định sử dụng vé. |

### 2. Phân hệ Quản trị viên (Admin)
| Phân hệ | Route chính | Mô tả chức năng & Kiểm soát quyền hạn |
| :--- | :--- | :--- |
| **Dashboard Thống kê** | `/admin` | Bảo vệ bởi lớp trung gian `requireAdmin`. Theo dõi KPI tổng lượt vé hợp lệ, tổng doanh thu toàn hệ thống, doanh thu tách riêng theo **Tuyến 2A** & **Tuyến 3** (tự động loại trừ vé `CANCELLED`) và danh sách 20 giao dịch mới nhất. |
| **Quản trị Danh mục Ga** | `/admin/stations` | Thêm nhà ga mới vào cuối tuyến (tự động sinh mã ga `2A-xx` / `03-xx` và thứ tự trạm), chỉnh sửa tên/địa chỉ ga, bật/tắt nhanh trạng thái **Bảo trì** (đồng bộ trực tiếp sang luồng đặt vé) và xóa ga chưa phát sinh giao dịch. |

---

## 🏗️ Kiến trúc Hệ thống & Công nghệ

### Sơ đồ Kiến trúc Phân tầng (MVC + Service Layer)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                         CLIENT (Browser — Desktop / Mobile)                  │
│          EJS Rendered HTML5  •  Modular CSS3  •  Real-time Fare JS           │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ HTTPS (TLS 1.3)
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                   VERCEL CLOUD PLATFORM (Serverless Runtime)                 │
│     Vercel Edge CDN (/css/*, /js/*)   │   Serverless Function (@vercel/node) │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                        EXPRESS.JS APPLICATION (app.js)                       │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  Routes (routes/web.js)  ──►  Auth & RBAC Middleware (express-session) │  │
│  └───────────────────────────────────┬────────────────────────────────────┘  │
│                                      ▼                                       │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │  Controllers:  Auth • Line • Booking • Ticket • Admin                  │  │
│  └───────────────┬───────────────────────────────────┬────────────────────┘  │
│                  │                                   │                       │
│                  ▼                                   ▼                       │
│  ┌───────────────────────────────┐   ┌────────────────────────────────────┐  │
│  │  Service Layer                │   │  Models (Data Access Layer)        │  │
│  │  services/TicketService.js    │   │  User • Line • Station • Ticket    │  │
│  │  (Pure Business Logic & TDD)  │   └───────────────┬────────────────────┘  │
│  └───────────────────────────────┘                   │                       │
└──────────────────────────────────────────────────────┼───────────────────────┘
                                                       ▼
                                       ┌───────────────────────────────┐
                                       │   SQLite3 Database (3NF)      │
                                       │   users • lines • stations    │
                                       │   tickets (motre_hanoi.db)    │
                                       └───────────────────────────────┘
```

### Ngăn xếp Công nghệ (Tech Stack)

| Hạng mục | Công nghệ / Công cụ | Vai trò kỹ thuật trong hệ thống |
| :--- | :--- | :--- |
| **Kiến trúc phần mềm** | **MVC + Service Layer** | Tách biệt rõ ràng tầng điều phối (`Controllers`), truy xuất dữ liệu (`Models`), giao diện (`Views`) và logic nghiệp vụ cốt lõi (`Services`). |
| **Backend Runtime** | **Node.js (18.x+), Express.js (4.x)** | Xây dựng máy chủ ứng dụng Web, định tuyến RESTful và xử lý luồng nghiệp vụ phía server. |
| **Frontend & UI** | **EJS, HTML5, CSS3, Vanilla JS** | Kết xuất giao diện động phía máy chủ (SSR), thiết kế đáp ứng đa thiết bị (Responsive) và tính tạm tính giá vé tức thì phía client. |
| **Cơ sở dữ liệu** | **SQLite3** | Lưu trữ dữ liệu quan hệ chuẩn **3NF** gồm 4 bảng (`users`, `lines`, `stations`, `tickets`), tự động khởi tạo schema và dữ liệu mẫu khi chạy lần đầu. |
| **Bảo mật & Phiên** | **express-session, Custom Middleware** | Quản lý phiên đăng nhập qua Cookie `HttpOnly`, băm mật khẩu một chiều an toàn và phân quyền 3 cấp (`Guest`, `Customer`, `Admin`). |
| **Kiểm thử & CI** | **Jest, GitHub Actions** | Tự động thực thi bộ 15 ca kiểm thử đơn vị và giá trị biên mỗi khi tạo Pull Request hoặc đẩy mã lên nhánh chính. |
| **Triển khai Cloud** | **Vercel (`@vercel/node`)** | Đóng gói ứng dụng Express thành Serverless Function, phân phối tài nguyên tĩnh qua Edge CDN và tự động phát hành liên tục (CD). |

---

## 🧪 Kiểm thử Tự động (TDD) & Quy trình CI/CD

- **Phát triển hướng kiểm thử (TDD — Red • Green • Refactor):** Tầng dịch vụ `services/TicketService.js` được kiểm chứng bởi bộ **15 ca kiểm thử tự động (`UT-01` → `UT-15`)** viết bằng **Jest**, áp dụng kỹ thuật *Phân vùng tương đương (EP)* và *Phân tích giá trị biên (BVA)* cho từng nấc giá vé, giới hạn số lượng vé (`1–10`), trạng thái bảo trì nhà ga, định dạng mã vé `/^HNM-[A-Z0-9]{6}$/` và điều kiện hủy vé.
- **Đường ống tích hợp & triển khai liên tục (CI/CD):**
  1. Khi có Pull Request hướng vào `main`, **GitHub Actions** (`.github/workflows/ci.yml`) tự động khởi tạo môi trường Ubuntu + Node.js 18, chạy `npm ci` và `npm test`.
  2. Chỉ khi **15/15 Unit Tests đạt trạng thái Pass (Xanh)** và được Nhóm trưởng phê duyệt, mã nguồn mới được phép hợp nhất vào `main`.
  3. **Vercel Cloud** tự động phát hiện commit mới trên `main` và phát hành phiên bản trực tuyến sau ~30–45 giây (tự động chuyển đường dẫn ghi SQLite sang `/tmp/motre_hanoi.db` khi phát hiện biến môi trường `VERCEL=1`).

---

## 📂 Cấu trúc Thư mục Dự án

```text
motre-hanoi-web/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Cấu hình GitHub Actions CI tự động chạy Jest
├── config/
│   └── database.js                # Khởi tạo CSDL SQLite, lược đồ 3NF & nạp 20 nhà ga mẫu
├── controllers/
│   ├── AdminController.js         # Thống kê doanh thu & quản trị danh mục nhà ga
│   ├── AuthController.js          # Đăng ký, đăng nhập, đăng xuất & hồ sơ cá nhân
│   ├── BookingController.js       # Điều phối đặt vé & kiểm tra ràng buộc nghiệp vụ
│   ├── LineController.js          # Tra cứu thông tin tuyến, nhà ga, tin tức & FAQ
│   └── TicketController.js        # Lịch sử vé, chi tiết thẻ vé QR & hủy vé
├── middleware/
│   └── authMiddleware.js          # Kiểm soát phiên & phân quyền (requireAuth, requireAdmin)
├── models/
│   ├── LineModel.js               # Truy vấn dữ liệu tuyến đường sắt đô thị
│   ├── StationModel.js            # Truy vấn & cập nhật dữ liệu nhà ga
│   ├── TicketModel.js             # Lưu trữ, lọc & thống kê doanh thu vé
│   └── UserModel.js               # Quản lý tài khoản & mật khẩu người dùng
├── public/
│   ├── css/style.css              # Hệ thống giao diện chuẩn nhận diện Hanoi Motre
│   └── js/                        # Script tính giá vé real-time & tương tác giao diện
├── services/
│   └── TicketService.js           # Lõi nghiệp vụ tính giá bậc thang, sinh mã HNM & hủy vé
├── tests/
│   └── ticketService.test.js      # Bộ 15 ca kiểm thử đơn vị & giá trị biên (Jest)
├── views/                         # Khuôn mẫu giao diện EJS (home, lines, booking, tickets, auth, admin, info, partials)
├── app.js                         # Điểm khởi chạy máy chủ Express
├── package.json                   # Khai báo phụ thuộc & kịch bản (start, test)
└── vercel.json                    # Cấu hình đóng gói Serverless & định tuyến CDN trên Vercel
```

---

## 🚀 Hướng dẫn Cài đặt & Chạy Cục bộ

### 1. Yêu cầu môi trường
- **Node.js** phiên bản `18.x` trở lên và trình quản lý gói **npm**.

### 2. Các bước khởi chạy
```bash
# Bước 1: Sao chép kho mã nguồn về máy
git clone [https://github.com/demsus31/motre-hanoi-web.git](https://github.com/demsus31/motre-hanoi-web.git)
cd motre-hanoi-web

# Bước 2: Cài đặt các thư viện phụ thuộc
npm install

# Bước 3: Khởi chạy máy chủ ứng dụng (mặc định tại cổng 3000)
npm start
```
Mở trình duyệt và truy cập địa chỉ: **`http://localhost:3000`**

### 3. Thực thi bộ kiểm thử tự động
```bash
npm test
```

---

## 🔑 Tài khoản Trải nghiệm Mẫu (Seed Data)

Khi khởi chạy lần đầu, hệ thống tự động tạo sẵn 02 tài khoản mẫu để kiểm thử đầy đủ các luồng phân quyền:

| Vai trò | Tên đăng nhập | Mật khẩu | Phạm vi quyền hạn |
| :--- | :--- | :--- | :--- |
| **Hành khách (`customer`)** | `khachhang` | `123456` | Tra cứu tuyến/ga, đặt vé trực tuyến, xem lịch sử vé, hiển thị mã QR, hủy vé, cập nhật hồ sơ & đổi mật khẩu. |
| **Quản trị viên (`admin`)** | `admin` | `123456` | Toàn bộ quyền của Hành khách + Truy cập Dashboard `/admin`, xem thống kê doanh thu theo tuyến & quản lý nhà ga. |

---

## 👥 Nhóm Phát triển (Nhóm 7)

- **Môn học:** Công nghệ Phần mềm (`SE302.04`) — **Trường Đại học Thăng Long**
- **Giảng viên hướng dẫn:** ThS. Phạm Ngọc Bích

| STT | Thành viên | Mã SV | Vai trò & Nhánh Git | Phân hệ & Đóng góp chính |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Nghiêm Đức Anh** | `A48415` | **Nhóm trưởng**<br/>`feature/home-ui`<br/>`feature/lines-info` | Khởi tạo kiến trúc MVC + Service Layer, CSDL mẫu 20 nhà ga, Trang chủ (`/`), Tra cứu tuyến – ga (`/lines`), Tin tức/FAQ, Review/Merge PR & Triển khai Vercel (`vercel.json`). |
| **2** | **Nông Thành Hưng** | `A46214` | Thành viên<br/>`feature/admin-panel` | Xây dựng Bảng điều khiển Quản trị (`/admin`), thống kê doanh thu theo tuyến & quản lý CRUD / trạng thái nhà ga. |
| **3** | **Nguyễn Bình Nguyên** | `A46487` | Thành viên<br/>`feature/history-cancel` | Xây dựng trang Lịch sử đặt vé (`/my-tickets`), bộ lọc/tìm kiếm mã vé, thẻ vé điện tử kèm mã QR (`/tickets/:id`) & nghiệp vụ hủy vé. |
| **4** | **Bùi Đức Hậu** | `A49024` | Thành viên<br/>`feature/unit-tests` | Xây dựng bộ 15 ca kiểm thử đơn vị & giá trị biên (Jest), cấu hình cổng kiểm thử tự động GitHub Actions CI (`.github/workflows/ci.yml`) & điều phối UAT. |
| **5** | **Ngô Bảo Ngọc Gia Khánh** | `A51386` | Thành viên<br/>`feature/auth-deploy` | Xây dựng hệ thống xác thực (`/register`, `/login`, `/logout`), cơ chế phân quyền phiên làm việc (`express-session`, Middleware) & Hồ sơ cá nhân (`/profile`). |
| **6** | **Phùng Quang Dũng** | `A51468` | Thành viên<br/>`feature/booking-tdd` | Phát triển hướng kiểm thử (TDD) lõi tính giá vé bậc thang & sinh mã `HNM-XXXXXX` (`TicketService.js`), biểu mẫu đặt vé tính giá real-time (`/booking`). |
