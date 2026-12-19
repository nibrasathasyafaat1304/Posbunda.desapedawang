












"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Save,
  Plus,
  Trash2,
  Pencil,
  Phone,
  Settings,
  Edit3,
} from "lucide-react";

type Anggota = {
  id?: number;
  jabatan: string;
  nama: string;
};

type KontakDarurat = {
  id?: number;
  nama: string;
  hp: string;
};

type Artikel = {
  id?: number;
  judul: string;
  label: string;
  teks: string;
};

type Row = {
  id?: number;
  tipe: string;
  jabatan?: string | null;
  nama?: string | null;
  kontak_nama?: string | null;
  kontak_hp?: string | null;
};

const JABATAN = ["ketua", "sekretaris", "bidan_desa"];

const JABATAN_LABEL: Record<string, string> = {
  ketua: "Ketua",
  sekretaris: "Sekretaris",
  bidan_desa: "Bidan Desa",
};

const DEFAULT_KONTAK: KontakDarurat = { nama: "", hp: "" };
const DEFAULT_ARTIKEL: Artikel = { judul: "", label: "", teks: "" };

export default function Page() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [anggota, setAnggota] = useState<Anggota[]>([]);
  const [kontak, setKontak] = useState<KontakDarurat>({ ...DEFAULT_KONTAK });
  const [kontakErrors, setKontakErrors] = useState<Record<string, string>>({});
  const [hpValid, setHpValid] = useState<boolean | null>(null);

  const [artikels, setArtikels] = useState<Artikel[]>([]);
  const [editingArtikel, setEditingArtikel] = useState<Artikel | null>(null);
  const [formArtikel, setFormArtikel] = useState<Artikel>({ ...DEFAULT_ARTIKEL });

  useEffect(() => {
    async function load() {
      try {
        const [resSetting, resArtikel] = await Promise.all([
          fetch("/api/setting_halaman_depan", { cache: "no-store" }),
          fetch("/api/artikel", { cache: "no-store" }),
        ]);

        if (!resSetting.ok) throw new Error("Gagal memuat setting");
        const data = (await resSetting.json()) ?? [];
        const list: Row[] = Array.isArray(data) ? data : [];

        const anggotaList = list
          .filter((r) => r.tipe === "kepengurusan")
          .map((r) => ({
            id: r.id,
            jabatan: (r.jabatan ?? "ketua") as string,
            nama: r.nama ?? "",
          }));

        
        const seen = new Set<string>();
        const uniqueAnggota = anggotaList.filter((a) => {
          if (seen.has(a.jabatan)) return false;
          seen.add(a.jabatan);
          return true;
        });

        setAnggota(uniqueAnggota.sort((a, b) => JABATAN.indexOf(a.jabatan) - JABATAN.indexOf(b.jabatan)));

        const k = list.find((r) => r.tipe === "kontak_darurat");
        if (k) {
          setKontak({
            id: k.id,
            nama: k.kontak_nama ?? "",
            hp: k.kontak_hp ?? "",
          });
        }

        if (resArtikel.ok) {
          const aData = (await resArtikel.json()) ?? [];
          const aList: Artikel[] = Array.isArray(aData)
            ? aData.map((r: any) => ({
                id: r.id,
                judul: r.judul_artikel ?? "",
                label: r.jenis_artikel ?? "",
                teks: r.isi_artikel ?? "",
              }))
            : [];
          setArtikels(aList);
        }
      } catch (error) {
        console.error(error);
        toast.error("Gagal memuat setting halaman depan");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const updateAnggota = (index: number, field: keyof Anggota, value: string) => {
    setAnggota(
      anggota.map((a, i) =>
        i === index ? { ...a, [field]: value } : a,
      ),
    );
  };

  const saveAnggota = async () => {
    setSaving(true);
    try {
      for (const a of anggota) {
        const body: Record<string, any> = {
          tipe: "kepengurusan",
          jabatan: a.jabatan,
          nama: a.nama,
        };
        if (a.id) body.id = a.id;
        const res = await fetch("/api/setting_halaman_depan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Gagal menyimpan kepengurusan");
        }
      }
      await reloadSetting();
      toast.success("Kepengurusan posyandu berhasil disimpan");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan server",
      );
    } finally {
      setSaving(false);
    }
  };

  const saveKontak = async () => {
    setSaving(true);
    try {
      if (kontak.hp && kontak.hp.trim() && String(kontak.hp).trim().length < 10) {
        setKontakErrors({ hp: "Jumlah nomor belum sesuai" });
        return;
      }
      setKontakErrors({});
      const body: Record<string, any> = {
        tipe: "kontak_darurat",
        kontak_nama: kontak.nama,
        kontak_hp: kontak.hp,
      };
      if (kontak.id) body.id = kontak.id;
      const res = await fetch("/api/setting_halaman_depan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Gagal menyimpan kontak darurat");
      }
      await reloadSetting();
      toast.success("Kontak darurat bidan desa berhasil disimpan");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan server",
      );
    } finally {
      setSaving(false);
    }
  };

  const reloadSetting = async () => {
    const res = await fetch("/api/setting_halaman_depan", {
      cache: "no-store",
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.error || "Gagal membaca ulang setting halaman depan");
    }
    const data = await res.json();
    if (!Array.isArray(data)) {
      throw new Error("Format data setting halaman depan tidak sesuai.");
    }
    const list: Row[] = data;

    const anggotaList = list
      .filter((r) => r.tipe === "kepengurusan")
      .map((r) => ({
        id: r.id,
        jabatan: (r.jabatan ?? "ketua") as string,
        nama: r.nama ?? "",
      }));

    const seen = new Set<string>();
    const uniqueAnggota = anggotaList.filter((a) => {
      if (seen.has(a.jabatan)) return false;
      seen.add(a.jabatan);
      return true;
    });

    setAnggota(uniqueAnggota.sort((a, b) => JABATAN.indexOf(a.jabatan) - JABATAN.indexOf(b.jabatan)));

    const k = list.find((r) => r.tipe === "kontak_darurat");
    if (k)
      setKontak({
        id: k.id,
        nama: k.kontak_nama ?? "",
        hp: k.kontak_hp ?? "",
      });
  };

  const reloadArtikel = async () => {
    const res = await fetch("/api/artikel", { cache: "no-store" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Gagal membaca ulang artikel");
    }
    const data = (await res.json()) ?? [];
    const aList: Artikel[] = Array.isArray(data)
      ? data.map((r: any) => ({
          id: r.id,
          judul: r.judul_artikel ?? "",
          label: r.jenis_artikel ?? "",
          teks: r.isi_artikel ?? "",
        }))
      : [];
    setArtikels(aList);
  };

  const openAddArtikel = () => {
    setEditingArtikel(null);
    setFormArtikel({ ...DEFAULT_ARTIKEL });
  };

  const openEditArtikel = (a: Artikel) => {
    setEditingArtikel({ ...a });
    setFormArtikel({ ...a });
  };

  const saveArtikel = async () => {
    if (!formArtikel.judul.trim()) {
      toast.error("Judul artikel wajib diisi.");
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, any> = {
        judul_artikel: formArtikel.judul,
        jenis_artikel: formArtikel.label,
        isi_artikel: formArtikel.teks,
      };
      if (editingArtikel?.id) body.id = editingArtikel.id;

      const res = await fetch("/api/artikel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Gagal menyimpan artikel");
      }

      setEditingArtikel(null);
      setFormArtikel({ ...DEFAULT_ARTIKEL });
      await reloadArtikel();
      toast.success(
        editingArtikel?.id
          ? "Artikel berhasil diperbarui"
          : "Artikel berhasil ditambahkan",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan server",
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteArtikel = async (id?: number) => {
    if (!id) return;
    if (!window.confirm("Hapus artikel ini?")) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/artikel?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus artikel");
      await reloadArtikel();
      toast.success("Artikel berhasil dihapus");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus artikel",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-12 text-center text-slate-500">
        Memuat setting halaman depan...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-3">
          <Settings className="h-5 w-5 text-brand-600" />
          <h3 className="text-base font-semibold text-slate-900">
            Setting Halaman Depan
          </h3>
        </div>
        <p className="text-sm text-slate-500">
          Atur data yang ditampilkan di halaman landing page (beranda). Isikan
          sesuai kebutuhan admin lalu klik simpan pada masing-masing bagian.
        </p>
      </div>

      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              1. Kepengurusan Posyandu
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Tiga jabatan tetap (ketua, sekretaris, bidan desa).
              Hanya nama yang dapat diubah; tidak bisa ditambah atau dihapus.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {anggota.map((a, i) => (
            <div
              key={`anggota-${i}`}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end border border-slate-100 rounded-lg p-3 bg-white/50"
            >
              <div>
                <label className="label block text-xs text-slate-500 mb-1">
                  Jabatan
                </label>
                <div className="input w-full bg-slate-100 text-slate-700 font-medium rounded-lg px-3 py-2">
                  {JABATAN_LABEL[a.jabatan]}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="label block text-xs text-slate-500 mb-1">
                  Nama
                </label>
                <input
                  className="input w-full"
                  value={a.nama}
                  onChange={(ev) => updateAnggota(i, "nama", ev.target.value)}
                  placeholder="Nama lengkap"
                  disabled={loading || saving}
                />
              </div>
              <div className="text-xs text-slate-400">
                Tidak dapat dihapus
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={saveAnggota}
            disabled={loading || saving}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Kepengurusan"}
          </button>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              2. Kontak Darurat Bidan Desa
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Nama dan nomor HP bidan desa untuk kontak darurat di landing page.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label block">Nomor HP</label>
            <input
              className={
                "input w-full " +
                (hpValid === false
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
                  : hpValid === true
                    ? "border-emerald-500 focus:border-emerald-500 focus:ring-emerald-500/20"
                    : "")
              }
              value={kontak.hp}
              onChange={(ev) => {
                setKontak({ ...kontak, hp: ev.target.value });
                if (kontakErrors.hp) setKontakErrors({});
                const trimmed = ev.target.value.trim();
                if (trimmed === "") {
                  setHpValid(null);
                } else if (trimmed.length < 10) {
                  setHpValid(false);
                } else {
                  setHpValid(true);
                }
              }}
              placeholder="0812-...."
              disabled={loading || saving}
            />
            {kontakErrors.hp && (
              <p className="mt-1 text-xs text-red-600">{kontakErrors.hp}</p>
            )}
            {hpValid === false && !kontakErrors.hp && (
              <p className="mt-1 text-xs text-red-600">No HP kurang dari 10</p>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={saveKontak}
            disabled={loading || saving}
            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Kontak Darurat"}
          </button>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              3. Setting Artikel
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Kelola artikel yang ditampilkan di halaman landing page. Isian
              judul, label, dan teks artikel.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddArtikel}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 text-xs sm:text-sm bg-brand-50 hover:bg-brand-100 text-brand-700 font-medium rounded-lg px-3 py-2 transition disabled:opacity-50 disabled:cursor-not-allowed">
            <Plus className="h-3.5 w-3.5" /> {editingArtikel ? "Batal" : "Tambah Artikel"}
          </button>
        </div>

        <div
          className={`mt-4 space-y-4 rounded-lg border border-slate-100 p-4 bg-white/50 transition ${loading || saving ? "opacity-50 pointer-events-none" : ""}`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label block text-xs text-slate-500 mb-1">
                Judul Artikel
              </label>
              <input
                className="input w-full"
                value={formArtikel.judul}
                onChange={(ev) =>
                  setFormArtikel({ ...formArtikel, judul: ev.target.value })
                }
                placeholder="Contoh: Tips Kesehatan Balita"
                disabled={loading || saving}
              />
            </div>

            <div>
              <label className="label block text-xs text-slate-500 mb-1">
                Label
              </label>
              <input
                className="input w-full"
                value={formArtikel.label}
                onChange={(ev) =>
                  setFormArtikel({ ...formArtikel, label: ev.target.value })
                }
                placeholder="Contoh: Kesehatan"
                disabled={loading || saving}
              />
            </div>
          </div>

          <div>
            <label className="label block text-xs text-slate-500 mb-1">
              Teks Artikel
            </label>
            <textarea
              className="input w-full min-h-[120px]"
              value={formArtikel.teks}
              onChange={(ev) =>
                setFormArtikel({ ...formArtikel, teks: ev.target.value })
              }
              placeholder="Isi teks artikel di sini..."
              disabled={loading || saving}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingArtikel(null);
                setFormArtikel({ ...DEFAULT_ARTIKEL });
              }}
              disabled={loading || saving}
              className="btn-ghost text-xs sm:text-sm px-3 py-2"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={saveArtikel}
              disabled={loading || saving || !formArtikel.judul.trim()}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm px-3 py-2"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Menyimpan..." : editingArtikel ? "Simpan Perubahan" : "Simpan Artikel"}
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          {artikels.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">
              Belum ada artikel. Tambahkan artikel di atas.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {artikels.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50/50 transition"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {a.judul || "-"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {a.label || "-"} •
                      {a.teks ? a.teks.slice(0, 80) + (a.teks.length > 80 ? "..." : "") : "-"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditArtikel(a)}
                      disabled={loading || saving}
                      className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50 transition disabled:opacity-50"
                      aria-label="Ubah artikel"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteArtikel(a.id)}
                      disabled={loading || saving}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 transition disabled:opacity-50"
                      aria-label="Hapus artikel"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
