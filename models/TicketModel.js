const { runAsync, getAsync, allAsync } = require("../config/database");

function foldSearchText(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

function normalizeTicketRow(row) {
  if (!row) return row;
  const rawStatus = typeof row.status === 'string' ? row.status.trim().toUpperCase() : '';
  const rawType = typeof row.ticket_type === 'string' ? row.ticket_type.trim().toUpperCase() : '';
  const rawPayStatus = typeof row.payment_status === 'string' ? row.payment_status.trim().toUpperCase() : '';
  return {
    ...row,
    status: rawStatus || null,
    ticket_type: rawType || row.ticket_type,
    payment_status: rawPayStatus === 'PAID' ? 'PAID' : 'UNPAID'
  };
}

function matchesTicketSearch(row, rawSearch) {
  if (!row || typeof rawSearch !== 'string') return true;
  const trimmed = rawSearch.trim();
  if (!trimmed) return true;

  const stripped = trimmed.replace(/^#+\s*/, '');
  const effectiveQuery = stripped || trimmed;

  const cleanCode = typeof row.ticket_code === 'string' ? row.ticket_code.trim() : '';
  const displayCode = cleanCode || (row.id ? `#${row.id}` : '');
  const idToken = row.id ? `#${row.id}` : '';

  const fields = [
    displayCode,
    cleanCode,
    idToken,
    row.line_name,
    row.line_code,
    row.from_station_name,
    row.from_station_code,
    row.to_station_name,
    row.to_station_code
  ];

  const lowerRaw = trimmed.toLocaleLowerCase('vi-VN');
  const lowerEffective = effectiveQuery.toLocaleLowerCase('vi-VN');
  const foldedEffective = foldSearchText(effectiveQuery);

  return fields.some((field) => {
    if (field === null || field === undefined) return false;
    const str = String(field).trim();
    if (!str) return false;
    const lowerStr = str.toLocaleLowerCase('vi-VN');
    if (lowerStr.includes(lowerRaw) || lowerStr.includes(lowerEffective)) {
      return true;
    }
    if (foldedEffective && foldSearchText(str).includes(foldedEffective)) {
      return true;
    }
    return false;
  });
}

const LINE_AND_STATION_SELECT = `
  COALESCE(
    NULLIF(TRIM(l.code), ''),
    NULLIF(TRIM(lf1.code), ''),
    NULLIF(TRIM(lf2.code), '')
  ) AS line_code,
  COALESCE(
    NULLIF(TRIM(l.name), ''),
    NULLIF(TRIM(lf1.name), ''),
    NULLIF(TRIM(lf2.name), ''),
    CASE
      WHEN COALESCE(NULLIF(TRIM(l.code), ''), NULLIF(TRIM(lf1.code), ''), NULLIF(TRIM(lf2.code), '')) IS NOT NULL
      THEN 'Tuyến ' || COALESCE(NULLIF(TRIM(l.code), ''), NULLIF(TRIM(lf1.code), ''), NULLIF(TRIM(lf2.code), ''))
      ELSE 'Chưa rõ tuyến'
    END
  ) AS line_name,
  COALESCE(
    NULLIF(TRIM(l.color_hex), ''),
    NULLIF(TRIM(lf1.color_hex), ''),
    NULLIF(TRIM(lf2.color_hex), ''),
    '#008B45'
  ) AS color_hex,
  NULLIF(TRIM(s1.code), '') AS from_station_code,
  COALESCE(
    NULLIF(TRIM(s1.name), ''),
    CASE WHEN NULLIF(TRIM(s1.code), '') IS NOT NULL THEN 'Ga ' || TRIM(s1.code) ELSE 'Chưa rõ ga đi' END
  ) AS from_station_name,
  NULLIF(TRIM(s2.code), '') AS to_station_code,
  COALESCE(
    NULLIF(TRIM(s2.name), ''),
    CASE WHEN NULLIF(TRIM(s2.code), '') IS NOT NULL THEN 'Ga ' || TRIM(s2.code) ELSE 'Chưa rõ ga đến' END
  ) AS to_station_name
`;

const LINE_AND_STATION_JOINS = `
  LEFT JOIN stations s1 ON t.from_station_id = s1.id
  LEFT JOIN stations s2 ON t.to_station_id = s2.id
  LEFT JOIN lines lf1 ON s1.line_id = lf1.id
  LEFT JOIN lines lf2 ON s2.line_id = lf2.id
  LEFT JOIN lines l ON t.line_id = l.id
`;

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
    payment_status = 'UNPAID',
  }) {
    const result = await runAsync(
      `INSERT INTO tickets (ticket_code, user_id, line_id, from_station_id, to_station_id, ticket_type, quantity, total_price, travel_date, payment_method, payment_status, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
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
        payment_status,
      ],
    );
    return result.id;
  }

  static async markTicketPaid(id, userId) {
    return await runAsync(
      "UPDATE tickets SET payment_status = 'PAID', paid_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ? AND UPPER(TRIM(status)) = 'ACTIVE'",
      [id, userId]
    );
  }

  static async getTicketsByUserId(userId, filters = {}) {
    const { status, search } = filters || {};
    let sql = `
      SELECT t.*,
             ${LINE_AND_STATION_SELECT}
      FROM tickets t
      ${LINE_AND_STATION_JOINS}
      WHERE t.user_id = ?
    `;
    const params = [userId];

    if (typeof status === 'string' && status.trim() !== '' && status.trim().toUpperCase() !== 'ALL') {
      sql += ' AND UPPER(TRIM(t.status)) = ?';
      params.push(status.trim().toUpperCase());
    }

    sql += ' ORDER BY t.created_at DESC, t.id DESC';
    const rows = await allAsync(sql, params);
    const normalizedRows = Array.isArray(rows) ? rows.map(normalizeTicketRow) : [];

    if (typeof search === 'string' && search.trim() !== '') {
      return normalizedRows.filter((row) => matchesTicketSearch(row, search));
    }

    return normalizedRows;
  }

  static async getTicketCountsByUserId(userId) {
    const row = await getAsync(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(CASE WHEN UPPER(TRIM(status)) = 'ACTIVE' THEN 1 ELSE 0 END), 0) AS active,
         COALESCE(SUM(CASE WHEN UPPER(TRIM(status)) = 'CANCELLED' THEN 1 ELSE 0 END), 0) AS cancelled,
         COALESCE(SUM(CASE WHEN UPPER(TRIM(status)) = 'USED' THEN 1 ELSE 0 END), 0) AS used
       FROM tickets
       WHERE user_id = ?`,
      [userId]
    );
    return {
      total: row ? Number(row.total) || 0 : 0,
      active: row ? Number(row.active) || 0 : 0,
      cancelled: row ? Number(row.cancelled) || 0 : 0,
      used: row ? Number(row.used) || 0 : 0
    };
  }

  static async getTicketById(id) {
    const row = await getAsync(
      `SELECT t.*,
              NULLIF(TRIM(u.full_name), '') AS full_name,
              NULLIF(TRIM(u.username), '') AS username,
              ${LINE_AND_STATION_SELECT}
       FROM tickets t
       LEFT JOIN users u ON t.user_id = u.id
       ${LINE_AND_STATION_JOINS}
       WHERE t.id = ?`,
      [id],
    );
    return normalizeTicketRow(row);
  }

  static async cancelTicket(id, userId = null) {
    if (userId !== null && userId !== undefined) {
      return await runAsync(
        "UPDATE tickets SET status = 'CANCELLED' WHERE id = ? AND user_id = ? AND UPPER(TRIM(status)) = 'ACTIVE'",
        [id, userId]
      );
    }
    return await runAsync(
      "UPDATE tickets SET status = 'CANCELLED' WHERE id = ? AND UPPER(TRIM(status)) = 'ACTIVE'",
      [id]
    );
  }

  static async getDashboardStats() {
    const totalRow = await getAsync(
      `SELECT
         COUNT(*) AS total_tickets,
         COALESCE(SUM(CASE WHEN typeof(total_price) IN ('integer', 'real') AND total_price >= 0 THEN total_price ELSE 0 END), 0) AS total_revenue
       FROM tickets
       WHERE UPPER(TRIM(COALESCE(status, 'ACTIVE'))) != 'CANCELLED'`
    );
    const recentRows = await allAsync(
      `SELECT t.*,
              COALESCE(NULLIF(TRIM(u.full_name), ''), 'Khách hàng') AS full_name,
              COALESCE(
                NULLIF(TRIM(lf1.code), ''),
                NULLIF(TRIM(lf2.code), ''),
                NULLIF(TRIM(l.code), ''),
                '?'
              ) AS line_code,
              COALESCE(
                NULLIF(TRIM(s1.name), ''),
                CASE WHEN NULLIF(TRIM(s1.code), '') IS NOT NULL THEN 'Ga ' || TRIM(s1.code) ELSE 'Chưa rõ ga đi' END
              ) AS from_station_name,
              COALESCE(
                NULLIF(TRIM(s2.name), ''),
                CASE WHEN NULLIF(TRIM(s2.code), '') IS NOT NULL THEN 'Ga ' || TRIM(s2.code) ELSE 'Chưa rõ ga đến' END
              ) AS to_station_name
       FROM tickets t
       LEFT JOIN users u ON t.user_id = u.id
       ${LINE_AND_STATION_JOINS}
       ORDER BY t.created_at DESC, t.id DESC LIMIT 20`
    );
    const byLine = await allAsync(
      `SELECT l.id, l.code AS line_code, l.name AS line_name, l.color_hex,
              COALESCE(SUM(t.quantity), 0) AS ticket_count,
              COALESCE(SUM(t.total_price), 0) AS revenue
       FROM lines l
       LEFT JOIN tickets t ON t.line_id = l.id AND UPPER(TRIM(COALESCE(t.status, 'ACTIVE'))) != 'CANCELLED'
       GROUP BY l.id
       ORDER BY l.id ASC`
    );
    return {
      totalTickets: totalRow ? Number(totalRow.total_tickets) || 0 : 0,
      totalRevenue: totalRow ? Number(totalRow.total_revenue) || 0 : 0,
      recentTickets: Array.isArray(recentRows) ? recentRows.map(normalizeTicketRow) : [],
      byLine,
    };
  }
}

module.exports = TicketModel;