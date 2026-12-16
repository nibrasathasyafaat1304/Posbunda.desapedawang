import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const COLORS = {
  green: "#104F17",
  greenLight: "#EAF4EA",
  ink: "#17221A",
  muted: "#6C786E",
  border: "#E5EBE5",
  background: "#F6F8F5",
  white: "#FFFFFF",
  amber: "#A65B00",
  red: "#A33434",
};

const TABS = [
  { key: "home", label: "Beranda", icon: "⌂" },
  { key: "schedule", label: "Jadwal", icon: "▦" },
  { key: "kms", label: "KMS", icon: "♡" },
  { key: "articles", label: "Artikel", icon: "▤" },
];

function formatDate(value) {
  if (!value) return "Tanggal belum tersedia";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function timeText(value) {
  if (!value) return "";
  return String(value).slice(0, 5);
}

function localDateKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Respons server tidak dapat dibaca.");
  }
  if (!response.ok) {
    throw new Error(payload?.error || `Permintaan gagal (${response.status}).`);
  }
  return payload;
}

function AppButton({ title, onPress, secondary, disabled, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        secondary && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>
        {title}
      </Text>
    </Pressable>
  );
}

function SectionTitle({ title, action, onAction }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.linkText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function EmptyState({ title, detail }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{detail}</Text>
    </View>
  );
}

function ScheduleCard({ item }) {
  const time = [timeText(item.jam), timeText(item.jam_selesai)]
    .filter(Boolean)
    .join(" – ");
  return (
    <View style={styles.listCard}>
      <View style={styles.dateBadge}>
        <Text style={styles.dateBadgeMonth}>
          {String(item.tanggal || "").slice(5, 7) || "—"}
        </Text>
        <Text style={styles.dateBadgeDay}>
          {String(item.tanggal || "").slice(8, 10) || "—"}
        </Text>
      </View>
      <View style={styles.listCardContent}>
        <Text style={styles.cardTitle}>{item.nama_kegiatan || "Kegiatan Posyandu"}</Text>
        <Text style={styles.cardMeta}>
          {formatDate(item.tanggal)}
          {time ? ` · ${time}` : ""}
        </Text>
        {item.lokasi ? <Text style={styles.cardMeta}>⌖ {item.lokasi}</Text> : null}
        {item.keterangan ? (
          <Text style={styles.cardDescription}>{item.keterangan}</Text>
        ) : null}
      </View>
    </View>
  );
}

function ArticleCard({ item, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.articleCard}>
      <View style={styles.articleIcon}>
        <Text style={styles.articleIconText}>✦</Text>
      </View>
      <View style={styles.articleContent}>
        <Text style={styles.articleCategory}>
          {item.jenis_artikel || "INFORMASI KESEHATAN"}
        </Text>
        <Text style={styles.cardTitle}>{item.judul_artikel || "Artikel Posyandu"}</Text>
        <Text numberOfLines={3} style={styles.cardDescription}>
          {item.keterangan_artikel || item.isi_artikel || "Ketuk untuk membaca artikel."}
        </Text>
        <Text style={styles.linkText}>Baca selengkapnya →</Text>
      </View>
    </Pressable>
  );
}

export default function App() {
  const [tab, setTab] = useState("home");
  const [apiBase, setApiBase] = useState("");
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [schedule, setSchedule] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [nik, setNik] = useState("");
  const [kmsResult, setKmsResult] = useState(null);
  const [kmsLoading, setKmsLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);

  const apiUrl = useCallback(
    (path) => `${apiBase.replace(/\/+$/, "")}${path}`,
    [apiBase],
  );

  const upcomingSchedule = useMemo(() => {
    const today = localDateKey();
    return [...schedule]
      .filter((item) => item.tanggal && String(item.tanggal).slice(0, 10) >= today)
      .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
  }, [schedule]);

  const loadContent = useCallback(async () => {
    if (!apiBase) {
      setSchedule([]);
      setArticles([]);
      setLoadError("");
      return;
    }

    setLoading(true);
    setLoadError("");
    const results = await Promise.allSettled([
      getJson(apiUrl("/api/jadwal")),
      getJson(apiUrl("/api/artikel")),
    ]);
    const failures = [];

    if (results[0].status === "fulfilled" && Array.isArray(results[0].value)) {
      setSchedule(results[0].value);
    } else {
      failures.push(
        results[0].status === "rejected"
          ? results[0].reason.message
          : "Format data jadwal tidak sesuai.",
      );
    }

    if (results[1].status === "fulfilled" && Array.isArray(results[1].value)) {
      setArticles(results[1].value);
    } else {
      failures.push(
        results[1].status === "rejected"
          ? results[1].reason.message
          : "Format data artikel tidak sesuai.",
      );
    }

    setLoadError(failures.join(" "));
    setLoading(false);
  }, [apiBase, apiUrl]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const saveServerUrl = () => {
    const cleaned = urlDraft.trim().replace(/\/+$/, "");
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      Alert.alert(
        "Alamat server belum benar",
        "Masukkan alamat server yang diawali https:// atau http://.",
      );
      return;
    }
    if (cleaned !== apiBase) {
      setSchedule([]);
      setArticles([]);
    }
    setApiBase(cleaned);
    setSettingsVisible(false);
    setTab("home");
  };

  const checkKms = async () => {
    const cleanNik = nik.replace(/\D/g, "");
    if (!/^\d{16}$/.test(cleanNik)) {
      Alert.alert("NIK belum sesuai", "Masukkan NIK anak yang terdiri dari 16 angka.");
      return;
    }
    if (!apiBase) {
      Alert.alert("Server belum diatur", "Isi alamat server PosBunda terlebih dahulu.");
      setSettingsVisible(true);
      setUrlDraft(apiBase);
      return;
    }

    setKmsLoading(true);
    setKmsResult(null);
    try {
      const result = await getJson(
        `${apiUrl("/api/kms-online")}?nik=${encodeURIComponent(cleanNik)}`,
      );
      setKmsResult({ status: result.statusGizi || "Belum Ada Data" });
    } catch (error) {
      setKmsResult({ error: error.message || "KMS tidak dapat dimuat." });
    } finally {
      setKmsLoading(false);
    }
  };

  const openSettings = () => {
    setUrlDraft(apiBase);
    setSettingsVisible(true);
  };

  const renderHome = () => (
    <>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>POSYANDU NUSA INDAH · DESA PEDAWANG</Text>
        <Text style={styles.heroTitle}>Sehat tumbuh,{"\n"}bahagia bersama.</Text>
        <Text style={styles.heroSubtitle}>
          Informasi layanan ibu dan anak dalam genggaman keluarga.
        </Text>
        <AppButton
          title="Lihat jadwal Posyandu"
          onPress={() => setTab("schedule")}
          style={styles.heroButton}
        />
        <View style={styles.heroDecor} />
      </View>

      {!apiBase ? (
        <Pressable onPress={openSettings} style={styles.setupBanner}>
          <Text style={styles.setupTitle}>Hubungkan ke server PosBunda</Text>
          <Text style={styles.setupText}>
            Atur alamat server agar jadwal dan artikel dapat dimuat. Ketuk di sini untuk
            mulai.
          </Text>
          <Text style={styles.linkText}>Atur alamat server →</Text>
        </Pressable>
      ) : null}

      <SectionTitle
        title="Akses cepat"
        action="Atur server"
        onAction={openSettings}
      />
      <View style={styles.quickGrid}>
        <Pressable onPress={() => setTab("kms")} style={styles.quickCard}>
          <Text style={styles.quickIcon}>♡</Text>
          <Text style={styles.quickTitle}>KMS Online</Text>
          <Text style={styles.quickDetail}>Cek informasi pertumbuhan anak</Text>
        </Pressable>
        <Pressable onPress={() => setTab("articles")} style={styles.quickCard}>
          <Text style={[styles.quickIcon, styles.quickIconGold]}>✦</Text>
          <Text style={styles.quickTitle}>Artikel</Text>
          <Text style={styles.quickDetail}>Baca info kesehatan keluarga</Text>
        </Pressable>
      </View>

      <SectionTitle
        title="Jadwal terdekat"
        action="Semua jadwal"
        onAction={() => setTab("schedule")}
      />
      {upcomingSchedule.length ? (
        <ScheduleCard item={upcomingSchedule[0]} />
      ) : (
        <View style={styles.panel}>
          <Text style={styles.panelText}>
            {apiBase
              ? "Belum ada jadwal mendatang. Tarik layar ke bawah untuk memuat ulang."
              : "Jadwal kegiatan akan tampil di sini setelah server terhubung."}
          </Text>
        </View>
      )}
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
    </>
  );

  const renderSchedule = () => (
    <>
      <Text style={styles.pageTitle}>Jadwal Posyandu</Text>
      <Text style={styles.pageSubtitle}>
        Catat waktu layanan berikutnya untuk ibu dan buah hati.
      </Text>
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
      {upcomingSchedule.length ? (
        upcomingSchedule.map((item, index) => (
          <ScheduleCard
            key={item.id_jadwal || `${item.tanggal}-${index}`}
            item={item}
          />
        ))
      ) : (
        <EmptyState
          title={apiBase ? "Belum ada jadwal mendatang" : "Server belum terhubung"}
          detail={
            apiBase
              ? "Silakan periksa kembali nanti atau tarik layar untuk memuat ulang."
              : "Atur alamat server PosBunda melalui ikon pengaturan di atas."
          }
        />
      )}
    </>
  );

  const renderKms = () => (
    <>
      <Text style={styles.pageTitle}>KMS Online</Text>
      <Text style={styles.pageSubtitle}>
        Lihat status dari catatan pertumbuhan anak yang terdaftar.
      </Text>
      <View style={styles.formCard}>
        <Text style={styles.inputLabel}>NIK anak</Text>
        <TextInput
          accessibilityLabel="NIK anak"
          value={nik}
          onChangeText={(value) => {
            setNik(value.replace(/\D/g, "").slice(0, 16));
            setKmsResult(null);
          }}
          placeholder="Masukkan 16 angka NIK"
          placeholderTextColor="#98A39A"
          keyboardType="number-pad"
          maxLength={16}
          style={styles.input}
        />
        <Text style={styles.privacyNote}>
          NIK hanya digunakan untuk permintaan ini dan tidak disimpan oleh aplikasi.
          Gunakan server HTTPS yang tepercaya.
        </Text>
        <AppButton
          title={kmsLoading ? "Memeriksa..." : "Periksa KMS"}
          onPress={checkKms}
          disabled={kmsLoading}
        />
        {kmsLoading ? <ActivityIndicator color={COLORS.green} style={styles.spinner} /> : null}
      </View>
      {kmsResult ? (
        kmsResult.error ? (
          <View style={styles.resultError}>
            <Text style={styles.resultTitle}>Data belum dapat ditampilkan</Text>
            <Text style={styles.cardDescription}>{kmsResult.error}</Text>
          </View>
        ) : (
          <View style={styles.resultCard}>
            <Text style={styles.eyebrow}>STATUS PERTUMBUHAN</Text>
            <Text
              style={[
                styles.resultStatus,
                kmsResult.status === "Stunting" && { color: COLORS.red },
                kmsResult.status === "Resiko" && { color: COLORS.amber },
              ]}
            >
              {kmsResult.status}
            </Text>
            <Text style={styles.cardDescription}>
              Hasil ini merupakan informasi dari catatan yang tersedia, bukan diagnosis.
              Konsultasikan pertumbuhan anak dengan kader Posyandu atau tenaga kesehatan.
            </Text>
          </View>
        )
      ) : null}
    </>
  );

  const renderArticles = () => (
    <>
      <Text style={styles.pageTitle}>Artikel & Informasi</Text>
      <Text style={styles.pageSubtitle}>
        Informasi kesehatan keluarga dari Posyandu.
      </Text>
      {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
      {articles.length ? (
        articles.map((item, index) => (
          <ArticleCard
            key={item.id || `article-${index}`}
            item={item}
            onPress={() => setSelectedArticle(item)}
          />
        ))
      ) : (
        <EmptyState
          title={apiBase ? "Belum ada artikel" : "Server belum terhubung"}
          detail={
            apiBase
              ? "Artikel baru akan tampil di sini saat tersedia."
              : "Atur alamat server PosBunda melalui ikon pengaturan di atas."
          }
        />
      )}
    </>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <View style={styles.appHeader}>
        <View>
          <Text style={styles.brand}>PosBunda</Text>
          <Text style={styles.brandCaption}>Sahabat keluarga sehat</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pengaturan server"
          onPress={openSettings}
          style={styles.settingsButton}
        >
          <Text style={styles.settingsIcon}>⚙</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={COLORS.green} size="small" />
          <Text style={styles.loadingText}>Memuat informasi Posyandu...</Text>
        </View>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadContent}
            tintColor={COLORS.green}
          />
        }
      >
        {tab === "home" && renderHome()}
        {tab === "schedule" && renderSchedule()}
        {tab === "kms" && renderKms()}
        {tab === "articles" && renderArticles()}
      </ScrollView>

      <View style={styles.tabBar}>
        {TABS.map((item) => {
          const selected = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={styles.tabItem}
            >
              <Text style={[styles.tabIcon, selected && styles.tabSelected]}>
                {item.icon}
              </Text>
              <Text style={[styles.tabLabel, selected && styles.tabSelected]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Modal
        visible={settingsVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setSettingsVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.settingsSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.pageTitle}>Hubungkan server</Text>
            <Text style={styles.pageSubtitle}>
              Masukkan alamat website PosBunda yang memiliki API jadwal, artikel, dan
              KMS. Alamat ini tersimpan selama aplikasi terbuka.
            </Text>
            <Text style={styles.inputLabel}>Alamat server</Text>
            <TextInput
              accessibilityLabel="Alamat server PosBunda"
              value={urlDraft}
              onChangeText={setUrlDraft}
              placeholder="https://posbunda.example.id"
              placeholderTextColor="#98A39A"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.input}
            />
            <Text style={styles.privacyNote}>
              Di Snack pada handphone, jangan gunakan localhost. Gunakan domain HTTPS
              yang bisa diakses publik atau alamat IP komputer di jaringan Wi-Fi yang
              sama.
            </Text>
            <AppButton title="Simpan alamat server" onPress={saveServerUrl} />
            <AppButton
              title="Batal"
              secondary
              onPress={() => setSettingsVisible(false)}
              style={styles.cancelButton}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={Boolean(selectedArticle)}
        animationType="slide"
        onRequestClose={() => setSelectedArticle(null)}
      >
        <SafeAreaView style={styles.articleModal}>
          <View style={styles.articleModalHeader}>
            <Pressable
              onPress={() => setSelectedArticle(null)}
              accessibilityRole="button"
            >
              <Text style={styles.linkText}>← Kembali</Text>
            </Pressable>
          </View>
          {selectedArticle ? (
            <ScrollView contentContainerStyle={styles.articleModalContent}>
              <Text style={styles.articleCategory}>
                {selectedArticle.jenis_artikel || "INFORMASI KESEHATAN"}
              </Text>
              <Text style={styles.articleTitle}>
                {selectedArticle.judul_artikel || "Artikel Posyandu"}
              </Text>
              <Text style={styles.cardMeta}>
                {selectedArticle.nama_penginput || "Petugas Posyandu"}
              </Text>
              <Text style={styles.articleBody}>
                {selectedArticle.isi_artikel ||
                  selectedArticle.keterangan_artikel ||
                  "Isi artikel belum tersedia."}
              </Text>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  appHeader: {
    minHeight: 68,
    paddingHorizontal: 22,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
  },
  brand: { color: COLORS.green, fontSize: 21, fontWeight: "800", letterSpacing: -0.5 },
  brandCaption: { color: COLORS.muted, fontSize: 11, marginTop: 1 },
  settingsButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  settingsIcon: { fontSize: 20, color: COLORS.green },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingBottom: 8,
  },
  loadingText: { color: COLORS.muted, fontSize: 12 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 30 },
  hero: {
    overflow: "hidden",
    backgroundColor: COLORS.green,
    borderRadius: 25,
    padding: 23,
    marginBottom: 25,
  },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1, color: "#6A9E6C" },
  heroTitle: {
    color: COLORS.white,
    fontSize: 31,
    lineHeight: 37,
    fontWeight: "800",
    letterSpacing: -0.8,
    marginTop: 12,
  },
  heroSubtitle: {
    color: "#D8E9D8",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
    maxWidth: 245,
  },
  heroButton: { alignSelf: "flex-start", marginTop: 18, backgroundColor: "#FFFFFF" },
  heroDecor: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    right: -53,
    top: 76,
    borderWidth: 24,
    borderColor: "rgba(255,255,255,0.08)",
  },
  button: {
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 17,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.green,
  },
  buttonSecondary: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },
  buttonTextSecondary: { color: COLORS.ink },
  setupBanner: {
    borderRadius: 18,
    padding: 17,
    backgroundColor: "#FFF7E9",
    borderWidth: 1,
    borderColor: "#F3E2C2",
    marginBottom: 24,
  },
  setupTitle: { fontSize: 15, fontWeight: "800", color: COLORS.ink },
  setupText: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    marginTop: 3,
  },
  sectionTitle: { color: COLORS.ink, fontSize: 18, fontWeight: "800" },
  linkText: { color: COLORS.green, fontSize: 12, fontWeight: "700" },
  quickGrid: { flexDirection: "row", gap: 11, marginBottom: 24 },
  quickCard: {
    flex: 1,
    minHeight: 139,
    padding: 15,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIcon: { color: COLORS.green, fontSize: 26, fontWeight: "700" },
  quickIconGold: { color: "#C58628" },
  quickTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800", marginTop: 10 },
  quickDetail: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  panel: {
    borderRadius: 17,
    padding: 17,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },
  panelText: { color: COLORS.muted, fontSize: 13, lineHeight: 19 },
  pageTitle: { color: COLORS.ink, fontSize: 24, fontWeight: "800", letterSpacing: -0.4 },
  pageSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 21 },
  listCard: {
    flexDirection: "row",
    gap: 13,
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 11,
  },
  dateBadge: {
    width: 48,
    height: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.greenLight,
  },
  dateBadgeMonth: { color: COLORS.green, fontSize: 10, fontWeight: "700" },
  dateBadgeDay: { color: COLORS.green, fontSize: 18, fontWeight: "800" },
  listCardContent: { flex: 1 },
  cardTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800", lineHeight: 20 },
  cardMeta: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 4 },
  cardDescription: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  emptyState: {
    alignItems: "center",
    padding: 26,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { color: COLORS.ink, fontSize: 15, fontWeight: "800", textAlign: "center" },
  emptyText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 7 },
  errorText: { color: COLORS.red, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  formCard: {
    padding: 18,
    borderRadius: 19,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputLabel: { color: COLORS.ink, fontSize: 12, fontWeight: "800", marginBottom: 8 },
  input: {
    minHeight: 49,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    color: COLORS.ink,
    fontSize: 14,
    backgroundColor: "#FCFDFC",
  },
  privacyNote: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 9, marginBottom: 15 },
  spinner: { marginTop: 12 },
  resultCard: {
    backgroundColor: COLORS.greenLight,
    borderRadius: 18,
    padding: 19,
    marginTop: 14,
  },
  resultError: {
    backgroundColor: "#FFF1F1",
    borderRadius: 18,
    padding: 17,
    marginTop: 14,
  },
  resultTitle: { color: COLORS.red, fontSize: 15, fontWeight: "800" },
  resultStatus: { color: COLORS.green, fontSize: 27, fontWeight: "800", marginTop: 9 },
  articleCard: {
    flexDirection: "row",
    gap: 13,
    padding: 15,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  articleIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFF5E5",
    alignItems: "center",
    justifyContent: "center",
  },
  articleIconText: { color: "#B97818", fontSize: 21 },
  articleContent: { flex: 1 },
  articleCategory: { color: COLORS.green, fontSize: 9, fontWeight: "800", letterSpacing: 0.8, marginBottom: 6 },
  tabBar: {
    minHeight: 67,
    flexDirection: "row",
    paddingBottom: Platform.OS === "ios" ? 4 : 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabItem: { flex: 1, justifyContent: "center", alignItems: "center", gap: 2 },
  tabIcon: { color: "#89938A", fontSize: 21, fontWeight: "700" },
  tabLabel: { color: "#89938A", fontSize: 10, fontWeight: "600" },
  tabSelected: { color: COLORS.green },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(16,35,18,0.38)" },
  settingsSheet: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    backgroundColor: COLORS.background,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CAD2CA",
    alignSelf: "center",
    marginBottom: 20,
  },
  cancelButton: { marginTop: 9 },
  articleModal: { flex: 1, backgroundColor: COLORS.background },
  articleModalHeader: { paddingHorizontal: 20, paddingVertical: 16 },
  articleModalContent: { paddingHorizontal: 22, paddingBottom: 32, paddingTop: 12 },
  articleTitle: { color: COLORS.ink, fontSize: 25, lineHeight: 32, fontWeight: "800", marginBottom: 8 },
  articleBody: { color: COLORS.ink, fontSize: 15, lineHeight: 25, marginTop: 25 },
});
