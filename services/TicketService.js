/**
 * TicketService - Lop xu ly nghiep vu tinh gia ve va kiem tra dieu kien huy ve cho Hanoi Motre.
 * TV3 (TDD) va TV5 (Unit Test) lam viec chinh tren lop nay.
 */
class TicketService {
  /**
   * Tinh tong tien ve Hanoi Motre
   * Quy tac gia ve chuan:
   * - Ve ngay (DAY): Co dinh 30.000 VND / ve
   * - Ve luot (SINGLE):
   *    + Di <= 3 tram: 8.000 VND / ve
   *    + Di 4 - 7 tram: 10.000 VND / ve
   *    + Di >= 8 tram: 15.000 VND / ve
   */
  static calculateTicketPrice(fromOrder, toOrder, ticketType = 'SINGLE', quantity = 1) {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error('Số lượng vé phải lớn hơn 0');
    }

    if (ticketType === 'DAY') {
      return 30000 * quantity;
    }

    if (ticketType !== 'SINGLE') {
      throw new Error('Loại vé không hợp lệ');
    }

    if (fromOrder === toOrder) {
      throw new Error('Ga đi và ga đến không được trùng nhau');
    }

    const distance = Math.abs(toOrder - fromOrder);
    let unitPrice = 8000;
    if (distance >= 8) {
      unitPrice = 15000;
    } else if (distance >= 4) {
      unitPrice = 10000;
    }

    return unitPrice * quantity;
  }

  /**
   * Chi cho phep huy ve khi trang thai la 'ACTIVE'
   */
  static canCancelTicket(ticket) {
    if (!ticket) return false;
    return ticket.status === 'ACTIVE';
  }

  /**
   * Sinh ma ve dien tu Hanoi Motre (VD: HNM-839201)
   */
  static generateTicketCode() {
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    return `HNM-${randomNum}`;
  }
}

module.exports = TicketService;
