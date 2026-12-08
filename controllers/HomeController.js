const LineModel = require('../models/LineModel');
const StationModel = require('../models/StationModel');

// Phụ trách chính: TV6 (Trang chủ Hanoi Motre & Tra cứu tuyến/bảng giá)
class HomeController {
  static async index(req, res) {
    const lines = await LineModel.getAllLines();
    const stations2A = await StationModel.getStationsByLine(1);
    const stations3 = await StationModel.getStationsByLine(2);

    res.render('home/index', {
      title: 'Hanoi Motre - Hệ thống Đặt vé Tàu điện Đô thị Hà Nội',
      lines,
      stations2A,
      stations3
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
