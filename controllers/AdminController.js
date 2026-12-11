const StationModel = require("../models/StationModel");
const TicketModel = require("../models/TicketModel");
const LineModel = require("../models/LineModel");

const ALLOWED_LINE_CODES = ["2A", "03"];

function redirectAdmin(res, { msg, err } = {}) {
  if (err) return res.redirect("/admin?err=" + encodeURIComponent(err));
  if (msg) return res.redirect("/admin?msg=" + encodeURIComponent(msg));
  return res.redirect("/admin");
}

// Phụ trách chính: TV4 (Nhánh feature/admin-panel)
class AdminController {
  static async dashboard(req, res) {
    const stations = await StationModel.getAllStations();
    const stats = await TicketModel.getDashboardStats();
    const lines = (await LineModel.getAllLines()).filter((line) =>
      ALLOWED_LINE_CODES.includes(line.code),
    );
    res.render("admin/dashboard", {
      title: "Quản trị hệ thống - Hanoi Motre",
      stations,
      stats,
      lines,
      message: req.query.msg || null,
      error: req.query.err || null,
    });
  }

  static async createStation(req, res) {
    try {
      const name = String(req.body.name || "").trim();
      const address = String(req.body.address || "").trim();
      const lineId = parseInt(req.body.line_id, 10);

      if (!name || !address) {
        return redirectAdmin(res, {
          err: "Tên ga và địa chỉ không được để trống",
        });
      }

      const line = await LineModel.getLineById(lineId);
      if (!line || !ALLOWED_LINE_CODES.includes(line.code)) {
        return redirectAdmin(res, {
          err: "Chỉ được thêm ga vào tuyến 2A hoặc tuyến 3",
        });
      }

      const stationOrder = (await StationModel.getMaxStationOrder(line.id)) + 1;
      const code = await StationModel.getNextStationCode(line.code, line.id);
      await StationModel.createStation({
        lineId: line.id,
        code,
        name,
        address,
        stationOrder,
      });
      return redirectAdmin(res, { msg: `Đã thêm nhà ga ${code}` });
    } catch (err) {
      const duplicate =
        err &&
        (err.code === "SQLITE_CONSTRAINT" ||
          String(err.message).includes("UNIQUE"));
      return redirectAdmin(res, {
        err: duplicate ? "Mã ga đã tồn tại" : "Không thêm được nhà ga",
      });
    }
  }

  static async updateStation(req, res) {
    try {
      const name = String(req.body.name || "").trim();
      const address = String(req.body.address || "").trim();
      const stationId = req.params.id;

      if (!name || !address) {
        return redirectAdmin(res, {
          err: "Tên ga và địa chỉ không được để trống",
        });
      }

      const station = await StationModel.getStationById(stationId);
      if (!station) {
        return redirectAdmin(res, { err: "Không tìm thấy nhà ga" });
      }

      await StationModel.updateStationNameAddress(stationId, name, address);
      return redirectAdmin(res, { msg: "Đã cập nhật tên và địa chỉ nhà ga" });
    } catch (err) {
      return redirectAdmin(res, { err: "Không cập nhật được nhà ga" });
    }
  }

  static async toggleStation(req, res) {
    try {
      const stationId = req.params.id;
      const station = await StationModel.getStationById(stationId);
      if (!station) {
        return redirectAdmin(res, { err: "Không tìm thấy nhà ga" });
      }
      const nextState = !station.is_active;
      await StationModel.toggleStationStatus(stationId, nextState);
      return redirectAdmin(res, {
        msg: `Đã chuyển ${station.code} (${station.name}) sang trạng thái ${nextState ? "Hoạt động" : "Bảo trì"}`,
      });
    } catch (err) {
      return redirectAdmin(res, { err: "Không đổi được trạng thái nhà ga" });
    }
  }

  static async deleteStation(req, res) {
    try {
      const stationId = req.params.id;
      const station = await StationModel.getStationById(stationId);
      if (!station) {
        return redirectAdmin(res, { err: "Không tìm thấy nhà ga" });
      }

      await StationModel.deleteStation(stationId);
      return redirectAdmin(res, {
        msg: `Đã xóa nhà ga ${station.code} - ${station.name}`,
      });
    } catch (err) {
      const fkConstraint =
        err &&
        (err.code === "SQLITE_CONSTRAINT" ||
          String(err.message).includes("FOREIGN KEY"));
      return redirectAdmin(res, {
        err: fkConstraint
          ? "Không thể xóa nhà ga vì đang có vé hoặc dữ liệu liên quan"
          : "Không xóa được nhà ga",
      });
    }
  }
}

module.exports = AdminController;
