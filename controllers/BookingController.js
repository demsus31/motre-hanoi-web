const LineModel = require('../models/LineModel');
const StationModel = require('../models/StationModel');
const TicketModel = require('../models/TicketModel');
const TicketService = require('../services/TicketService');

function isCashPayment(method) {
  return typeof method === 'string' && method.toLowerCase().includes('tiền mặt');
}

class BookingController {
  static async showBookingForm(req, res) {
    const lines = await LineModel.getAllLines();
    const rawLineId = parseInt(req.query.line_id, 10);
    const validLine = lines.find((l) => l.id === rawLineId) || lines[0];
    const selectedLineId = validLine ? validLine.id : 1;
    const stations = await StationModel.getActiveStationsByLine(selectedLineId);

    res.render('booking/form', {
      title: 'Đặt vé trực tuyến - Hanoi Motre',
      lines,
      stations,
      selectedLineId,
      preFrom: req.query.from_station_id || '',
      preTo: req.query.to_station_id || '',
      preType: req.query.ticket_type || 'SINGLE',
      preQuantity: req.query.quantity || 1,
      preTravelDate: req.query.travel_date || '',
      prePaymentMethod: req.query.payment_method || 'Chuyển khoản QR (Ngân hàng)',
      error: null
    });
  }

  static async bookTicket(req, res) {
    const {
      line_id,
      from_station_id,
      to_station_id,
      ticket_type,
      quantity,
      travel_date,
      payment_method
    } = req.body;

    const renderBookingError = async (errorMsg) => {
      const lines = await LineModel.getAllLines();
      const rawLineId = parseInt(line_id, 10);
      const validLine = lines.find((l) => l.id === rawLineId) || lines[0];
      const selectedLineId = validLine ? validLine.id : 1;
      const stations = await StationModel.getActiveStationsByLine(selectedLineId);
      return res.render('booking/form', {
        title: 'Đặt vé trực tuyến - Hanoi Motre',
        lines,
        stations,
        selectedLineId,
        preFrom: from_station_id || '',
        preTo: to_station_id || '',
        preType: ticket_type || 'SINGLE',
        preQuantity: quantity || 1,
        preTravelDate: travel_date || '',
        prePaymentMethod: (payment_method || 'Tiền mặt').trim(),
        error: errorMsg
      });
    };

    try {
      const qty = parseInt(quantity, 10);
      const chosenPayment = (payment_method || 'Tiền mặt').trim();

      if (!TicketService.isValidTravelDate(travel_date)) {
        return renderBookingError('Ngày đi không hợp lệ. Vui lòng chọn từ hôm nay trở đi.');
      }

      const fromStation = await StationModel.getStationById(from_station_id);
      const toStation = await StationModel.getStationById(to_station_id);

      if (!fromStation || !toStation || fromStation.line_id !== toStation.line_id) {
        return renderBookingError('Vui lòng chọn Ga đi và Ga đến hợp lệ trên cùng một tuyến!');
      }

      if (!fromStation.is_active || !toStation.is_active) {
        return renderBookingError('Nhà ga bạn chọn hiện đang bảo trì, vui lòng chọn nhà ga khác!');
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
        line_id: fromStation.line_id,
        from_station_id: fromStation.id,
        to_station_id: toStation.id,
        ticket_type,
        quantity: qty,
        total_price: totalPrice,
        travel_date,
        payment_method: chosenPayment,
        payment_status: 'UNPAID'
      });

      if (isCashPayment(chosenPayment)) {
        return res.redirect(`/booking/success/${ticketId}`);
      }

      return res.redirect(`/payment/${ticketId}`);
    } catch (err) {
      return renderBookingError(err.message);
    }
  }

  static async showPaymentPage(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.redirect('/my-tickets');
    }

    const ticket = await TicketModel.getTicketById(ticketId);
    if (!ticket || Number(ticket.user_id) !== Number(req.session.user.id)) {
      return res.redirect('/my-tickets?error=' + encodeURIComponent('Không tìm thấy giao dịch vé hợp lệ.'));
    }

    if (ticket.status !== 'ACTIVE' || ticket.payment_status === 'PAID' || isCashPayment(ticket.payment_method)) {
      return res.redirect(`/booking/success/${ticket.id}`);
    }

    const isMomo = typeof ticket.payment_method === 'string' && ticket.payment_method.toLowerCase().includes('momo');
    const paymentInfo = isMomo
      ? {
          provider: 'Ví điện tử MoMo',
          accountName: 'CÔNG TY TNHH MTV ĐƯỜNG SẮT ĐÔ THỊ HÀ NỘI',
          accountNumber: '0988 686 868',
          bankBranch: 'Ví doanh nghiệp MoMo Business',
          transferContent: `THANHTOAN ${ticket.ticket_code}`,
          accentColor: '#A50064'
        }
      : {
          provider: 'Ngân hàng TMCP Ngoại Thương Việt Nam (Vietcombank)',
          accountName: 'CONG TY TNHH MTV DUONG SAT DO THI HA NOI',
          accountNumber: '1028686868',
          bankBranch: 'Chi nhánh Sở Giao Dịch Hà Nội',
          transferContent: `THANHTOAN ${ticket.ticket_code}`,
          accentColor: '#008B45'
        };

    res.render('booking/payment', {
      title: `Thanh toán vé ${ticket.ticket_code} - Hanoi Motre`,
      ticket,
      paymentInfo
    });
  }

  static async confirmPayment(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.redirect('/my-tickets');
    }

    const ticket = await TicketModel.getTicketById(ticketId);
    if (!ticket || Number(ticket.user_id) !== Number(req.session.user.id)) {
      return res.redirect('/my-tickets?error=' + encodeURIComponent('Không tìm thấy giao dịch thanh toán.'));
    }

    if (ticket.status !== 'ACTIVE') {
      return res.redirect(`/my-tickets/${ticket.id}?error=` + encodeURIComponent('Vé đã hủy hoặc đã sử dụng, không thể thanh toán.'));
    }

    await TicketModel.markTicketPaid(ticket.id, req.session.user.id);
    return res.redirect(`/booking/success/${ticket.id}?paid=1`);
  }

  static async showBookingSuccess(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (!Number.isInteger(ticketId) || ticketId <= 0) {
      return res.redirect('/my-tickets');
    }

    const ticket = await TicketModel.getTicketById(ticketId);
    if (!ticket || Number(ticket.user_id) !== Number(req.session.user.id)) {
      return res.redirect('/my-tickets');
    }

    res.render('booking/success', {
      title: 'Thông tin đặt vé - Hanoi Motre',
      ticket,
      justPaid: req.query.paid === '1'
    });
  }
}

module.exports = BookingController;
