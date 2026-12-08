const { allAsync, getAsync, runAsync } = require('../config/database');

class StationModel {
  static async getAllStations() {
    return await allAsync(`
      SELECT s.*, l.code AS line_code, l.name AS line_name, l.color_hex
      FROM stations s
      JOIN lines l ON s.line_id = l.id
      ORDER BY s.line_id ASC, s.station_order ASC
    `);
  }

  static async getStationsByLine(lineId) {
    return await allAsync(
      'SELECT * FROM stations WHERE line_id = ? ORDER BY station_order ASC',
      [lineId]
    );
  }

  static async getActiveStationsByLine(lineId) {
    return await allAsync(
      'SELECT * FROM stations WHERE line_id = ? AND is_active = 1 ORDER BY station_order ASC',
      [lineId]
    );
  }

  static async getStationById(id) {
    return await getAsync('SELECT * FROM stations WHERE id = ?', [id]);
  }

  // TV4 (Admin): Bat/tat trang thai hoat dong cua ga
  static async toggleStationStatus(id, isActive) {
    return await runAsync('UPDATE stations SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
  }
}

module.exports = StationModel;
