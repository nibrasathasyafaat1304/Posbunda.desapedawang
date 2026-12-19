import { NextResponse } from "next/server";
import { randomBytes, scrypt as _scrypt } from "crypto";
import { promisify } from "util";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { calculateAgeYears } from "@/lib/age";
import { synchronizeAgeGroups } from "@/lib/ageGroupTransfer";
import { getServerSession } from "@/lib/serverSession";















const scrypt = promisify(_scrypt);



const allowedTables = [
  "balita",
  "ibu",
  "pertumbuhan",
  "imunisasi",
  "jadwal",
  "users_mobile",
  "users",
  "riwayat_pelayanan",
  "pengaturan_stunting",
  "stunting_standar",
  "pengaturan",
  "setting_halaman_depan",
  "lansia",
  "praremaja",
  "remaja",
  "sekolah",
  "dewasa",
  "tk_paud",
] as const;
const allowedTableSet = new Set<string>(allowedTables);
const publicReadTables = new Set(["jadwal", "pengaturan", "setting_halaman_depan"]);
const petugasAllowedTables = new Set([
  "balita",
  "ibu",
  "pertumbuhan",
  "imunisasi",
  "jadwal",
  "users_mobile",
  "lansia",
  "praremaja",
  "remaja",
  "sekolah",
  "dewasa",
  "tk_paud",
]);
const petugasReadOnlyTables = new Set(["pengaturan_stunting"]);


function isAllowedTable(tabel: string) {
  return allowedTableSet.has(tabel);
}

async function checkTableAccess(
  request: Request,
  tabel: string,
  operation: "read" | "write" | "delete",
) {
  if (operation === "read" && publicReadTables.has(tabel)) return null;

  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan untuk mengakses data ini" },
        { status: 401 },
      );
    }
    if (
      session.role === "petugas_posyandu" &&
      !petugasAllowedTables.has(tabel) &&
      !(operation === "read" && petugasReadOnlyTables.has(tabel))
    ) {
      return NextResponse.json(
        { error: "Akses data ini tidak diizinkan untuk petugas" },
        { status: 403 },
      );
    }
    return null;
  } catch (error) {
    console.error(`Gagal memeriksa akses ${operation} tabel ${tabel}`, error);
    return NextResponse.json(
      { error: "Gagal memeriksa akses data" },
      { status: 500 },
    );
  }
}

async function ensureRiwayatPelayanan() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS riwayat_pelayanan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      jenis_pelayanan VARCHAR(50),
      keterangan TEXT,
      petugas_id INT,
      tanggal_pelayanan DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM riwayat_pelayanan LIKE 'balita_id'");
    if ((cols as any[]).length > 0) {
      await pool.query("ALTER TABLE riwayat_pelayanan DROP COLUMN balita_id");
    }
  } catch (e) {}
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM riwayat_pelayanan LIKE 'jadwal_id'");
    if ((cols as any[]).length > 0) {
      await pool.query("ALTER TABLE riwayat_pelayanan DROP COLUMN jadwal_id");
    }
  } catch (e) {}
}


async function ensurePengaturanStunting() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pengaturan_stunting (
      id INT AUTO_INCREMENT PRIMARY KEY,
      kode VARCHAR(50) UNIQUE,
      nama_aturan VARCHAR(100) NOT NULL,
      sumber VARCHAR(50) DEFAULT 'WHO',
      jenis VARCHAR(30) DEFAULT 'tb_u',
      usia_bulan_mulai INT DEFAULT 0,
      usia_bulan_akhir INT DEFAULT 60,
      jenis_kelamin ENUM('L','P','ALL') DEFAULT 'ALL',
      nilai_sd_m3 DECIMAL(6,2),
      nilai_sd_m2 DECIMAL(6,2),
      nilai_sd_m1 DECIMAL(6,2),
      nilai_sd0 DECIMAL(6,2),
      nilai_sd1 DECIMAL(6,2),
      nilai_sd2 DECIMAL(6,2),
      nilai_sd3 DECIMAL(6,2),
      keterangan TEXT,
      aktif TINYINT(1) DEFAULT 1,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [countRows] = await pool.query<any[]>(`SELECT COUNT(*) as cnt FROM pengaturan_stunting`);
    const cnt = countRows?.[0]?.cnt || 0;
    if (cnt === 0) {
      await pool.query(`
        INSERT IGNORE INTO pengaturan_stunting (kode,nama_aturan,sumber,jenis,usia_bulan_mulai,usia_bulan_akhir,jenis_kelamin,nilai_sd_m3,nilai_sd_m2,nilai_sd_m1,nilai_sd0,nilai_sd1,nilai_sd2,nilai_sd3,keterangan) VALUES
        ('WHO_TBU_L_0','TB/U Laki-laki 0 bulan','WHO','tb_u',0,0,'L',44.2,46.1,48.0,49.9,51.8,53.7,55.6,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_1','TB/U Laki-laki 1 bulan','WHO','tb_u',1,1,'L',48.9,50.8,52.8,54.7,56.7,58.6,60.6,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_2','TB/U Laki-laki 2 bulan','WHO','tb_u',2,2,'L',52.4,54.4,56.4,58.4,60.4,62.4,64.4,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_6','TB/U Laki-laki 6 bulan','WHO','tb_u',6,6,'L',61.2,63.3,65.5,67.6,69.8,71.9,74.0,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_12','TB/U Laki-laki 12 bulan','WHO','tb_u',12,12,'L',68.6,71.0,73.4,75.7,78.1,80.5,82.9,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_18','TB/U Laki-laki 18 bulan','WHO','tb_u',18,18,'L',74.3,76.9,79.4,82.0,84.5,87.1,89.6,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_24','TB/U Laki-laki 24 bulan','WHO','tb_u',24,24,'L',78.9,81.7,84.4,87.1,89.8,92.5,95.2,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_36','TB/U Laki-laki 36 bulan','WHO','tb_u',36,36,'L',85.7,88.7,91.7,94.7,97.7,100.7,103.7,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_48','TB/U Laki-laki 48 bulan','WHO','tb_u',48,48,'L',91.7,94.9,98.1,101.3,104.5,107.7,110.9,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_L_60','TB/U Laki-laki 60 bulan','WHO','tb_u',60,60,'L',97.4,100.7,104.0,107.3,110.6,113.9,117.2,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_0','TB/U Perempuan 0 bulan','WHO','tb_u',0,0,'P',43.6,45.4,47.3,49.1,51.0,52.9,54.7,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_1','TB/U Perempuan 1 bulan','WHO','tb_u',1,1,'P',47.8,49.8,51.7,53.7,55.6,57.6,59.5,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_2','TB/U Perempuan 2 bulan','WHO','tb_u',2,2,'P',51.0,53.0,55.0,57.1,59.1,61.1,63.2,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_6','TB/U Perempuan 6 bulan','WHO','tb_u',6,6,'P',58.9,61.2,63.5,65.7,68.0,70.3,72.5,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_12','TB/U Perempuan 12 bulan','WHO','tb_u',12,12,'P',66.8,68.9,71.0,73.1,75.2,77.3,79.4,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_18','TB/U Perempuan 18 bulan','WHO','tb_u',18,18,'P',72.5,74.9,77.2,79.6,81.9,84.3,86.6,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_24','TB/U Perempuan 24 bulan','WHO','tb_u',24,24,'P',77.5,80.0,82.5,85.0,87.5,90.0,92.5,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_36','TB/U Perempuan 36 bulan','WHO','tb_u',36,36,'P',85.0,88.0,90.9,93.9,96.9,99.9,102.9,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_48','TB/U Perempuan 48 bulan','WHO','tb_u',48,48,'P',91.2,94.4,97.6,100.8,104.0,107.2,110.4,'WHO Child Growth Standards 2006'),
        ('WHO_TBU_P_60','TB/U Perempuan 60 bulan','WHO','tb_u',60,60,'P',97.0,100.3,103.6,106.9,110.2,113.5,116.8,'WHO Child Growth Standards 2006')
      `);
    }
  } catch {
    
  }
}


async function ensureSettingHalamanDepan() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS setting_halaman_depan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      tipe ENUM('kepengurusan','kontak_darurat') NOT NULL,
      jabatan ENUM('ketua','sekretaris','bidan_desa') NULL,
      nama VARCHAR(100) NULL,
      kontak_nama VARCHAR(100) NULL,
      kontak_hp VARCHAR(30) NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  
  try {
    const [existing] = await pool.query<any[]>(
      `SELECT jabatan FROM setting_halaman_depan WHERE tipe = 'kepengurusan'`,
    );
    const have = new Set((existing ?? []).map((r) => r.jabatan));
    const needed = ["ketua", "sekretaris", "bidan_desa"].filter(
      (j) => !have.has(j),
    );
    if (needed.length > 0) {
      const values = needed
        .map(() => "('kepengurusan', ?, NULL)")
        .join(", ");
      const params = needed.flat();
      await pool.query(
        `INSERT INTO setting_halaman_depan (tipe, jabatan, nama) VALUES ${values}`,
        params,
      );
    }
  } catch {
    
  }
}


async function ensurePengaturan() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pengaturan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      alamat VARCHAR(255) NOT NULL DEFAULT 'Balai Desa Pedawang, Kec. Karanganyar',
      no_wa VARCHAR(50) NOT NULL DEFAULT '0812-0000-0000',
      email VARCHAR(100) NOT NULL DEFAULT 'posbunda.pedawang@gmail.com',
      jam_pelayanan VARCHAR(100) NOT NULL DEFAULT 'Senin – Jumat, 08:00 – 12:00 WIB',
      jadwal_rutin LONGTEXT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pengaturan' AND COLUMN_NAME = 'jadwal_rutin'`,
    );
    if (!cols || cols.length === 0) {
      await pool.query(`ALTER TABLE pengaturan ADD COLUMN jadwal_rutin LONGTEXT NULL`);
    }
  } catch {
    
  }
  try {
    const [countRows] = await pool.query<any[]>(`SELECT COUNT(*) as cnt FROM pengaturan`);
    const cnt = countRows?.[0]?.cnt || 0;
    if (cnt === 0) {
      await pool.query(`
        INSERT INTO pengaturan (id, alamat, no_wa, email, jam_pelayanan) VALUES
        (1, 'Balai Desa Pedawang, Kec. Karanganyar', '0812-0000-0000', 'posbunda.pedawang@gmail.com', 'Senin – Jumat, 08:00 – 12:00 WIB')
      `);
    }
  } catch {
    
  }
}


async function makeNullable(table: string, ...columns: string[]) {
  for (const column of columns) {
    try {
      const [cols] = await pool.query<any[]>(
        `SELECT COLUMN_TYPE, IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [table, column],
      );
      const col = cols?.[0];
      if (!col || col.IS_NULLABLE !== "NO") continue;
      const colType = col.COLUMN_TYPE || "";
      await pool.query(
        `ALTER TABLE \`${table}\` MODIFY COLUMN \`${column}\` ${colType} NULL`,
      );
    } catch {}
  }
}


async function ensureBalitaColumns() {
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'balita'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("petugas_id")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN petugas_id INT`);
    }
    if (!existing.has("jenis_kelamin")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN jenis_kelamin VARCHAR(10)`);
    } else {
      await pool.query(`ALTER TABLE balita MODIFY COLUMN jenis_kelamin VARCHAR(10)`);
    }
    if (!existing.has("lila")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN lila DECIMAL(6,2)`);
    }
    if (!existing.has("dipindahkan_ke")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN dipindahkan_ke VARCHAR(30) NULL`);
    }
    if (!existing.has("dipindahkan_pada")) {
      await pool.query(`ALTER TABLE balita ADD COLUMN dipindahkan_pada TIMESTAMP NULL`);
    }
    await makeNullable(
      "balita",
      "nik",
      "jenisKelamin",
      "jenis_kelamin",
      "tglLahir",
      "tgl_lahir",
      "alamat",
      "user_mobile_id",
      "petugas_id",
      "lila",
    );
  } catch {}
}


async function ensureRemajaTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS remaja (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100),
      nik VARCHAR(30),
      jenis_kelamin VARCHAR(10),
      tgl_lahir DATE,
      usia INT,
      tb DECIMAL(6,2),
      bb DECIMAL(6,2),
      tensi VARCHAR(20),
      lp DECIMAL(6,2),
      lla DECIMAL(6,2),
      tb_u VARCHAR(50),
      tbc VARCHAR(30),
      alamat TEXT,
      keterangan TEXT,
      petugas_id INT,
      dipindahkan_ke VARCHAR(30) NULL,
      dipindahkan_pada TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'remaja'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("nik")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN nik VARCHAR(30) NULL`);
    }
    if (!existing.has("jenis_kelamin")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN jenis_kelamin VARCHAR(10) NULL`);
    }
    if (!existing.has("tgl_lahir")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN tgl_lahir DATE NULL`);
    }
    if (!existing.has("keterangan")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN keterangan TEXT NULL`);
    }
    if (!existing.has("alamat")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN alamat TEXT NULL`);
    }
    if (!existing.has("usia")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN usia INT`);
    }
    if (!existing.has("tb")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN tb DECIMAL(6,2)`);
    }
    if (!existing.has("bb")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN bb DECIMAL(6,2)`);
    }
    if (!existing.has("tensi")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN tensi VARCHAR(20)`);
    }
    if (!existing.has("lp")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN lp DECIMAL(6,2)`);
    }
    if (!existing.has("lla")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN lla DECIMAL(6,2)`);
    }
    if (!existing.has("tb_u")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN tb_u VARCHAR(50)`);
    }
    if (!existing.has("tbc")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN tbc VARCHAR(30)`);
    }
    if (!existing.has("petugas_id")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN petugas_id INT NULL`);
    }
    if (!existing.has("dipindahkan_ke")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN dipindahkan_ke VARCHAR(30) NULL`);
    }
    if (!existing.has("dipindahkan_pada")) {
      await pool.query(`ALTER TABLE remaja ADD COLUMN dipindahkan_pada TIMESTAMP NULL`);
    }
  } catch {}
}

async function ensurePraremajaTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS praremaja (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100),
      nik VARCHAR(30),
      jenis_kelamin VARCHAR(10),
      tgl_lahir DATE,
      usia INT,
      tb DECIMAL(6,2),
      bb DECIMAL(6,2),
      tensi VARCHAR(20),
      lp DECIMAL(6,2),
      lla DECIMAL(6,2),
      tfu DECIMAL(6,2),
      tb_u VARCHAR(50),
      tbc VARCHAR(30),
      alamat TEXT,
      keterangan TEXT,
      petugas_id INT,
      dipindahkan_ke VARCHAR(30) NULL,
      dipindahkan_pada TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

async function ensureSekolahTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sekolah (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      nik VARCHAR(30),
      jenjang_sekolah VARCHAR(30) NOT NULL,
      jenis_kelamin VARCHAR(10),
      tgl_lahir DATE,
      usia INT,
      tb DECIMAL(6,2),
      bb DECIMAL(6,2),
      tensi VARCHAR(20),
      lp DECIMAL(6,2),
      lla DECIMAL(6,2),
      tbc VARCHAR(30),
      alamat TEXT,
      keterangan TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}


async function ensureImunisasiTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS imunisasi (
      id INT AUTO_INCREMENT PRIMARY KEY,
      balitaId INT NOT NULL,
      namaBalita VARCHAR(100) NOT NULL,
      jenis VARCHAR(50) NOT NULL,
      tanggal DATE NOT NULL,
      petugas VARCHAR(100) DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    await makeNullable("imunisasi", "petugas");
  } catch {}
}


async function ensurePertumbuhanTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pertumbuhan (
      id INT AUTO_INCREMENT PRIMARY KEY,
      balitaId INT,
      namaBalita VARCHAR(100),
      tanggal DATE,
      berat DECIMAL(6,2),
      tinggi DECIMAL(6,2),
      lingkarKepala DECIMAL(6,2),
      lila DECIMAL(6,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pertumbuhan'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("balitaId")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN balitaId INT`);
    }
    if (!existing.has("namaBalita")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN namaBalita VARCHAR(100)`);
    }
    if (!existing.has("tanggal")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN tanggal DATE`);
    }
    if (!existing.has("berat")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN berat DECIMAL(6,2)`);
    }
    if (!existing.has("tinggi")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN tinggi DECIMAL(6,2)`);
    }
    if (!existing.has("lingkarKepala")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN lingkarKepala DECIMAL(6,2)`);
    }
    if (!existing.has("lila")) {
      await pool.query(`ALTER TABLE pertumbuhan ADD COLUMN lila DECIMAL(6,2)`);
    }
  } catch {}
}


async function ensureLansiaTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lansia (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100),
      nik VARCHAR(30),
      jenis_kelamin VARCHAR(10),
      tgl_lahir DATE,
      usia INT,
      bb DECIMAL(6,2),
      tb DECIMAL(6,2),
      lila DECIMAL(6,2),
      lp DECIMAL(6,2),
      tensi VARCHAR(20),
      gula_darah DECIMAL(6,2),
      asam_urat DECIMAL(6,2),
      kolesterol DECIMAL(6,2),
      tbc VARCHAR(30),
      alamat TEXT,
      keterangan TEXT,
      petugas_id INT,
      dipindahkan_ke VARCHAR(30) NULL,
      dipindahkan_pada TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lansia'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("bb")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN bb DECIMAL(6,2)`);
    }
    if (!existing.has("usia")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN usia INT`);
    }
    if (!existing.has("tb")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN tb DECIMAL(6,2)`);
    }
    if (!existing.has("lp")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN lp DECIMAL(6,2)`);
    }
    if (!existing.has("tensi")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN tensi VARCHAR(20)`);
    }
    if (!existing.has("gula_darah")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN gula_darah DECIMAL(6,2)`);
    }
    if (!existing.has("asam_urat")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN asam_urat DECIMAL(6,2)`);
    }
    if (!existing.has("kolesterol")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN kolesterol DECIMAL(6,2)`);
    }
    if (!existing.has("nik")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN nik VARCHAR(30) NULL`);
    }
    if (!existing.has("jenis_kelamin")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN jenis_kelamin VARCHAR(10) NULL`);
    }
    if (!existing.has("tgl_lahir")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN tgl_lahir DATE NULL`);
    }
    if (!existing.has("lila")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN lila DECIMAL(6,2) NULL`);
    }
    if (!existing.has("tbc")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN tbc VARCHAR(30) NULL`);
    }
    if (!existing.has("keterangan")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN keterangan TEXT NULL`);
    }
    if (!existing.has("alamat")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN alamat TEXT NULL`);
    }
    if (!existing.has("petugas_id")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN petugas_id INT NULL`);
    }
    if (!existing.has("dipindahkan_ke")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN dipindahkan_ke VARCHAR(30) NULL`);
    }
    if (!existing.has("dipindahkan_pada")) {
      await pool.query(`ALTER TABLE lansia ADD COLUMN dipindahkan_pada TIMESTAMP NULL`);
    }
  } catch {}
}


async function ensureTkPaudTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tk_paud (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      nik VARCHAR(30),
      jenis_kelamin VARCHAR(10),
      tgl_lahir DATE,
      umur VARCHAR(50),
      jenjang VARCHAR(20) DEFAULT 'TK',
      nama_sekolah VARCHAR(100),
      nama_orang_tua VARCHAR(100),
      alamat TEXT,
      bb DECIMAL(6,2),
      tb DECIMAL(6,2),
      lila DECIMAL(6,2),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}


async function ensureDewasaTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS dewasa (
      id INT AUTO_INCREMENT PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      nik VARCHAR(30),
      usia INT,
      jenis_kelamin VARCHAR(10),
      tgl_lahir DATE,
      bb DECIMAL(6,2),
      tb DECIMAL(6,2),
      lp DECIMAL(6,2),
      tensi VARCHAR(20),
      gula_darah DECIMAL(6,2),
      asam_urat DECIMAL(6,2),
      kolesterol DECIMAL(6,2),
      tbc VARCHAR(30),
      alamat TEXT,
      lila DECIMAL(6,2),
      keterangan TEXT,
      petugas_id INT,
      dipindahkan_ke VARCHAR(30) NULL,
      dipindahkan_pada TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dewasa'`,
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has("tbc")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN tbc VARCHAR(30)`);
    }
    if (!existing.has("kolesterol")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN kolesterol DECIMAL(6,2) NULL`);
    }
    if (!existing.has("tgl_lahir")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN tgl_lahir DATE NULL`);
    }
    if (!existing.has("lila")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN lila DECIMAL(6,2) NULL`);
    }
    if (!existing.has("keterangan")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN keterangan TEXT NULL`);
    }
    if (!existing.has("petugas_id")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN petugas_id INT NULL`);
    }
    if (!existing.has("dipindahkan_ke")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN dipindahkan_ke VARCHAR(30) NULL`);
    }
    if (!existing.has("dipindahkan_pada")) {
      await pool.query(`ALTER TABLE dewasa ADD COLUMN dipindahkan_pada TIMESTAMP NULL`);
    }
  } catch {}
}


async function ensureIbuTable() {
  await pool.query(`ALTER TABLE ibu MODIFY COLUMN nik VARCHAR(30) NULL`);
  await pool.query(`ALTER TABLE ibu MODIFY COLUMN usia INT NULL`);
  const [cols] = await pool.query<any[]>(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ibu'`,
  );
  const existing = new Set(cols.map((column) => column.COLUMN_NAME));
  if (!existing.has("alamat")) {
    await pool.query(`ALTER TABLE ibu ADD COLUMN alamat TEXT NULL`);
  }
  const additionalColumns: Array<[string, string]> = [
    ["tgl_lahir", "DATE"],
    ["bb", "DECIMAL(6,2)"],
    ["tb", "DECIMAL(6,2)"],
    ["lila", "DECIMAL(6,2)"],
    ["lp", "DECIMAL(6,2)"],
    ["tfu", "DECIMAL(6,2)"],
    ["tensi", "VARCHAR(20)"],
    ["gula_darah", "DECIMAL(6,2)"],
    ["asam_urat", "DECIMAL(6,2)"],
    ["kolesterol", "DECIMAL(6,2)"],
    ["tbc", "VARCHAR(30)"],
    ["obat_obatan", "TEXT"],
  ];
  for (const [column, type] of additionalColumns) {
    if (!existing.has(column)) {
      await pool.query(`ALTER TABLE ibu ADD COLUMN \`${column}\` ${type} NULL`);
    }
  }
}


async function ensureUsersMobileTable() {
  try {
    await pool.query(`ALTER TABLE users_mobile MODIFY COLUMN alamat VARCHAR(255) NULL`);
    await pool.query(`ALTER TABLE users_mobile MODIFY COLUMN password VARCHAR(255) NULL`);
    await pool.query(`ALTER TABLE users_mobile MODIFY COLUMN no_hp VARCHAR(30) NULL`);
  } catch {}
}


async function ensureImunisasiTable2() {
  try {
    await pool.query(`ALTER TABLE imunisasi MODIFY COLUMN balitaId INT NULL`);
  } catch {}
}


async function ensureCreatedAtColumn(table: string) {
  const target = table === "stunting_standar" ? "pengaturan_stunting" : table;
  try {
    const [cols] = await pool.query<any[]>(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = 'created_at'`,
      [target],
    );
    if (!cols || cols.length === 0) {
      await pool.query(
        `ALTER TABLE \`${target}\` ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
      );
    }
  } catch {}
}


async function ensureTableByName(tabel: string) {
  if (tabel === "riwayat_pelayanan") await ensureRiwayatPelayanan();
  if (tabel === "balita") await ensureBalitaColumns();
  if (tabel === "pengaturan_stunting" || tabel === "stunting_standar") await ensurePengaturanStunting();
  if (tabel === "pengaturan") await ensurePengaturan();
  if (tabel === "setting_halaman_depan") await ensureSettingHalamanDepan();
  if (tabel === "lansia") await ensureLansiaTable();
  if (tabel === "praremaja") await ensurePraremajaTable();
  if (tabel === "remaja") await ensureRemajaTable();
  if (tabel === "sekolah") await ensureSekolahTable();
  if (tabel === "pertumbuhan") await ensurePertumbuhanTable();
  if (tabel === "tk_paud") await ensureTkPaudTable();
  if (tabel === "dewasa") await ensureDewasaTable();
  if (tabel === "ibu") await ensureIbuTable();
  if (tabel === "users_mobile") await ensureUsersMobileTable();
  if (tabel === "imunisasi") await ensureImunisasiTable2();
  await ensureCreatedAtColumn(tabel);
}

async function ensureAgeGroupTables() {
  await ensureBalitaColumns();
  await ensurePraremajaTable();
  await ensureRemajaTable();
  await ensureDewasaTable();
  await ensureLansiaTable();
  await ensurePertumbuhanTable();
  await synchronizeAgeGroups();
}

const ageGroupTables = new Set([
  "balita",
  "praremaja",
  "remaja",
  "dewasa",
  "lansia",
]);

type DatabaseColumn = RowDataPacket & {
  Field: string;
  Type: string;
  Null: "YES" | "NO";
  Default: unknown;
  Extra: string;
};

async function validateCrudFields(
  table: string,
  fields: Record<string, unknown>,
  isUpdate: boolean,
) {
  const [columns] = await pool.query<DatabaseColumn[]>(
    `SHOW COLUMNS FROM \`${table}\``,
  );
  const columnMap = new Map(columns.map((column) => [column.Field, column]));
  const unknownFields = Object.keys(fields).filter(
    (field) => !columnMap.has(field),
  );

  if (unknownFields.length > 0) {
    throw new CrudValidationError(
      `Kolom tidak tersedia pada tabel ${table}: ${unknownFields.join(", ")}`,
    );
  }

  for (const [field, value] of Object.entries(fields)) {
    const column = columnMap.get(field)!;
    const type = column.Type.toLowerCase();

    if (column.Extra.includes("auto_increment") || column.Extra.includes("GENERATED")) {
      throw new CrudValidationError(`Kolom ${field} tidak dapat diubah.`);
    }

    if (
      value === null &&
      column.Null === "NO" &&
      column.Default === null &&
      !column.Extra.includes("auto_increment")
    ) {
      throw new CrudValidationError(`Kolom ${field} wajib diisi.`);
    }

    if (
      value !== null &&
      /^(tinyint|smallint|mediumint|int|bigint|decimal|numeric|float|double)\b/.test(type) &&
      (typeof value !== "number" || !Number.isFinite(value))
    ) {
      throw new CrudValidationError(`Kolom ${field} harus berupa angka yang valid.`);
    }

    const lengthMatch = /^(?:var)?char\((\d+)\)/.exec(type);
    if (
      typeof value === "string" &&
      lengthMatch &&
      value.length > Number(lengthMatch[1])
    ) {
      throw new CrudValidationError(
        `Kolom ${field} maksimal ${lengthMatch[1]} karakter.`,
      );
    }
  }

  if (!isUpdate) {
    const missingRequired = columns.find(
      (column) =>
        column.Null === "NO" &&
        column.Default === null &&
        !column.Extra.includes("auto_increment") &&
        !column.Extra.includes("GENERATED") &&
        !(column.Field in fields),
    );
    if (missingRequired) {
      throw new CrudValidationError(
        `Kolom ${missingRequired.Field} wajib diisi.`,
      );
    }
  }
}

function getEnumOptions(type: string): string[] {
  const enumMatch = /^(?:enum|set)\((.*)\)$/i.exec(type);
  if (!enumMatch) return [];
  return Array.from(
    enumMatch[1].matchAll(/'((?:\\.|[^'])*)'/g),
    (match) => match[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\"),
  );
}

function isPrivateColumn(columnName: string): boolean {
  return /password|token|secret|salt|hash|api.?key/i.test(columnName);
}

class CrudValidationError extends Error {}

function isPositiveInteger(value: unknown): value is number {
  return (
    (typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tabel: string }> },
) {
  const { tabel } = await params;

  if (!isAllowedTable(tabel)) {
    return NextResponse.json({ error: "Tabel tidak ditemukan" }, { status: 404 });
  }

  const accessError = await checkTableAccess(request, tabel, "read");
  if (accessError) return accessError;

  try {
    if (new URL(request.url).searchParams.get("schema") === "1") {
      await ensureTableByName(tabel);
      const targetTable =
        tabel === "stunting_standar" ? "pengaturan_stunting" : tabel;
      const [columns] = await pool.query<DatabaseColumn[]>(
        `SHOW COLUMNS FROM \`${targetTable}\``,
      );
      const fields = columns
        .filter(
          (column) =>
            !isPrivateColumn(column.Field) &&
            !["id", "created_at", "updated_at", "deleted_at"].includes(
              column.Field.toLowerCase(),
            ) &&
            !column.Extra.includes("auto_increment") &&
            !column.Extra.includes("GENERATED"),
        )
        .map((column) => {
          const options = getEnumOptions(column.Type);
          return {
            name: column.Field,
            label: column.Field
              .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
              .replace(/_/g, " "),
            type: options.length
              ? "enum"
              : column.Type.toLowerCase().startsWith("date")
                ? "date"
                : column.Type.toLowerCase().startsWith("datetime") ||
                    column.Type.toLowerCase().startsWith("timestamp")
                  ? "datetime"
                  : column.Type,
            required:
              column.Null === "NO" &&
              column.Default === null &&
              !column.Extra.includes("auto_increment"),
            ...(options.length ? { options } : {}),
            ...(["pertumbuhan", "imunisasi"].includes(tabel) &&
            column.Field === "balitaId"
              ? { relation: "balita" }
              : {}),
          };
        });
      return NextResponse.json({ resource: tabel, fields });
    }

    if (tabel === "riwayat_pelayanan") {
      await ensureRiwayatPelayanan();
    }
    if (tabel === "balita") {
      await ensureBalitaColumns();
    }
    if (tabel === "pengaturan_stunting" || tabel === "stunting_standar") {
      await ensurePengaturanStunting();
      if (tabel === "stunting_standar") {
        const [rows] = await pool.query("SELECT * FROM pengaturan_stunting ORDER BY id DESC");
        return NextResponse.json(rows);
      }
    }
    if (tabel === "pengaturan") {
      await ensurePengaturan();
    }
    if (tabel === "setting_halaman_depan") {
      await ensureSettingHalamanDepan();
    }
    if (tabel === "lansia") {
      await ensureLansiaTable();
    }
    if (tabel === "ibu") {
      await ensureIbuTable();
    }
    if (tabel === "remaja") {
      await ensureRemajaTable();
    }
    if (tabel === "praremaja") {
      await ensurePraremajaTable();
    }
    if (tabel === "sekolah") {
      await ensureSekolahTable();
    }
    if (tabel === "dewasa") {
      await ensureDewasaTable();
    }
    if (tabel === "tk_paud") {
      await ensureTkPaudTable();
    }
    if (tabel === "pertumbuhan") {
      await ensurePertumbuhanTable();
    }
    if (tabel === "imunisasi") {
      await ensureImunisasiTable();
    }
    if (ageGroupTables.has(tabel)) {
      await ensureAgeGroupTables();
    }

    let query = ageGroupTables.has(tabel)
      ? `SELECT * FROM ${tabel} WHERE dipindahkan_ke IS NULL ORDER BY id DESC`
      : `SELECT * FROM ${tabel} ORDER BY id DESC`;

    if (tabel === "balita") {
      query = `
        SELECT b.*, COALESCE(u.nama_lengkap, b.namaIbu) as nama_orang_tua
        FROM balita b 
        LEFT JOIN users_mobile u ON b.user_mobile_id = u.id 
        WHERE b.dipindahkan_ke IS NULL
        ORDER BY b.id DESC
      `;
    }

    if (tabel === "imunisasi") {
      query = `
        SELECT i.*, COALESCE(p.nama_lengkap, i.petugas) AS nama_petugas,
               COALESCE(b.nama, i.namaBalita) AS balita_nama,
               pos.pos_tugas AS pos_tugas
        FROM imunisasi i
        LEFT JOIN petugas_posyandu p ON i.petugas = p.id
        LEFT JOIN balita b ON i.balitaId = b.id
        LEFT JOIN petugas_posyandu pos ON b.petugas_id = pos.id
        ORDER BY i.id DESC
      `;
    }

    if (tabel === "pertumbuhan") {
      query = `
        SELECT g.*, COALESCE(b.nama, g.namaBalita) AS balita_nama,
               p.pos_tugas AS pos_tugas
        FROM pertumbuhan g
        LEFT JOIN balita b ON g.balitaId = b.id
        LEFT JOIN petugas_posyandu p ON b.petugas_id = p.id
        ORDER BY g.id DESC
      `;
    }

    if (tabel === "riwayat_pelayanan") {
      query = `
        SELECT rp.*,
               p.nama_lengkap AS nama_petugas
        FROM riwayat_pelayanan rp
        LEFT JOIN petugas_posyandu p ON rp.petugas_id = p.id
        ORDER BY rp.id DESC
      `;
    }

    const [rows] = await pool.query(query);
    if (tabel === "users" || tabel === "users_mobile") {
      const safeRows = (rows as Record<string, unknown>[]).map((row) => {
        const { password: _password, ...rest } = row;
        return rest;
      });
      return NextResponse.json(safeRows);
    }
    return NextResponse.json(rows);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


export async function POST(
  request: Request,
  { params }: { params: Promise<{ tabel: string }> },
) {
  const { tabel } = await params;

  if (!isAllowedTable(tabel)) {
    return NextResponse.json({ error: "Tabel tidak ditemukan" }, { status: 404 });
  }

  const accessError = await checkTableAccess(request, tabel, "write");
  if (accessError) return accessError;

  try {
    const session = await getServerSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Login diperlukan untuk mengakses data ini" },
        { status: 401 },
      );
    }
    if (tabel === "riwayat_pelayanan") {
      await ensureRiwayatPelayanan();
    }
    if (tabel === "balita") {
      await ensureBalitaColumns();
    }
    if (tabel === "praremaja") {
      await ensurePraremajaTable();
    }
    if (tabel === "sekolah") {
      await ensureSekolahTable();
    }
    if (tabel === "pengaturan_stunting" || tabel === "stunting_standar") {
      await ensurePengaturanStunting();
    }
    if (tabel === "pengaturan") {
      await ensurePengaturan();
    }
    if (tabel === "setting_halaman_depan") {
      await ensureSettingHalamanDepan();
    }
    if (tabel === "lansia") {
      await ensureLansiaTable();
    }
    if (tabel === "ibu") {
      await ensureIbuTable();
    }
    if (tabel === "remaja") {
      await ensureRemajaTable();
    }
    if (tabel === "dewasa") {
      await ensureDewasaTable();
    }
    if (tabel === "tk_paud") {
      await ensureTkPaudTable();
    }
    if (tabel === "pertumbuhan") {
      await ensurePertumbuhanTable();
    }
    if (tabel === "imunisasi") {
      await ensureImunisasiTable();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Data harus berupa objek." }, { status: 400 });
    }
    const { id, ...fields } = body as Record<string, any>;
    if (id !== undefined && id !== null && id !== "" && !isPositiveInteger(id)) {
      return NextResponse.json({ error: "ID data tidak valid." }, { status: 400 });
    }

    if (tabel === "balita" && "nama_orang_tua" in fields) {
      delete (fields as any).nama_orang_tua;
    }

    if (tabel === "lansia" && session.role === "petugas_posyandu") {
      (fields as any).petugas_id = session.userId;
    }

    if (tabel === "balita") {
      const tgl = (fields as any).tglLahir ?? (fields as any).tgl_lahir;
      const umurAuto = hitungUmurTeks(tgl);
      if (umurAuto !== null) {
        (fields as any).umur = umurAuto;
      }
    }

    if (tabel === "tk_paud") {
      const umurAuto = hitungUmurTeks((fields as any).tgl_lahir);
      if (umurAuto !== null) {
        (fields as any).umur = umurAuto;
      }
    }

    if (tabel === "praremaja" || tabel === "remaja" || tabel === "dewasa") {
      const age = calculateAgeYears((fields as any).tgl_lahir);
      if (age === null) {
        return NextResponse.json(
          { error: "Tanggal lahir wajib diisi dengan tanggal yang valid dan tidak di masa depan." },
          { status: 400 },
        );
      }
      (fields as any).usia = age;
    }
    if (tabel === "sekolah" && (fields as any).tgl_lahir) {
      const age = calculateAgeYears((fields as any).tgl_lahir);
      if (age === null) {
        return NextResponse.json(
          { error: "Tanggal lahir sekolah tidak valid atau berada di masa depan." },
          { status: 400 },
        );
      }
      (fields as any).usia = age;
    }
    if (tabel === "ibu" && "tgl_lahir" in fields) {
      const birthDate = (fields as any).tgl_lahir;
      const age = calculateAgeYears(birthDate);
      if (birthDate && age === null) {
        return NextResponse.json(
          { error: "Tanggal lahir ibu tidak valid atau berada di masa depan." },
          { status: 400 },
        );
      }
      (fields as any).usia = age;
    }

    if (tabel === "dewasa" && (fields as any).usia !== undefined && (fields as any).usia !== null && (fields as any).usia !== "") {
      const usiaNum = Number((fields as any).usia);
      if (isNaN(usiaNum) || usiaNum < 0) {
        return NextResponse.json(
          { error: "Usia data dewasa tidak valid." },
          { status: 400 },
        );
      }
    }

    if (tabel === "lansia" && (fields as any).usia !== undefined && (fields as any).usia !== null && (fields as any).usia !== "") {
      const usiaNum = Number((fields as any).usia);
      if (isNaN(usiaNum) || usiaNum < 0) {
        return NextResponse.json(
          { error: "Usia data lansia tidak valid." },
          { status: 400 },
        );
      }
    }

    if (tabel === "imunisasi" || tabel === "pertumbuhan") {
      const selectedBalitaId = (fields as any).balitaId;
      const selectedBalitaName = (fields as any).namaBalita;
      let balitaRows: any[] = [];

      if (selectedBalitaId) {
        [balitaRows] = await pool.query<any[]>(
          `SELECT id, nama FROM balita WHERE id = ? LIMIT 1`,
          [selectedBalitaId],
        );
      } else if (selectedBalitaName) {
        [balitaRows] = await pool.query<any[]>(
          `SELECT id, nama FROM balita WHERE nama = ? LIMIT 1`,
          [selectedBalitaName],
        );
      }

      if (!balitaRows.length) {
        return NextResponse.json(
          { error: "Pilih balita yang valid." },
          { status: 400 },
        );
      }

      (fields as any).balitaId = balitaRows[0].id;
      (fields as any).namaBalita = balitaRows[0].nama;
    }

    if (tabel === "users") {
      if (typeof (fields as any).password === "string" && (fields as any).password.trim() !== "") {
        const salt = randomBytes(16).toString("hex");
        const derived = (await scrypt((fields as any).password, salt, 64)) as Buffer;
        (fields as any).password = `${salt}:${derived.toString("hex")}`;
      } else if (id) {
        delete (fields as any).password;
      }
    }

    if (tabel === "pertumbuhan") {
      if ((fields as any).berat === null || (fields as any).berat === undefined) (fields as any).berat = 0;
      if ((fields as any).tinggi === null || (fields as any).tinggi === undefined) (fields as any).tinggi = 0;

      const [existing] = await pool.query<any[]>(
        `SELECT id FROM ${tabel} WHERE namaBalita = ? AND tanggal = ?`,
        [(fields as any).namaBalita, (fields as any).tanggal],
      );
      const duplicate = (existing ?? []).find(
        (e) => String(e.id) !== String(id),
      );
      if (duplicate) {
        return NextResponse.json(
          {
            error: `Data pertumbuhan untuk "${(fields as any).namaBalita}" pada tanggal ${(fields as any).tanggal} sudah ada. Gunakan tanggal lain.`,
          },
          { status: 409 },
        );
      }
    }

    const targetTable = tabel === "stunting_standar" ? "pengaturan_stunting" : tabel;
    await validateCrudFields(
      targetTable,
      fields as Record<string, unknown>,
      id !== undefined && id !== null && id !== "",
    );

    const keys = Object.keys(fields);

    if (keys.length === 0) {
      return NextResponse.json({ error: "Data tidak boleh kosong" }, { status: 400 });
    }

    const values = Object.values(fields);

    if (id !== undefined && id !== null && id !== "") {
      const setClause = keys.map((key) => `\`${key}\` = ?`).join(", ");
      const query = `UPDATE ${targetTable} SET ${setClause} WHERE id = ?`;
      await pool.query(query, [...values, id]);
      return NextResponse.json({ message: "Data berhasil diperbarui" });
    }

    const columns = keys.map((key) => `\`${key}\``).join(", ");
    const placeholders = keys.map(() => "?").join(", ");
    const query = `INSERT INTO ${targetTable} (${columns}) VALUES (${placeholders})`;
    const [result] = await pool.query<ResultSetHeader>(query, values);
    return NextResponse.json({ message: "Data berhasil ditambahkan", id: result.insertId });
  } catch (error: unknown) {
    if (error instanceof CrudValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ER_DUP_ENTRY"
    ) {
      return NextResponse.json(
        { error: "Data duplikat tidak dapat disimpan." },
        { status: 409 },
      );
    }
    console.error(`Gagal menyimpan data tabel ${tabel}`, error);
    return NextResponse.json(
      { error: "Gagal menyimpan data ke database." },
      { status: 500 },
    );
  }
}


export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ tabel: string }> },
) {
  const { tabel } = await params;

  if (!isAllowedTable(tabel)) {
    return NextResponse.json({ error: "Tabel tidak ditemukan" }, { status: 404 });
  }

  const accessError = await checkTableAccess(request, tabel, "delete");
  if (accessError) return accessError;

  try {
    await ensureTableByName(tabel);
  } catch (error) {
    console.error(`Gagal menyiapkan tabel ${tabel} sebelum penghapusan`, error);
    return NextResponse.json(
      { error: "Database belum siap untuk menghapus data." },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const deleteAll = searchParams.get("all") === "true";

  if ((!id || !isPositiveInteger(id)) && !deleteAll) {
    return NextResponse.json({ error: "ID dibutuhkan" }, { status: 400 });
  }

  try {
    const targetTable = tabel === "stunting_standar" ? "pengaturan_stunting" : tabel;

    if (deleteAll) {
      const statusFilter = searchParams.get("status");
      const excludeId = searchParams.get("excludeId");

      let bodyIds: number[] | null = null;
      const rawBody = await request.text();
      if (rawBody.trim()) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawBody);
        } catch {
          return NextResponse.json(
            { error: "Format JSON untuk penghapusan tidak valid." },
            { status: 400 },
          );
        }
        if (
          !parsed ||
          typeof parsed !== "object" ||
          Array.isArray(parsed) ||
          !Array.isArray((parsed as { ids?: unknown }).ids)
        ) {
          return NextResponse.json(
            { error: "Daftar ID penghapusan tidak valid." },
            { status: 400 },
          );
        }
        const requestedIds = (parsed as { ids: unknown[] }).ids;
        if (!requestedIds.every(isPositiveInteger)) {
          return NextResponse.json(
            { error: "Semua ID yang akan dihapus harus berupa angka positif." },
            { status: 400 },
          );
        }
        bodyIds = [...new Set(requestedIds.map(Number))];
      }

      if (bodyIds !== null) {
        if (bodyIds.length === 0) {
          return NextResponse.json({
            message: "Tidak ada data yang dihapus",
            deleted: 0,
          });
        }
        const placeholders = bodyIds.map(() => "?").join(",");
        const [result] = await pool.query<ResultSetHeader>(
          `DELETE FROM ${targetTable} WHERE id IN (${placeholders})`,
          bodyIds,
        );
        return NextResponse.json({
          message: "Data terpilih berhasil dihapus",
          deleted: result.affectedRows,
        });
      }

      if (targetTable === "ibu" && statusFilter) {
        const [result] = await pool.query<ResultSetHeader>(
          `DELETE FROM ibu WHERE LOWER(status) = LOWER(?)`,
          [statusFilter],
        );
        return NextResponse.json({
          message: `Semua data ${statusFilter} berhasil dihapus`,
          deleted: result.affectedRows,
        });
      }

      if (targetTable === "users" && excludeId) {
        const [result] = await pool.query<ResultSetHeader>(
          `DELETE FROM users WHERE id <> ?`,
          [excludeId],
        );
        return NextResponse.json({
          message: "Semua data pengguna lain berhasil dihapus",
          deleted: result.affectedRows,
        });
      }

      const [result] = await pool.query<ResultSetHeader>(`DELETE FROM ${targetTable}`);
      return NextResponse.json({
        message: "Semua data berhasil dihapus",
        deleted: result.affectedRows,
      });
    }

    await pool.query(`DELETE FROM ${targetTable} WHERE id = ?`, [id]);
    return NextResponse.json({ message: "Data berhasil dihapus" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


function hitungUmurTeks(tgl: any): number | null {
  
  
  if (!tgl) return null;
  const today = new Date();
  const birthDate = new Date(tgl);
  if (isNaN(birthDate.getTime())) return null;
  let umur = today.getFullYear() - birthDate.getFullYear();
  const bulan = today.getMonth() - birthDate.getMonth();
  if (bulan < 0 || (bulan === 0 && today.getDate() < birthDate.getDate())) {
    umur--;
  }
  return umur >= 0 ? umur : null;
}