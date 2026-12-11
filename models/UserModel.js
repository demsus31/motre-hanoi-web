const { runAsync, getAsync } = require('../config/database');
const { hashPassword } = require('../utils/password');

class UserModel {
  static async findByUsername(username) {
    return await getAsync('SELECT * FROM users WHERE LOWER(username) = LOWER(?)', [username]);
  }

  static async findByEmail(email) {
    if (!email) return null;
    return await getAsync('SELECT * FROM users WHERE LOWER(email) = LOWER(?)', [email]);
  }

  static async findByPhone(phone) {
    if (!phone) return null;
    return await getAsync('SELECT * FROM users WHERE phone = ?', [phone]);
  }

  // Tìm theo username, email hoặc số điện thoại (dùng khi đăng nhập)
  static async findByIdentifier(identifier) {
    if (!identifier) return null;
    return await getAsync(
      'SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) OR phone = ?',
      [identifier, identifier, identifier]
    );
  }

  // Tìm theo email hoặc số điện thoại (dùng cho OTP xác minh & quên mật khẩu)
  static async findByEmailOrPhone(identifier) {
    if (!identifier) return null;
    return await getAsync(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR phone = ?',
      [identifier, identifier]
    );
  }

  static async findById(id) {
    return await getAsync(
      'SELECT id, username, full_name, email, phone, verify_method, is_verified, role, created_at FROM users WHERE id = ?',
      [id]
    );
  }

  static async createUser({
    username,
    password,
    full_name,
    email = null,
    phone = null,
    verify_method = 'gmail',
    is_verified = 1,
    role = 'customer'
  }) {
    const result = await runAsync(
      'INSERT INTO users (username, password, full_name, email, phone, verify_method, is_verified, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [username, hashPassword(password), full_name, email, phone, verify_method, is_verified, role]
    );
    return result.id;
  }

  static async markVerified(userId) {
    await runAsync('UPDATE users SET is_verified = 1 WHERE id = ?', [userId]);
  }

  static async countTickets(userId) {
    const row = await getAsync('SELECT COUNT(*) AS total FROM tickets WHERE user_id = ?', [userId]);
    return row ? row.total : 0;
  }

  static async updatePassword(userId, newPassword) {
    await runAsync('UPDATE users SET password = ? WHERE id = ?', [hashPassword(newPassword), userId]);
  }

  // ===== Quản lý mã OTP trong bảng otp_codes =====
  static async saveOtp(identifier, purpose, code, ttlMs = 5 * 60 * 1000) {
    const expiresAt = Date.now() + ttlMs;
    await runAsync('DELETE FROM otp_codes WHERE LOWER(identifier) = LOWER(?) AND purpose = ?', [
      identifier,
      purpose
    ]);
    await runAsync(
      'INSERT INTO otp_codes (identifier, purpose, code, expires_at) VALUES (?, ?, ?, ?)',
      [identifier, purpose, code, expiresAt]
    );
    return { code, expiresAt };
  }

  static async getLatestOtp(identifier, purpose) {
    return await getAsync(
      'SELECT * FROM otp_codes WHERE LOWER(identifier) = LOWER(?) AND purpose = ? ORDER BY id DESC LIMIT 1',
      [identifier, purpose]
    );
  }

  static async clearOtp(identifier, purpose) {
    await runAsync('DELETE FROM otp_codes WHERE LOWER(identifier) = LOWER(?) AND purpose = ?', [
      identifier,
      purpose
    ]);
  }
}

module.exports = UserModel;
