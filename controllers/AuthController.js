const UserModel = require('../models/UserModel');
const { verifyPassword } = require('../utils/password');

// Phụ trách chính: TV1 (Nhánh feature/auth-deploy)
class AuthController {
  static showLogin(req, res) {
    res.render('auth/login', { title: 'Đăng nhập - Hanoi Motre', error: null });
  }

  static async login(req, res) {
    try {
      const username = (req.body.username || '').trim();
      const password = req.body.password || '';

      if (!username || !password) {
        return res.render('auth/login', {
          title: 'Đăng nhập - Hanoi Motre',
          error: 'Vui lòng nhập tên đăng nhập và mật khẩu!'
        });
      }

      const user = await UserModel.findByUsername(username);
      if (!user || !verifyPassword(password, user.password)) {
        return res.render('auth/login', {
          title: 'Đăng nhập - Hanoi Motre',
          error: 'Sai tên đăng nhập hoặc mật khẩu!'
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
            error: 'Lỗi lưu phiên đăng nhập: ' + err.message
          });
        }
        return res.redirect('/');
      });
    } catch (err) {
      res.render('auth/login', { title: 'Đăng nhập - Hanoi Motre', error: 'Lỗi hệ thống: ' + err.message });
    }
  }

  static showRegister(req, res) {
    res.render('auth/register', { title: 'Đăng ký tài khoản - Hanoi Motre', error: null });
  }

  static async register(req, res) {
    const renderError = (error) =>
      res.render('auth/register', { title: 'Đăng ký tài khoản - Hanoi Motre', error });

    try {
      const username = (req.body.username || '').trim();
      const password = req.body.password || '';
      const full_name = (req.body.full_name || '').trim();

      if (!username || !password || !full_name) {
        return renderError('Vui lòng nhập đầy đủ thông tin!');
      }
      if (/\s/.test(username)) {
        return renderError('Tên đăng nhập không được chứa khoảng trắng!');
      }
      if (password.length < 6) {
        return renderError('Mật khẩu phải có ít nhất 6 ký tự!');
      }

      const existing = await UserModel.findByUsername(username);
      if (existing) {
        return renderError('Tên đăng nhập đã tồn tại!');
      }

      await UserModel.createUser({ username, password, full_name });
      res.redirect('/login');
    } catch (err) {
      renderError('Lỗi đăng ký: ' + err.message);
    }
  }

  // ===== Trang hồ sơ cá nhân =====
  static async renderProfile(req, res, message = null, error = null) {
    const sessionUser = req.session.user;
    const totalTickets = await UserModel.countTickets(sessionUser.id);
    const roleLabel = sessionUser.role === 'admin' ? 'Quản trị viên' : 'Hành khách';
    res.render('auth/profile', {
      title: 'Hồ sơ cá nhân - Hanoi Motre',
      profile: {
        full_name: sessionUser.full_name,
        username: sessionUser.username,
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
      if (newPassword.length < 6) {
        return AuthController.renderProfile(req, res, null, 'Mật khẩu mới phải có ít nhất 6 ký tự!');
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