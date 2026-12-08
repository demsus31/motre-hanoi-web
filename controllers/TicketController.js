const TicketModel = require('../models/TicketModel');
const TicketService = require('../services/TicketService');

// Phụ trách chính: TV2 (Nhánh feature/history-cancel)
class TicketController {
  static async myTickets(req, res) {
    const tickets = await TicketModel.getTicketsByUserId(req.session.user.id);
    res.render('tickets/history', {
      title: 'Vé của tôi - Hanoi Motre',
      tickets,
      message: req.query.msg || null
    });
  }

  static async cancelTicket(req, res) {
    try {
      const ticketId = req.params.id;
      const ticket = await TicketModel.getTicketById(ticketId);

      if (!ticket || ticket.user_id !== req.session.user.id) {
        return res.redirect('/my-tickets?msg=Không+tìm+thấy+vé+hợp+lệ');
      }

      if (!TicketService.canCancelTicket(ticket)) {
        return res.redirect('/my-tickets?msg=Vé+này+không+thể+hủy');
      }

      await TicketModel.cancelTicket(ticketId);
      res.redirect('/my-tickets?msg=Hủy+vé+thành+công');
    } catch (err) {
      res.redirect('/my-tickets?msg=Lỗi+hủy+vé');
    }
  }
}

module.exports = TicketController;
