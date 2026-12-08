const TicketService = require('../services/TicketService');

describe('Unit Test - TicketService (Hanoi Motre)', () => {
  test('Tính giá vé lượt chặng ngắn (<= 3 trạm): 8.000đ/vé', () => {
    expect(TicketService.calculateTicketPrice(1, 3, 'SINGLE', 2)).toBe(16000);
  });

  test('Tính giá vé lượt chặng trung bình (4 - 7 trạm): 10.000đ/vé', () => {
    expect(TicketService.calculateTicketPrice(2, 7, 'SINGLE', 1)).toBe(10000);
  });

  test('Tính giá vé lượt chặng dài (>= 8 trạm): 15.000đ/vé', () => {
    expect(TicketService.calculateTicketPrice(1, 12, 'SINGLE', 3)).toBe(45000);
  });

  test('Tính giá vé ngày cố định 30.000đ/vé không phụ thuộc số trạm', () => {
    expect(TicketService.calculateTicketPrice(1, 2, 'DAY', 2)).toBe(60000);
  });

  test('Báo lỗi khi chọn ga đi trùng ga đến cho vé lượt', () => {
    expect(() => {
      TicketService.calculateTicketPrice(5, 5, 'SINGLE', 1);
    }).toThrow('Ga đi và ga đến không được trùng nhau');
  });

  test('Chỉ cho phép hủy vé có trạng thái ACTIVE', () => {
    expect(TicketService.canCancelTicket({ status: 'ACTIVE' })).toBe(true);
    expect(TicketService.canCancelTicket({ status: 'CANCELLED' })).toBe(false);
    expect(TicketService.canCancelTicket({ status: 'USED' })).toBe(false);
  });

  // TODO (TV5 - feature/unit-tests): Bổ sung thêm các ca kiểm thử biên (số lượng <= 0, loại vé sai, vé null...)
});
