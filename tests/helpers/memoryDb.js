/**
 * TV5 - CSDL SQLite trong bộ nhớ (:memory:) dùng thay config/database.js khi test.
 * Giúp test chạy câu SQL thật của Model mà không đụng vào file database/motre_hanoi.db.
 */
const sqlite3 = require('sqlite3');

function createMemoryDb() {
  const db = new sqlite3.Database(':memory:');

  const runAsync = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });

  const getAsync = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
    });

  const allAsync = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
    });

  const close = () => new Promise((resolve) => db.close(() => resolve()));

  return { db, runAsync, getAsync, allAsync, close, initDatabase: async () => {} };
}

module.exports = { createMemoryDb };
