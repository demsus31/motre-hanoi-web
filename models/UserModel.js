const { runAsync, getAsync } = require('../config/database');
const { hashPassword } = require('../utils/password');

class UserModel {
  static async findByUsername(username) {
    return await getAsync('SELECT * FROM users WHERE username = ?', [username]);
  }

  static async findById(id) {
    return await getAsync('SELECT id, username, full_name, role, created_at FROM users WHERE id = ?', [id]);
  }

  // Lưu mật khẩu đã băm, không lưu mật khẩu thô
  static async createUser({ username, password, full_name, role = 'customer' }) {
    const result = await runAsync(
      'INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)',
      [username, hashPassword(password), full_name, role]
    );
    return result.id;
  }

  // Dùng cho trang /profile (làm ở bước sau)
  static async countTickets(userId) {
    const row = await getAsync('SELECT COUNT(*) AS total FROM tickets WHERE user_id = ?', [userId]);
    return row ? row.total : 0;
  }

  static async updatePassword(userId, newPassword) {
    await runAsync('UPDATE users SET password = ? WHERE id = ?', [hashPassword(newPassword), userId]);
  }
}

module.exports = UserModel;