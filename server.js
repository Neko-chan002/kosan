const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');
const H = require('./lib/helpers');
const auth = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 3000;
app.set('trust proxy', 1);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
if (process.env.VERCEL) {
  app.use('/uploads', express.static('/tmp/kosanku-uploads'));
}
app.use(
  session({
    name: 'kosanku.sid',
    secret: process.env.SESSION_SECRET || 'kosanku-rahasia-ganti-ini',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 }, // 7 hari
  })
);

// Data yang tersedia di semua view
app.use((req, res, next) => {
  const owner = req.session.ownerId && db.user(req.session.ownerId);
  const admin = req.session.adminId && db.user(req.session.adminId);
  // keluarkan otomatis jika akun diblokir / dicabut aksesnya
  if (owner && owner.blocked) delete req.session.ownerId;
  if (admin && (admin.blocked || !auth.isAdminUser(admin))) delete req.session.adminId;
  req.owner = owner && !owner.blocked ? owner : null;
  req.admin = admin && !admin.blocked && auth.isAdminUser(admin) ? admin : null;

  Object.assign(res.locals, H, {
    owner: req.owner,
    admin: req.admin,
    path: req.path,
    query: req.query,
    googleAktif: auth.GOOGLE_AKTIF,
    flash: req.session.flash || null,
  });
  delete req.session.flash;
  next();
});

app.use('/auth', auth.router);
app.use('/', require('./routes/public'));
app.use('/saya', require('./routes/owner'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).render('404'));
app.use((err, req, res, next) => {
  console.error(err);
  const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 5 MB.' : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'Maksimal 8 foto.' : 'Terjadi kesalahan. Silakan coba lagi.';
  req.session.flash = { type: 'error', msg };
  res.redirect(req.get('referer') || '/');
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`KosanKu berjalan di http://localhost:${PORT}`);
    console.log(auth.GOOGLE_AKTIF ? `Login Google AKTIF (redirect: ${auth.REDIRECT_URI})` : 'Login Google mode DEMO (isi GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET di .env untuk mengaktifkan)');
  });
}

module.exports = app;
