// Area pemilik kosan ("Kosan Saya") — wajib login Google
const express = require('express');
const db = require('../db');
const H = require('../lib/helpers');
const upload = require('../lib/upload');

const router = express.Router();

router.use((req, res, next) => {
  if (!req.owner) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  next();
});

function milikSaya(req, res, next) {
  const k = db.get(req.params.id);
  if (!k || k.ownerId !== req.owner.id) {
    req.session.flash = { type: 'error', msg: 'Kosan tidak ditemukan.' };
    return res.redirect('/saya');
  }
  req.kosan = k;
  next();
}

router.get('/', (req, res) => {
  const list = db.byOwner(req.owner.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const stats = {
    total: list.length,
    tayang: list.filter((k) => k.status === 'approved').length,
    menunggu: list.filter((k) => k.status === 'pending').length,
    dilihat: list.reduce((s, k) => s + (k.views || 0), 0),
  };
  res.render('owner/index', { list, stats });
});

router.get('/pasang', (req, res) => {
  res.render('owner/form', { data: { whatsapp: req.owner.whatsapp, tipe: 'Putra', kamarTersedia: 1 }, errors: [], mode: 'baru' });
});

router.post('/pasang', upload.array('foto', 8), (req, res) => {
  const data = H.dataDariForm(req.body, req.files);
  const errors = H.validasi(data);
  if (errors.length) return res.status(400).render('owner/form', { data, errors, mode: 'baru' });
  db.create({ ...data, ownerId: req.owner.id, status: 'pending' });
  if (!req.owner.whatsapp) db.updateUser(req.owner.id, { whatsapp: data.whatsapp });
  req.session.flash = { type: 'success', msg: 'Kosan terkirim! Admin akan meninjau dalam 1×24 jam.' };
  res.redirect('/saya');
});

router.get('/kosan/:id/edit', milikSaya, (req, res) => {
  res.render('owner/form', { data: req.kosan, errors: [], mode: 'edit' });
});

router.post('/kosan/:id/edit', milikSaya, upload.array('foto', 8), (req, res) => {
  const data = H.dataDariForm(req.body, req.files, req.kosan);
  const errors = H.validasi(data);
  if (errors.length) return res.status(400).render('owner/form', { data: { ...req.kosan, ...data }, errors, mode: 'edit' });
  // Perubahan data utama perlu ditinjau ulang; ubah jumlah kamar saja tidak
  const utamaBerubah = ['nama', 'alamat', 'tipe', 'harga', 'deskripsi', 'whatsapp'].some((f) => String(data[f]) !== String(req.kosan[f])) || (req.files && req.files.length);
  const status = utamaBerubah || req.kosan.status === 'rejected' ? 'pending' : req.kosan.status;
  db.update(req.kosan.id, { ...data, status, alasanTolak: status === 'pending' ? '' : req.kosan.alasanTolak });
  req.session.flash = {
    type: 'success',
    msg: status === 'pending' && req.kosan.status !== 'pending' ? 'Perubahan disimpan dan dikirim ulang ke admin untuk ditinjau.' : 'Perubahan disimpan.',
  };
  res.redirect('/saya');
});

// Ubah cepat jumlah kamar tersedia (tanpa tinjauan ulang)
router.post('/kosan/:id/kamar', milikSaya, (req, res) => {
  const n = Math.max(0, parseInt(req.body.kamarTersedia, 10) || 0);
  db.update(req.kosan.id, { kamarTersedia: n });
  if (req.get('accept') && req.get('accept').includes('application/json')) return res.json({ ok: true, kamarTersedia: n });
  req.session.flash = { type: 'success', msg: 'Jumlah kamar diperbarui.' };
  res.redirect('/saya');
});

router.post('/kosan/:id/hapus', milikSaya, (req, res) => {
  db.remove(req.kosan.id);
  req.session.flash = { type: 'success', msg: `${req.kosan.nama} dihapus.` };
  res.redirect('/saya');
});

router.get('/profil', (req, res) => res.render('owner/profil', { errors: [] }));

router.post('/profil', (req, res) => {
  const whatsapp = String(req.body.whatsapp || '').replace(/[^\d+]/g, '');
  const name = String(req.body.name || '').trim();
  if (whatsapp && !/^(\+?62|0)\d{8,13}$/.test(whatsapp)) {
    return res.status(400).render('owner/profil', { errors: ['Nomor WhatsApp tidak valid.'] });
  }
  db.updateUser(req.owner.id, { whatsapp, name: name || req.owner.name });
  if (req.body.terapkan) db.byOwner(req.owner.id).forEach((k) => db.update(k.id, { whatsapp }));
  req.session.flash = { type: 'success', msg: 'Profil disimpan.' };
  res.redirect('/saya/profil');
});

module.exports = router;
