/**
 * TV5 - Nhánh feature/unit-tests
 * Kiểm thử biên (Boundary) và kiểm thử âm (Negative) cho services/TicketService.js
 *
 * Kỹ thuật áp dụng:
 *  - Phân vùng tương đương (Equivalence Partitioning): chia đầu vào thành các nhóm
 *    hợp lệ / không hợp lệ, mỗi nhóm lấy 1 giá trị đại diện.
 *  - Phân tích giá trị biên (Boundary Value Analysis): kiểm tra ngay tại ranh giới
 *    giữa hai mức giá (3|4 trạm, 7|8 trạm) và ranh giới số lượng (0|1).
 *  - Mỗi test viết theo mẫu AAA: Arrange (chuẩn bị) - Act (gọi hàm) - Assert (kiểm tra).
 */
const TicketService = require('../services/TicketService');

describe('TicketService.calculateTicketPrice() - Kiểm thử biên khoảng cách (vé lượt)', () => {
  // [ga đi, ga đến, số trạm di chuyển, đơn giá mong đợi]
  test.each([
    [1, 2, 1, 8000],    // biên dưới: đi 1 trạm
    [1, 4, 3, 8000],    // biên trên của mức 8.000đ
    [1, 5, 4, 10000],   // biên dưới của mức 10.000đ
    [1, 8, 7, 10000],   // biên trên của mức 10.000đ
    [1, 9, 8, 15000],   // biên dưới của mức 15.000đ
    [1, 20, 19, 15000]  // khoảng cách lớn nhất (20 ga mẫu)
  ])('Ga %i → ga %i (%i trạm) có đơn giá %i đ', (from, to, _distance, expected) => {
    expect(TicketService.calculateTicketPrice(from, to, 'SINGLE', 1)).toBe(expected);
  });

  test('Đi ngược chiều (ga đến có thứ tự nhỏ hơn ga đi) tính giá giống đi xuôi', () => {
    expect(TicketService.calculateTicketPrice(9, 1, 'SINGLE', 1))
      .toBe(TicketService.calculateTicketPrice(1, 9, 'SINGLE', 1));
    expect(TicketService.calculateTicketPrice(5, 2, 'SINGLE', 1)).toBe(8000);
  });

  test('Mặc định là vé lượt, số lượng 1 khi không truyền tham số', () => {
    expect(TicketService.calculateTicketPrice(1, 5)).toBe(10000);
  });
});

describe('TicketService.calculateTicketPrice() - Kiểm thử biên & âm cho số lượng vé', () => {
  test.each([
    [0, 'số lượng = 0 (ngay dưới biên hợp lệ)'],
    [-1, 'số lượng âm'],
    [1.5, 'số lượng là số thập phân'],
    [NaN, 'số lượng là NaN'],
    ['2', 'số lượng là chuỗi thay vì số'],
    [null, 'số lượng là null']
  ])('Báo lỗi khi %p (%s)', (qty) => {
    expect(() => TicketService.calculateTicketPrice(1, 5, 'SINGLE', qty))
      .toThrow('Số lượng vé phải lớn hơn 0');
  });

  test('Số lượng không hợp lệ cũng bị chặn với vé ngày', () => {
    expect(() => TicketService.calculateTicketPrice(1, 5, 'DAY', 0))
      .toThrow('Số lượng vé phải lớn hơn 0');
  });

  test('Số lượng = 1 là biên dưới hợp lệ', () => {
    expect(TicketService.calculateTicketPrice(1, 2, 'SINGLE', 1)).toBe(8000);
  });

  test('Tổng tiền = đơn giá × số lượng (vé lượt 15.000đ × 10 vé)', () => {
    expect(TicketService.calculateTicketPrice(1, 12, 'SINGLE', 10)).toBe(150000);
  });
});

describe('TicketService.calculateTicketPrice() - Loại vé', () => {
  test.each(['VIP', 'single', '', 'MONTH', null])(
    'Báo lỗi khi loại vé không hợp lệ: %p',
    (type) => {
      expect(() => TicketService.calculateTicketPrice(1, 5, type, 1))
        .toThrow('Loại vé không hợp lệ');
    }
  );

  test('Vé ngày (DAY) luôn 30.000đ/vé, không phụ thuộc số trạm', () => {
    expect(TicketService.calculateTicketPrice(1, 2, 'DAY', 1)).toBe(30000);
    expect(TicketService.calculateTicketPrice(1, 20, 'DAY', 1)).toBe(30000);
    expect(TicketService.calculateTicketPrice(1, 20, 'DAY', 3)).toBe(90000);
  });

  test('Ga đi trùng ga đến bị chặn với vé lượt, kể cả khi đi ở ga cuối', () => {
    expect(() => TicketService.calculateTicketPrice(20, 20, 'SINGLE', 1))
      .toThrow('Ga đi và ga đến không được trùng nhau');
  });
});

describe('TicketService.canCancelTicket() - Điều kiện hủy vé', () => {
  test.each([
    [null, false],
    [undefined, false],
    [{}, false],
    [{ status: 'USED' }, false],
    [{ status: 'CANCELLED' }, false],
    [{ status: 'active' }, false], // phân biệt hoa/thường
    [{ status: 'ACTIVE' }, true]
  ])('canCancelTicket(%p) trả về %p', (ticket, expected) => {
    expect(TicketService.canCancelTicket(ticket)).toBe(expected);
  });
});

describe('TicketService.generateTicketCode() - Sinh mã vé', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Mã vé đúng định dạng HNM-XXXXXX (6 chữ số)', () => {
    const code = TicketService.generateTicketCode();
    expect(typeof code).toBe('string');
    expect(code).toMatch(/^HNM-\d{6}$/);
  });

  test('Chạy 1.000 lần, mọi mã đều đúng định dạng và phần số nằm trong [100000, 999999]', () => {
    for (let i = 0; i < 1000; i++) {
      const code = TicketService.generateTicketCode();
      expect(code).toMatch(/^HNM-\d{6}$/);
      const num = Number(code.slice(4));
      expect(num).toBeGreaterThanOrEqual(100000);
      expect(num).toBeLessThanOrEqual(999999);
    }
  });

  test('Biên dưới: Math.random() = 0 cho mã HNM-100000', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    expect(TicketService.generateTicketCode()).toBe('HNM-100000');
  });

  test('Biên trên: Math.random() ≈ 1 cho mã HNM-999999 (không vượt 6 chữ số)', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.9999999);
    expect(TicketService.generateTicketCode()).toBe('HNM-999999');
  });
});
