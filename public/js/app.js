// ---------- Menu Mobile (Hamburger) & Filter Mobile ----------
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    const open = navMenu.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.textContent = open ? '✕' : '☰';
  });
}

const filterToggle = document.getElementById('filterToggle');
const filterBody = document.getElementById('filterBody');
if (filterToggle && filterBody) {
  filterToggle.addEventListener('click', () => {
    const open = filterBody.classList.toggle('open');
    filterToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

// ---------- Favorit (disimpan di localStorage browser) ----------
const FAV_KEY = 'kosanku_favs';
const getFavs = () => {
  try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch { return []; }
};
const setFavs = (arr) => {
  localStorage.setItem(FAV_KEY, JSON.stringify(arr));
  syncFavUI();
};

function toggleFav(id) {
  const favs = getFavs();
  const idx = favs.indexOf(id);
  if (idx >= 0) favs.splice(idx, 1); else favs.push(id);
  setFavs(favs);
  if (document.getElementById('favResults')) loadFavPage();
}

function syncFavUI() {
  const favs = getFavs();
  const badge = document.getElementById('favCount');
  if (badge) { badge.textContent = favs.length; badge.hidden = favs.length === 0; }
  document.querySelectorAll('.fav-btn[data-id]').forEach((b) => {
    const on = favs.includes(b.dataset.id);
    b.classList.toggle('is-fav', on);
    b.textContent = on ? '♥' : '♡';
    b.title = on ? 'Hapus dari favorit' : 'Simpan ke favorit';
  });
  const detailBtn = document.getElementById('detailFavBtn');
  if (detailBtn) detailBtn.textContent = favs.includes(detailBtn.dataset.id) ? '♥ Tersimpan di Favorit' : '♡ Simpan ke Favorit';
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-fav-toggle]');
  if (btn) { e.preventDefault(); toggleFav(btn.dataset.id, btn); }
});

// ---------- Pencarian langsung tanpa reload (/cari) ----------
const filterForm = document.getElementById('filterForm');
const hasilWrap = document.getElementById('hasilWrap');
if (filterForm && hasilWrap) {
  let timer;
  const jalankanCari = async () => {
    const params = new URLSearchParams(new FormData(filterForm));
    history.replaceState(null, '', '/cari?' + params.toString());
    params.set('partial', '1');
    hasilWrap.style.opacity = '0.5';
    const res = await fetch('/cari?' + params.toString());
    hasilWrap.innerHTML = await res.text();
    hasilWrap.style.opacity = '1';
    const jumlah = hasilWrap.querySelector('[data-count]')?.dataset.count || '0';
    const sub = document.getElementById('cariCount');
    if (sub) sub.textContent = jumlah + ' kosan ditemukan';
    syncFavUI();
  };
  filterForm.addEventListener('change', jalankanCari);
  filterForm.addEventListener('submit', (e) => { e.preventDefault(); jalankanCari(); });
  const qInput = filterForm.querySelector('input[name="q"]');
  if (qInput) qInput.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(jalankanCari, 250); });
}

// ---------- Halaman Favorit (/favorit) ----------
async function loadFavPage() {
  const box = document.getElementById('favResults');
  if (!box) return;
  const favs = getFavs();
  const res = await fetch('/favorit?partial=1&ids=' + encodeURIComponent(favs.join(',')));
  box.innerHTML = await res.text();
  syncFavUI();
}
if (document.getElementById('favResults')) loadFavPage();

// ---------- Galeri Slider + Lightbox (/kosan/:id) ----------
const gallery = document.getElementById('kosGallery');
if (gallery) {
  const fotos = JSON.parse(gallery.dataset.fotos || '[]');
  const mainImg = document.getElementById('mainSlide');
  const count = document.getElementById('slideCount');
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lbImg');
  let idx = 0;

  const show = (i) => {
    if (!fotos.length) return;
    idx = (i + fotos.length) % fotos.length;
    if (mainImg) mainImg.src = fotos[idx];
    if (lbImg) lbImg.src = fotos[idx];
    if (count) count.textContent = `${idx + 1} / ${fotos.length}`;
  };
  gallery.querySelectorAll('[data-slide]').forEach((el) =>
    el.addEventListener('click', (e) => { e.stopPropagation(); show(el.dataset.slide === 'prev' ? idx - 1 : idx + 1); })
  );
  gallery.querySelectorAll('[data-index]').forEach((el) =>
    el.addEventListener('click', () => { show(Number(el.dataset.index)); if (lb && fotos.length) lb.classList.add('open'); })
  );
  if (lb) {
    lb.querySelector('.close').addEventListener('click', () => lb.classList.remove('open'));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.classList.remove('open'); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') lb.classList.remove('open');
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }
}

// ---------- Ubah cepat jumlah kamar di Kosan Saya (/saya) ----------
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-kamar-delta]');
  if (!btn) return;
  const wrap = btn.closest('.kamar-ctrl');
  const span = wrap.querySelector('span');
  const next = Math.max(0, Number(span.textContent) + Number(btn.dataset.kamarDelta));
  span.textContent = next;
  await fetch(wrap.dataset.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: 'kamarTersedia=' + next,
  });
});

syncFavUI();
