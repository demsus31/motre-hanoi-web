const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { hashPassword, isHashed } = require('../utils/password');

const isVercel = Boolean(process.env.VERCEL);
const sourceDbPath = path.join(__dirname, '..', 'database', 'motre_hanoi.db');
const dbDir = isVercel ? '/tmp' : path.join(__dirname, '..', 'database');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = isVercel ? path.join('/tmp', 'motre_hanoi.db') : sourceDbPath;

// Khi chạy trên Vercel Serverless, copy database mẫu sang /tmp để có quyền ghi
if (isVercel && !fs.existsSync(dbPath) && fs.existsSync(sourceDbPath)) {
  fs.copyFileSync(sourceDbPath, dbPath);
}

const db = new sqlite3.Database(dbPath);

function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function getAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function allAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

let initPromise = null;

async function initDatabase() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    // Bảng tuyến Motre (Tuyến 2A & Tuyến 3)
    await runAsync(`
      CREATE TABLE IF NOT EXISTS lines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        route_summary TEXT NOT NULL,
        length_km REAL NOT NULL,
        color_hex TEXT NOT NULL,
        operating_hours TEXT NOT NULL,
        frequency TEXT NOT NULL
      )
    `);

    // Bảng nhà ga
    await runAsync(`
      CREATE TABLE IF NOT EXISTS stations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        line_id INTEGER NOT NULL,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        address TEXT NOT NULL,
        station_order INTEGER NOT NULL,
        is_active INTEGER DEFAULT 1,
        FOREIGN KEY (line_id) REFERENCES lines(id)
      )
    `);

    // Bảng người dùng
    await runAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        full_name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        verify_method TEXT DEFAULT 'gmail',
        is_verified INTEGER DEFAULT 1,
        role TEXT DEFAULT 'customer',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tự động bổ sung cột xác thực cho bảng users nếu dùng lại DB cũ
    const userCols = await allAsync("PRAGMA table_info(users)");
    const userColNames = userCols.map((c) => c.name);
    if (!userColNames.includes('email')) {
      await runAsync("ALTER TABLE users ADD COLUMN email TEXT");
    }
    if (!userColNames.includes('phone')) {
      await runAsync("ALTER TABLE users ADD COLUMN phone TEXT");
    }
    if (!userColNames.includes('verify_method')) {
      await runAsync("ALTER TABLE users ADD COLUMN verify_method TEXT DEFAULT 'gmail'");
    }
    if (!userColNames.includes('is_verified')) {
      await runAsync("ALTER TABLE users ADD COLUMN is_verified INTEGER DEFAULT 1");
    }

    // Bảng mã OTP xác thực tài khoản & đặt lại mật khẩu
    await runAsync(`
      CREATE TABLE IF NOT EXISTS otp_codes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        identifier TEXT NOT NULL,
        purpose TEXT NOT NULL,
        code TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Bảng vé đặt
    await runAsync(`
      CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_code TEXT UNIQUE NOT NULL,
        user_id INTEGER NOT NULL,
        line_id INTEGER NOT NULL,
        from_station_id INTEGER NOT NULL,
        to_station_id INTEGER NOT NULL,
        ticket_type TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        total_price INTEGER NOT NULL,
        travel_date TEXT,
        payment_method TEXT DEFAULT 'Tiền mặt',
        payment_status TEXT DEFAULT 'UNPAID',
        paid_at DATETIME,
        status TEXT DEFAULT 'ACTIVE',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (line_id) REFERENCES lines(id),
        FOREIGN KEY (from_station_id) REFERENCES stations(id),
        FOREIGN KEY (to_station_id) REFERENCES stations(id)
      )
    `);

    // Tự động bổ sung cột thanh toán cho bảng tickets nếu dùng lại DB cũ
    const ticketCols = await allAsync("PRAGMA table_info(tickets)");
    const colNames = ticketCols.map((c) => c.name);
    if (!colNames.includes('travel_date')) {
      await runAsync("ALTER TABLE tickets ADD COLUMN travel_date TEXT");
    }
    if (!colNames.includes('payment_method')) {
      await runAsync("ALTER TABLE tickets ADD COLUMN payment_method TEXT DEFAULT 'Tiền mặt'");
    }
    if (!colNames.includes('payment_status')) {
      await runAsync("ALTER TABLE tickets ADD COLUMN payment_status TEXT DEFAULT 'UNPAID'");
    }
    if (!colNames.includes('paid_at')) {
      await runAsync("ALTER TABLE tickets ADD COLUMN paid_at DATETIME");
    }

    // Seed tài khoản mặc định (khachhang / 123456 và admin / 123456)
    const adminExists = await getAsync("SELECT id FROM users WHERE username = ?", ['admin']);
    if (!adminExists) {
      await runAsync(
        "INSERT INTO users (username, password, full_name, email, phone, verify_method, is_verified, role) VALUES (?, ?, ?, ?, ?, 'gmail', 1, ?)",
        ['admin', hashPassword('123456'), 'Quản trị viên Hanoi Motre', 'admin@gmail.com', '0901234567', 'admin']
      );
    }
    const customerExists = await getAsync("SELECT id FROM users WHERE username = ?", ['khachhang']);
    if (!customerExists) {
      await runAsync(
        "INSERT INTO users (username, password, full_name, email, phone, verify_method, is_verified, role) VALUES (?, ?, ?, ?, ?, 'gmail', 1, ?)",
        ['khachhang', hashPassword('123456'), 'Nguyễn Văn An', 'khachhang@gmail.com', '0912345678', 'customer']
      );
    }

    // Chuyển mật khẩu cũ (plain text) sang dạng hash nếu có
    const allUsers = await allAsync("SELECT id, password FROM users");
    for (const u of allUsers) {
      if (!isHashed(u.password)) {
        await runAsync("UPDATE users SET password = ? WHERE id = ?", [hashPassword(u.password), u.id]);
      }
    }

    // Seed 2 tuyến Motre Hà Nội
    const lineCount = await getAsync("SELECT COUNT(*) as count FROM lines");
    if (lineCount.count === 0) {
      const line2A = await runAsync(
        "INSERT INTO lines (code, name, route_summary, length_km, color_hex, operating_hours, frequency) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ['2A', 'Tuyến số 2A: Cát Linh – Hà Đông', 'Cát Linh ↔ Yên Nghĩa (12 nhà ga)', 13.05, '#008B45', '05:30 - 22:00', '6 - 10 phút/chuyến']
      );
      const line3 = await runAsync(
        "INSERT INTO lines (code, name, route_summary, length_km, color_hex, operating_hours, frequency) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ['03', 'Tuyến số 3: Nhổn – Ga Hà Nội (Đoạn trên cao)', 'Nhổn ↔ Cầu Giấy (08 nhà ga)', 8.5, '#0072BC', '05:30 - 22:00', '6 - 10 phút/chuyến']
      );

      const stations2A = [
        [line2A.id, '2A-01', 'Ga Cát Linh', '167 Hào Nam, Đống Đa, Hà Nội', 1],
        [line2A.id, '2A-02', 'Ga La Thành', 'Đường Hoàng Cầu, Đống Đa, Hà Nội', 2],
        [line2A.id, '2A-03', 'Ga Thái Hà', 'Đường Láng, Đống Đa, Hà Nội', 3],
        [line2A.id, '2A-04', 'Ga Láng', 'Đường Láng, Đống Đa, Hà Nội', 4],
        [line2A.id, '2A-05', 'Ga Thượng Đình', 'Nguyễn Trãi, Thanh Xuân, Hà Nội', 5],
        [line2A.id, '2A-06', 'Ga Vành đai 3', 'Nguyễn Trãi, Thanh Xuân, Hà Nội', 6],
        [line2A.id, '2A-07', 'Ga Phùng Khoang', 'Trần Phú, Hà Đông, Hà Nội', 7],
        [line2A.id, '2A-08', 'Ga Văn Quán', 'Trần Phú, Hà Đông, Hà Nội', 8],
        [line2A.id, '2A-09', 'Ga Hà Đông', 'Quang Trung, Hà Đông, Hà Nội', 9],
        [line2A.id, '2A-10', 'Ga La Khê', 'Quang Trung, Hà Đông, Hà Nội', 10],
        [line2A.id, '2A-11', 'Ga Văn Khê', 'Quang Trung, Hà Đông, Hà Nội', 11],
        [line2A.id, '2A-12', 'Ga Yên Nghĩa', 'Bến xe Yên Nghĩa, Hà Đông, Hà Nội', 12]
      ];

      const stations3 = [
        [line3.id, '03-01', 'Ga Nhổn', 'Quốc lộ 32, Bắc Từ Liêm, Hà Nội', 1],
        [line3.id, '03-02', 'Ga Minh Khai', 'Quốc lộ 32, Bắc Từ Liêm, Hà Nội', 2],
        [line3.id, '03-03', 'Ga Phú Diễn', 'Hồ Tùng Mậu, Bắc Từ Liêm, Hà Nội', 3],
        [line3.id, '03-04', 'Ga Cầu Diễn', 'Hồ Tùng Mậu, Nam Từ Liêm, Hà Nội', 4],
        [line3.id, '03-05', 'Ga Lê Đức Thọ', 'Hồ Tùng Mậu, Cầu Giấy, Hà Nội', 5],
        [line3.id, '03-06', 'Ga Đại học Quốc gia', 'Xuân Thủy, Cầu Giấy, Hà Nội', 6],
        [line3.id, '03-07', 'Ga Chùa Hà', 'Cầu Giấy, Cầu Giấy, Hà Nội', 7],
        [line3.id, '03-08', 'Ga Cầu Giấy', 'Đường Cầu Giấy, Ba Đình, Hà Nội', 8]
      ];

      for (const st of [...stations2A, ...stations3]) {
        await runAsync(
          "INSERT INTO stations (line_id, code, name, address, station_order) VALUES (?, ?, ?, ?, ?)",
          st
        );
      }
    }
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

module.exports = {
  db,
  runAsync,
  getAsync,
  allAsync,
  initDatabase
};
