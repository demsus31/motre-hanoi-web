const { runAsync, getAsync, allAsync } = require("../config/database");

class TicketModel {
  static async createTicket({
    ticket_code,
    user_id,
    line_id,
    from_station_id,
    to_station_id,
    ticket_type,
    quantity,
    total_price,
    travel_date = null,
    payment_method = 'Tiền mặt',
  }) {
    const result = await runAsync(
      `INSERT INTO tickets (ticket_code, user_id, line_id, from_station_id, to_station_id, ticket_type, quantity, total_price, travel_date, payment_method, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [
        ticket_code,
        user_id,
        line_id,
        from_station_id,
        to_station_id,
        ticket_type,
        quantity,
        total_price,
        travel_date,
        payment_method,
      ],
    );
    return result.id;
  }

  static async getTicketsByUserId(userId) {
    return await allAsync(
      `SELECT t.*, l.name AS line_name, l.color_hex, s1.name AS from_station_name, s2.name AS to_station_name
       FROM tickets t
       JOIN lines l ON t.line_id = l.id
       JOIN stations s1 ON t.from_station_id = s1.id
       JOIN stations s2 ON t.to_station_id = s2.id
       WHERE t.user_id = ?
       ORDER BY t.created_at DESC`,
      [userId],
    );
  }

  static async getTicketById(id) {
    return await getAsync(
      `SELECT t.*, l.name AS line_name, l.color_hex, s1.name AS from_station_name, s2.name AS to_station_name
       FROM tickets t
       JOIN lines l ON t.line_id = l.id
       JOIN stations s1 ON t.from_station_id = s1.id
       JOIN stations s2 ON t.to_station_id = s2.id
       WHERE t.id = ?`,
      [id],
    );
  }

  static async cancelTicket(id) {
    return await runAsync(
      "UPDATE tickets SET status = 'CANCELLED' WHERE id = ?",
      [id],
    );
  }

  static async getDashboardStats() {
    const totalRow = await getAsync(
      "SELECT COUNT(*) AS total_tickets, COALESCE(SUM(total_price), 0) AS total_revenue FROM tickets WHERE status != 'CANCELLED'",
    );
    const recentTickets = await allAsync(
      `SELECT t.*, u.full_name, l.code AS line_code, s1.name AS from_station_name, s2.name AS to_station_name
       FROM tickets t
       JOIN users u ON t.user_id = u.id
       JOIN lines l ON t.line_id = l.id
       JOIN stations s1 ON t.from_station_id = s1.id
       JOIN stations s2 ON t.to_station_id = s2.id
       ORDER BY t.created_at DESC LIMIT 20`,
    );
    const byLine = await allAsync(
      `SELECT l.id, l.code AS line_code, l.name AS line_name, l.color_hex,
              COALESCE(SUM(t.quantity), 0) AS ticket_count,
              COALESCE(SUM(t.total_price), 0) AS revenue
       FROM lines l
       LEFT JOIN tickets t ON t.line_id = l.id AND t.status != 'CANCELLED'
       GROUP BY l.id
       ORDER BY l.id ASC`,
    );
    return {
      totalTickets: totalRow.total_tickets,
      totalRevenue: totalRow.total_revenue,
      recentTickets,
      byLine,
    };
  }
}

module.exports = TicketModel;