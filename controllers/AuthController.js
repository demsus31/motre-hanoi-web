const UserModel = require('../models/UserModel');

// Phụ trách chính: TV1 (Nhánh feature/auth-deploy)
class AuthController {
  static showLogin(req, res) {
    res.render('auth/login', { title: 'Đăng nhập - Hanoi Motre', error: null });
  }

  static async login(req, res) {
    try {
      const { username, password } = req.body;
      const user = await UserModel.findByUsername(username);
      if (!user || user.password !== password) {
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
      res.redirect('/');
    } catch (err) {
      res.render('auth/login', { title: 'Đăng nhập - Hanoi Motre', error: 'Lỗi hệ thống: ' + err.message });
    }
  }

  static showRegister(req, res) {
    res.render('auth/register', { title: 'Đăng ký tài khoản - Hanoi Motre', error: null });
  }

  static async register(req, res) {
    try {
      const { username, password, full_name } = req.body;
      if (!username || !password || !full_name) {
        return res.render('auth/register', {
          title: 'Đăng ký tài khoản - Hanoi Motre',
          error: 'Vui lòng nhập đầy đủ thông tin!'
        });
      }

      const existing = await UserModel.findByUsername(username);
      if (existing) {
        return res.render('auth/register', {
          title: 'Đăng ký tài khoản - Hanoi Motre',
          error: 'Tên đăng nhập đã tồn tại!'
        });
      }

      await UserModel.createUser({ username, password, full_name });
      res.redirect('/login');
    } catch (err) {
      res.render('auth/register', { title: 'Đăng ký tài khoản - Hanoi Motre', error: 'Lỗi đăng ký: ' + err.message });
    }
  }

  static logout(req, res) {
    req.session.destroy(() => {
      res.redirect('/');
    });
  }
}

module.exports = AuthController;
