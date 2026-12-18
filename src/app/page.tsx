"use client";

import AOS from "aos";
import "aos/dist/aos.css";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CalendarDays,
  ClipboardList,
  Stethoscope,
  Briefcase,
  MapPin,
  Search,
  ChevronLeft,
  ChevronRight,
  Baby,
  Activity,
  Menu,
  X,
  HeartPulse,
  ShieldCheck,
  ArrowUpRight,
  Phone,
  Mail,
  Clock,
  ArrowUp,
  Utensils,
  Scale,
  Syringe,
  Droplets,
  Pill,
  Globe,
  BookOpen,
  Microscope,
  Newspaper,
} from "lucide-react";
import LandingPortalSections from "@/components/LandingPortalSections";

const defaultKontak = [
  { icon: MapPin, t: "Alamat", d: "Posyandu Nusa Indah, Balai Desa Pedawang, Kec. Karanganyar" },
  { icon: Phone, t: "Telepon / WhatsApp", d: "0812-0000-0000" },
  { icon: Mail, t: "Email", d: "posbunda.pedawang@gmail.com" },
  { icon: Clock, t: "Jam pelayanan", d: "Senin – Jumat, 08:00 – 12:00 WIB" },
];

export default function LandingPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [kontak, setKontak] = useState(defaultKontak);
  const [wa, setWa] = useState("");
  const [waError, setWaError] = useState<string | null>(null);
  const [waValid, setWaValid] = useState<boolean | null>(null);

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
    document.documentElement.classList.add("landing-no-scrollbar");
    return () => {
      document.documentElement.classList.remove("landing-no-scrollbar");
    };
  }, []);

  useEffect(() => {
    setMounted(true);
    let ticking = false;
    let lastShowTop = false;
    let lastIsScrolled = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          const showTop = y > 400;
          const isScrolled = y > 0;
          if (showTop !== lastShowTop) {
            lastShowTop = showTop;
            setShowTop(showTop);
          }
          if (isScrolled !== lastIsScrolled) {
            lastIsScrolled = isScrolled;
            setIsScrolled(isScrolled);
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    async function loadKontak() {
      try {
        const [settingsResponse, profileResponse] = await Promise.all([
          fetch("/api/pengaturan", { cache: "no-store" }),
          fetch("/api/setting_halaman_depan", { cache: "no-store" }),
        ]);
        if (!settingsResponse.ok) throw new Error("Gagal memuat kontak");
        const settings = await settingsResponse.json();
        const row = Array.isArray(settings) ? settings[0] : null;
        const profile = profileResponse.ok
          ? await profileResponse.json()
          : [];
        const emergencyContact = Array.isArray(profile)
          ? profile.find((item) => item.tipe === "kontak_darurat")
          : null;

        setKontak([
          {
            icon: MapPin,
            t: "Alamat",
            d: row?.alamat || defaultKontak[0].d,
          },
          {
            icon: Phone,
            t: "Telepon / WhatsApp",
            d:
              emergencyContact?.kontak_hp ||
              row?.no_wa ||
              defaultKontak[1].d,
          },
          {
            icon: Mail,
            t: "Email",
            d: row?.email || defaultKontak[2].d,
          },
          {
            icon: Clock,
            t: "Jam pelayanan",
            d: row?.jam_pelayanan || defaultKontak[3].d,
          },
        ]);
      } catch {
        
      }
    }

    loadKontak();
  }, []);

  const navItems = [
    ["Tentang", "#tentang"],
    ["Profil", "#profil"],
    ["Jadwal", "#jadwal"],
    ["Artikel & Berita", "#edukasi"],
    ["KMS Warga", "#kms-online"],
    ["Portal Eksternal", "#berita"],
    ["Kontak", "#kontak"],
  ];

  const layananKategori = [
    { name: "KIA Digital", pos: "top-[-20px] left-[-40px]" },
    { name: "Cek Stunting", pos: "top-[60px] right-[-60px]" },
    { name: "Gizi Anak", pos: "bottom-[-20px] left-[-30px]" },
    { name: "Imunisasi", pos: "bottom-[80px] left-[-80px]" },
    { name: "Data Vitamin", pos: "bottom-[-10px] right-[-40px]" },
  ];

  return (
    <main className='landing-main bg-cyan-50/10 dark:bg-slate-950 text-slate-800 dark:text-slate-100 scroll-smooth selection:bg-[#104F17]/20 overflow-x-clip transition-colors duration-300'>
      <style jsx global>{`
        @keyframes float {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-12px) rotate(2deg);
          }
        }
        .elemen-ambang {
          animation: float 5s ease-in-out infinite;
        }
        .shadow-bawah {
          box-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.08);
        }
        .dark .shadow-bawah {
          box-shadow: 0 4px 12px -2px rgba(0, 0, 0, 0.45);
        }
      `}</style>

      <header
        className={`fixed top-0 left-0 right-0 z-50 w-full backdrop-blur-md transition-all duration-300 ease-out ${isScrolled ? "bg-[#104F17] dark:bg-[#104F17] border-b border-white/20 shadow-bawah" : "border-b border-cyan-100/50 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90"}`}>
        <div className='mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8'>
          <Link href='/' className='flex items-center gap-2 group'>
            <div className='p-1 rounded-xl text-white shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-all'>
              <img src={isScrolled ? 'logo-white.png' : 'logo.png'} height={50} width={50} alt='Logo' />
            </div>
            <div className='flex flex-col leading-tight'>
              <span className={`text-xl font-black tracking-tight ${isScrolled ? "text-white" : "text-[#104F17]"}`}>
                PosBunda
              </span>
              <span className={`text-[10px] font-semibold -mt-0.5 ${isScrolled ? "text-white/90" : "text-slate-500 dark:text-slate-400"}`}>
                Desa Pedawang • Kec. Karanganyar
              </span>
            </div>
          </Link>

          <nav className={`hidden items-center gap-8 text-sm font-semibold md:flex ${isScrolled ? "text-white" : "text-slate-600 dark:text-slate-300"}`}>
            {navItems.map(([item, href]) => (
              <a
                key={item}
                href={href}
                className={`transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 hover:after:w-full after:transition-all duration-300 ${isScrolled ? "after:bg-white text-white hover:text-white" : "after:bg-[#104F17] hover:text-[#104F17] dark:hover:text-[#104F17]"}`}>
                {item}
              </a>
            ))}
          </nav>

          <div className='hidden md:flex items-center gap-4'>
            <Link
              href='/login'
              className={`px-10 py-2.5 rounded-full text-sm font-medium transition-all border ${isScrolled ? "bg-white text-[#104F17] border-white/30" : "bg-[#104F17] text-white border-[#104F17]/30"}`}>
              Login
            </Link>
          </div>

          <div className='flex items-center gap-2 md:hidden'>
            <button
              className='rounded-xl p-2.5 hover:bg-cyan-50 dark:hover:bg-slate-800 border border-cyan-100/40 dark:border-slate-700 transition-colors'
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label='Toggle menu'>
              {isMenuOpen ? (
                <X className={`h-5 w-5 ${isScrolled ? "text-white" : "text-[#104F17]"}`} />
              ) : (
                <Menu className={`h-5 w-5 ${isScrolled ? "text-white" : "text-[#104F17]"}`} />
              )}
            </button>
          </div>
        </div>

        <div
          className={`landing-mobile-panel absolute top-full left-0 w-full ${mounted && isScrolled ? "bg-[#104F17] dark:bg-[#104F17]" : "bg-white dark:bg-slate-900"} border-b ${mounted && isScrolled ? "border-white/20" : "border-cyan-100 dark:border-slate-800"} p-6 md:hidden transition-all duration-300 shadow-xl ${isMenuOpen ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 -translate-y-4 pointer-events-none"}`}>
          <nav className='flex flex-col gap-4 font-semibold text-slate-700 dark:text-slate-300 mb-6'>
            {navItems.map(([item, href]) => (
              <a
                key={item}
                href={href}
                onClick={() => setIsMenuOpen(false)}
                className={`py-2 px-3 rounded-xl transition-all ${isScrolled ? "text-white hover:text-white hover:bg-[#104F17]/20" : "hover:bg-cyan-50 dark:hover:bg-slate-800 hover:text-[#104F17]"}`}>
                {item}
              </a>
            ))}
          </nav>
          <div className='flex flex-col gap-3'>
            <Link
              href='/login'
              onClick={() => setIsMenuOpen(false)}
              className={`text-center py-3 rounded-xl font-semibold text-sm shadow-md shadow-cyan-500/10 transition-all ${isScrolled ? "bg-white text-[#104F17]" : "bg-[#104F17] text-white"}`}
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      <section
        id='tentang'
        className='relative bg-gradient-to-br from-white via-[#104F17]/[0.03] to-[#104F17]/[0.08] landing-hero flex items-center overflow-x-clip'>
        <div className='pointer-events-none absolute -top-12 -right-12 h-48 w-48 sm:h-72 sm:w-72 sm:-top-24 sm:-right-24 rounded-full bg-[#104F17]/10 blur-3xl' />
          <div
            data-aos="fade-up"
            data-aos-duration="800"
            className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 w-full grid md:grid-cols-2 gap-8 lg:gap-12 items-center'
          >
          <div className='max-w-xl order-2 md:order-1'>
            <h1 className='text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] text-slate-900'>
              Sehat Tumbuh
              <br />
              Bahagia Bersama, <span className='text-[#104F17]'>Cegah Stunting!</span>
            </h1>
            <p className='mt-6 text-slate-600 text-base sm:text-lg leading-relaxed'>
              PosBunda membantu ibu dan kader Posyandu Nusa Indah Desa Pedawang, Kecamatan
              Karanganyar mencatat pertumbuhan, imunisasi, dan mendeteksi risiko
              stunting balita secara digital, akurat, dan terintegrasi
              berdasarkan standar WHO.
            </p>
            <div className='mt-8 flex flex-wrap items-center gap-3'>
              <a
                href='/Buku_panduan_posbunda.pdf'
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-2 bg-[#104F17] hover:bg-[#0c3d12] text-white px-7 py-3.5 rounded-full font-semibold text-sm shadow-lg shadow-[#104F17]/25 transition-all active:scale-95'>
                Lihat Panduan <ArrowUpRight className='h-4 w-4' />
              </a>
            </div>
            <div className='mt-8 flex items-center gap-3'>
              <div className='flex h-10 w-10 items-center justify-center rounded-full bg-[#104F17]/10 text-[#104F17]'>
                <ShieldCheck className='h-5 w-5' />
              </div>
              <div className='text-xs leading-snug text-slate-500'>
                <span className='block font-semibold text-slate-800'>
                  Dipercaya kader Posyandu Nusa Indah Desa Pedawang
                </span>
                Data aman • Kurva pertumbuhan WHO • Kec. Karanganyar
              </div>
            </div>
          </div>

          <div className='order-1 md:order-2 flex justify-center hidden md:flex'>
            <div className='relative landing-hero-foto w-full max-w-[90vw] sm:w-[300px] md:w-[380px] lg:w-[min(440px,calc(100svh-220px))] aspect-square'>
              <div className='absolute inset-0 overflow-hidden'>
                <Image
                  src='/hero.png'
                  alt='Ibu dan Anak PosBunda'
                  fill
                  sizes='(max-width: 1024px) 45vw, 440px'
                  className='object-cover object-top'
                  priority
                />
              </div>
              <div className='elemen-ambang absolute bottom-6 -left-4 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-lg hidden sm:flex'>
                <Baby className='h-5 w-5 text-[#104F17]' />
                <span className='text-xs font-semibold text-slate-700'>
                  Data Balita
                </span>
              </div>
              <div className='elemen-ambang absolute top-10 -right-2 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-lg hidden sm:flex'>
                <Activity className='h-5 w-5 text-[#104F17]' />
                <span className='text-xs font-semibold text-slate-700'>
                  Cek Stunting
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        data-aos="fade-up"
        data-aos-duration="800"
        className='mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8 relative z-20'
      >
        <div className='mx-auto max-w-2xl text-center'>
          <h2 className='text-3xl sm:text-4xl font-extrabold leading-tight text-slate-900 dark:text-white'>
            Dirancang untuk tumbuh kembang <br /> si kecil
          </h2>
          <p className='mt-4 text-sm text-slate-500 dark:text-slate-400'>
            Layanan Posyandu Nusa Indah Desa Pedawang untuk memantau gizi, imunisasi, dan
            kesehatan balita secara mudah dan terintegrasi.
          </p>
        </div>

        <div className='mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4'>
          {[
            {
              icon: CalendarDays,
              t: "Jam Pelayanan",
              d: "Senin - Jumat, 08:00 – 12:00 WIB di Posyandu Nusa Indah Desa Pedawang.",
              color: "bg-violet-500 shadow-violet-500/30",
            },
            {
              icon: ClipboardList,
              t: "Registrasi Balita",
              d: "Daftar balita baru tanpa antrean berkas fisik.",
              color: "bg-amber-400 shadow-amber-400/30",
            },
            {
              icon: Search,
              t: "Pantau Stunting",
              d: "Cek status gizi & tinggi badan anak berbasis kurva WHO.",
              color: "bg-emerald-500 shadow-emerald-500/30",
            },
            {
              icon: MapPin,
              t: "Lokasi Posyandu Nusa Indah",
              d: "Informasi lokasi pelayanan Posyandu Nusa Indah Desa Pedawang.",
              color: "bg-pink-400 shadow-pink-400/30",
            },
          ].map(({ icon: Icon, t, d, color }) => (
            <div
              key={t}
              className='rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-transform hover:-translate-y-1'>
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg ${color}`}>
                <Icon className='h-6 w-6' />
              </div>
              <h3 className='mt-6 text-base font-bold text-slate-900 dark:text-white'>
                {t}
              </h3>
              <p className='mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400'>
                {d}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id='layanan'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8'>
        <div className='grid items-center gap-8 rounded-[2rem] bg-[#104F17] p-6 sm:p-10 lg:grid-cols-2 lg:gap-12'>
          <div className='text-white'>
            <h2 className='text-3xl sm:text-4xl font-extrabold leading-tight'>
              Kenali Stunting pada Balita
            </h2>
            <p className='mt-4 max-w-md text-sm sm:text-base leading-relaxed text-white/80'>
              Stunting adalah gangguan tumbuh kembang akibat kurang gizi kronis,
              ditandai tinggi badan anak di bawah standar usianya. Kenali
              ciri-cirinya sejak dini agar dapat segera ditangani.
            </p>
            <a
              href='#penanganan'
              className='mt-8 inline-flex items-center gap-2 rounded-full bg-amber-400 px-7 py-3 text-sm font-bold text-slate-900 shadow-lg transition-all hover:bg-amber-300 active:scale-95'>
              Pelajari Selengkapnya <ArrowUpRight className='h-4 w-4' />
            </a>
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
            {[
              {
                t: "Tubuh Pendek",
                d: "Tinggi badan di bawah standar usia",
                bg: "bg-[#e6f4e7]",
                img: "/img/stunting1.jpg",
              },
              {
                t: "Berat Badan Rendah",
                d: "Pertumbuhan lebih lambat dari anak seusianya",
                bg: "bg-amber-100",
                img: "/img/stunting2.jpg",
              },
              {
                t: "Mudah Sakit",
                d: "Daya tahan tubuh lemah, sering terkena infeksi",
                bg: "bg-pink-100",
                img: "/img/stunting3.jpg",
              },
            ].map(({ t, d, bg, img }) => (
              <div
                key={t}
                className={`overflow-hidden rounded-3xl ${bg} shadow-lg`}>
                <div className='relative w-full max-h-[200px] md:max-h-none md:aspect-[4/5]'>
                  <Image
                    src={img}
                    alt={t}
                    fill
                    sizes='(min-width: 1024px) 15vw, (min-width: 640px) 30vw, 100vw'
                    className='object-cover'
                  />
                </div>
                <div className='p-4'>
                  <h3 className='text-sm font-bold text-slate-900'>{t}</h3>
                  <p className='mt-1 text-xs text-slate-600'>{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id='penanganan'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='max-w-2xl'>
            <p className='text-sm font-semibold text-[#104F17]'>
              Penanganan Stunting
            </p>
            <h2 className='mt-2 text-3xl font-bold text-slate-900 dark:text-white'>
              Langkah yang bisa dilakukan keluarga dan Posyandu
            </h2>
            <p className='mt-3 text-slate-600 dark:text-slate-400'>
              Stunting paling efektif dicegah dan ditangani pada 1.000 hari
              pertama kehidupan, dari masa kehamilan sampai anak berusia dua
              tahun.
            </p>
          </div>

          <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {[
              { icon: Utensils, t: "Gizi seimbang & MP-ASI", d: "ASI eksklusif 6 bulan, lalu MP-ASI kaya protein hewani seperti telur, ikan, dan hati ayam.", color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950/40" },
              { icon: Scale, t: "Timbang & ukur rutin", d: "Datang ke Posyandu Nusa Indah tiap bulan agar berat dan tinggi badan tercatat pada kurva pertumbuhan.", color: "text-sky-600", bg: "bg-sky-50 dark:bg-sky-950/40" },
              { icon: Syringe, t: "Imunisasi lengkap", d: "Imunisasi dasar melindungi anak dari infeksi berulang yang dapat menghambat pertumbuhan.", color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-950/40" },
              { icon: Droplets, t: "Air bersih & sanitasi", d: "Cuci tangan pakai sabun, air minum aman, dan jamban sehat mencegah diare dan cacingan.", color: "text-cyan-600", bg: "bg-cyan-50 dark:bg-cyan-950/40" },
              { icon: Pill, t: "Suplemen & vitamin A", d: "Tablet tambah darah untuk ibu hamil serta vitamin A untuk balita pada bulan Februari dan Agustus.", color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950/40" },
              { icon: Stethoscope, t: "Rujukan tenaga kesehatan", d: "Anak dengan tanda stunting dirujuk ke bidan atau Puskesmas untuk pemeriksaan dan penanganan lanjutan.", color: "text-rose-600", bg: "bg-rose-50 dark:bg-rose-950/40" },
            ].map(({ icon: Icon, t, d, color, bg }) => (
              <div key={t} className='group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900'>
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </span>
                <h3 className='mt-4 font-semibold text-slate-900 dark:text-white'>{t}</h3>
                <p className='mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400'>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <LandingPortalSections
        alamatPosyandu={kontak[0]?.d || defaultKontak[0].d}
        noWaPosyandu={kontak[1]?.d || defaultKontak[1].d}
      />

      <section
        id='berita'
        className='scroll-mt-24 border-t border-slate-200 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-slate-950'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='max-w-2xl'>
            <p className='text-sm font-semibold text-[#104F17]'>
              Portal Eksternal
            </p>
            <h2 className='mt-2 text-3xl font-bold text-slate-900 dark:text-white'>
              Portal WHO, Kesehatan, Biologi &amp; Penelitian
            </h2>
            <p className='mt-3 text-slate-600 dark:text-slate-400'>
              Akses berita kesehatan terkini, informasi resmi WHO, edukasi
              kesehatan nasional, perkembangan biologi di Indonesia maupun
              internasional, serta publikasi penelitian kesehatan.
            </p>
          </div>

          <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {[
              {
                icon: Globe,
                kategori: "WHO (Internasional)",
                judul: "World Health Organization (WHO) Newsroom",
                deskripsi:
                  "Berita resmi, laporan kesehatan global, standar gizi anak, dan pembaruan kebijakan kesehatan dunia.",
                url: "https://www.who.int/news-room",
                color: "text-sky-600",
                bg: "bg-sky-50 dark:bg-sky-950/40",
              },
              {
                icon: Newspaper,
                kategori: "Kesehatan Indonesia",
                judul: "Sehat Negeriku – Kemenkes RI",
                deskripsi:
                  "Portal berita resmi Kementerian Kesehatan Republik Indonesia seputar program kesehatan masyarakat dan pencegahan penyakit.",
                url: "https://sehatnegeriku.kemkes.go.id/",
                color: "text-emerald-600",
                bg: "bg-emerald-50 dark:bg-emerald-950/40",
              },
              {
                icon: HeartPulse,
                kategori: "Info Kesehatan",
                judul: "Ayo Sehat – Kementerian Kesehatan RI",
                deskripsi:
                  "Informasi edukasi kesehatan siklus hidup: bayi, balita, anak sekolah, remaja, dewasa, ibu hamil, hingga lansia.",
                url: "https://ayosehat.kemkes.go.id/",
                color: "text-rose-600",
                bg: "bg-rose-50 dark:bg-rose-950/40",
              },
              {
                icon: Microscope,
                kategori: "Biologi Indonesia",
                judul: "BRIN – Riset Hayati & Biologi Nasional",
                deskripsi:
                  "Berita riset dan pengembangan ilmu pengetahuan hayati, biologi, serta kesehatan masyarakat di Indonesia.",
                url: "https://www.brin.go.id/",
                color: "text-amber-600",
                bg: "bg-amber-50 dark:bg-amber-950/40",
              },
              {
                icon: Microscope,
                kategori: "Biologi Internasional",
                judul: "Nature – Biological Sciences",
                deskripsi:
                  "Artikel dan berita ilmiah internasional di bidang biologi molekuler, genetika, mikrobiologi, dan ilmu hayat.",
                url: "https://www.nature.com/subjects/biological-sciences",
                color: "text-violet-600",
                bg: "bg-violet-50 dark:bg-violet-950/40",
              },
              {
                icon: BookOpen,
                kategori: "Penelitian Kesehatan",
                judul: "PubMed (NIH) – Jurnal Penelitian Kesehatan",
                deskripsi:
                  "Basis data penelitian biomedis dan kesehatan internasional untuk menelusuri studi klinis dan jurnal kedokteran.",
                url: "https://pubmed.ncbi.nlm.nih.gov/",
                color: "text-cyan-600",
                bg: "bg-cyan-50 dark:bg-cyan-950/40",
              },
            ].map(({ icon: Icon, kategori, judul, deskripsi, url, color, bg }) => (
              <a
                key={judul}
                href={url}
                target='_blank'
                rel='noopener noreferrer'
                className='group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-[#104F17]/40 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900'>
                <div>
                  <div className='flex items-center justify-between gap-2'>
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}>
                      <Icon className={`h-5 w-5 ${color}`} />
                    </span>
                    <span className='rounded-full bg-[#104F17]/10 px-2.5 py-1 text-[11px] font-semibold text-[#104F17] dark:bg-emerald-950/60 dark:text-emerald-300'>
                      {kategori}
                    </span>
                  </div>
                  <h3 className='mt-4 font-semibold text-slate-900 group-hover:text-[#104F17] dark:text-white dark:group-hover:text-emerald-400'>
                    {judul}
                  </h3>
                  <p className='mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400'>
                    {deskripsi}
                  </p>
                </div>
                <div className='mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#104F17] dark:text-emerald-400'>
                  <span>Kunjungi Situs</span>
                  <ArrowUpRight className='h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5' />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section
        id='bidan'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 w-full py-16'>
        <Image
          src='/img/logo-mhs-brdmpak.jpeg'
          alt='Logo MHS BRDMPAK'
          width={1920}
          height={480}
          className='block h-auto w-full'
          sizes='100vw'
        />
      </section>

      <section
        id='kontak'
        data-aos="fade-up"
        data-aos-duration="800"
        className='scroll-mt-24 border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900'>
        <div className='mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8'>
          <div>
            <p className='text-sm font-semibold text-[#104F17]'>Kontak</p>
            <h2 className='mt-2 text-3xl font-bold text-slate-900 dark:text-white'>
              Hubungi Posyandu Nusa Indah
            </h2>
            <p className='mt-3 max-w-md text-slate-600 dark:text-slate-400'>
              Ada pertanyaan seputar jadwal, imunisasi, atau kondisi tumbuh
              kembang anak? Hubungi kami atau datang langsung ke Posyandu Nusa Indah.
            </p>
            <ul className='mt-8 space-y-5'>
              {kontak.map(({ icon: Icon, t, d }) => (
                <li key={t} className='flex gap-4'>
                  <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#104F17]/10 text-[#104F17]'>
                    <Icon className='h-5 w-5' />
                  </span>
                  <div>
                    <p className='text-sm font-semibold text-slate-900 dark:text-white'>
                      {t}
                    </p>
                    <p className='text-sm text-slate-600 dark:text-slate-400'>
                      {d}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const hp = wa.replace(/\s/g, "");
              if (hp && hp.length < 10) {
                setWaError("Jumlah nomor belum sesuai");
                return;
              }
              setWaError(null);
            }}
            className='space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-950'>
            {[
              { label: "Nama", type: "text", ph: "Nama lengkap" },
              { label: "No. WhatsApp", type: "tel", ph: "08xxxxxxxxxx" },
            ].map(({ label, type, ph }) => (
              <label
                key={label}
                className='block text-sm font-medium text-slate-700 dark:text-slate-300'>
                {label}
                {label === "No. WhatsApp" ? (
                  <>
                    <input
                      type={type}
                      value={wa}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWa(val);
                        if (waError) setWaError(null);
                        const digits = val.replace(/\s/g, "");
                        if (digits === "") {
                          setWaValid(null);
                        } else if (digits.length < 10) {
                          setWaValid(false);
                        } else {
                          setWaValid(true);
                        }
                      }}
                      placeholder={ph}
                      className={
                        'mt-1.5 w-full rounded-lg bg-white px-3 py-2.5 text-sm outline-none dark:bg-slate-900 ' +
                        (waValid === false
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                          : waValid === true
                            ? 'border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20'
                            : 'border border-slate-300 focus:border-[#104F17] focus:ring-2 focus:ring-[#104F17]/20') +
                        ' dark:border-slate-700'
                      }
                    />
                    {waError && (
                      <span className='mt-1 block text-xs text-red-600'>
                        {waError}
                      </span>
                    )}
                    {waValid === false && !waError && (
                      <span className='mt-1 block text-xs text-red-600'>
                        No HP kurang dari 10
                      </span>
                    )}
                  </>
                ) : (
                  <input
                    type={type}
                    placeholder={ph}
                    className='mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#104F17] focus:ring-2 focus:ring-[#104F17]/20 dark:border-slate-700 dark:bg-slate-900'
                  />
                )}
              </label>
            ))}
            <label className='block text-sm font-medium text-slate-700 dark:text-slate-300'>
              Pesan
              <textarea
                rows={4}
                placeholder='Tulis pertanyaan Anda'
                className='mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#104F17] focus:ring-2 focus:ring-[#104F17]/20 dark:border-slate-700 dark:bg-slate-900'
              />
            </label>
            <button
              type='submit'
              className='w-full rounded-lg bg-[#104F17] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0c3d12]'>
              Kirim Pesan
            </button>
          </form>
        </div>
      </section>

      <footer
        className='bg-[#104F17] text-white'
      >
        <div className='mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8'>
          <div>
            <div className='flex items-center gap-2'>
              <img src='logo.png' alt='Logo' className='h-10 w-10 bg-white rounded-md' />
              <span className='text-xl font-black'>PosBunda</span>
            </div>
            <p className='mt-4 text-sm leading-relaxed text-white/70'>
              Sistem pencatatan dan pemantauan tumbuh kembang balita untuk
              Posyandu Nusa Indah Desa Pedawang, Kecamatan Karanganyar.
            </p>
          </div>

          {[
            {
              title: "Menu",
              links: [
                ["Beranda", "#tentang"],
                ["Profil Posyandu", "#profil"],
                ["Jadwal Kegiatan", "#jadwal"],
                ["Artikel & Berita", "#edukasi"],
                ["KMS Warga", "#kms-online"],
                ["Portal Eksternal", "#berita"],
                ["Kontak", "#kontak"],
              ],
            },
            {
              title: "Layanan",
              links: [
                ["Pemantauan Pertumbuhan", "#penanganan"],
                ["Imunisasi", "#penanganan"],
                ["Gizi & MP-ASI", "#penanganan"],
                ["Rujukan Kesehatan", "#penanganan"],
              ],
            },
            {
              title: "Akses",
              links: [
                ["Login Kader", "/login-petugas"],
                ["Login Admin", "/login"],
                ["Dokumentasi API", "/api-docs"],
              ],
            },
          ].map(({ title, links }) => (
            <div key={title}>
              <h4 className='text-sm font-semibold uppercase tracking-wide'>
                {title}
              </h4>
              <ul className='mt-4 space-y-2.5 text-sm text-white/70'>
                {links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      className='transition-colors hover:text-white'>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className='border-t border-white/15 py-5 text-center text-xs text-white/60'>
          © {new Date().getFullYear()} PosBunda – Desa Pedawang, Kecamatan
          Karanganyar. Hak Cipta Dilindungi.
          <div className='mt-2'>
            <a
              href='https://portfolio-rioaprianto-my-id.vercel.app/'
              target='_blank'
              rel='noopener noreferrer'
              className='transition-colors hover:text-white'>
              Support by
            </a>
          </div>
        </div>
      </footer>

      {mounted && (
        <button
          type='button'
          aria-label='Kembali ke atas'
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className={`fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[#104F17] text-white shadow-lg transition-all hover:bg-[#0c3d12] ${showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
          <ArrowUp className='h-5 w-5' />
        </button>
      )}
    </main>
  );
}
