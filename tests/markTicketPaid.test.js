/**
 * TV5 - Kiểm thử đơn vị cho chức năng thanh toán vé
 *  1. TicketModel.markTicketPaid(id, userId)  : chạy câu SQL thật trên SQLite :memory:
 *  2. BookingController.confirmPayment         : luồng xác nhận thanh toán (mock TicketModel)
 */

// Thay CSDL thật bằng SQLite :memory: để không ghi vào database/motre_hanoi.db
jest.mock('../config/database', () => {
  const { createMemoryDb } = require('./helpers/memoryDb');
  return createMemoryDb();
});

const database = require('../config/database');
const TicketModel = require('../models/TicketModel');
const BookingController = require('../controllers/BookingController');

const OWNER_ID = 1;
const OTHER_USER_ID = 2;

async function insertTicket({ code, userId = OWNER_ID, status = 'ACTIVE', paymentStatus = 'UNPAID' }) {
  const result = await database.runAsync(
    `INSERT INTO tickets (ticket_code, user_id, line_id, from_station_id, to_station_id,
                          ticket_type, quantity, total_price, travel_date, payment_method,
                          payment_status, status)
     VALUES (?, ?, 1, 1, 5, 'SINGLE', 2, 20000, '2026-12-20', 'Ví MoMo', ?, ?)`,
    [code, userId, paymentStatus, status]
  );
  return result.id;
}

const getRow = (id) => database.getAsync('SELECT * FROM tickets WHERE id = ?', [id]);

// ============================================================
// 1. TicketModel.markTicketPaid
// ============================================================
describe('TicketModel.markTicketPaid() - Cập nhật trạng thái đã thanh toán', () => {
  beforeAll(async () => {
    await database.runAsync(`
      CREATE TABLE tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_code TEXT UNIQUE NOT NULL,
        user_id INTEGER NOT NULL,
        line_id INTEGER NOT NULL,
        from_station_id INTEGER NOT NULL,
        to_station_id INTEGER NOT NULL,
        ticket_type TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        total_price INTEGER NOT NULL,
        travel_date TEXT,
        payment_method TEXT DEFAULT 'Tiền mặt',
        payment_status TEXT DEFAULT 'UNPAID',
        paid_at DATETIME,
        status TEXT DEFAULT 'ACTIVE',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
  });

  beforeEach(async () => {
    await database.runAsync('DELETE FROM tickets');
  });

  afterAll(async () => {
    await database.close();
  });

  test('Vé ACTIVE của chính chủ → chuyển PAID, ghi paid_at, trả về changes = 1', async () => {
    const id = await insertTicket({ code: 'HNM-100001' });
    const before = await getRow(id);
    expect(before.payment_status).toBe('UNPAID');
    expect(before.paid_at).toBeNull();

    const result = await TicketModel.markTicketPaid(id, OWNER_ID);

    expect(result.changes).toBe(1);
    const after = await getRow(id);
    expect(after.payment_status).toBe('PAID');
    expect(after.paid_at).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  test('Không làm thay đổi các cột khác của vé (giá, số lượng, trạng thái)', async () => {
    const id = await insertTicket({ code: 'HNM-100002' });
    await TicketModel.markTicketPaid(id, OWNER_ID);
    const after = await getRow(id);
    expect(after.status).toBe('ACTIVE');
    expect(after.total_price).toBe(20000);
    expect(after.quantity).toBe(2);
    expect(after.ticket_code).toBe('HNM-100002');
  });

  test('Vé của người khác → không cập nhật (changes = 0)', async () => {
    const id = await insertTicket({ code: 'HNM-100003', userId: OTHER_USER_ID });
    const result = await TicketModel.markTicketPaid(id, OWNER_ID);
    expect(result.changes).toBe(0);
    expect((await getRow(id)).payment_status).toBe('UNPAID');
  });

  test.each([
    ['CANCELLED'],
    ['USED']
  ])('Vé trạng thái %s → không thể thanh toán (changes = 0)', async (status) => {
    const id = await insertTicket({ code: `HNM-2${status.length}0000`, status });
    const result = await TicketModel.markTicketPaid(id, OWNER_ID);
    expect(result.changes).toBe(0);
    const after = await getRow(id);
    expect(after.payment_status).toBe('UNPAID');
    expect(after.paid_at).toBeNull();
  });

  test.each([
    ['chữ thường', 'active'],
    ['có khoảng trắng', '  ACTIVE  '],
    ['viết hoa lẫn thường', 'Active']
  ])('Trạng thái ACTIVE %s ("%s") vẫn thanh toán được (UPPER + TRIM)', async (_label, status) => {
    const id = await insertTicket({ code: `HNM-3${status.length}${_label.length}00`, status });
    const result = await TicketModel.markTicketPaid(id, OWNER_ID);
    expect(result.changes).toBe(1);
    expect((await getRow(id)).payment_status).toBe('PAID');
  });

  test('Mã vé không tồn tại → changes = 0, không lỗi', async () => {
    const result = await TicketModel.markTicketPaid(99999, OWNER_ID);
    expect(result.changes).toBe(0);
  });

  test('Chỉ cập nhật đúng 1 vé, các vé khác của cùng người dùng giữ nguyên', async () => {
    const id1 = await insertTicket({ code: 'HNM-400001' });
    const id2 = await insertTicket({ code: 'HNM-400002' });
    await TicketModel.markTicketPaid(id1, OWNER_ID);
    expect((await getRow(id1)).payment_status).toBe('PAID');
    expect((await getRow(id2)).payment_status).toBe('UNPAID');
  });

  test('Thanh toán lại vé đã PAID vẫn giữ trạng thái PAID (thao tác lặp an toàn)', async () => {
    const id = await insertTicket({ code: 'HNM-500001', paymentStatus: 'PAID' });
    const result = await TicketModel.markTicketPaid(id, OWNER_ID);
    expect(result.changes).toBe(1);
    expect((await getRow(id)).payment_status).toBe('PAID');
  });
});

// ============================================================
// 2. BookingController.confirmPayment
// ============================================================
function mockRes() {
  const res = {};
  res.redirect = jest.fn().mockReturnValue(res);
  res.render = jest.fn().mockReturnValue(res);
  return res;
}

const mockReq = (id, userId = OWNER_ID) => ({
  params: { id },
  session: { user: { id: userId } }
});

describe('BookingController.confirmPayment() - Xác nhận thanh toán', () => {
  beforeEach(() => {
    jest.spyOn(TicketModel, 'getTicketById').mockResolvedValue({ id: 10, user_id: OWNER_ID, status: 'ACTIVE' });
    jest.spyOn(TicketModel, 'markTicketPaid').mockResolvedValue({ changes: 1 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test.each([
    ['chữ', 'abc'],
    ['số 0', '0'],
    ['số âm', '-3']
  ])('Mã vé không hợp lệ (%s) → về /my-tickets, không gọi CSDL', async (_label, id) => {
    const res = mockRes();
    await BookingController.confirmPayment(mockReq(id), res);
    expect(res.redirect).toHaveBeenCalledWith('/my-tickets');
    expect(TicketModel.getTicketById).not.toHaveBeenCalled();
    expect(TicketModel.markTicketPaid).not.toHaveBeenCalled();
  });

  test('Không tìm thấy vé → về /my-tickets kèm thông báo lỗi', async () => {
    TicketModel.getTicketById.mockResolvedValue(undefined);
    const res = mockRes();
    await BookingController.confirmPayment(mockReq('10'), res);
    expect(res.redirect.mock.calls[0][0]).toMatch(/^\/my-tickets\?error=/);
    expect(TicketModel.markTicketPaid).not.toHaveBeenCalled();
  });

  test('Vé của người khác → bị chặn, không thanh toán', async () => {
    const res = mockRes();
    await BookingController.confirmPayment(mockReq('10', OTHER_USER_ID), res);
    expect(res.redirect.mock.calls[0][0]).toMatch(/^\/my-tickets\?error=/);
    expect(TicketModel.markTicketPaid).not.toHaveBeenCalled();
  });

  test.each([['CANCELLED'], ['USED']])('Vé %s → báo không thể thanh toán', async (status) => {
    TicketModel.getTicketById.mockResolvedValue({ id: 10, user_id: OWNER_ID, status });
    const res = mockRes();
    await BookingController.confirmPayment(mockReq('10'), res);
    const url = res.redirect.mock.calls[0][0];
    expect(url).toMatch(/^\/my-tickets\/10\?error=/);
    expect(decodeURIComponent(url)).toContain('không thể thanh toán');
    expect(TicketModel.markTicketPaid).not.toHaveBeenCalled();
  });

  test('Vé ACTIVE của chính chủ → gọi markTicketPaid(10, userId) và chuyển tới trang thành công', async () => {
    const res = mockRes();
    await BookingController.confirmPayment(mockReq('10'), res);
    expect(TicketModel.markTicketPaid).toHaveBeenCalledWith(10, OWNER_ID);
    expect(res.redirect).toHaveBeenCalledWith('/booking/success/10?paid=1');
  });

  test('user_id dạng chuỗi trong CSDL vẫn khớp với id số trong session', async () => {
    TicketModel.getTicketById.mockResolvedValue({ id: 10, user_id: String(OWNER_ID), status: 'ACTIVE' });
    const res = mockRes();
    await BookingController.confirmPayment(mockReq('10'), res);
    expect(TicketModel.markTicketPaid).toHaveBeenCalledWith(10, OWNER_ID);
  });
});
