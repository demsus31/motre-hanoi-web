const UserModel = require('../models/UserModel');
const {
  verifyPassword,
  validatePasswordStrength,
  generateOtpCode
} = require('../utils/password');

function getChannelLabel(identifier) {
  return String(identifier || '').includes('@') ? 'Gmail' : 'Số điện thoại';
}

function getUserVerifyIdentifier(user) {
  if (!user) return '';
  if (user.verify_method === 'phone' && user.phone) return user.phone;
  if (user.email) return user.email;
  if (user.phone) return user.phone;
  return user.username || '';
}

class AuthController {
  // ===== 1. ĐĂNG NHẬP =====
  static showLogin(req, res) {
    res.render('auth/login', {
      title: 'Đăng nhập - Hanoi Motre',
      message: req.query.msg || null,
      error: req.query.err || null
    });
  }

  static async login(req, res) {
    try {
      const identifier = (req.body.username || '').trim();
      const password = req.body.password || '';

      if (!identifier || !password) {
        return res.render('auth/login', {
          title: 'Đăng nhập - Hanoi Motre',
          message: null,
          error: 'Vui lòng nhập tên đăng nhập (hoặc Gmail/SĐT) và mật khẩu!'
        });
      }

      const user = await UserModel.findByIdentifier(identifier);
      if (!user || !verifyPassword(password, user.password)) {
        return res.render('auth/login', {
          title: 'Đăng nhập - Hanoi Motre',
          message: null,
          error: 'Sai thông tin đăng nhập hoặc mật khẩu!'
        });
      }

      // Nếu tài khoản chưa kích hoạt OTP -> tạo mã OTP mới và chuyển sang /verify-account
      if (Number(user.is_verified) === 0) {
        const targetIdentifier = getUserVerifyIdentifier(user);
        const otpRecord = await UserModel.saveOtp(targetIdentifier, 'REGISTER_VERIFY', generateOtpCode());
        req.session.pendingVerification = {
          userId: user.id,
          username: user.username,
          identifier: targetIdentifier,
          otp: otpRecord.code
        };
        return req.session.save(() => {
          res.redirect('/verify-account?identifier=' + encodeURIComponent(targetIdentifier));
        });
      }

      req.session.user = {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role
      };

      req.session.save((err) => {
        if (err) {
          return res.render('auth/login', {
            title: 'Đăng nhập - Hanoi Motre',
            message: null,
            error: 'Lỗi lưu phiên đăng nhập: ' + err.message
          });
        }
        return res.redirect('/');
      });
    } catch (err) {
      res.render('auth/login', {
        title: 'Đăng nhập - Hanoi Motre',
        message: null,
        error: 'Lỗi hệ thống: ' + err.message
      });
    }
  }

  // ===== 2. ĐĂNG KÝ TÀI KHOẢN =====
  static showRegister(req, res) {
    res.render('auth/register', {
      title: 'Đăng ký tài khoản - Hanoi Motre',
      error: null,
      formData: {
        full_name: '',
        username: '',
        verify_method: 'gmail',
        email: '',
        phone: ''
      }
    });
  }

  static async register(req, res) {
    const full_name = (req.body.full_name || '').trim();
    const username = (req.body.username || '').trim();
    const verify_method = req.body.verify_method === 'phone' ? 'phone' : 'gmail';
    const emailInput = (req.body.email || '').trim().toLowerCase();
    const phoneInput = (req.body.phone || '').trim();
    const password = req.body.password || '';
    const confirm_password = req.body.confirm_password || '';

    const formData = {
      full_name,
      username,
      verify_method,
      email: emailInput,
      phone: phoneInput
    };

    const renderError = (error) =>
      res.render('auth/register', {
        title: 'Đăng ký tài khoản - Hanoi Motre',
        error,
        formData
      });

    try {
      if (!full_name || !username || !password || !confirm_password) {
        return renderError('Vui lòng nhập đầy đủ các trường thông tin bắt buộc!');
      }
      if (/\s/.test(username)) {
        return renderError('Tên đăng nhập không được chứa khoảng trắng!');
      }
      if (username.length < 3) {
        return renderError('Tên đăng nhập phải có ít nhất 3 ký tự!');
      }

      let email = null;
      let phone = null;
      let identifier = '';

      if (verify_method === 'phone') {
        if (!/^0\d{9,10}$/.test(phoneInput)) {
          return renderError('Số điện thoại không hợp lệ (cần 10–11 chữ số bắt đầu bằng số 0)!');
        }
        const existingPhone = await UserModel.findByPhone(phoneInput);
        if (existingPhone) {
          return renderError('Số điện thoại này đã được đăng ký cho tài khoản khác!');
        }
        phone = phoneInput;
        identifier = phoneInput;
      } else {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
          return renderError('Địa chỉ Gmail/Email không hợp lệ!');
        }
        const existingEmail = await UserModel.findByEmail(emailInput);
        if (existingEmail) {
          return renderError('Địa chỉ Gmail này đã được đăng ký cho tài khoản khác!');
        }
        email = emailInput;
        identifier = emailInput;
      }

      const existingUser = await UserModel.findByUsername(username);
      if (existingUser) {
        return renderError('Tên đăng nhập đã tồn tại!');
      }

      const strength = validatePasswordStrength(password);
      if (!strength.valid) {
        return renderError(strength.message);
      }

      if (password !== confirm_password) {
        return renderError('Mật khẩu nhập lại không khớp!');
      }

      const newUserId = await UserModel.createUser({
        username,
        password,
        full_name,
        email,
        phone,
        verify_method,
        is_verified: 0
      });

      const otpRecord = await UserModel.saveOtp(identifier, 'REGISTER_VERIFY', generateOtpCode());

      req.session.pendingVerification = {
        userId: newUserId,
        username,
        identifier,
        otp: otpRecord.code
      };

      req.session.save((err) => {
        if (err) {
          return renderError('Lỗi khởi tạo phiên xác thực: ' + err.message);
        }
        return res.redirect('/verify-account?identifier=' + encodeURIComponent(identifier));
      });
    } catch (err) {
      renderError('Lỗi đăng ký: ' + err.message);
    }
  }

  // ===== 3. XÁC MINH TÀI KHOẢN QUA OTP (/verify-account) =====
  static async showVerifyAccount(req, res) {
    try {
      let identifier = (req.query.identifier || '').trim();
      if (!identifier && req.session.pendingVerification) {
        identifier = req.session.pendingVerification.identifier || '';
      }
      if (!identifier && req.query.username) {
        const uByName = await UserModel.findByUsername(String(req.query.username).trim());
        if (uByName) identifier = getUserVerifyIdentifier(uByName);
      }

      if (!identifier) {
        return res.redirect('/register');
      }

      const user = await UserModel.findByIdentifier(identifier);
      if (!user) {
        return res.redirect('/register');
      }
      if (Number(user.is_verified) === 1) {
        return res.redirect('/login?msg=' + encodeURIComponent('Tài khoản đã được xác minh. Vui lòng đăng nhập!'));
      }

      let otpRow = await UserModel.getLatestOtp(identifier, 'REGISTER_VERIFY');
      if (!otpRow || Date.now() > Number(otpRow.expires_at)) {
        const fresh = await UserModel.saveOtp(identifier, 'REGISTER_VERIFY', generateOtpCode());
        otpRow = { code: fresh.code, expires_at: fresh.expiresAt };
      }

      res.render('auth/verify', {
        title: 'Xác minh tài khoản - Hanoi Motre',
        channelLabel: getChannelLabel(identifier),
        identifier,
        demoOtp: otpRow.code,
        message: req.query.msg || null,
        error: null
      });
    } catch (err) {
      res.redirect('/register');
    }
  }

  static async verifyAccount(req, res) {
    const identifier = (
      req.body.identifier ||
      (req.session.pendingVerification && req.session.pendingVerification.identifier) ||
      ''
    ).trim();
    const inputOtp = String(req.body.otp_code || req.body.otp || req.body.code || '').trim();

    if (!identifier) {
      return res.redirect('/register');
    }

    const renderVerifyError = async (error) => {
      const latestOtp = await UserModel.getLatestOtp(identifier, 'REGISTER_VERIFY');
      return res.render('auth/verify', {
        title: 'Xác minh tài khoản - Hanoi Motre',
        channelLabel: getChannelLabel(identifier),
        identifier,
        demoOtp: latestOtp ? latestOtp.code : null,
        message: null,
        error
      });
    };

    try {
      if (!inputOtp) {
        return renderVerifyError('Vui lòng nhập mã OTP gồm 6 chữ số!');
      }

      const otpRow = await UserModel.getLatestOtp(identifier, 'REGISTER_VERIFY');
      if (!otpRow) {
        return renderVerifyError('Không tìm thấy mã OTP. Vui lòng bấm "Gửi lại mã OTP"!');
      }
      if (Date.now() > Number(otpRow.expires_at)) {
        return renderVerifyError('Mã OTP đã hết hạn. Vui lòng bấm "Gửi lại mã OTP"!');
      }
      if (inputOtp !== String(otpRow.code)) {
        return renderVerifyError('Mã OTP không chính xác. Vui lòng kiểm tra lại!');
      }

      const user = await UserModel.findByIdentifier(identifier);
      if (!user) {
        return res.redirect('/register');
      }

      await UserModel.markVerified(user.id);
      await UserModel.clearOtp(identifier, 'REGISTER_VERIFY');
      delete req.session.pendingVerification;

      req.session.user = {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role || 'customer'
      };

      req.session.save(() => res.redirect('/'));
    } catch (err) {
      return renderVerifyError('Lỗi xác minh tài khoản: ' + err.message);
    }
  }

  // ===== 4. GỬI LẠI MÃ OTP (/resend-otp) =====
  static async resendOtp(req, res) {
    const identifier = (
      req.body.identifier ||
      (req.session.pendingVerification && req.session.pendingVerification.identifier) ||
      ''
    ).trim();
    const purpose = req.body.purpose === 'RESET_PASSWORD' ? 'RESET_PASSWORD' : 'REGISTER_VERIFY';

    if (!identifier) {
      return res.redirect(purpose === 'RESET_PASSWORD' ? '/forgot-password' : '/register');
    }

    try {
      const fresh = await UserModel.saveOtp(identifier, purpose, generateOtpCode());
      if (purpose === 'REGISTER_VERIFY' && req.session.pendingVerification) {
        req.session.pendingVerification.otp = fresh.code;
      }

      const viewName = purpose === 'RESET_PASSWORD' ? 'auth/reset-password' : 'auth/verify';
      const pageTitle =
        purpose === 'RESET_PASSWORD'
          ? 'Đặt lại mật khẩu mới - Hanoi Motre'
          : 'Xác minh tài khoản - Hanoi Motre';

      return res.render(viewName, {
        title: pageTitle,
        channelLabel: getChannelLabel(identifier),
        identifier,
        demoOtp: fresh.code,
        message: 'Đã gửi lại mã OTP mới! Mã có hiệu lực trong 5 phút.',
        error: null
      });
    } catch (err) {
      return res.redirect(purpose === 'RESET_PASSWORD' ? '/forgot-password' : '/register');
    }
  }

  // ===== 5. QUÊN MẬT KHẨU & ĐẶT LẠI MẬT KHẨU =====
  static showForgotPassword(req, res) {
    res.render('auth/forget-password', {
      title: 'Quên mật khẩu - Hanoi Motre',
      identifier: '',
      error: null
    });
  }

  static async forgotPassword(req, res) {
    const identifier = (req.body.identifier || '').trim();
    if (!identifier) {
      return res.render('auth/forget-password', {
        title: 'Quên mật khẩu - Hanoi Motre',
        identifier: '',
        error: 'Vui lòng nhập Gmail hoặc Số điện thoại đã đăng ký!'
      });
    }

    try {
      const user = await UserModel.findByEmailOrPhone(identifier);
      if (!user) {
        return res.render('auth/forget-password', {
          title: 'Quên mật khẩu - Hanoi Motre',
          identifier,
          error: 'Không tìm thấy tài khoản nào liên kết với Gmail hoặc Số điện thoại này!'
        });
      }

      await UserModel.saveOtp(identifier, 'RESET_PASSWORD', generateOtpCode());
      return res.redirect('/reset-password?identifier=' + encodeURIComponent(identifier));
    } catch (err) {
      return res.render('auth/forget-password', {
        title: 'Quên mật khẩu - Hanoi Motre',
        identifier,
        error: 'Lỗi hệ thống: ' + err.message
      });
    }
  }

  static async showResetPassword(req, res) {
    const identifier = (req.query.identifier || '').trim();
    if (!identifier) {
      return res.redirect('/forgot-password');
    }

    try {
      const user = await UserModel.findByEmailOrPhone(identifier);
      if (!user) {
        return res.redirect('/forgot-password');
      }

      let otpRow = await UserModel.getLatestOtp(identifier, 'RESET_PASSWORD');
      if (!otpRow || Date.now() > Number(otpRow.expires_at)) {
        const fresh = await UserModel.saveOtp(identifier, 'RESET_PASSWORD', generateOtpCode());
        otpRow = { code: fresh.code, expires_at: fresh.expiresAt };
      }

      res.render('auth/reset-password', {
        title: 'Đặt lại mật khẩu mới - Hanoi Motre',
        channelLabel: getChannelLabel(identifier),
        identifier,
        demoOtp: otpRow.code,
        message: null,
        error: null
      });
    } catch (err) {
      res.redirect('/forgot-password');
    }
  }

  static async resetPassword(req, res) {
    const identifier = (req.body.identifier || '').trim();
    const otpCode = String(req.body.otp_code || '').trim();
    const newPassword = req.body.new_password || '';
    const confirmPassword = req.body.confirm_password || '';

    if (!identifier) {
      return res.redirect('/forgot-password');
    }

    const renderResetError = async (error) => {
      const latestOtp = await UserModel.getLatestOtp(identifier, 'RESET_PASSWORD');
      return res.render('auth/reset-password', {
        title: 'Đặt lại mật khẩu mới - Hanoi Motre',
        channelLabel: getChannelLabel(identifier),
        identifier,
        demoOtp: latestOtp ? latestOtp.code : null,
        message: null,
        error
      });
    };

    try {
      if (!otpCode || !newPassword || !confirmPassword) {
        return renderResetError('Vui lòng nhập đầy đủ mã OTP và mật khẩu mới!');
      }

      const otpRow = await UserModel.getLatestOtp(identifier, 'RESET_PASSWORD');
      if (!otpRow) {
        return renderResetError('Không tìm thấy mã OTP. Vui lòng bấm "Gửi lại mã OTP"!');
      }
      if (Date.now() > Number(otpRow.expires_at)) {
        return renderResetError('Mã OTP đã hết hạn. Vui lòng bấm "Gửi lại mã OTP"!');
      }
      if (otpCode !== String(otpRow.code)) {
        return renderResetError('Mã OTP không chính xác!');
      }

      const strength = validatePasswordStrength(newPassword);
      if (!strength.valid) {
        return renderResetError(strength.message);
      }

      if (newPassword !== confirmPassword) {
        return renderResetError('Mật khẩu nhập lại không khớp!');
      }

      const user = await UserModel.findByEmailOrPhone(identifier);
      if (!user) {
        return res.redirect('/forgot-password');
      }

      await UserModel.updatePassword(user.id, newPassword);
      if (Number(user.is_verified) === 0) {
        await UserModel.markVerified(user.id);
      }
      await UserModel.clearOtp(identifier, 'RESET_PASSWORD');

      return res.redirect(
        '/login?msg=' + encodeURIComponent('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.')
      );
    } catch (err) {
      return renderResetError('Lỗi đặt lại mật khẩu: ' + err.message);
    }
  }

  // ===== 6. TRANG HỒ SƠ CÁ NHÂN =====
  static async renderProfile(req, res, message = null, error = null) {
    const sessionUser = req.session.user;
    const dbUser = await UserModel.findById(sessionUser.id);
    const totalTickets = await UserModel.countTickets(sessionUser.id);
    const roleLabel = sessionUser.role === 'admin' ? 'Quản trị viên' : 'Hành khách';

    res.render('auth/profile', {
      title: 'Hồ sơ cá nhân - Hanoi Motre',
      profile: {
        full_name: dbUser ? dbUser.full_name : sessionUser.full_name,
        username: dbUser ? dbUser.username : sessionUser.username,
        email: dbUser && dbUser.email ? dbUser.email : 'Chưa cập nhật',
        phone: dbUser && dbUser.phone ? dbUser.phone : 'Chưa cập nhật',
        is_verified: dbUser ? Number(dbUser.is_verified) === 1 : true,
        roleLabel,
        totalTickets
      },
      message,
      error
    });
  }

  static async showProfile(req, res) {
    try {
      await AuthController.renderProfile(req, res);
    } catch (err) {
      res.status(500).send('Lỗi hệ thống: ' + err.message);
    }
  }

  static async changePassword(req, res) {
    try {
      const oldPassword = req.body.old_password || '';
      const newPassword = req.body.new_password || '';
      const confirmPassword = req.body.confirm_password || '';

      if (!oldPassword || !newPassword || !confirmPassword) {
        return AuthController.renderProfile(req, res, null, 'Vui lòng nhập đầy đủ các ô mật khẩu!');
      }

      const user = await UserModel.findByUsername(req.session.user.username);
      if (!user || !verifyPassword(oldPassword, user.password)) {
        return AuthController.renderProfile(req, res, null, 'Mật khẩu cũ không đúng!');
      }

      const strength = validatePasswordStrength(newPassword);
      if (!strength.valid) {
        return AuthController.renderProfile(req, res, null, strength.message);
      }

      if (newPassword !== confirmPassword) {
        return AuthController.renderProfile(req, res, null, 'Mật khẩu xác nhận không khớp!');
      }

      await UserModel.updatePassword(user.id, newPassword);
      return AuthController.renderProfile(req, res, 'Đổi mật khẩu thành công!', null);
    } catch (err) {
      return AuthController.renderProfile(req, res, null, 'Lỗi đổi mật khẩu: ' + err.message);
    }
  }

  static logout(req, res) {
    req.session.destroy(() => {
      res.redirect('/');
    });
  }
}

module.exports = AuthController;
