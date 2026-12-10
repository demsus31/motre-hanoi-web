const express = require('express');
const session = require('express-session');
const path = require('path');
const { initDatabase } = require('./config/database');
const webRoutes = require('./routes/web');

const app = express();
const PORT = process.env.PORT || 3000;
const isVercel = Boolean(process.env.VERCEL);

app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'hanoi-motre-secret-2026',
    resave: false,
    saveUninitialized: false,
    proxy: true,
    cookie: {
      httpOnly: true,
      secure: isVercel,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

// Dam bao DB da duoc khoi tao (ke ca khi Vercel import module.exports = app)
app.use(async (req, res, next) => {
  try {
    await initDatabase();
    next();
  } catch (err) {
    next(err);
  }
});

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