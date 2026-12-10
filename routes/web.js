const express = require("express");
const router = express.Router();

const HomeController = require("../controllers/HomeController");
const AuthController = require("../controllers/AuthController");
const BookingController = require("../controllers/BookingController");
const TicketController = require("../controllers/TicketController");
const AdminController = require("../controllers/AdminController");
const { requireLogin, requireAdmin } = require("../middleware/authMiddleware");

// 1. Trang chủ & Tuyến/Bảng giá (TV6 - feature/home-ui)
router.get("/", HomeController.index);
router.get("/lines", HomeController.linesAndPrices);

// 2. Đăng nhập / Đăng ký / Đăng xuất (TV1 - feature/auth-deploy)
router.get("/login", AuthController.showLogin);
router.post("/login", AuthController.login);
router.get("/register", AuthController.showRegister);
router.post("/register", AuthController.register);
router.get("/logout", AuthController.logout);
router.get("/profile", requireLogin, AuthController.showProfile);
router.post("/profile/password", requireLogin, AuthController.changePassword);

// 3. Đặt vé trực tuyến (TV3 - feature/booking-tdd)
router.get("/booking", requireLogin, BookingController.showBookingForm);
router.post("/booking", requireLogin, BookingController.bookTicket);

// 4. Lịch sử đặt vé & Hủy vé (TV2 - feature/history-cancel)
router.get("/my-tickets", requireLogin, TicketController.myTickets);
router.get("/my-tickets/:id", requireLogin, TicketController.ticketDetail);
router.post(
  "/my-tickets/:id/cancel",
  requireLogin,
  TicketController.cancelTicket,
);

// 5. Quản trị Admin (TV4 - feature/admin-panel)
router.get("/admin", requireAdmin, AdminController.dashboard);
router.post("/admin/stations", requireAdmin, AdminController.createStation);
router.post(
  "/admin/stations/:id/update",
  requireAdmin,
  AdminController.updateStation,
);
router.post(
  "/admin/stations/:id/toggle",
  requireAdmin,
  AdminController.toggleStation,
);
console.log("Loaded routes/web.js with /delete route");

router.post(
  "/admin/stations/:id/delete",
  requireAdmin,
  AdminController.deleteStation,
);

module.exports = router;