const crypto = require('crypto');

// Mã hóa mật khẩu bằng SHA-256 (ra chuỗi 64 ký tự hex)
function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

// Kiểm tra một chuỗi đã là dạng hash SHA-256 chưa
function isHashed(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

// So sánh mật khẩu người dùng nhập với mật khẩu đã lưu
function verifyPassword(plain, stored) {
  return hashPassword(plain) === stored;
}

module.exports = { hashPassword, isHashed, verifyPassword };