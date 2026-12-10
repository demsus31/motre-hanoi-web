/**
 * TicketService - Lop xu ly nghiep vu tinh gia ve va kiem tra dieu kien huy ve cho Hanoi Motre.
 * TV3 (TDD) va TV5 (Unit Test) lam viec chinh tren lop nay.
 */
class TicketService {
  static MAX_TICKETS_PER_ORDER = 20;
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
    if (quantity > TicketService.MAX_TICKETS_PER_ORDER) {
      throw new Error('Số lượng vé tối đa là 20');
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
  static isValidTravelDate(dateStr) {
    if (typeof dateStr !== 'string') return false;
    const trimmed = dateStr.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;

    const [year, month, day] = trimmed.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return false;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return parsed >= todayStart;
  }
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
