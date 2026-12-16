// Area admin — login Google terpisah di /admin/login
const express = require('express');
const db = require('../db');
const H = require('../lib/helpers');
const upload = require('../lib/upload');
const { ADMIN_EMAILS, isAdminUser } = require('./auth');

const router = express.Router();

router.get('/login', (req, res) => {
  if (req.admin) return res.redirect('/admin');
  res.render('admin/login', { adminDemo: ADMIN_EMAILS[0] });
});

router.post('/logout', (req, res) => {
  delete req.session.adminId;
  req.session.flash = { type: 'success', msg: 'Anda telah keluar dari panel admin.' };
  res.redirect('/admin/login');
});

router.use((req, res, next) => {
  if (!req.admin) return res.redirect('/admin/login');
  res.locals.pendingCount = db.all().filter((k) => k.status === 'pending').length;
  next();
});

const ownerName = (id) => (db.user(id) || {}).name || '—';

// ---------- Ringkasan ----------
router.get('/', (req, res) => {
  const semua = db.all();
  const users = db.users();
  const stats = {
    total: semua.length,
    pending: semua.filter((k) => k.status === 'pending').length,
    approved: semua.filter((k) => k.status === 'approved').length,
    rejected: semua.filter((k) => k.status === 'rejected').length,
    pemilik: users.filter((u) => !isAdminUser(u)).length,
    views: semua.reduce((s, k) => s + (k.views || 0), 0),
  };
  const perTipe = H.TIPE.map((t) => ({ t, n: semua.filter((k) => k.tipe === t && k.status === 'approved').length }));
  const antrean = semua.filter((k) => k.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const populer = semua.filter((k) => k.status === 'approved').sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
  const userBaru = users.filter((u) => !isAdminUser(u)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  res.render('admin/dashboard', { stats, perTipe, antrean, populer, userBaru, ownerName });
});

// ---------- Kelola kosan ----------
router.get('/kosan', (req, res) => {
  const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'semua';
  const q = String(req.query.q || '').trim().toLowerCase();
  const semua = db.all();
  const counts = { semua: semua.length };
  ['pending', 'approved', 'rejected'].forEach((s) => (counts[s] = semua.filter((k) => k.status === s).length));
  const list = semua
    .filter((k) => status === 'semua' || k.status === status)
    .filter((k) => !q || (k.nama + ' ' + k.alamat + ' ' + ownerName(k.ownerId)).toLowerCase().includes(q))
    .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || b.createdAt.localeCompare(a.createdAt));
  res.render('admin/kosan', { list, status, counts, q: req.query.q || '', ownerName });
});

router.get('/kosan/baru', (req, res) => {
  const pemilik = db.users().filter((u) => !isAdminUser(u));
  res.render('admin/form', { data: { status: 'approved', kamarTersedia: 1 }, errors: [], mode: 'baru', pemilik });
});

router.post('/kosan/baru', upload.array('foto', 8), (req, res) => {
  const pemilik = db.users().filter((u) => !isAdminUser(u));
  const data = H.dataDariForm(req.body, req.files);
  data.status = ['pending', 'approved', 'rejected'].includes(req.body.status) ? req.body.status : 'approved';
  data.ownerId = db.user(req.body.ownerId) ? req.body.ownerId : req.admin.id;
  const errors = H.validasi(data);
  if (errors.length) return res.status(400).render('admin/form', { data, errors, mode: 'baru', pemilik });
  db.create(data);
  req.session.flash = { type: 'success', msg: 'Kosan berhasil ditambahkan.' };
  res.redirect('/admin/kosan');
});

router.get('/kosan/:id/edit', (req, res) => {
  const k = db.get(req.params.id);
  if (!k) return res.redirect('/admin/kosan');
  const pemilik = db.users().filter((u) => !isAdminUser(u) || u.id === k.ownerId);
  res.render('admin/form', { data: k, errors: [], mode: 'edit', pemilik });
});

router.post('/kosan/:id/edit', upload.array('foto', 8), (req, res) => {
  const lama = db.get(req.params.id);
  if (!lama) return res.redirect('/admin/kosan');
  const pemilik = db.users().filter((u) => !isAdminUser(u) || u.id === lama.ownerId);
  const data = H.dataDariForm(req.body, req.files, lama);
  data.status = ['pending', 'approved', 'rejected'].includes(req.body.status) ? req.body.status : lama.status;
  data.ownerId = db.user(req.body.ownerId) ? req.body.ownerId : lama.ownerId;
  const errors = H.validasi(data);
  if (errors.length) return res.status(400).render('admin/form', { data: { ...lama, ...data }, errors, mode: 'edit', pemilik });
  db.update(lama.id, data);
  req.session.flash = { type: 'success', msg: 'Perubahan disimpan.' };
  res.redirect('/admin/kosan');
});

router.post('/kosan/:id/status', (req, res) => {
  const k = db.get(req.params.id);
  const s = req.body.status;
  if (k && ['pending', 'approved', 'rejected'].includes(s)) {
    db.update(k.id, { status: s, alasanTolak: s === 'rejected' ? String(req.body.alasan || '').trim() || 'Data belum memenuhi ketentuan.' : '' });
    req.session.flash = {
      type: 'success',
      msg: { approved: `${k.nama} disetujui dan kini tampil di pencarian.`, rejected: `${k.nama} ditolak.`, pending: `${k.nama} disembunyikan dari pencarian.` }[s],
    };
  }
  res.redirect(req.get('referer') || '/admin/kosan');
});

router.post('/kosan/:id/hapus', (req, res) => {
  const k = db.get(req.params.id);
  if (k) db.remove(k.id);
  req.session.flash = { type: 'success', msg: k ? `${k.nama} dihapus.` : 'Data tidak ditemukan.' };
  res.redirect(req.get('referer') && !req.get('referer').includes('/edit') ? req.get('referer') : '/admin/kosan');
});

// ---------- Kelola pengguna ----------
router.get('/pengguna', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const semua = db.all();
  const list = db
    .users()
    .filter((u) => !q || (u.name + ' ' + u.email).toLowerCase().includes(q))
    .map((u) => ({
      ...u,
      isAdmin: isAdminUser(u),
      superAdmin: ADMIN_EMAILS.includes(u.email.toLowerCase()),
      jumlahKosan: semua.filter((k) => k.ownerId === u.id).length,
      tayang: semua.filter((k) => k.ownerId === u.id && k.status === 'approved').length,
    }))
    .sort((a, b) => b.isAdmin - a.isAdmin || b.createdAt.localeCompare(a.createdAt));
  res.render('admin/pengguna', { list, q: req.query.q || '' });
});

router.get('/pengguna/:id', (req, res) => {
  const u = db.user(req.params.id);
  if (!u) return res.redirect('/admin/pengguna');
  const kosan = db.byOwner(u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.render('admin/pengguna-detail', { u, kosan, isAdmin: isAdminUser(u), superAdmin: ADMIN_EMAILS.includes(u.email.toLowerCase()) });
});

router.post('/pengguna/:id/aksi', (req, res) => {
  const u = db.user(req.params.id);
  const aksi = req.body.aksi;
  const back = req.get('referer') || '/admin/pengguna';
  if (!u) return res.redirect('/admin/pengguna');
  if (u.id === req.admin.id) {
    req.session.flash = { type: 'error', msg: 'Anda tidak bisa mengubah akun Anda sendiri.' };
    return res.redirect(back);
  }
  if (ADMIN_EMAILS.includes(u.email.toLowerCase()) && aksi !== 'unblock') {
    req.session.flash = { type: 'error', msg: 'Admin utama (dari ADMIN_EMAILS) tidak bisa diubah dari sini.' };
    return res.redirect(back);
  }
  const pesan = {
    block: [{ blocked: true }, `${u.name} diblokir. Kosannya disembunyikan dari pencarian.`],
    unblock: [{ blocked: false }, `${u.name} diaktifkan kembali.`],
    makeAdmin: [{ role: 'admin' }, `${u.name} sekarang admin.`],
    removeAdmin: [{ role: 'owner' }, `Akses admin ${u.name} dicabut.`],
  }[aksi];
  if (pesan) {
    db.updateUser(u.id, pesan[0]);
    req.session.flash = { type: 'success', msg: pesan[1] };
  }
  res.redirect(back);
});

module.exports = router;
