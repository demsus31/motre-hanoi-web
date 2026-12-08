const express = require('express');
const session = require('express-session');
const path = require('path');
const { initDatabase } = require('./config/database');
const webRoutes = require('./routes/web');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: 'hanoi-motre-secret-2026',
    resave: false,
    saveUninitialized: false
  })
);

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.currentPath = req.path;
  next();
});

app.use('/', webRoutes);

if (require.main === module) {
  initDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Hanoi Motre Web dang chay tai: http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Loi khoi tao database:', err);
    });
}

module.exports = app;
