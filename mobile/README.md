# PosBunda Mobile

Aplikasi ini adalah aplikasi React Native/Expo yang dijalankan di perangkat
Android atau iPhone, bukan halaman website. Kode aplikasi ada di
[`App.js`](./App.js). Jalankan proyek ini dari VS Code menggunakan Expo Go.

## Persiapan pertama kali

1. Pasang [Node.js LTS](https://nodejs.org/) dan [Expo Go](https://expo.dev/go)
   di HP.
2. Buka folder proyek PosBunda di VS Code.
3. Buka terminal (**Terminal → New Terminal**), lalu masuk ke folder mobile:

   ```powershell
   cd mobile
   npm install
   ```

   Jalankan `npm install` lagi hanya jika dependensi proyek berubah.

## Menjalankan aplikasi di HP

1. Pastikan komputer dan HP terhubung ke jaringan Wi-Fi yang sama.
2. Di terminal VS Code yang berada di folder `mobile`, jalankan:

   ```powershell
   npx expo start
   ```

3. Tunggu QR code di terminal. Buka **Expo Go** di HP lalu pindai QR code
   tersebut. Aplikasi PosBunda akan terbuka sebagai aplikasi mobile.
4. Selama mengembangkan, biarkan terminal Expo tetap berjalan. Perubahan pada
   `mobile/App.js` akan dimuat ulang otomatis.

Jika jaringan kantor/rumah memblokir koneksi lokal, hentikan server Expo dengan
`Ctrl+C`, lalu jalankan `npx expo start --tunnel`. Tunnel ini hanya menghubungkan
Expo Go ke server pengembangan; server API PosBunda tetap harus bisa diakses
oleh HP.

## Menghubungkan ke server PosBunda

Agar login, jadwal, artikel, KMS, dan sinkronisasi data berfungsi, jalankan
server website/API dan MySQL di komputer:

1. Nyalakan **MySQL** dari XAMPP dan pastikan database `posbunda` sudah dibuat
   serta `.env.local` di folder utama proyek sudah dikonfigurasi.
2. Buka terminal VS Code kedua, kembali ke folder utama proyek, lalu jalankan:

   ```powershell
   npm run dev -- --hostname 0.0.0.0
   ```

3. Di Windows, jalankan `ipconfig` dan catat alamat **IPv4 Address** adaptor
   Wi-Fi komputer, misalnya `192.168.1.10`.
4. Di aplikasi HP, buka **Pengaturan** dan isi alamat server, misalnya:

   ```text
   http://192.168.1.10:3000
   ```

   Ganti alamat contoh dengan alamat IP komputer Anda. Jangan gunakan
   `localhost` atau menambahkan `/api`.
5. Buka tab **Data**, masuk sebagai Admin atau Petugas saat online, lalu
   sinkronkan data.

Jika Windows Firewall menampilkan permintaan izin, izinkan Node.js pada jaringan
privat. Untuk penggunaan di luar jaringan lokal, gunakan server PosBunda dengan
alamat HTTPS yang dapat diakses HP.

## Data offline dan keamanan

Balita, Pertumbuhan, Imunisasi, dan Data Ibu dapat dicatat saat offline dan
disinkronkan setelah tersambung kembali. Data kesehatan offline disimpan di
penyimpanan aplikasi pada HP dan tidak dienkripsi oleh aplikasi; token login
disimpan menggunakan penyimpanan aman perangkat. Gunakan kunci layar dan hindari
perangkat bersama.
