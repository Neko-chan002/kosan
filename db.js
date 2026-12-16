// Penyimpanan sederhana berbasis file JSON (data/db.json)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const IS_VERCEL = !!process.env.VERCEL;
const FILE = IS_VERCEL ? '/tmp/kosanku-db.json' : path.join(__dirname, 'data', 'db.json');
const ROOT_UPLOADS = IS_VERCEL ? '/tmp/kosanku-uploads' : path.join(__dirname, 'public', 'uploads');

function seed() {
  const hari = 86400000;
  const now = Date.now();
  const avatar = (nama, warna) =>
    `https://ui-avatars.com/api/?name=${encodeURIComponent(nama)}&background=${warna}&color=fff&bold=true`;

  const users = [
    { id: 'u-admin', email: 'admin@kosanku.test', name: 'Admin KosanKu', picture: avatar('Admin KosanKu', '127a62'), role: 'admin' },
    { id: 'u-budi', email: 'pemilik@kosanku.test', name: 'Budi Santoso', picture: avatar('Budi Santoso', '3b82f6'), role: 'owner', whatsapp: '081234567890' },
    { id: 'u-sari', email: 'sari.wulandari@kosanku.test', name: 'Sari Wulandari', picture: avatar('Sari Wulandari', 'db2777'), role: 'owner', whatsapp: '082198765432' },
    { id: 'u-dedi', email: 'dedi.kurnia@kosanku.test', name: 'Dedi Kurnia', picture: avatar('Dedi Kurnia', 'f59e0b'), role: 'owner', whatsapp: '085722223333' },
  ].map((u, i) => ({ blocked: false, googleId: null, createdAt: new Date(now - (40 - i) * hari).toISOString(), lastLogin: null, ...u }));

  let n = 0;
  const k = (ownerId, nama, alamat, tipe, harga, fasilitas, kamarTersedia, deskripsi, extra = {}) => {
    n++;
    const owner = users.find((u) => u.id === ownerId);
    return {
      id: 'kosan-' + n,
      ownerId,
      nama,
      alamat,
      tipe,
      harga,
      fasilitas,
      kamarTersedia,
      whatsapp: owner.whatsapp,
      deskripsi,
      foto: [`/img/kosan-${n}.jpg`, `/img/kamarmandi-${n}.jpg`, `/img/lingkungan-${n}.jpg`],
      status: 'approved',
      alasanTolak: '',
      views: Math.floor(Math.random() * 180) + 10,
      createdAt: new Date(now - n * 1.7 * hari).toISOString(),
      ...extra,
    };
  };

  const kosan = [
    k('u-budi', 'Kost Contoh A', 'Jl. Cisaranten Kulon No. 12, Bandung', 'Campur', 700000, ['wifi', 'listrik', 'parkir', 'kasur', 'lemari'], 3,
      'WiFi dan listrik sudah termasuk, parkiran motor luas, kamar mandi di luar kamar. Dekat warung makan dan minimarket.'),
    k('u-sari', 'Kost Contoh B', 'Jl. Cisaranten Endah No. 5, Bandung', 'Putri', 900000, ['wifi', 'kmdalam', 'kasur', 'lemari', 'cctv'], 2,
      'Kosan khusus putri, lingkungan tenang dan aman dengan CCTV 24 jam. Kamar mandi dalam di setiap kamar.'),
    k('u-dedi', 'Kost Contoh C', 'Jl. Cisaranten Bina Harapan No. 8, Bandung', 'Putra', 500000, ['parkir', 'kasur'], 5,
      'Kosan putra hemat untuk mahasiswa, tersedia parkir motor, kamar mandi luar bersih.'),
    k('u-budi', 'Kost Melati Residence', 'Jl. Cisaranten Wetan No. 21, Bandung', 'Putri', 1250000, ['wifi', 'listrik', 'kmdalam', 'ac', 'kasur', 'lemari', 'laundry', 'cctv'], 1,
      'Kamar full furnished ber-AC, laundry 2x seminggu, akses kartu, cocok untuk karyawati.'),
    k('u-sari', 'Griya Mawar', 'Jl. Arcamanik Endah No. 3, Bandung', 'Campur', 850000, ['wifi', 'parkir', 'dapur', 'kasur', 'lemari'], 4,
      'Dapur bersama lengkap dengan kulkas dan kompor, parkir motor dan mobil terbatas.'),
    k('u-dedi', 'Kost Pak Haji Cisaranten', 'Gg. Masjid Al-Ikhlas No. 2, Cisaranten Kidul, Bandung', 'Putra', 600000, ['listrik', 'parkir', 'kasur', 'lemari'], 2,
      'Lingkungan agamis, dekat masjid. Listrik termasuk, air PDAM lancar.'),
    k('u-budi', 'Arcamanik Exclusive Kost', 'Jl. AH Nasution No. 120, Bandung', 'Campur', 1800000, ['wifi', 'listrik', 'kmdalam', 'ac', 'kasur', 'lemari', 'laundry', 'cctv', 'parkir'], 2,
      'Kost eksklusif dekat jalan raya, water heater, smart TV, kebersihan kamar setiap hari.'),
    k('u-sari', 'Kost Anggrek Putri', 'Jl. Cisaranten Kulon Gg. Sukamaju No. 7, Bandung', 'Putri', 750000, ['wifi', 'kasur', 'lemari', 'dapur'], 3,
      'Suasana kekeluargaan, ibu kos ramah, dapur bersama bersih.'),
    k('u-dedi', 'Wisma Biru', 'Jl. Pacuan Kuda No. 15, Bandung', 'Putra', 950000, ['wifi', 'listrik', 'kmdalam', 'parkir', 'kasur'], 0,
      'Kamar luas 3x4, kamar mandi dalam, parkir motor beratap. Saat ini penuh, silakan tanya waiting list.'),
    k('u-budi', 'Kost Hijau Asri', 'Jl. Cisaranten Endah Raya No. 40, Bandung', 'Campur', 650000, ['wifi', 'parkir', 'kasur'], 6,
      'Banyak pepohonan, udara sejuk, harga bersahabat untuk mahasiswa.'),
    k('u-sari', 'Rumah Kost Bunda', 'Jl. Golf Barat No. 9, Arcamanik, Bandung', 'Putri', 1100000, ['wifi', 'listrik', 'kmdalam', 'kasur', 'lemari', 'laundry'], 2,
      'Sudah termasuk laundry dan listrik, jam malam 22.00, aman dan nyaman.'),
    k('u-dedi', 'Kost Sederhana 88', 'Jl. Cisaranten Kidul No. 88, Bandung', 'Putra', 450000, ['parkir'], 4,
      'Pilihan paling hemat di Cisaranten, kamar kosongan.'),
    k('u-budi', 'Kost Baru Cempaka', 'Jl. Cisaranten Wetan No. 3, Bandung', 'Campur', 1000000, ['wifi', 'kmdalam', 'ac', 'kasur'], 5,
      'Bangunan baru 2026, kamar ber-AC, kamar mandi dalam.', { views: 24, createdAt: new Date(now - 3 * 3600000).toISOString() }),
    k('u-dedi', 'Kost Dedi Baru', 'Jl. Arcamanik No. 1, Bandung', 'Putra', 550000, ['parkir', 'wifi'], 3,
      'Kosan baru dibuka dekat jalan utama.', { views: 18, createdAt: new Date(now - 26 * 3600000).toISOString() }),
    k('u-sari', 'Kost Asri Cisaranten', 'Jl. Cisaranten Kulon No. 45, Bandung', 'Putri', 800000, ['wifi', 'parkir', 'kasur', 'lemari'], 2,
      'Kosan putri nyaman dan bersih, dekat minimarket dan halte.', { views: 31, createdAt: new Date(now - 50 * 3600000).toISOString() }),
  ];

  return { users, kosan };
}

function load() {
  if (!fs.existsSync(FILE)) {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(seed(), null, 2));
  }
  const d = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  if (!d.users) return seed(); // format lama → buat ulang
  return d;
}

let data = load();
const save = () => fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
save();

function hapusFoto(list) {
  (list || []).forEach((f) => {
    if (!String(f || '').startsWith('/uploads/')) return;
    const rel = String(f).replace(/^\/?uploads\/?/, '');
    const p = path.join(ROOT_UPLOADS, rel);
    if (p.startsWith(ROOT_UPLOADS)) fs.rm(p, { force: true }, () => {});
  });
}

module.exports = {
  // ---------- users ----------
  users: () => data.users.slice(),
  user: (id) => data.users.find((u) => u.id === id),
  userByEmail: (email) => data.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase()),
  upsertUser(profile) {
    let u = this.userByEmail(profile.email);
    if (!u) {
      u = { id: 'u-' + crypto.randomUUID().slice(0, 8), role: 'owner', blocked: false, whatsapp: '', createdAt: new Date().toISOString() };
      data.users.push(u);
    }
    Object.assign(u, {
      email: profile.email,
      name: profile.name || u.name || profile.email.split('@')[0],
      picture: profile.picture || u.picture || '',
      googleId: profile.googleId || u.googleId || null,
      lastLogin: new Date().toISOString(),
    });
    save();
    return u;
  },
  updateUser(id, patch) {
    const u = this.user(id);
    if (u) Object.assign(u, patch), save();
    return u;
  },

  // ---------- kosan ----------
  all: () => data.kosan.slice(),
  get: (id) => data.kosan.find((k) => k.id === id),
  byOwner: (ownerId) => data.kosan.filter((k) => k.ownerId === ownerId),
  publik() {
    const blocked = new Set(data.users.filter((u) => u.blocked).map((u) => u.id));
    return data.kosan.filter((k) => k.status === 'approved' && !blocked.has(k.ownerId));
  },
  create(k) {
    const item = { id: crypto.randomUUID(), views: 0, alasanTolak: '', createdAt: new Date().toISOString(), ...k };
    data.kosan.push(item);
    save();
    return item;
  },
  update(id, patch) {
    const k = this.get(id);
    if (!k) return null;
    const dibuang = (k.foto || []).filter((f) => patch.foto && !patch.foto.includes(f));
    Object.assign(k, patch, { updatedAt: new Date().toISOString() });
    save();
    hapusFoto(dibuang);
    return k;
  },
  addView(id) {
    const k = this.get(id);
    if (k) (k.views = (k.views || 0) + 1), save();
  },
  remove(id) {
    const k = this.get(id);
    data.kosan = data.kosan.filter((x) => x.id !== id);
    save();
    hapusFoto(k && k.foto);
  },
};
