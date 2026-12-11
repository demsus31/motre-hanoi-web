const express = require("express");
const router = express.Router();

const HomeController = require("../controllers/HomeController");
const AuthController = require("../controllers/AuthController");
const BookingController = require("../controllers/BookingController");
const TicketController = require("../controllers/TicketController");
const AdminController = require("../controllers/AdminController");
const { requireLogin, requireAdmin } = require("../middleware/authMiddleware");

// 1. Trang chủ & Tuyến/Bảng giá
router.get("/", HomeController.index);
router.get("/lines", HomeController.linesAndPrices);

// 2. Đăng nhập / Đăng ký / Xác thực OTP / Quên mật khẩu / Hồ sơ
router.get("/login", AuthController.showLogin);
router.post("/login", AuthController.login);
router.get("/register", AuthController.showRegister);
router.post("/register", AuthController.register);
router.get("/verify-account", AuthController.showVerifyAccount);
router.post("/verify-account", AuthController.verifyAccount);
router.post("/resend-otp", AuthController.resendOtp);
router.post("/resend-verification", AuthController.resendOtp);
router.get("/forgot-password", AuthController.showForgotPassword);
router.post("/forgot-password", AuthController.forgotPassword);
router.get("/reset-password", AuthController.showResetPassword);
router.post("/reset-password", AuthController.resetPassword);
router.get("/logout", AuthController.logout);
router.get("/profile", requireLogin, AuthController.showProfile);
router.post("/profile/password", requireLogin, AuthController.changePassword);

// 3. Đặt vé trực tuyến & Thanh toán QR
router.get("/booking", requireLogin, BookingController.showBookingForm);
router.post("/booking", requireLogin, BookingController.bookTicket);
router.get("/booking/success/:id", requireLogin, BookingController.showBookingSuccess);
router.get("/payment/:id", requireLogin, BookingController.showPaymentPage);
router.post("/payment/:id/confirm", requireLogin, BookingController.confirmPayment);

// 4. Lịch sử đặt vé & Hủy vé
router.get("/my-tickets", requireLogin, TicketController.myTickets);
router.get("/my-tickets/:id", requireLogin, TicketController.ticketDetail);
router.post("/my-tickets/:id/cancel", requireLogin, TicketController.cancelTicket);

// 5. Quản trị Admin
router.get("/admin", requireAdmin, AdminController.dashboard);
router.post("/admin/stations", requireAdmin, AdminController.createStation);
router.post("/admin/stations/:id/update", requireAdmin, AdminController.updateStation);
router.post("/admin/stations/:id/toggle", requireAdmin, AdminController.toggleStation);
router.post("/admin/stations/:id/delete", requireAdmin, AdminController.deleteStation);

module.exports = router;
