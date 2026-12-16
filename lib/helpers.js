// Konstanta & fungsi bantu yang dipakai di seluruh aplikasi
const FASILITAS = {
  wifi: 'WiFi',
  listrik: 'Listrik termasuk',
  parkir: 'Parkir motor',
  kmdalam: 'Kamar mandi dalam',
  ac: 'AC',
  kasur: 'Kasur',
  lemari: 'Lemari',
  dapur: 'Dapur bersama',
  laundry: 'Laundry',
  cctv: 'CCTV',
};
const TIPE = ['Putra', 'Putri', 'Campur'];
const HARGA_OPSI = [500000, 750000, 1000000, 1500000, 2000000];
const SORT_OPSI = { terbaru: 'Terbaru', termurah: 'Harga termurah', termahal: 'Harga termahal', populer: 'Paling dilihat' };
const STATUS_LABEL = { pending: 'Menunggu', approved: 'Tayang', rejected: 'Ditolak' };

const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const toArray = (v) => (v === undefined || v === '' ? [] : Array.isArray(v) ? v : String(v).split(','));

function ringkasFasilitas(k, max = 4) {
  const list = k.fasilitas.slice(0, max).map((f) => (f === 'wifi' || f === 'ac' || f === 'cctv' ? FASILITAS[f] : (FASILITAS[f] || '').toLowerCase()));
  if (!k.fasilitas.includes('kmdalam') && list.length < max) list.push('kamar mandi luar');
  const s = list.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1) + (k.fasilitas.length > max ? ', …' : '');
}

function waktuLalu(iso) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return 'baru saja';
  if (d < 3600) return Math.floor(d / 60) + ' menit lalu';
  if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
  if (d < 86400 * 30) return Math.floor(d / 86400) + ' hari lalu';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function waLink(nomor, pesan) {
  const wa = String(nomor).replace(/^0/, '62').replace(/^\+/, '');
  return `https://wa.me/${wa}${pesan ? '?text=' + encodeURIComponent(pesan) : ''}`;
}

function filterKosan(list, query) {
  const tipe = query.tipe || 'Semua';
  const harga = parseInt(query.harga, 10) || 0;
  const fasilitas = toArray(query.fasilitas).filter((f) => FASILITAS[f]);
  const q = String(query.q || '').trim().toLowerCase();
  const sort = SORT_OPSI[query.sort] ? query.sort : 'terbaru';

  const hasil = list
    .filter((k) => tipe === 'Semua' || k.tipe === tipe)
    .filter((k) => !harga || k.harga <= harga)
    .filter((k) => fasilitas.every((f) => k.fasilitas.includes(f)))
    .filter((k) => !q || (k.nama + ' ' + k.alamat + ' ' + k.deskripsi).toLowerCase().includes(q));

  const sorter = {
    terbaru: (a, b) => b.createdAt.localeCompare(a.createdAt),
    termurah: (a, b) => a.harga - b.harga,
    termahal: (a, b) => b.harga - a.harga,
    populer: (a, b) => (b.views || 0) - (a.views || 0),
  }[sort];
  return { hasil: hasil.sort(sorter), filter: { tipe, harga, fasilitas, q, sort } };
}

function dataDariForm(body, files, lama = {}) {
  const fotoBaru = (files || []).map((f) => '/uploads/' + f.filename);
  const fotoLama = toArray(body.fotoLama).filter((f) => (lama.foto || []).includes(f)); // foto lama yang tetap dipertahankan
  return {
    nama: String(body.nama || '').trim(),
    alamat: String(body.alamat || '').trim(),
    tipe: TIPE.includes(body.tipe) ? body.tipe : 'Campur',
    harga: parseInt(String(body.harga).replace(/\D/g, ''), 10) || 0,
    kamarTersedia: Math.max(0, parseInt(body.kamarTersedia, 10) || 0),
    fasilitas: toArray(body.fasilitas).filter((f) => FASILITAS[f]),
    whatsapp: String(body.whatsapp || '').replace(/[^\d+]/g, ''),
    deskripsi: String(body.deskripsi || '').trim(),
    foto: [...fotoLama, ...fotoBaru].slice(0, 8),
  };
}

function validasi(d) {
  const err = [];
  if (!d.nama) err.push('Nama kosan wajib diisi.');
  if (!d.alamat) err.push('Alamat wajib diisi.');
  if (!d.harga) err.push('Harga per bulan wajib diisi.');
  if (!/^(\+?62|0)\d{8,13}$/.test(d.whatsapp)) err.push('Nomor WhatsApp tidak valid (contoh: 081234567890).');
  return err;
}

module.exports = {
  FASILITAS, TIPE, HARGA_OPSI, SORT_OPSI, STATUS_LABEL,
  rupiah, toArray, ringkasFasilitas, waktuLalu, waLink, filterKosan, dataDariForm, validasi,
};
