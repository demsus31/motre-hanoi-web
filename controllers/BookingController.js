const LineModel = require('../models/LineModel');
const StationModel = require('../models/StationModel');
const TicketModel = require('../models/TicketModel');
const TicketService = require('../services/TicketService');

// Phụ trách chính: TV3 (Nhánh feature/booking-tdd)
class BookingController {
  static async showBookingForm(req, res) {
    const lines = await LineModel.getAllLines();
    const selectedLineId = parseInt(req.query.line_id, 10) || 1;
    const stations = await StationModel.getActiveStationsByLine(selectedLineId);

    res.render('booking/form', {
      title: 'Đặt vé trực tuyến - Hanoi Motre',
      lines,
      stations,
      selectedLineId,
      preFrom: req.query.from_station_id || '',
      preTo: req.query.to_station_id || '',
      preType: req.query.ticket_type || 'SINGLE',
      error: null
    });
  }

  static async bookTicket(req, res) {
    try {
      const { line_id, from_station_id, to_station_id, ticket_type, quantity } = req.body;
      const lineId = parseInt(line_id, 10) || 1;
      const qty = parseInt(quantity, 10) || 1;

      const fromStation = await StationModel.getStationById(from_station_id);
      const toStation = await StationModel.getStationById(to_station_id);

      if (!fromStation || !toStation || fromStation.line_id !== toStation.line_id) {
        const lines = await LineModel.getAllLines();
        const stations = await StationModel.getActiveStationsByLine(lineId);
        return res.render('booking/form', {
          title: 'Đặt vé trực tuyến - Hanoi Motre',
          lines,
          stations,
          selectedLineId: lineId,
          preFrom: from_station_id,
          preTo: to_station_id,
          preType: ticket_type,
          error: 'Vui lòng chọn Ga đi và Ga đến hợp lệ trên cùng một tuyến!'
        });
      }

      const totalPrice = TicketService.calculateTicketPrice(
        fromStation.station_order,
        toStation.station_order,
        ticket_type,
        qty
      );

      const ticketCode = TicketService.generateTicketCode();
      const ticketId = await TicketModel.createTicket({
        ticket_code: ticketCode,
        user_id: req.session.user.id,
        line_id: lineId,
        from_station_id: fromStation.id,
        to_station_id: toStation.id,
        ticket_type,
        quantity: qty,
        total_price: totalPrice
      });

      const createdTicket = await TicketModel.getTicketById(ticketId);
      res.render('booking/success', {
        title: 'Đặt vé thành công - Hanoi Motre',
        ticket: createdTicket
      });
    } catch (err) {
      const lines = await LineModel.getAllLines();
      const lineId = parseInt(req.body.line_id, 10) || 1;
      const stations = await StationModel.getActiveStationsByLine(lineId);
      res.render('booking/form', {
        title: 'Đặt vé trực tuyến - Hanoi Motre',
        lines,
        stations,
        selectedLineId: lineId,
        preFrom: req.body.from_station_id || '',
        preTo: req.body.to_station_id || '',
        preType: req.body.ticket_type || 'SINGLE',
        error: err.message
      });
    }
  }
}

module.exports = BookingController;
