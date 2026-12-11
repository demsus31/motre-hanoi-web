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

// Kiểm tra độ mạnh mật khẩu: >= 6 ký tự, có chữ hoa, số và ký tự đặc biệt
function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 6) {
    return { valid: false, message: 'Mật khẩu phải có ít nhất 6 ký tự!' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 chữ cái viết hoa (A-Z)!' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 chữ số (0-9)!' };
  }
  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return { valid: false, message: 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (ví dụ: @, #, $, !, %)!' };
  }
  return { valid: true, message: '' };
}

// Sinh mã OTP 6 chữ số ngẫu nhiên
function generateOtpCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

module.exports = {
  hashPassword,
  isHashed,
  verifyPassword,
  validatePasswordStrength,
  generateOtpCode
};