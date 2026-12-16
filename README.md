# KosanKu

Website info kosan sekitar Cisaranten, Bandung. Dibuat dengan Node.js + Express + EJS.

## Menjalankan

```bash
npm install
npm start
```

Buka http://localhost:3000

## Halaman

| Akses | URL | Keterangan |
|---|---|---|
| Publik | `/` | Beranda, pencarian cepat, statistik, dan kosan terbaru |
| Publik | `/cari` | Pencarian langsung tanpa reload, filter, dan urutkan |
| Publik | `/favorit` | Kosan favorit yang disimpan pengguna |
| Publik | `/kosan/:id` | Detail kosan, galeri slider + lightbox, peta, tombol WhatsApp |
| Publik | `/bantuan` | Panduan pencari dan pemilik kosan |
| Pemilik | `/login` | Halaman login Google khusus pemilik kosan |
| Pemilik | `/saya` | Kelola kosan sendiri, ubah sisa kamar (+/−), lihat status |
| Pemilik | `/saya/pasang` | Pasang kosan baru (maksimal 8 foto) |
| Pemilik | `/saya/profil` | Profil Google, nomor WhatsApp utama, dan keluar |
| Admin | `/admin/login` | Halaman login Google khusus admin (terpisah) |
| Admin | `/admin` | Ringkasan, antrean persetujuan, dan statistik |
| Admin | `/admin/kosan` | Setujui, tolak (dengan alasan), edit, atau hapus kosan |
| Admin | `/admin/pengguna` | Kelola pemilik & admin (blokir/aktifkan, ubah peran) |

## Login Google (Mode Demo vs Google Asli)

Secara bawaan aplikasi berjalan dalam **mode demo Google** sehingga bisa langsung dicoba tanpa konfigurasi:
- Pemilik demo: `pemilik@kosanku.test`, `sari.wulandari@kosanku.test`, `dedi.kurnia@kosanku.test` (atau tulis email baru)
- Admin demo: `admin@kosanku.test`

Untuk memakai **Login Google sungguhan**:
1. Buka [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**.
2. Buat **OAuth client ID** bertipe **Web application**.
3. Isi **Authorized redirect URI** dengan:
   `http://localhost:3000/auth/google/callback`
4. Jalankan server dengan environment variable berikut:
   ```powershell
   $env:GOOGLE_CLIENT_ID="isi-client-id-anda"
   $env:GOOGLE_CLIENT_SECRET="isi-client-secret-anda"
   $env:ADMIN_EMAILS="email-admin@gmail.com"
   npm start
   ```

Data tersimpan di `data/db.json` (otomatis dibuat dengan 15 kosan contoh). Hapus file tersebut untuk reset data.
