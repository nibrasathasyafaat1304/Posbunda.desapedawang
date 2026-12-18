# PosBunda — Landing Page & Admin Dashboard

Aplikasi web ringan (Next.js 14 + Tailwind) untuk **PosBunda**, aplikasi kesehatan balita dengan tujuan pencegahan stunting dan buku rekam Posyandu digital.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000

## Konfigurasi Database XAMPP

API CRUD menggunakan MySQL via `mysql2` dengan endpoint dinamis `GET/POST/DELETE /api/[tabel]`.

Pastikan file `.env.local` berisi:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=posbunda
```

Pastikan service MySQL XAMPP berjalan dan database `posbunda` tersedia.
Pastikan service MySQL XAMPP berjalan dan database `posbunda` tersedia.

## Database di Hostinger

1. Di hPanel buka **Databases → Remote MySQL**, tambahkan host `%` (Any Host) untuk database Anda, karena Vercel tidak memiliki IP tetap.
2. Isi environment variable di Vercel (Settings → Vars):
   - `DB_HOST` — host dari halaman Remote MySQL (mis. `srv123.hstgr.io` atau IP server), **bukan** `localhost`
   - `DB_PORT` — `3306`
   - `DB_USER` — mis. `u123456789_posbunda`
   - `DB_PASSWORD`
   - `DB_NAME` — mis. `u123456789_posbunda`
   - Opsional: `DB_SSL=true`, `DB_CONNECTION_LIMIT` (default 5)
3. Impor tabel dari folder `sql/` melalui phpMyAdmin Hostinger.
4. Cek koneksi di `/api/db-health` (`{"ok":true}` berarti berhasil).

## Login Admin

- URL: `/login`
- Akun admin dan petugas diverifikasi melalui database MySQL.
- Sesi login menggunakan cookie `HttpOnly` dan disimpan di tabel `posbunda_sessions`.
- Preferensi tema disimpan di tabel `posbunda_user_preferences`.

Pastikan akun admin dan petugas sudah tersedia di database sebelum login.

## Fitur Admin

- Dashboard ringkas (total balita, ibu, imunisasi, dsb)
- CRUD Data Balita, Ibu Hamil/Menyusui, Imunisasi, Pertumbuhan (Berat/Tinggi), Jadwal Posyandu
- CRUD Petugas Posyandu (nama_lengkap, profesi, no_hp, password, pos_tugas, foto_profil, status_aktif) dengan kompresi otomatis pada unggahan foto
- Laporan sederhana
- Pengaturan profil posyandu

## Modul Petugas Posyandu

Tabel `petugas_posyandu` dibuat otomatis oleh API pada permintaan pertama.
Jika ingin membuat manual, jalankan `sql/create_petugas_posyandu.sql` di phpMyAdmin.
Foto profil dikompres di sisi klien (maks. 800px, JPEG 70%) lalu disimpan sebagai file di `public/uploads` dan path-nya disimpan di kolom `foto_profil`.