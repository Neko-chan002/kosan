// Login dengan Google (OAuth 2.0) + mode demo bila Client ID belum diatur
const crypto = require('crypto');
const express = require('express');
const db = require('../db');

const router = express.Router();

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const BASE_URL = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'admin@kosanku.test')
  .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
const GOOGLE_AKTIF = !!(CLIENT_ID && CLIENT_SECRET);
const REDIRECT_URI = BASE_URL + '/auth/google/callback';

const isAdminUser = (u) => u && (u.role === 'admin' || ADMIN_EMAILS.includes(u.email.toLowerCase()));

// Selesaikan login setelah profil Google didapat (dipakai mode asli & demo)
function selesaikanLogin(req, res, profile) {
  const as = req.session.loginAs === 'admin' ? 'admin' : 'owner';
  const next = req.session.loginNext;
  delete req.session.loginAs;
  delete req.session.loginNext;
  delete req.session.oauthState;

  if (!profile.email || profile.email_verified === false) {
    req.session.flash = { type: 'error', msg: 'Email Google belum terverifikasi.' };
    return res.redirect(as === 'admin' ? '/admin/login' : '/login');
  }

  if (as === 'admin') {
    const calon = db.userByEmail(profile.email);
    const bolehAdmin = ADMIN_EMAILS.includes(profile.email.toLowerCase()) || (calon && calon.role === 'admin');
    if (!bolehAdmin || (calon && calon.blocked)) {
      req.session.flash = { type: 'error', msg: `Akun ${profile.email} tidak memiliki akses admin.` };
      return res.redirect('/admin/login');
    }
    const u = db.upsertUser(profile);
    if (u.role !== 'admin') db.updateUser(u.id, { role: 'admin' });
    req.session.adminId = u.id;
    req.session.flash = { type: 'success', msg: `Selamat datang, ${u.name.split(' ')[0]}!` };
    return res.redirect(next && next.startsWith('/admin') ? next : '/admin');
  }

  const existing = db.userByEmail(profile.email);
  if (existing && existing.blocked) {
    req.session.flash = { type: 'error', msg: 'Akun Anda diblokir oleh admin. Hubungi admin KosanKu.' };
    return res.redirect('/login');
  }
  const u = db.upsertUser(profile);
  req.session.ownerId = u.id;
  req.session.flash = { type: 'success', msg: `Halo, ${u.name.split(' ')[0]}! Anda berhasil masuk.` };
  res.redirect(next && next.startsWith('/') && !next.startsWith('//') ? next : '/saya');
}

// Mulai login: /auth/google?as=owner|admin&next=/...
router.get('/google', (req, res) => {
  req.session.loginAs = req.query.as === 'admin' ? 'admin' : 'owner';
  req.session.loginNext = typeof req.query.next === 'string' ? req.query.next : '';

  if (!GOOGLE_AKTIF) return res.redirect('/auth/demo');

  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params);
});

router.get('/google/callback', async (req, res) => {
  const gagal = (msg) => {
    req.session.flash = { type: 'error', msg };
    res.redirect(req.session.loginAs === 'admin' ? '/admin/login' : '/login');
  };
  if (req.query.error) return gagal('Login Google dibatalkan.');
  if (!req.query.state || req.query.state !== req.session.oauthState) return gagal('Sesi login kedaluwarsa, silakan coba lagi.');

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(req.query.code),
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });
    const token = await tokenRes.json();
    if (!token.access_token) throw new Error(token.error_description || 'Token tidak diterima');

    const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + token.access_token },
    });
    const info = await infoRes.json();
    selesaikanLogin(req, res, {
      googleId: info.sub,
      email: info.email,
      email_verified: info.email_verified,
      name: info.name,
      picture: info.picture,
    });
  } catch (e) {
    console.error('Login Google gagal:', e.message);
    gagal('Login Google gagal. Periksa pengaturan GOOGLE_CLIENT_ID / SECRET.');
  }
});

// ---------- Mode demo (tanpa Client ID) ----------
router.get('/demo', (req, res) => {
  if (GOOGLE_AKTIF) return res.redirect('/auth/google');
  const as = req.session.loginAs || 'owner';
  const akun = db.users().filter((u) => (as === 'admin' ? isAdminUser(u) : !isAdminUser(u)));
  res.render('auth/demo', { akun, as, layout: false });
});

router.post('/demo', (req, res) => {
  if (GOOGLE_AKTIF) return res.redirect('/auth/google');
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    req.session.flash = { type: 'error', msg: 'Email tidak valid.' };
    return res.redirect('/auth/demo');
  }
  const ada = db.userByEmail(email);
  const nama = String(req.body.name || '').trim() || (ada && ada.name) || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  selesaikanLogin(req, res, {
    email,
    name: nama,
    picture: (ada && ada.picture) || `https://ui-avatars.com/api/?name=${encodeURIComponent(nama)}&background=random&color=fff&bold=true`,
  });
});

module.exports = { router, GOOGLE_AKTIF, ADMIN_EMAILS, REDIRECT_URI, isAdminUser };
