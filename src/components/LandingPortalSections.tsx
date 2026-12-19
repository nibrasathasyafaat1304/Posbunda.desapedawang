"use client";

import AOS from "aos";
import "aos/dist/aos.css";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MapPin,
  PhoneCall,
  Users,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Baby,
  Syringe,
  LineChart,
  X,
  Clock,
  ShieldAlert,
  HeartHandshake,
  Utensils,
  Activity,
} from "lucide-react";
import KmsOnlineForm from "@/components/KmsOnlineForm";
import {
  formatRentangJam,
  getJadwalKategoriLabel,
  resolveJadwalKategori,
  type JadwalKategori,
} from "@/lib/jadwalRutin";

type PetugasItem = {
  id: number;
  nama_lengkap: string;
  profesi?: string;
  no_hp?: string;
  pos_tugas?: string;
  foto_profil?: string;
  status_aktif?: number;
};

type StrukturItem = {
  id?: number;
  jabatan: string;
  nama: string;
};

type JadwalItem = {
  id_jadwal: number;
  nama_kegiatan: string;
  kategori?: string;
  tanggal: string;
  jam?: string;
  jam_selesai?: string;
  lokasi?: string;
  keterangan?: string;
};

type ArtikelItem = {
  id: number | string;
  judul_artikel: string;
  jenis_artikel?: string;
  isi_artikel?: string;
  keterangan_artikel?: string;
  gambar_artikel?: string;
  nama_penginput?: string;
};

const defaultEdukasi: ArtikelItem[] = [
  {
    id: "edu-1",
    judul_artikel: "Panduan Pencegahan Stunting pada 1.000 Hari Pertama Kehidupan",
    jenis_artikel: "Pencegahan Stunting",
    keterangan_artikel:
      "Langkah praktis mencegah stunting sejak kehamilan hingga anak berusia 2 tahun.",
    isi_artikel:
      "Stunting terjadi akibat kekurangan gizi kronis dan infeksi berulang pada 1.000 hari pertama kehidupan (HPK). Pencegahan dimulai sejak ibu hamil dengan rutin mengonsumsi Tablet Tambah Darah (TTD), makan makanan bergizi seimbang tinggi protein hewani, melakukan pemeriksaan kehamilan minimal 6 kali, serta memberikan ASI eksklusif 6 bulan dan MPASI bergizi setelahnya. Pastikan juga anak rutin ditimbang dan diukur tinggi badannya setiap bulan di Posyandu.",
    nama_penginput: "Tim Kesehatan PosBunda",
  },
  {
    id: "edu-2",
    judul_artikel: "Resep MPASI Bergizi: Bubur Hati Ayam & Telur Puyuh (6–12 Bulan)",
    jenis_artikel: "Resep MPASI",
    keterangan_artikel:
      "Menu MPASI kaya protein hewani dan zat besi untuk mendukung tinggi & berat badan optimal.",
    isi_artikel:
      "Bahan: 2 sdm beras putih, 30 gr hati ayam cincang halus, 2 butir telur puyuh, 1 sdm wortel parut, 1 sdt minyak kelapa/mentega, dan 250 ml kaldu ayam tanpa garam berlebih. Cara membuat: Masak beras bersama kaldu hingga menjadi bubur lembut. Masukkan hati ayam, telur puyuh kocok, dan wortel parut. Aduk hingga matang sempurna, tambahkan minyak kelapa saat hangat, lalu saring atau sesuaikan tekstur sesuai usia bayi.",
    nama_penginput: "Kader Gizi PosBunda",
  },
  {
    id: "edu-3",
    judul_artikel: "Jadwal Imunisasi Dasar Lengkap Anak (0–18 Bulan)",
    jenis_artikel: "Jadwal Imunisasi",
    keterangan_artikel:
      "Daftar imunisasi wajib pemerintah untuk melindungi bayi dari penyakit berbahaya.",
    isi_artikel:
      "• Usia 0–24 jam: Hepatitis B (HB-0)\n• Usia 1 bulan: BCG dan Polio Tetes 1\n• Usia 2 bulan: DPT-HB-Hib 1, Polio Tetes 2, PCV 1, Rotavirus 1\n• Usia 3 bulan: DPT-HB-Hib 2, Polio Tetes 3, PCV 2, Rotavirus 2\n• Usia 4 bulan: DPT-HB-Hib 3, Polio Tetes 4, Polio Suntik (IPV), Rotavirus 3\n• Usia 9 bulan: Campak-Rubella (MR)\n• Usia 18 bulan: Booster DPT-HB-Hib dan Campak-Rubella.",
    nama_penginput: "Bidan Desa Pedawang",
  },
  {
    id: "edu-4",
    judul_artikel: "Tips Kesehatan Ibu Hamil: Nutrisi, Istirahat & Tanda Bahaya",
    jenis_artikel: "Kesehatan Ibu Hamil",
    keterangan_artikel:
      "Menjaga kesehatan ibu dan perkembangan janin agar persalinan berjalan aman dan lancar.",
    isi_artikel:
      "Ibu hamil dianjurkan makan dengan porsi cukup yang mengandung karbohidrat, protein hewani/nabati, sayur, buah, serta minum air putih minimal 8–10 gelas sehari. Konsumsi Tablet Tambah Darah (TTD) setiap hari untuk mencegah anemia, cukup tidur, dan lakukan senam hamil ringan. Segera hubungi Bidan Desa apabila mengalami perdarahan, bengkak hebat pada wajah/kaki, sakit kepala berat, atau gerakan janin berkurang.",
    nama_penginput: "Bidan Desa Pedawang",
  },
];

const JADWAL_ICON_STYLES: Record<
  JadwalKategori,
  { icon: typeof Baby; color: string; bg: string }
> = {
  balita: {
    icon: Baby,
    color: "text-emerald-600",
    bg: "bg-emerald-50 dark:bg-emerald-950/40",
  },
  imunisasi: {
    icon: Syringe,
    color: "text-sky-600",
    bg: "bg-sky-50 dark:bg-sky-950/40",
  },
  ibu: {
    icon: HeartHandshake,
    color: "text-rose-600",
    bg: "bg-rose-50 dark:bg-rose-950/40",
  },
  lansia: {
    icon: Activity,
    color: "text-amber-600",
    bg: "bg-amber-50 dark:bg-amber-950/40",
  },
  umum: {
    icon: CalendarDays,
    color: "text-violet-600",
    bg: "bg-violet-50 dark:bg-violet-950/40",
  },
};

export default function LandingPortalSections({
  alamatPosyandu,
  noWaPosyandu,
}: {
  alamatPosyandu: string;
  noWaPosyandu: string;
}) {
  const [petugas, setPetugas] = useState<PetugasItem[]>([]);
  const [struktur, setStruktur] = useState<StrukturItem[]>([]);
  const [settingError, setSettingError] = useState("");
  const [kontakDarurat, setKontakDarurat] = useState<{
    nama: string;
    hp: string;
  }>({ nama: "", hp: "" });
  const [jadwal, setJadwal] = useState<JadwalItem[]>([]);
  const [artikel, setArtikel] = useState<ArtikelItem[]>([]);
  const [selectedArtikel, setSelectedArtikel] = useState<ArtikelItem | null>(null);
  const [upcomingIndex, setUpcomingIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  
  const [calDate, setCalDate] = useState(() => new Date());

  useEffect(() => {
    AOS.init({
      once: false,
      mirror: true,
      duration: 800,
      easing: "ease-out-quart",
      anchorPlacement: "top-bottom",
    });
    AOS.refresh();
  }, []);

  useEffect(() => {
    fetch("/api/petugas", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setPetugas(d.filter((p) => p.status_aktif !== 0)))
      .catch(() => {});

    const loadLandingSettings = async () => {
      try {
        const response = await fetch("/api/setting_halaman_depan", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("Gagal membaca pengaturan halaman depan dari server.");
        }
        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("Format pengaturan halaman depan tidak sesuai.");
        }
        const strukt = data
          .filter((r: any) => r.tipe === "kepengurusan")
          .map((r: any) => ({
            id: r.id,
            jabatan: r.jabatan,
            nama: r.nama || "",
          }));

        const seen = new Set<string>();
        const uniqueStruktur = strukt.filter((s) => {
          if (seen.has(s.jabatan)) return false;
          seen.add(s.jabatan);
          return true;
        });

        setStruktur(
          uniqueStruktur.sort(
            (a, b) =>
              ["ketua", "sekretaris", "bidan_desa"].indexOf(a.jabatan) -
              ["ketua", "sekretaris", "bidan_desa"].indexOf(b.jabatan),
          ),
        );
        const k = data.find((r: any) => r.tipe === "kontak_darurat");
        if (k) {
          setKontakDarurat({
            nama: k.kontak_nama || "",
            hp: k.kontak_hp || "",
          });
        }
        setSettingError("");
      } catch (error) {
        console.error("Gagal membaca pengaturan landing page", error);
        setSettingError("Pengaturan halaman depan belum dapat dimuat dari server.");
      }
    };

    loadLandingSettings();

    fetch("/api/jadwal", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setJadwal(d))
      .catch(() => {});

    fetch("/api/artikel", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => Array.isArray(d) && setArtikel(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    AOS.refresh();
  }, [petugas, struktur, kontakDarurat, jadwal, artikel]);

  const bidanDarurat = useMemo(() => {
    return {
      nama: kontakDarurat.nama || "Bidan Desa Pedawang",
      noHp: kontakDarurat.hp || noWaPosyandu,
    };
  }, [kontakDarurat, noWaPosyandu]);

  const displayedArtikel = useMemo(() => {
    if (artikel.length === 0) return defaultEdukasi;
    const merged = [...artikel];
    for (const def of defaultEdukasi) {
      if (merged.length >= 6) break;
      merged.push(def);
    }
    return merged;
  }, [artikel]);

  
  const calYear = calDate.getFullYear();
  const calMonth = calDate.getMonth();
  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const monthLabel = calDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  const jadwalByDay = useMemo(() => {
    const map: Record<number, JadwalItem[]> = {};
    jadwal.forEach((j) => {
      const d = new Date(j.tanggal);
      if (
        !isNaN(d.getTime()) &&
        d.getFullYear() === calYear &&
        d.getMonth() === calMonth
      ) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(j);
      }
    });
    return map;
  }, [jadwal, calYear, calMonth]);

  const upcomingJadwal = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const ts = todayStart.getTime();
    return jadwal
      .filter((item) => {
        const d = new Date(item.tanggal);
        const dayStart = isNaN(d.getTime())
          ? 0
          : new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        return dayStart >= ts;
      })
      .sort((a, b) => {
        const ta = new Date(a.tanggal).getTime();
        const tb = new Date(b.tanggal).getTime();
        if (ta !== tb) return ta - tb;
        return String(a.jam || "").localeCompare(String(b.jam || ""));
      });
  }, [jadwal]);
  const activeUpcomingIndex = Math.min(
    upcomingIndex,
    Math.max(upcomingJadwal.length - 1, 0),
  );
  const activeUpcoming = upcomingJadwal[activeUpcomingIndex];

  useEffect(() => {
    setUpcomingIndex(0);
  }, [upcomingJadwal]);

  const todayStartTs = (() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t.getTime();
  })();

  return (
    <>
      <section
        id='profil'
        className='scroll-mt-24 border-t border-slate-200 py-16 dark:border-slate-800 relative bg-cover bg-center bg-no-repeat bg-fixed'
        style={{ backgroundImage: 'url(/img/profil.jpg)' }}>
        <div className='absolute inset-0 bg-[#104F17]/90 dark:bg-[#104F17]/95' />
        <div
          data-aos="fade-up"
          data-aos-duration="800"
          className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10'>
          <div className='max-w-2xl'>
            <p className='text-sm font-semibold text-emerald-300'>
              Profil Posyandu
            </p>
            <h2 className='mt-2 text-3xl font-bold text-white'>
              Posyandu Nusa Indah – Desa Pedawang
            </h2>
            <p className='mt-3 text-slate-200'>
              Pusat pelayanan kesehatan terpadu masyarakat Desa Pedawang,
              Kecamatan Karanganyar, mencakup balita, anak prasekolah, remaja,
              dewasa, ibu hamil/menyusui, hingga lansia.
            </p>
            {settingError ? (
              <p role='status' className='mt-3 text-sm text-amber-200'>
                {settingError}
              </p>
            ) : null}
          </div>

          <div className='mt-8 grid gap-6 lg:grid-cols-3'>
            <div className='rounded-2xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-950'>
              <div className='inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#104F17]/10 text-[#104F17]'>
                <MapPin className='h-5 w-5' />
              </div>
              <h3 className='mt-4 text-lg font-semibold text-slate-900 dark:text-white'>
                Identitas &amp; Alamat Wilayah
              </h3>
              <dl className='mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400'>
                <div>
                  <dt className='font-medium text-slate-800 dark:text-slate-200'>
                    Nama Posyandu
                  </dt>
                  <dd>Posyandu Nusa Indah Desa Pedawang</dd>
                </div>
                <div>
                  <dt className='font-medium text-slate-800 dark:text-slate-200'>
                    Alamat / Wilayah RW
                  </dt>
                  <dd>{alamatPosyandu} (RW 01 – RW 05 Desa Pedawang)</dd>
                </div>
              </dl>
            </div>

            <div className='rounded-2xl border border-rose-200 bg-rose-50/60 p-6 dark:border-rose-900/50 dark:bg-rose-950/20'>
              <div className='inline-flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/40'>
                <ShieldAlert className='h-5 w-5' />
              </div>
              <h3 className='mt-4 text-lg font-semibold text-slate-900 dark:text-white'>
                Kontak Darurat Bidan Desa
              </h3>
              <p className='mt-2 text-sm text-slate-600 dark:text-slate-400'>
                Untuk kondisi darurat ibu hamil, persalinan, atau kegawatan
                kesehatan anak, segera hubungi:
              </p>
              <div className='mt-4 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-900'>
                <p className='text-sm font-bold text-slate-900 dark:text-white'>
                  {bidanDarurat.nama}
                </p>
                <p className='mt-0.5 text-sm font-semibold text-rose-600'>
                  {bidanDarurat.noHp}
                </p>
                <a
                  href={`tel:${String(bidanDarurat.noHp).replace(/[^0-9+]/g, "")}`}
                  className='mt-3 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700'>
                  <PhoneCall className='h-3.5 w-3.5' />
                  Hubungi Darurat
                </a>
              </div>
            </div>

            <div className='rounded-2xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-950'>
              <div className='inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-[#104F17] dark:bg-emerald-950/50'>
                <Users className='h-5 w-5' />
              </div>
              <h3 className='mt-4 text-lg font-semibold text-slate-900 dark:text-white'>
                Struktur Kepengurusan Kader
              </h3>
              <ul className='mt-3 space-y-2.5 text-sm'>
                {struktur.length > 0 ? (
                  struktur.map((s, si) => (
                    <li
                      key={`struktur-${si}`}
                      className='flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 shadow-sm dark:bg-slate-900'>
                      <span className='font-medium text-slate-800 dark:text-slate-200'>
                        {s.nama || "-"}
                      </span>
                      <span className='rounded-full bg-[#104F17]/10 px-2.5 py-0.5 text-xs font-semibold text-[#104F17] dark:text-emerald-400'>
                        {s.jabatan === "ketua" ? "Ketua" : s.jabatan === "sekretaris" ? "Sekretaris" : "Bidan Desa"}
                      </span>
                    </li>
                  ))
                ) : (
                  <>
                    <li className='flex justify-between rounded-lg bg-white px-3 py-2 dark:bg-slate-900'>
                      <span className='font-medium'>Ketua</span>
                      <span className='text-xs font-semibold text-[#104F17]'>-</span>
                    </li>
                    <li className='flex justify-between rounded-lg bg-white px-3 py-2 dark:bg-slate-900'>
                      <span className='font-medium'>Sekretaris</span>
                      <span className='text-xs font-semibold text-[#104F17]'>-</span>
                    </li>
                    <li className='flex justify-between rounded-lg bg-white px-3 py-2 dark:bg-slate-900'>
                      <span className='font-medium'>Bendahara</span>
                      <span className='text-xs font-semibold text-[#104F17]'>-</span>
                    </li>
                    <li className='flex justify-between rounded-lg bg-white px-3 py-2 dark:bg-slate-900'>
                      <span className='font-medium'>Bidan Desa</span>
                      <span className='text-xs font-semibold text-[#104F17]'>-</span>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section
        id='jadwal'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 border-t border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-950'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='max-w-2xl'>
            <p className='text-sm font-semibold text-[#104F17]'>
              Jadwal Kegiatan
            </p>
            <h2 className='mt-2 text-3xl font-bold text-slate-900 dark:text-white'>
              Kalender Jadwal Posyandu Nusa Indah
            </h2>
            <p className='mt-3 text-slate-600 dark:text-slate-400'>
              Pantau jadwal penimbangan balita, imunisasi, pemeriksaan ibu
              hamil, serta senam lansia setiap bulannya.
            </p>
          </div>

          <div className='mt-10 grid gap-6 grid-cols-1 lg:grid-cols-2'>
            <div className='rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900'>
              <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2 font-semibold text-slate-900 dark:text-white'>
                  <CalendarDays className='h-5 w-5 text-[#104F17]' />
                  <span className='capitalize'>{monthLabel}</span>
                </div>
                <div className='flex items-center gap-1'>
                  <button
                    type='button'
                    onClick={() =>
                      setCalDate(new Date(calYear, calMonth - 1, 1))
                    }
                    className='rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800'
                    aria-label='Bulan sebelumnya'>
                    <ChevronLeft className='h-4 w-4' />
                  </button>
                  <button
                    type='button'
                    onClick={() =>
                      setCalDate(new Date(calYear, calMonth + 1, 1))
                    }
                    className='rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800'
                    aria-label='Bulan berikutnya'>
                    <ChevronRight className='h-4 w-4' />
                  </button>
                </div>
              </div>

              <div className='grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400'>
                {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
                  <div key={d} className='py-1'>
                    {d}
                  </div>
                ))}
              </div>
              <div className='mt-1 grid grid-cols-7 gap-1 text-center text-xs'>
                {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                  <div key={`empty-${idx}`} className='h-9' />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const events = jadwalByDay[day] || [];
                  const hasEvent = events.length > 0;
                  const isToday =
                    day === new Date().getDate() &&
                    calMonth === new Date().getMonth() &&
                    calYear === new Date().getFullYear();
                  const hasPastEvent = hasEvent &&
                    events.some((e) => {
                      const d = new Date(e.tanggal);
                      const ds = isNaN(d.getTime())
                        ? 0
                        : new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
                      return ds < todayStartTs;
                    });

                  return (
                    <div
                      key={day}
                      title={
                        hasEvent
                          ? events.map((e) => e.nama_kegiatan).join(", ")
                          : undefined
                      }
                      className={`flex h-9 flex-col items-center justify-center rounded-lg font-medium ${
                        hasEvent
                          ? "bg-[#104F17] text-white font-bold"
                          : isToday
                            ? "border border-[#104F17] text-[#104F17]"
                            : "text-slate-700 dark:text-slate-300"
                      }`}>
                      <span>{day}</span>
                      {hasEvent && (
                        <span
                          className={`mt-0.5 h-1 w-1 rounded-full ${
                            hasPastEvent ? "bg-red-500" : "bg-amber-300"
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className='grid gap-4 sm:grid-cols-1 content-start'>
              {upcomingJadwal.length === 0 ? (
                <div className='sm:col-span-2 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900'>
                  <span className='inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#104F17]/10 text-[#104F17]'>
                    <CalendarDays className='h-6 w-6' />
                  </span>
                  <h3 className='mt-4 font-semibold text-slate-900 dark:text-white'>
                    Belum Ada Jadwal Kegiatan Posyandu
                  </h3>
                  <p className='mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400'>
                    Jadwal kegiatan Posyandu Nusa Indah Desa Pedawang akan tampil otomatis
                    di sini segera setelah ditambahkan oleh kader/admin.
                  </p>
                </div>
              ) : (
                <div className='flex flex-col gap-4'>
                  <div className='flex items-center justify-between gap-3'>
                    <span className='inline-flex items-center gap-1.5 rounded-full bg-[#104F17]/10 px-2.5 py-1 text-[11px] font-semibold text-[#104F17] uppercase tracking-wider dark:bg-[#104F17]/20 dark:text-emerald-400'>
                      <Clock className='h-3 w-3 shrink-0' />
                      Jadwal Yang Akan Datang
                    </span>
                    <div className='flex items-center gap-2'>
                      <span
                        aria-live='polite'
                        className='text-xs text-slate-500 dark:text-slate-400'>
                        {activeUpcomingIndex + 1} / {upcomingJadwal.length}
                      </span>
                      <button
                        type='button'
                        onClick={() =>
                          setUpcomingIndex(
                            (activeUpcomingIndex - 1 + upcomingJadwal.length) %
                              upcomingJadwal.length,
                          )
                        }
                        disabled={upcomingJadwal.length < 2}
                        className='rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800'
                        aria-label='Jadwal sebelumnya'>
                        <ChevronLeft className='h-4 w-4' />
                      </button>
                      <button
                        type='button'
                        onClick={() =>
                          setUpcomingIndex(
                            (activeUpcomingIndex + 1) % upcomingJadwal.length,
                          )
                        }
                        disabled={upcomingJadwal.length < 2}
                        className='rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800'
                        aria-label='Jadwal berikutnya'>
                        <ChevronRight className='h-4 w-4' />
                      </button>
                    </div>
                  </div>
                  {activeUpcoming && (() => {
                  const item = activeUpcoming;
                  const kategori = resolveJadwalKategori(item.kategori, item.nama_kegiatan);
                  const style =
                    JADWAL_ICON_STYLES[kategori] || JADWAL_ICON_STYLES.umum;
                  const Icon = style.icon;
                  const kategoriLabel = getJadwalKategoriLabel(
                    item.kategori,
                    item.nama_kegiatan,
                  );
                  const tanggalText = new Date(item.tanggal).toLocaleDateString(
                    "id-ID",
                    {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    },
                  );
                  const jamText = formatRentangJam(item.jam, item.jam_selesai);

                  return (
                    <div
                      key={item.id_jadwal}
                      onTouchStart={(event) => {
                        touchStartX.current = event.touches[0]?.clientX ?? null;
                      }}
                      onTouchEnd={(event) => {
                        const startX = touchStartX.current;
                        touchStartX.current = null;
                        if (startX === null || upcomingJadwal.length < 2) return;
                        const deltaX = event.changedTouches[0]?.clientX - startX;
                        if (deltaX < -50) {
                          setUpcomingIndex(
                            (activeUpcomingIndex + 1) % upcomingJadwal.length,
                          );
                        } else if (deltaX > 50) {
                          setUpcomingIndex(
                            (activeUpcomingIndex - 1 + upcomingJadwal.length) %
                              upcomingJadwal.length,
                          );
                        }
                      }}
                      className='touch-pan-y rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900'>
                      <div className='flex items-center justify-between gap-2'>
                        <span
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${style.bg}`}>
                          <Icon className={`h-5 w-5 ${style.color}`} />
                        </span>
                        <span className='rounded-full bg-[#104F17]/10 px-2.5 py-1 text-[11px] font-semibold text-[#104F17] dark:bg-emerald-950/60 dark:text-emerald-300'>
                          {kategoriLabel}
                        </span>
                      </div>
                      <h3 className='mt-4 font-semibold text-slate-900 dark:text-white'>
                        {item.nama_kegiatan}
                      </h3>
                      <p className='mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#104F17] dark:text-emerald-400'>
                        <Clock className='h-3.5 w-3.5 shrink-0' />
                        <span>
                          {tanggalText}
                          {jamText ? ` • ${jamText}` : ""}
                        </span>
                      </p>
                      <p className='mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400'>
                        <MapPin className='h-3.5 w-3.5 shrink-0' />
                        <span>{item.lokasi || alamatPosyandu}</span>
                      </p>
                      {item.keterangan && (
                        <p className='mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400'>
                          {item.keterangan}
                        </p>
                      )}
                    </div>
                  );
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section
        id='edukasi'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='max-w-2xl'>
            <p className='text-sm font-semibold text-[#104F17]'>
              Artikel &amp; Berita
            </p>
            <h2 className='mt-2 text-3xl font-bold text-slate-900 dark:text-white'>
              Pencegahan Stunting, MPASI, Imunisasi &amp; Ibu Hamil
            </h2>
            <p className='mt-3 text-slate-600 dark:text-slate-400'>
              Baca panduan praktis dan artikel kesehatan keluarga yang disusun
              untuk mendukung tumbuh kembang optimal anak dan ibu.
            </p>
          </div>

          <div className='mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            {displayedArtikel.slice(0, 4).map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedArtikel(item)}
                className='group cursor-pointer rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:-translate-y-1 hover:border-[#104F17]/40 hover:bg-white hover:shadow-lg dark:border-slate-800 dark:bg-slate-950'>
                <div className='flex items-center justify-between gap-2'>
                  <span className='inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#104F17]/10 text-[#104F17]'>
                    {String(item.jenis_artikel || "").toLowerCase().includes("mpasi") ? (
                      <Utensils className='h-5 w-5' />
                    ) : (
                      <BookOpen className='h-5 w-5' />
                    )}
                  </span>
                  <span className='rounded-full bg-[#104F17]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#104F17] dark:text-emerald-400'>
                    {item.jenis_artikel || "Edukasi"}
                  </span>
                </div>
                <h3 className='mt-4 line-clamp-2 font-semibold text-slate-900 group-hover:text-[#104F17] dark:text-white'>
                  {item.judul_artikel}
                </h3>
                <p className='mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400'>
                  {item.keterangan_artikel || item.isi_artikel}
                </p>
                <p className='mt-4 text-xs font-semibold text-[#104F17] dark:text-emerald-400'>
                  Baca Selengkapnya →
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id='kms-online'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 border-t border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-950'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mx-auto max-w-2xl text-center'>
            <p className='text-sm font-semibold text-[#104F17]'>
              KMS Warga
            </p>
            <h2 className='mt-2 text-3xl font-bold text-slate-900 dark:text-white'>
              Pantau Ringkasan Status Gizi Balita
            </h2>
            <p className='mt-3 text-slate-600 dark:text-slate-400'>
              Masukkan NIK balita untuk melihat ringkasan status gizinya.
              Identitas dan rincian pemeriksaan kesehatan tidak ditampilkan.
            </p>
          </div>
          <div className='mx-auto mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8'>
            <KmsOnlineForm />
          </div>
        </div>
      </section>

      {selectedArtikel && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4'
          onClick={() => setSelectedArtikel(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className='max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900'>
            <div className='flex items-start justify-between gap-4'>
              <div>
                <span className='rounded-full bg-[#104F17]/10 px-3 py-1 text-xs font-semibold text-[#104F17] dark:text-emerald-400'>
                  {selectedArtikel.jenis_artikel || "Edukasi Kesehatan"}
                </span>
                <h3 className='mt-3 text-xl font-bold text-slate-900 dark:text-white'>
                  {selectedArtikel.judul_artikel}
                </h3>
                {selectedArtikel.nama_penginput && (
                  <p className='mt-1 text-xs text-slate-500'>
                    Oleh: {selectedArtikel.nama_penginput}
                  </p>
                )}
              </div>
              <button
                type='button'
                onClick={() => setSelectedArtikel(null)}
                className='rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'>
                <X className='h-5 w-5' />
              </button>
            </div>
            <div className='mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300'>
              {selectedArtikel.isi_artikel || selectedArtikel.keterangan_artikel}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
