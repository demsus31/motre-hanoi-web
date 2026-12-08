const StationModel = require('../models/StationModel');
const TicketModel = require('../models/TicketModel');

// Phụ trách chính: TV4 (Nhánh feature/admin-panel)
class AdminController {
  static async dashboard(req, res) {
    const stations = await StationModel.getAllStations();
    const stats = await TicketModel.getDashboardStats();
    res.render('admin/dashboard', {
      title: 'Quản trị hệ thống - Hanoi Motre',
      stations,
      stats
    });
  }

  static async toggleStation(req, res) {
    const stationId = req.params.id;
    const station = await StationModel.getStationById(stationId);
    if (station) {
      await StationModel.toggleStationStatus(stationId, !station.is_active);
    }
    res.redirect('/admin');
  }
}

module.exports = AdminController;
