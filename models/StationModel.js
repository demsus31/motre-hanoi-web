const { allAsync, getAsync, runAsync } = require("../config/database");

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
      "SELECT * FROM stations WHERE line_id = ? ORDER BY station_order ASC",
      [lineId],
    );
  }

  static async getActiveStationsByLine(lineId) {
    return await allAsync(
      "SELECT * FROM stations WHERE line_id = ? AND is_active = 1 ORDER BY station_order ASC",
      [lineId],
    );
  }

  static async getStationById(id) {
    return await getAsync("SELECT * FROM stations WHERE id = ?", [id]);
  }

  // TV4 (Admin): Bat/tat trang thai hoat dong cua ga
  static async toggleStationStatus(id, isActive) {
    return await runAsync("UPDATE stations SET is_active = ? WHERE id = ?", [
      isActive ? 1 : 0,
      id,
    ]);
  }

  static async getMaxStationOrder(lineId) {
    const row = await getAsync(
      "SELECT COALESCE(MAX(station_order), 0) AS max_order FROM stations WHERE line_id = ?",
      [lineId],
    );
    return row.max_order;
  }

  // Ma ga ke tiep theo mau dang co: 2A-13, 03-09
  static async getNextStationCode(lineCode, lineId) {
    const rows = await allAsync("SELECT code FROM stations WHERE line_id = ?", [
      lineId,
    ]);
    const prefix = `${lineCode}-`;
    let maxNum = 0;
    for (const row of rows) {
      if (!row.code || !row.code.startsWith(prefix)) continue;
      const num = parseInt(row.code.slice(prefix.length), 10);
      if (!Number.isNaN(num) && num > maxNum) maxNum = num;
    }
    return `${prefix}${String(maxNum + 1).padStart(2, "0")}`;
  }

  static async createStation({ lineId, code, name, address, stationOrder }) {
    return await runAsync(
      "INSERT INTO stations (line_id, code, name, address, station_order) VALUES (?, ?, ?, ?, ?)",
      [lineId, code, name, address, stationOrder],
    );
  }

  static async updateStationNameAddress(id, name, address) {
    return await runAsync(
      "UPDATE stations SET name = ?, address = ? WHERE id = ?",
      [name, address, id],
    );
  }
  static async deleteStation(id) {
    return await runAsync("DELETE FROM stations WHERE id = ?", [id]);
  }
}

module.exports = StationModel;
