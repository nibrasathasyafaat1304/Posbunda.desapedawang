-- Migrasi tabel petugas_posyandu untuk modul "Petugas Posyandu".
-- Jalankan di phpMyAdmin / MySQL pada database `posbunda`.
-- (Tabel juga dibuat otomatis oleh API bila belum ada.)

CREATE TABLE IF NOT EXISTS petugas_posyandu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_lengkap VARCHAR(100) NOT NULL,
  username VARCHAR(100) NULL,
  profesi VARCHAR(50),
  no_hp VARCHAR(20),
  password VARCHAR(255),
  pos_tugas VARCHAR(100),
  foto_profil VARCHAR(255),
  status_aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
