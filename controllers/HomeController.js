const LineModel = require('../models/LineModel');
const StationModel = require('../models/StationModel');

// Phụ trách chính: TV6 (Trang chủ Hanoi Motre & Tra cứu tuyến/bảng giá)
class HomeController {
  static async index(req, res) {
    const lines = await LineModel.getAllLines();
    const line2A = lines.find((l) => l.code === '2A') || lines[0];
    const line3 = lines.find((l) => l.code === '03') || lines[1];
    const stations2A = line2A ? await StationModel.getStationsByLine(line2A.id) : [];
    const stations3 = line3 ? await StationModel.getStationsByLine(line3.id) : [];

    const newsList = [
      {
        tag: 'THÔNG BÁO VẬN HÀNH',
        date: '08/12/2026',
        title: 'Duy trì giãn cách chạy tàu 6 phút/chuyến khung giờ cao điểm',
        summary: 'Hanoi Motre tăng cường tần suất phục vụ hành khách đi học, đi làm từ 06:30 – 08:30 và 16:30 – 18:30 trên cả Tuyến 2A và Tuyến 3.'
      },
      {
        tag: 'TIỆN ÍCH HÀNH KHÁCH',
        date: '05/12/2026',
        title: 'Kết nối đồng bộ xe buýt nhanh BRT và bãi gửi xe tại các nhà ga',
        summary: 'Hành khách có thể gửi xe máy ngay dưới chân Ga Cát Linh, Ga Yên Nghĩa, Ga Nhổn và Ga Cầu Giấy để di chuyển nối chuyến thuận tiện.'
      },
      {
        tag: 'QUY ĐỊNH ĐI TÀU',
        date: '01/12/2026',
        title: 'Hướng dẫn sử dụng vé điện tử HNM-xxxxxx qua cổng kiểm soát',
        summary: 'Vui lòng mở mục "Vé của tôi" trước khi tới cửa soát vé tự động, không mang chất dễ cháy nổ hoặc hành lý cồng kềnh lên khoang tàu.'
      }
    ];

    const faqList = [
      {
        q: 'Trẻ em dưới 6 tuổi đi tàu Hanoi Motre có mất phí không?',
        a: 'Trẻ em dưới 6 tuổi được miễn phí hoàn toàn khi đi cùng người lớn có vé hợp lệ.'
      },
      {
        q: 'Vé lượt sau khi đặt trực tuyến có thời hạn sử dụng bao lâu?',
        a: 'Vé lượt điện tử có hiệu lực sử dụng trong vòng 24 giờ kể từ thời điểm khởi tạo mã vé thành công trên hệ thống.'
      },
      {
        q: 'Tôi có thể hủy vé đã đặt trên website không?',
        a: 'Bạn có thể hủy vé miễn phí tại mục "Vé của tôi" miễn là vé vẫn đang ở trạng thái Chưa sử dụng (ACTIVE).'
      },
      {
        q: 'Nếu để quên hành lý trên tàu Motre thì liên hệ ở đâu?',
        a: 'Bạn hãy báo ngay cho nhân viên trực tại nhà ga gần nhất hoặc gọi tổng đài CSKH 1900 636 535 (05:30 – 22:00) để được hỗ trợ tra soát.'
      }
    ];

    res.render('home/index', {
      title: 'Hanoi Motre - Hệ thống Đặt vé Tàu điện Đô thị Hà Nội',
      lines,
      stations2A,
      stations3,
      newsList,
      faqList
    });
  }

  static async linesAndPrices(req, res) {
    const lines = await LineModel.getAllLines();
    const allStations = await StationModel.getAllStations();

    res.render('home/lines', {
      title: 'Tuyến Motre & Bảng giá vé - Hanoi Motre',
      lines,
      allStations
    });
  }
}

module.exports = HomeController;
