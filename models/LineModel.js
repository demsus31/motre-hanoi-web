const { allAsync, getAsync } = require('../config/database');

class LineModel {
  static async getAllLines() {
    return await allAsync('SELECT * FROM lines ORDER BY id ASC');
  }

  static async getLineById(id) {
    return await getAsync('SELECT * FROM lines WHERE id = ?', [id]);
  }
}

module.exports = LineModel;
