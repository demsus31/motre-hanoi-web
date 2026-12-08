function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session || !req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).send('Bạn không có quyền truy cập trang Quản trị (Admin)!');
  }
  next();
}

module.exports = { requireLogin, requireAdmin };
