const { runAsync, getAsync } = require('../config/database');

class UserModel {
  static async findByUsername(username) {
    return await getAsync('SELECT * FROM users WHERE username = ?', [username]);
  }

  static async findById(id) {
    return await getAsync('SELECT id, username, full_name, role, created_at FROM users WHERE id = ?', [id]);
  }

  static async createUser({ username, password, full_name, role = 'customer' }) {
    const result = await runAsync(
      'INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)',
      [username, password, full_name, role]
    );
    return result.id;
  }
}

module.exports = UserModel;
