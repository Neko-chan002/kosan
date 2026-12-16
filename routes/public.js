const express = require('express');
const db = require('../db');
const H = require('../lib/helpers');

const router = express.Router();

router.get('/', (req, res) => {
  const publik = db.publik().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const tampilSemua = req.query.semua === '1';
  const terbaru = tampilSemua ? publik : publik.slice(0, 6);
  const termurah = publik.reduce((m, k) => (!m || k.harga < m ? k.harga : m), 0);
  const ownerName = (id) => (db.user(id) || {}).name || 'Pemilik';
  res.render('home', { terbaru, tampilSemua, total: publik.length, termurah, totalPemilik: new Set(publik.map((k) => k.ownerId)).size, ownerName });
});

// Halaman pencarian. ?partial=1 → hanya daftar hasil (untuk pencarian langsung tanpa reload)
router.get('/cari', (req, res) => {
  const { hasil, filter } = H.filterKosan(db.publik(), req.query);
  if (req.query.partial) return res.render('partials/hasil', { hasil });
  res.render('cari', { hasil, filter });
});

// Favorit disimpan di browser (localStorage); server hanya merender kartu dari daftar id
router.get('/favorit', (req, res) => {
  const ids = H.toArray(req.query.ids);
  const publik = db.publik();
  const hasil = ids.map((id) => publik.find((k) => k.id === id)).filter(Boolean);
  if (req.query.partial) return res.render('partials/hasil', { hasil, kosongFavorit: true });
  res.render('favorit');
});

router.get('/kosan/:id', (req, res) => {
  const k = db.get(req.params.id);
  const bolehLihat = k && (k.status === 'approved' || req.admin || (req.owner && req.owner.id === k.ownerId));
  if (!bolehLihat) return res.status(404).render('404');
  const pemilik = db.user(k.ownerId);
  if (pemilik && pemilik.blocked && !req.admin) return res.status(404).render('404');

  if (k.status === 'approved' && !(req.owner && req.owner.id === k.ownerId)) {
    req.session.dilihat = req.session.dilihat || [];
    if (!req.session.dilihat.includes(k.id)) {
      db.addView(k.id);
      req.session.dilihat.push(k.id);
    }
  }
  const mirip = db
    .publik()
    .filter((x) => x.id !== k.id)
    .map((x) => ({ x, skor: (x.tipe === k.tipe ? 2 : 0) + (Math.abs(x.harga - k.harga) <= 250000 ? 1 : 0) }))
    .sort((a, b) => b.skor - a.skor)
    .slice(0, 3)
    .map((o) => o.x);

  res.render('detail', {
    k,
    pemilik,
    mirip,
    wa: H.waLink(k.whatsapp, `Halo ${pemilik ? pemilik.name.split(' ')[0] : ''}, saya lihat ${k.nama} di KosanKu. Apakah masih ada kamar kosong?`),
    preview: k.status !== 'approved',
  });
});

router.get('/bantuan', (req, res) => res.render('bantuan'));

// Jalan pintas lama
router.get('/pasang', (req, res) => res.redirect('/saya/pasang'));

// Halaman login pemilik (terpisah)
router.get('/login', (req, res) => {
  if (req.owner) return res.redirect(typeof req.query.next === 'string' ? req.query.next : '/saya');
  res.render('auth/login', { next: typeof req.query.next === 'string' ? req.query.next : '' });
});

router.post('/logout', (req, res) => {
  delete req.session.ownerId;
  req.session.flash = { type: 'success', msg: 'Anda telah keluar.' };
  res.redirect('/');
});

module.exports = router;
