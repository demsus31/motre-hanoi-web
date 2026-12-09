const TicketModel = require('../models/TicketModel');
const TicketService = require('../services/TicketService');

function toCleanString(value, maxLen = 0) {
  let str = '';
  if (typeof value === 'string') {
    str = value;
  } else if (Array.isArray(value) && typeof value[0] === 'string') {
    str = value[0];
  }
  str = str.replace(/[\r\n\t]+/g, ' ').trim();
  if (maxLen > 0 && str.length > maxLen) {
    return str.slice(0, maxLen);
  }
  return str;
}

function parsePositiveInt(raw) {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

function getSessionUserId(req) {
  const rawId = req && req.session && req.session.user ? req.session.user.id : null;
  return parsePositiveInt(rawId);
}

function parseTicketId(rawId) {
  if (Array.isArray(rawId)) return parsePositiveInt(rawId[0]);
  return parsePositiveInt(rawId);
}

function extractCancelReason(body) {
  if (!body || typeof body !== 'object') return '';
  const direct = toCleanString(body.cancel_reason);
  if (direct) return direct;

  const selected = toCleanString(body.cancel_reason_option);
  const custom = toCleanString(body.cancel_reason_custom);
  if (selected === 'OTHER') return custom;
  if (selected) return selected;
  return custom;
}

// Phụ trách chính: TV2 (Nhánh feature/history-cancel)
class TicketController {
  static async myTickets(req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const allowedStatuses = ['ALL', 'ACTIVE', 'CANCELLED', 'USED'];
    const rawStatus = (toCleanString(req.query && req.query.status) || 'ALL').toUpperCase();
    const status = allowedStatuses.includes(rawStatus) ? rawStatus : 'ALL';
    const search = toCleanString(req.query && req.query.search, 100);
    const message = toCleanString(req.query && req.query.msg, 300) || null;
    const error = toCleanString(req.query && req.query.error, 300) || null;

    try {
      const userId = getSessionUserId(req);
      if (!userId) {
        return res.redirect('/login');
      }

      const [tickets, counts] = await Promise.all([
        TicketModel.getTicketsByUserId(userId, { status, search }),
        TicketModel.getTicketCountsByUserId(userId)
      ]);

      res.render('tickets/history', {
        title: 'Vé của tôi - Hanoi Motre',
        tickets: Array.isArray(tickets) ? tickets : [],
        status,
        search,
        counts: counts || { total: 0, active: 0, cancelled: 0, used: 0 },
        message,
        error
      });
    } catch (err) {
      res.render('tickets/history', {
        title: 'Vé của tôi - Hanoi Motre',
        tickets: [],
        status,
        search,
        counts: { total: 0, active: 0, cancelled: 0, used: 0 },
        message: null,
        error: 'Không thể tải danh sách vé. Vui lòng thử lại sau.'
      });
    }
  }

  static async ticketDetail(req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    try {
      const userId = getSessionUserId(req);
      if (!userId) {
        return res.redirect('/login');
      }

      const ticketId = parseTicketId(req.params && req.params.id);
      if (!ticketId) {
        return res.redirect('/my-tickets?error=' + encodeURIComponent('Mã định danh vé không hợp lệ'));
      }

      const ticket = await TicketModel.getTicketById(ticketId);

      if (!ticket || parsePositiveInt(ticket.user_id) !== userId) {
        return res.redirect('/my-tickets?error=' + encodeURIComponent('Không tìm thấy vé hợp lệ hoặc bạn không có quyền xem vé này'));
      }

      const displayCode = toCleanString(ticket.ticket_code) || `#${ticket.id}`;

      res.render('tickets/detail', {
        title: `Chi tiết vé ${displayCode} - Hanoi Motre`,
        ticket,
        message: toCleanString(req.query && req.query.msg, 300) || null,
        error: toCleanString(req.query && req.query.error, 300) || null
      });
    } catch (err) {
      res.redirect('/my-tickets?error=' + encodeURIComponent('Lỗi khi tải thông tin chi tiết vé'));
    }
  }

  static async cancelTicket(req, res) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    try {
      const userId = getSessionUserId(req);
      if (!userId) {
        return res.redirect('/login');
      }

      const ticketId = parseTicketId(req.params && req.params.id);
      if (!ticketId) {
        return res.redirect('/my-tickets?error=' + encodeURIComponent('Mã định danh vé không hợp lệ'));
      }

      const reason = extractCancelReason(req.body);
      const returnTo = toCleanString(req.body && req.body.return_to);
      const ticket = await TicketModel.getTicketById(ticketId);

      if (!ticket || parsePositiveInt(ticket.user_id) !== userId) {
        return res.redirect('/my-tickets?error=' + encodeURIComponent('Không tìm thấy vé hợp lệ'));
      }

      if (!TicketService.canCancelTicket(ticket)) {
        let msg = 'Vé này không thể hủy';
        if (ticket.status === 'CANCELLED') {
          msg = 'Vé này đã được hủy trước đó, không thể hủy lại';
        } else if (ticket.status === 'USED') {
          msg = 'Vé này đã được sử dụng, không thể hủy';
        }
        return res.redirect('/my-tickets?error=' + encodeURIComponent(msg));
      }

      const errorTarget = returnTo === 'history' ? '/my-tickets' : `/my-tickets/${ticket.id}`;

      if (!reason) {
        return res.redirect(`${errorTarget}?error=` + encodeURIComponent('Vui lòng chọn hoặc nhập lý do hủy vé'));
      }

      if (reason.length > 200) {
        return res.redirect(`${errorTarget}?error=` + encodeURIComponent('Lý do hủy vé không được vượt quá 200 ký tự'));
      }

      const result = await TicketModel.cancelTicket(ticket.id, userId);
      if (!result || result.changes === 0) {
        return res.redirect('/my-tickets?error=' + encodeURIComponent('Vé này đã được hủy trước đó, không thể hủy lại'));
      }

      const displayCode = toCleanString(ticket.ticket_code) || `#${ticket.id}`;
      res.redirect('/my-tickets?msg=' + encodeURIComponent(`Hủy vé ${displayCode} thành công (Lý do: ${reason})`));
    } catch (err) {
      res.redirect('/my-tickets?error=' + encodeURIComponent('Lỗi hệ thống khi hủy vé'));
    }
  }
}

module.exports = TicketController;
