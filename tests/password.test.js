/**
 * TV5 - Kiểm thử đơn vị cho utils/password.js (hàm băm mật khẩu SHA-256 do TV1 viết)
 */
const { hashPassword, isHashed, verifyPassword } = require('../utils/password');

describe('utils/password - Băm và đối chiếu mật khẩu', () => {
  test('hashPassword trả về chuỗi hex 64 ký tự và khác mật khẩu gốc', () => {
    const hash = hashPassword('123456');
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe('123456');
  });

  test('Cùng một mật khẩu luôn cho cùng một hash (tính tất định)', () => {
    expect(hashPassword('motre@2026')).toBe(hashPassword('motre@2026'));
  });

  test('Hash của "123456" khớp giá trị SHA-256 chuẩn', () => {
    expect(hashPassword('123456'))
      .toBe('8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92');
  });

  test('Hai mật khẩu khác nhau cho hai hash khác nhau', () => {
    expect(hashPassword('123456')).not.toBe(hashPassword('123457'));
  });

  test('verifyPassword đúng mật khẩu → true, sai mật khẩu → false', () => {
    const stored = hashPassword('123456');
    expect(verifyPassword('123456', stored)).toBe(true);
    expect(verifyPassword('654321', stored)).toBe(false);
    expect(verifyPassword('', stored)).toBe(false);
  });

  test('verifyPassword trả về false khi mật khẩu lưu là văn bản thô', () => {
    expect(verifyPassword('123456', '123456')).toBe(false);
  });

  test.each([
    [hashPassword('abc'), true],
    ['123456', false],
    ['G'.repeat(64), false],        // đủ 64 ký tự nhưng không phải hex
    ['a'.repeat(63), false],        // thiếu 1 ký tự (biên)
    ['a'.repeat(65), false],        // thừa 1 ký tự (biên)
    [null, false],
    [undefined, false],
    [12345, false]
  ])('isHashed(%p) trả về %p', (value, expected) => {
    expect(isHashed(value)).toBe(expected);
  });
});
