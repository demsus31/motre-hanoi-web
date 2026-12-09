/**
 * TV5 - Kiểm thử đơn vị cho middleware/authMiddleware.js
 * Dùng đối tượng giả (mock) cho req, res, next của Express để test độc lập, không cần chạy server.
 */
const { requireLogin, requireAdmin } = require('../middleware/authMiddleware');

function mockRes() {
  const res = {};
  res.redirect = jest.fn().mockReturnValue(res);
  res.status = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
}

describe('requireLogin - chặn người chưa đăng nhập', () => {
  test.each([
    ['không có session', {}],
    ['session rỗng', { session: {} }]
  ])('Chuyển hướng về /login khi %s', (_label, req) => {
    const res = mockRes();
    const next = jest.fn();
    requireLogin(req, res, next);
    expect(res.redirect).toHaveBeenCalledWith('/login');
    expect(next).not.toHaveBeenCalled();
  });

  test('Cho đi tiếp (gọi next) khi đã đăng nhập', () => {
    const res = mockRes();
    const next = jest.fn();
    requireLogin({ session: { user: { id: 2, role: 'customer' } } }, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.redirect).not.toHaveBeenCalled();
  });
});

describe('requireAdmin - chỉ admin mới vào trang quản trị', () => {
  test.each([
    ['chưa đăng nhập', { session: {} }],
    ['khách hàng thường', { session: { user: { id: 2, role: 'customer' } } }],
    ['role viết hoa "ADMIN"', { session: { user: { id: 3, role: 'ADMIN' } } }]
  ])('Trả về 403 khi %s', (_label, req) => {
    const res = mockRes();
    const next = jest.fn();
    requireAdmin(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test('Cho đi tiếp khi role là admin', () => {
    const res = mockRes();
    const next = jest.fn();
    requireAdmin({ session: { user: { id: 1, role: 'admin' } } }, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });
});
