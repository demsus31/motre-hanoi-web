/**
 * TV5 - Kiểm thử đơn vị cho chức năng OTP
 *  1. utils/password.generateOtpCode()          : sinh mã OTP 6 chữ số
 *  2. UserModel.saveOtp / getLatestOtp / clearOtp : lưu - đọc - xóa OTP (SQLite trong bộ nhớ)
 *  3. AuthController.verifyAccount                : luồng xác minh tài khoản bằng OTP (mock UserModel)
 *  4. AuthController.resendOtp                    : gửi lại mã OTP (mock UserModel)
 */
const crypto = require('crypto');

// Thay CSDL thật bằng SQLite :memory: để không ghi vào database/motre_hanoi.db
jest.mock('../config/database', () => {
  const { createMemoryDb } = require('./helpers/memoryDb');
  return createMemoryDb();
});

const database = require('../config/database');
const UserModel = require('../models/UserModel');
const AuthController = require('../controllers/AuthController');
const { generateOtpCode } = require('../utils/password');

const OTP_REGEX = /^\d{6}$/;
const FIVE_MINUTES = 5 * 60 * 1000;

afterEach(() => {
  jest.restoreAllMocks();
});

// ============================================================
// 1. generateOtpCode()
// ============================================================
describe('generateOtpCode() - Sinh mã OTP', () => {
  test('Trả về chuỗi (string), không phải số', () => {
    expect(typeof generateOtpCode()).toBe('string');
  });

  test('Mã OTP gồm đúng 6 chữ số', () => {
    expect(generateOtpCode()).toMatch(OTP_REGEX);
  });

  test('Chạy 1.000 lần: mọi mã đều 6 chữ số và nằm trong [100000, 999999]', () => {
    for (let i = 0; i < 1000; i++) {
      const code = generateOtpCode();
      expect(code).toMatch(OTP_REGEX);
      const n = Number(code);
      expect(n).toBeGreaterThanOrEqual(100000);
      expect(n).toBeLessThanOrEqual(999999);
    }
  });

  test('Mã sinh ra có tính ngẫu nhiên (1.000 lần cho nhiều hơn 900 mã khác nhau)', () => {
    const codes = new Set();
    for (let i = 0; i < 1000; i++) codes.add(generateOtpCode());
    expect(codes.size).toBeGreaterThan(900);
  });

  test('Dùng crypto.randomInt(100000, 1000000) - nguồn ngẫu nhiên an toàn', () => {
    const spy = jest.spyOn(crypto, 'randomInt');
    generateOtpCode();
    expect(spy).toHaveBeenCalledWith(100000, 1000000);
  });

  test('Biên dưới: randomInt trả 100000 → mã "100000" (không mất chữ số)', () => {
    jest.spyOn(crypto, 'randomInt').mockReturnValue(100000);
    expect(generateOtpCode()).toBe('100000');
  });

  test('Biên trên: randomInt trả 999999 → mã "999999" (không vượt 6 chữ số)', () => {
    jest.spyOn(crypto, 'randomInt').mockReturnValue(999999);
    expect(generateOtpCode()).toBe('999999');
  });
});

// ============================================================
// 2. UserModel - lưu / đọc / xóa OTP
// ============================================================
describe('UserModel - Quản lý mã OTP trong bảng otp_codes', () => {
  beforeAll(async () => {
    await database.runAsync(`
      CREATE TABLE otp_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        identifier TEXT NOT NULL,
        purpose TEXT NOT NULL,
        code TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      )
    `);
  });

  beforeEach(async () => {
    await database.runAsync('DELETE FROM otp_codes');
  });

  afterAll(async () => {
    await database.close();
  });

  test('saveOtp lưu mã và trả về { code, expiresAt }', async () => {
    const result = await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '123456');
    expect(result.code).toBe('123456');

    const row = await UserModel.getLatestOtp('a@gmail.com', 'REGISTER_VERIFY');
    expect(row.code).toBe('123456');
    expect(Number(row.expires_at)).toBe(result.expiresAt);
  });

  test('Thời hạn mặc định của OTP là 5 phút', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const result = await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '111111');
    expect(result.expiresAt).toBe(1_000_000 + FIVE_MINUTES);
  });

  test('Có thể truyền thời hạn tùy chỉnh (ttlMs)', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const result = await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '111111', 60 * 1000);
    expect(result.expiresAt).toBe(1_000_000 + 60 * 1000);
  });

  test('Lưu OTP mới sẽ xóa OTP cũ cùng identifier + purpose (chỉ còn 1 mã)', async () => {
    await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '111111');
    await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '222222');

    const rows = await database.allAsync('SELECT * FROM otp_codes');
    expect(rows).toHaveLength(1);
    expect(rows[0].code).toBe('222222');
  });

  test('Identifier không phân biệt hoa thường (A@Gmail.com = a@gmail.com)', async () => {
    await UserModel.saveOtp('A@Gmail.com', 'REGISTER_VERIFY', '111111');
    await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '222222');

    const rows = await database.allAsync('SELECT * FROM otp_codes');
    expect(rows).toHaveLength(1);
    const row = await UserModel.getLatestOtp('A@GMAIL.COM', 'REGISTER_VERIFY');
    expect(row.code).toBe('222222');
  });

  test('OTP xác minh tài khoản và OTP quên mật khẩu được lưu tách biệt', async () => {
    await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '111111');
    await UserModel.saveOtp('a@gmail.com', 'RESET_PASSWORD', '222222');

    expect((await UserModel.getLatestOtp('a@gmail.com', 'REGISTER_VERIFY')).code).toBe('111111');
    expect((await UserModel.getLatestOtp('a@gmail.com', 'RESET_PASSWORD')).code).toBe('222222');
  });

  test('OTP của người này không ảnh hưởng người khác', async () => {
    await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '111111');
    await UserModel.saveOtp('0912345678', 'REGISTER_VERIFY', '222222');

    expect((await UserModel.getLatestOtp('a@gmail.com', 'REGISTER_VERIFY')).code).toBe('111111');
    expect((await UserModel.getLatestOtp('0912345678', 'REGISTER_VERIFY')).code).toBe('222222');
  });

  test('getLatestOtp trả về undefined khi chưa có mã', async () => {
    expect(await UserModel.getLatestOtp('khongco@gmail.com', 'REGISTER_VERIFY')).toBeUndefined();
  });

  test('clearOtp chỉ xóa đúng mã theo identifier + purpose', async () => {
    await UserModel.saveOtp('a@gmail.com', 'REGISTER_VERIFY', '111111');
    await UserModel.saveOtp('a@gmail.com', 'RESET_PASSWORD', '222222');

    await UserModel.clearOtp('A@GMAIL.COM', 'REGISTER_VERIFY');

    expect(await UserModel.getLatestOtp('a@gmail.com', 'REGISTER_VERIFY')).toBeUndefined();
    expect((await UserModel.getLatestOtp('a@gmail.com', 'RESET_PASSWORD')).code).toBe('222222');
  });
});

// ============================================================
// 3 + 4. AuthController - luồng xác minh / gửi lại OTP
// ============================================================
function mockRes() {
  const res = {};
  res.render = jest.fn().mockReturnValue(res);
  res.redirect = jest.fn().mockReturnValue(res);
  return res;
}

function mockReq(body = {}, session = {}) {
  return {
    body,
    session: { ...session, save: jest.fn((cb) => cb && cb()) }
  };
}

const NOW = 1_700_000_000_000;
const validOtpRow = { code: '123456', expires_at: NOW + FIVE_MINUTES };
const user = { id: 7, username: 'tv5', full_name: 'Thành viên 5', role: 'customer' };

describe('AuthController.verifyAccount - Xác minh tài khoản bằng OTP', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
    jest.spyOn(UserModel, 'getLatestOtp').mockResolvedValue(validOtpRow);
    jest.spyOn(UserModel, 'findByIdentifier').mockResolvedValue(user);
    jest.spyOn(UserModel, 'markVerified').mockResolvedValue();
    jest.spyOn(UserModel, 'clearOtp').mockResolvedValue();
  });

  const lastRenderError = (res) => res.render.mock.calls[0][1].error;

  test('Không có identifier (body và session đều trống) → về /register', async () => {
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ otp_code: '123456' }), res);
    expect(res.redirect).toHaveBeenCalledWith('/register');
    expect(UserModel.markVerified).not.toHaveBeenCalled();
  });

  test('Bỏ trống mã OTP → báo "Vui lòng nhập mã OTP"', async () => {
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '   ' }), res);
    expect(res.render).toHaveBeenCalledWith('auth/verify', expect.any(Object));
    expect(lastRenderError(res)).toMatch('Vui lòng nhập mã OTP');
    expect(UserModel.markVerified).not.toHaveBeenCalled();
  });

  test('Chưa có OTP trong CSDL → báo không tìm thấy mã', async () => {
    UserModel.getLatestOtp.mockResolvedValue(undefined);
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '123456' }), res);
    expect(lastRenderError(res)).toMatch('Không tìm thấy mã OTP');
    expect(UserModel.markVerified).not.toHaveBeenCalled();
  });

  test('OTP đã hết hạn (quá 1ms so với expires_at) → báo hết hạn', async () => {
    UserModel.getLatestOtp.mockResolvedValue({ code: '123456', expires_at: NOW - 1 });
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '123456' }), res);
    expect(lastRenderError(res)).toMatch('hết hạn');
    expect(UserModel.markVerified).not.toHaveBeenCalled();
  });

  test('Biên: đúng thời điểm expires_at vẫn còn hiệu lực', async () => {
    UserModel.getLatestOtp.mockResolvedValue({ code: '123456', expires_at: NOW });
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '123456' }), res);
    expect(UserModel.markVerified).toHaveBeenCalledWith(7);
    expect(res.redirect).toHaveBeenCalledWith('/');
  });

  test('Nhập sai mã OTP → báo không chính xác, không kích hoạt tài khoản', async () => {
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '654321' }), res);
    expect(lastRenderError(res)).toMatch('không chính xác');
    expect(UserModel.markVerified).not.toHaveBeenCalled();
    expect(UserModel.clearOtp).not.toHaveBeenCalled();
  });

  test('Mã OTP có khoảng trắng hai đầu vẫn được chấp nhận (trim)', async () => {
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: ' 123456 ' }), res);
    expect(UserModel.markVerified).toHaveBeenCalledWith(7);
  });

  test('OTP lưu dạng số vẫn so khớp đúng với mã nhập dạng chuỗi', async () => {
    UserModel.getLatestOtp.mockResolvedValue({ code: 123456, expires_at: NOW + 1000 });
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '123456' }), res);
    expect(UserModel.markVerified).toHaveBeenCalledWith(7);
  });

  test('OTP đúng → kích hoạt tài khoản, xóa OTP, đăng nhập và về trang chủ', async () => {
    const req = mockReq(
      { otp_code: '123456' },
      { pendingVerification: { identifier: 'a@gmail.com', otp: '123456' } }
    );
    const res = mockRes();
    await AuthController.verifyAccount(req, res);

    expect(UserModel.getLatestOtp).toHaveBeenCalledWith('a@gmail.com', 'REGISTER_VERIFY');
    expect(UserModel.markVerified).toHaveBeenCalledWith(7);
    expect(UserModel.clearOtp).toHaveBeenCalledWith('a@gmail.com', 'REGISTER_VERIFY');
    expect(req.session.pendingVerification).toBeUndefined();
    expect(req.session.user).toEqual({ id: 7, username: 'tv5', full_name: 'Thành viên 5', role: 'customer' });
    expect(res.redirect).toHaveBeenCalledWith('/');
  });

  test('Chấp nhận tên trường "otp" thay cho "otp_code"', async () => {
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp: '123456' }), res);
    expect(UserModel.markVerified).toHaveBeenCalledWith(7);
  });

  test('OTP đúng nhưng không tìm thấy người dùng → về /register', async () => {
    UserModel.findByIdentifier.mockResolvedValue(undefined);
    const res = mockRes();
    await AuthController.verifyAccount(mockReq({ identifier: 'a@gmail.com', otp_code: '123456' }), res);
    expect(res.redirect).toHaveBeenCalledWith('/register');
    expect(UserModel.markVerified).not.toHaveBeenCalled();
  });

  test('Người dùng không có role → mặc định "customer"', async () => {
    UserModel.findByIdentifier.mockResolvedValue({ ...user, role: null });
    const req = mockReq({ identifier: 'a@gmail.com', otp_code: '123456' });
    await AuthController.verifyAccount(req, mockRes());
    expect(req.session.user.role).toBe('customer');
  });

  test('Lỗi CSDL khi kích hoạt → hiển thị lỗi, không đăng nhập', async () => {
    UserModel.markVerified.mockRejectedValue(new Error('database is locked'));
    const req = mockReq({ identifier: 'a@gmail.com', otp_code: '123456' });
    const res = mockRes();
    await AuthController.verifyAccount(req, res);
    expect(lastRenderError(res)).toBe('Lỗi xác minh tài khoản: database is locked');
    expect(req.session.user).toBeUndefined();
  });
});

describe('AuthController.resendOtp - Gửi lại mã OTP', () => {
  beforeEach(() => {
    jest.spyOn(UserModel, 'saveOtp').mockImplementation(async (identifier, purpose, code) => ({
      code,
      expiresAt: NOW + FIVE_MINUTES
    }));
  });

  test('Không có identifier (xác minh) → về /register', async () => {
    const res = mockRes();
    await AuthController.resendOtp(mockReq({}), res);
    expect(res.redirect).toHaveBeenCalledWith('/register');
    expect(UserModel.saveOtp).not.toHaveBeenCalled();
  });

  test('Không có identifier (quên mật khẩu) → về /forgot-password', async () => {
    const res = mockRes();
    await AuthController.resendOtp(mockReq({ purpose: 'RESET_PASSWORD' }), res);
    expect(res.redirect).toHaveBeenCalledWith('/forgot-password');
  });

  test('Gửi lại OTP xác minh: sinh mã 6 số mới, cập nhật session, render trang verify', async () => {
    const req = mockReq({}, { pendingVerification: { identifier: 'a@gmail.com', otp: '000000' } });
    const res = mockRes();
    await AuthController.resendOtp(req, res);

    const [identifier, purpose, code] = UserModel.saveOtp.mock.calls[0];
    expect(identifier).toBe('a@gmail.com');
    expect(purpose).toBe('REGISTER_VERIFY');
    expect(code).toMatch(OTP_REGEX);
    expect(req.session.pendingVerification.otp).toBe(code);

    const [view, data] = res.render.mock.calls[0];
    expect(view).toBe('auth/verify');
    expect(data.demoOtp).toBe(code);
    expect(data.channelLabel).toBe('Gmail');
    expect(data.error).toBeNull();
  });

  test('Gửi lại OTP quên mật khẩu qua số điện thoại → render trang reset-password', async () => {
    const res = mockRes();
    await AuthController.resendOtp(mockReq({ identifier: '0912345678', purpose: 'RESET_PASSWORD' }), res);
    expect(UserModel.saveOtp.mock.calls[0][1]).toBe('RESET_PASSWORD');
    const [view, data] = res.render.mock.calls[0];
    expect(view).toBe('auth/reset-password');
    expect(data.channelLabel).toBe('Số điện thoại');
  });

  test('purpose lạ (không phải RESET_PASSWORD) được coi là REGISTER_VERIFY', async () => {
    await AuthController.resendOtp(mockReq({ identifier: 'a@gmail.com', purpose: 'HACK' }), mockRes());
    expect(UserModel.saveOtp.mock.calls[0][1]).toBe('REGISTER_VERIFY');
  });

  test('Lỗi khi lưu OTP → quay về trang /register', async () => {
    UserModel.saveOtp.mockRejectedValue(new Error('disk full'));
    const res = mockRes();
    await AuthController.resendOtp(mockReq({ identifier: 'a@gmail.com' }), res);
    expect(res.redirect).toHaveBeenCalledWith('/register');
  });
});
