import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  AppState,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as SecureStore from "expo-secure-store";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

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
  { key: "records", label: "Data", icon: "▣" },
  { key: "kms", label: "KMS", icon: "♡" },
  { key: "articles", label: "Artikel", icon: "▤" },
];

const STORAGE_KEY = "posbunda-mobile-offline-v1";
const SESSION_STORAGE_KEY = "posbunda-mobile-session-v1";

const RECORD_TYPES = [
  {
    key: "balita",
    label: "Balita",
    fields: [
      { key: "nama", label: "Nama balita", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      {
        key: "jenisKelamin",
        label: "Jenis kelamin",
        type: "select",
        options: [
          { label: "Laki-laki", value: "L" },
          { label: "Perempuan", value: "F" },
        ],
      },
      { key: "tglLahir", label: "Tanggal lahir (YYYY-MM-DD)", type: "date" },
      { key: "namaIbu", label: "Nama orang tua" },
      { key: "alamat", label: "Alamat", multiline: true },
    ],
  },
  {
    key: "pertumbuhan",
    label: "Pertumbuhan",
    fields: [
      { key: "balitaId", label: "Nama balita", type: "child", required: true },
      { key: "tanggal", label: "Tanggal ukur (YYYY-MM-DD)", type: "date", required: true },
      { key: "berat", label: "Berat (kg)", type: "number" },
      { key: "tinggi", label: "Tinggi (cm)", type: "number" },
      { key: "lingkarKepala", label: "Lingkar kepala (cm)", type: "number" },
      { key: "lila", label: "LiLa (cm)", type: "number" },
    ],
  },
  {
    key: "imunisasi",
    label: "Imunisasi",
    fields: [
      { key: "balitaId", label: "Nama balita", type: "child", required: true },
      { key: "tanggal", label: "Tanggal (YYYY-MM-DD)", type: "date", required: true },
      { key: "jenis", label: "Jenis vaksin", required: true },
      { key: "petugas", label: "Petugas" },
    ],
  },
  {
    key: "ibu",
    label: "Data Ibu",
    fields: [
      { key: "nama", label: "Nama ibu", required: true },
      { key: "nik", label: "NIK", keyboardType: "number-pad", maxLength: 16 },
      { key: "alamat", label: "Alamat", multiline: true },
      { key: "tgl_lahir", label: "Tanggal lahir (YYYY-MM-DD)", type: "date" },
      {
        key: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ["Hamil", "Menyusui", "Nifas"],
      },
      { key: "hpht", label: "HPHT (YYYY-MM-DD)", type: "date" },
      { key: "noHp", label: "Nomor HP", keyboardType: "phone-pad" },
      { key: "bb", label: "Berat badan (kg)", type: "number" },
      { key: "tb", label: "Tinggi badan (cm)", type: "number" },
      { key: "lila", label: "LiLA (cm)", type: "number" },
      { key: "lp", label: "Lingkar perut (cm)", type: "number" },
      { key: "tfu", label: "TFU (cm)", type: "number" },
      { key: "tensi", label: "Tekanan darah" },
      { key: "gula_darah", label: "Gula darah (mg/dL)", type: "number" },
      { key: "asam_urat", label: "Asam urat (mg/dL)", type: "number" },
      { key: "kolesterol", label: "Kolesterol (mg/dL)", type: "number" },
      {
        key: "tbc",
        label: "Skrining TBC",
        type: "select",
        options: ["Negatif", "Positif", "Suspek"],
      },
      { key: "obat_obatan", label: "Obat-obatan", multiline: true },
    ],
  },
];

const EMPTY_RECORDS = {
  balita: [],
  pertumbuhan: [],
  imunisasi: [],
  ibu: [],
};

function createLocalId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function decodeServerRows(table, rows, currentRecords) {
  const existingByServerId = new Map(
    (currentRecords[table] || [])
      .filter((row) => row._serverId)
      .map((row) => [String(row._serverId), row]),
  );
  const pendingRows = (currentRecords[table] || []).filter(
    (row) => row._syncState !== "synced",
  );
  const pendingByServerId = new Map(
    pendingRows
      .filter((row) => row._serverId)
      .map((row) => [String(row._serverId), row]),
  );
  const pendingDeletes = new Set(
    pendingRows
      .filter((row) => row._syncState === "pending_delete")
      .map((row) => String(row._serverId)),
  );
  const remoteRows = rows
    .filter((row) => !pendingDeletes.has(String(row.id)))
    .map((row) => {
      const local = pendingByServerId.get(String(row.id));
      const existing = existingByServerId.get(String(row.id));
      const child =
        table === "pertumbuhan" || table === "imunisasi"
          ? getChildByReference(currentRecords, row.balitaId)
          : null;
      return (
        local || {
          ...row,
          _localId: existing?._localId || `${table}-${row.id}`,
          _serverId: Number(row.id),
          _syncState: "synced",
          ...(child ? { _balitaLocalId: child._localId } : {}),
        }
      );
    });
  const remoteIds = new Set(remoteRows.map((row) => String(row._serverId)));
  const pendingLocalRows = pendingRows.filter(
    (row) => !row._serverId || !remoteIds.has(String(row._serverId)),
  );
  return [...pendingLocalRows, ...remoteRows];
}

function getChildByReference(records, reference) {
  if (reference == null || reference === "") return null;
  const references = Array.isArray(reference) ? reference : [reference];
  return (records.balita || []).find((child) =>
    references.some(
      (value) =>
        child._localId === String(value) ||
        String(child._serverId || "") === String(value) ||
        String(child.id || "") === String(value),
    ),
  );
}

function makeServerPayload(table, record, records, user) {
  const config = RECORD_TYPES.find((item) => item.key === table);
  if (!config) throw new Error("Jenis data tidak didukung.");

  const payload = {};
  for (const field of config.fields) {
    if (field.type === "child") {
      const child = getChildByReference(records, [
        record._balitaLocalId,
        record.balitaId,
      ]);
      if (!child || !child._serverId) {
        throw new Error(
          "Data balita terkait belum tersinkron. Sinkronkan data balita terlebih dahulu.",
        );
      }
      payload.balitaId = child._serverId;
      payload.namaBalita = child.nama;
      continue;
    }
    payload[field.key] =
      record[field.key] === undefined || record[field.key] === ""
        ? null
        : record[field.key];
  }

  if (table === "balita" && user?.role === "petugas_posyandu") {
    payload.petugas_id = user.id;
  }
  if (record._serverId) payload.id = record._serverId;
  return payload;
}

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

function isValidDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

async function getJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.headers || {}),
    },
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Respons server tidak dapat dibaca.");
  }
  if (!response.ok) {
    const error = new Error(
      payload?.error || `Permintaan gagal (${response.status}).`,
    );
    error.status = response.status;
    throw error;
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
  const [records, setRecords] = useState(EMPTY_RECORDS);
  const [outbox, setOutbox] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [sessionStorageReady, setSessionStorageReady] = useState(false);
  const [sessionCheckComplete, setSessionCheckComplete] = useState(false);
  const [sessionVerified, setSessionVerified] = useState(false);
  const [sessionRefreshKey, setSessionRefreshKey] = useState(0);
  const [hasSessionToken, setHasSessionToken] = useState(false);
  const [online, setOnline] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [loginVisible, setLoginVisible] = useState(false);
  const [loginRole, setLoginRole] = useState("petugas");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [recordType, setRecordType] = useState("balita");
  const [formVisible, setFormVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [nik, setNik] = useState("");
  const [kmsResult, setKmsResult] = useState(null);
  const [kmsLoading, setKmsLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const recordsRef = useRef(records);
  const outboxRef = useRef(outbox);
  const syncInProgress = useRef(false);
  const sessionTokenRef = useRef(null);

  const clearStoredSession = useCallback(async () => {
    sessionTokenRef.current = null;
    setHasSessionToken(false);
    setSessionVerified(false);
    setSessionCheckComplete(true);
    setCurrentUser(null);
    try {
      await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
    } catch (error) {
      console.error("Gagal menghapus sesi PosBunda dari perangkat", error);
      setStorageError("Sesi lokal tidak dapat dihapus dari penyimpanan aman.");
    }
  }, []);

  const apiUrl = useCallback(
    (path) => `${apiBase.replace(/\/+$/, "")}${path}`,
    [apiBase],
  );

  const replaceRecords = useCallback((update) => {
    const next =
      typeof update === "function" ? update(recordsRef.current) : update;
    recordsRef.current = next;
    setRecords(next);
    return next;
  }, []);

  const replaceOutbox = useCallback((update) => {
    const next =
      typeof update === "function" ? update(outboxRef.current) : update;
    outboxRef.current = next;
    setOutbox(next);
    return next;
  }, []);

  const upcomingSchedule = useMemo(() => {
    const today = localDateKey();
    return [...schedule]
      .filter((item) => item.tanggal && String(item.tanggal).slice(0, 10) >= today)
      .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
  }, [schedule]);

  const loadContent = useCallback(async () => {
    if (!apiBase || !online || !["home", "schedule", "articles"].includes(tab)) {
      if (!online) setLoadError("");
      return;
    }

    setLoading(true);
    setLoadError("");
    const resource = tab === "articles" ? "artikel" : "jadwal";
    try {
      const result = await getJson(apiUrl(`/api/${resource}`));
      if (!Array.isArray(result)) {
        throw new Error(`Format data ${resource} tidak sesuai.`);
      }
      if (resource === "artikel") setArticles(result);
      else setSchedule(result);
      setLoadError("");
    } catch (error) {
      setLoadError(error?.message || `Gagal memuat data ${resource}.`);
    }
    setLoading(false);
  }, [apiBase, apiUrl, online, tab]);

  const loadProtectedRecords = useCallback(async () => {
    if (!apiBase || !online || !currentUser || !sessionVerified) return;
    const tables =
      recordType === "pertumbuhan" || recordType === "imunisasi"
        ? ["balita", recordType]
        : [recordType];
    const results = await Promise.allSettled(
      tables.map((table) =>
        getJson(apiUrl(`/api/${table}`), {
          credentials: "include",
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        }),
      ),
    );
    const failed = [];
    const next = { ...recordsRef.current };

    results.forEach((result, index) => {
      const table = tables[index];
      if (result.status !== "fulfilled") {
        if (result.reason?.status === 401) clearStoredSession();
        failed.push(result.reason?.message || `Gagal memuat data ${table}.`);
        return;
      }
      if (!Array.isArray(result.value)) {
        failed.push(`Format data ${table} dari server tidak sesuai.`);
        return;
      }
      next[table] = decodeServerRows(table, result.value, next);
    });

    replaceRecords(next);
    if (failed.length) setSyncError(failed.join(" "));
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    currentUser,
    online,
    recordType,
    replaceRecords,
    sessionVerified,
  ]);

  const syncQueue = useCallback(async () => {
    if (
      !online ||
      !apiBase ||
      !currentUser ||
      !sessionVerified ||
      syncInProgress.current ||
      outboxRef.current.length === 0
    ) {
      return;
    }

    syncInProgress.current = true;
    setSyncing(true);
    setSyncError("");
    try {
      while (outboxRef.current.length > 0) {
        const operation = outboxRef.current[0];
        try {
          const method = operation.action === "delete" ? "DELETE" : "POST";
          let url = apiUrl(`/api/${operation.table}`);
          let body;

          if (method === "DELETE") {
            if (!operation.serverId) {
              replaceOutbox((queue) => queue.filter((item) => item.opId !== operation.opId));
              continue;
            }
            url += `?id=${encodeURIComponent(operation.serverId)}`;
          } else {
            const row = (recordsRef.current[operation.table] || []).find(
              (item) => item._localId === operation.localId,
            );
            if (!row) {
              replaceOutbox((queue) => queue.filter((item) => item.opId !== operation.opId));
              continue;
            }
            body = JSON.stringify(
              makeServerPayload(operation.table, row, recordsRef.current, currentUser),
            );
          }

          const response = await fetch(url, {
            method,
            credentials: "include",
            headers: {
              ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
              ...(sessionTokenRef.current
                ? { Authorization: `Bearer ${sessionTokenRef.current}` }
                : {}),
            },
            body,
          });
          let result = {};
          try {
            result = await response.json();
          } catch {
            if (response.ok) throw new Error("Respons server tidak dapat dibaca.");
          }
          if (!response.ok) {
            if (response.status === 401) {
              await clearStoredSession();
              throw new Error("Sesi berakhir. Masuk kembali untuk menyinkronkan data.");
            }
            throw new Error(result?.error || `Sinkronisasi gagal (${response.status}).`);
          }

          let serverId = operation.serverId;
          if (operation.action === "create") {
            serverId = Number(result?.id);
            if (!Number.isSafeInteger(serverId) || serverId < 1) {
              throw new Error("Server tidak mengembalikan ID data yang baru dibuat.");
            }
          }

          if (operation.action !== "delete") {
            replaceRecords((current) => ({
              ...current,
              [operation.table]: current[operation.table].map((row) =>
                row._localId === operation.localId
                  ? {
                      ...row,
                      id: serverId,
                      _serverId: serverId,
                      _syncState: "synced",
                    }
                  : row,
              ),
            }));
          } else {
            replaceRecords((current) => ({
              ...current,
              [operation.table]: current[operation.table].filter(
                (row) => row._localId !== operation.localId,
              ),
            }));
          }
          replaceOutbox((queue) => queue.filter((item) => item.opId !== operation.opId));
        } catch (error) {
          const message = error?.message || "Sinkronisasi gagal.";
          replaceOutbox((queue) =>
            queue.map((item) =>
              item.opId === operation.opId ? { ...item, error: message } : item,
            ),
          );
          setSyncError(message);
          break;
        }
      }
    } finally {
      syncInProgress.current = false;
      setSyncing(false);
    }
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    currentUser,
    online,
    replaceOutbox,
    replaceRecords,
    sessionVerified,
  ]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        if (stored) {
          const saved = JSON.parse(stored);
          setApiBase(saved.apiBase || "");
          setSchedule(Array.isArray(saved.schedule) ? saved.schedule : []);
          setArticles(Array.isArray(saved.articles) ? saved.articles : []);
          const savedRecords = { ...EMPTY_RECORDS, ...(saved.records || {}) };
          recordsRef.current = savedRecords;
          setRecords(savedRecords);
          const savedOutbox = Array.isArray(saved.outbox) ? saved.outbox : [];
          outboxRef.current = savedOutbox;
          setOutbox(savedOutbox);
          setCurrentUser(saved.currentUser || null);
        }
      })
      .catch((error) => {
        console.error("Gagal membaca data offline PosBunda", error);
        setStorageError("Data lokal tidak dapat dibaca. Periksa ruang penyimpanan perangkat.");
      })
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        apiBase,
        schedule,
        articles,
        records,
        outbox,
        currentUser,
      }),
    ).catch((error) => {
      console.error("Gagal menyimpan data offline PosBunda", error);
      setStorageError("Penyimpanan lokal gagal. Pastikan ruang perangkat masih tersedia.");
    });
  }, [apiBase, articles, currentUser, hydrated, outbox, records, schedule]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(SESSION_STORAGE_KEY)
      .then((token) => {
        if (!active) return;
        sessionTokenRef.current = token || null;
        setHasSessionToken(Boolean(token));
      })
      .catch((error) => {
        console.error("Gagal membaca sesi aman PosBunda", error);
        if (active) {
          setStorageError("Sesi aman tidak dapat dibaca. Masuk kembali diperlukan.");
        }
      })
      .finally(() => {
        if (active) setSessionStorageReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !sessionStorageReady || !apiBase) return;
    if (!online) {
      setSessionVerified(false);
      setSessionCheckComplete(true);
      return;
    }
    if (!sessionTokenRef.current) {
      setSessionVerified(false);
      setCurrentUser(null);
      setSessionCheckComplete(true);
      return;
    }
    if (sessionVerified && sessionTokenRef.current) return;

    let active = true;
    const token = sessionTokenRef.current;
    getJson(apiUrl("/api/auth/session"), {
      method: "POST",
      credentials: "include",
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (result) => {
        if (!result.sessionToken) {
          throw new Error("Server tidak mengembalikan token sesi aman.");
        }
        await SecureStore.setItemAsync(SESSION_STORAGE_KEY, result.sessionToken);
        if (!active) return;
        sessionTokenRef.current = result.sessionToken;
        setHasSessionToken(true);
        setCurrentUser(result.user || null);
        setSessionVerified(true);
        setSessionCheckComplete(true);
        setLoginVisible(false);
      })
      .catch(async (error) => {
        if (!active) return;
        if (error?.status === 401) {
          await clearStoredSession();
          setSessionCheckComplete(true);
        } else {
          setSyncError(error?.message || "Tidak dapat memeriksa sesi server.");
          if (!sessionTokenRef.current) setSessionCheckComplete(true);
        }
      });
    return () => {
      active = false;
    };
  }, [
    apiBase,
    apiUrl,
    clearStoredSession,
    hydrated,
    online,
    sessionStorageReady,
    sessionRefreshKey,
    sessionVerified,
  ]);

  useEffect(() => {
    if (!currentUser || !online || !sessionVerified) return;
    let active = true;
    const refreshAndSync = async () => {
      await syncQueue();
      if (active && tab === "records") await loadProtectedRecords();
    };
    refreshAndSync();
    return () => {
      active = false;
    };
  }, [
    currentUser,
    loadProtectedRecords,
    online,
    sessionVerified,
    syncQueue,
    tab,
  ]);

  useEffect(() => {
    if (
      hydrated &&
      sessionStorageReady &&
      sessionCheckComplete &&
      apiBase &&
      !hasSessionToken
    ) {
      setLoginVisible(true);
    }
  }, [
    apiBase,
    hasSessionToken,
    hydrated,
    sessionCheckComplete,
    sessionStorageReady,
  ]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setSessionVerified(false);
        setSessionRefreshKey((key) => key + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  const submitLogin = async () => {
    if (!apiBase || !online) {
      Alert.alert("Belum terhubung", "Masuk memerlukan koneksi internet dan alamat server.");
      return;
    }
    if (!loginUsername.trim() || !loginPassword) {
      Alert.alert("Data login belum lengkap", "Masukkan username dan password.");
      return;
    }

    setLoginLoading(true);
    try {
      const endpoint =
        loginRole === "petugas" ? "/api/login-petugas" : "/api/login";
      const result = await getJson(apiUrl(endpoint), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
          client: "mobile",
        }),
      });
      if (!result.sessionToken) {
        throw new Error("Server tidak mengembalikan token sesi aman.");
      }
      await SecureStore.setItemAsync(SESSION_STORAGE_KEY, result.sessionToken);
      sessionTokenRef.current = result.sessionToken;
      setHasSessionToken(true);
      setCurrentUser(result.user || null);
      setSessionVerified(true);
      setSessionCheckComplete(true);
      setLoginPassword("");
      setLoginVisible(false);
    } catch (error) {
      Alert.alert("Gagal masuk", error?.message || "Periksa koneksi dan data login.");
    } finally {
      setLoginLoading(false);
    }
  };

  const logout = async () => {
    if (!online) {
      Alert.alert("Perlu internet", "Hubungkan internet untuk mengakhiri sesi.");
      return;
    }
    if (outboxRef.current.length > 0) {
      Alert.alert(
        "Perubahan belum tersinkron",
        "Sinkronkan perubahan yang tertunda sebelum keluar dari akun.",
      );
      return;
    }
    if (online && apiBase) {
      try {
        await getJson(apiUrl("/api/auth/session"), {
          method: "DELETE",
          credentials: "include",
          headers: sessionTokenRef.current
            ? { Authorization: `Bearer ${sessionTokenRef.current}` }
            : {},
        });
      } catch (error) {
        console.error("Gagal mengakhiri sesi PosBunda", error);
        Alert.alert(
          "Gagal keluar",
          "Sesi server belum dapat diakhiri. Periksa koneksi lalu coba lagi.",
        );
        return;
      }
    }
    await clearStoredSession();
    setLoginVisible(true);
  };

  const openRecordForm = (row = null) => {
    const config = RECORD_TYPES.find((item) => item.key === recordType);
    const values = {};
    for (const field of config.fields) {
      if (field.type === "child") {
        values[field.key] =
          row?._balitaLocalId ||
          getChildByReference(recordsRef.current, row?.balitaId)?._localId ||
          "";
      } else {
        const value = row?.[field.key];
        values[field.key] =
          value == null
            ? ""
            : field.type === "date"
              ? String(value).slice(0, 10)
              : String(value);
      }
    }
    setEditingRecord(row);
    setFormValues(values);
    setFormError("");
    setFormVisible(true);
  };

  const saveRecord = () => {
    if (syncInProgress.current) {
      setFormError("Tunggu sinkronisasi selesai sebelum mengubah data.");
      return;
    }
    const config = RECORD_TYPES.find((item) => item.key === recordType);
    const missing = config.fields.find(
      (field) => field.required && !String(formValues[field.key] ?? "").trim(),
    );
    if (missing) {
      setFormError(`${missing.label} wajib diisi.`);
      return;
    }

    const values = {};
    for (const field of config.fields) {
      const raw = String(formValues[field.key] ?? "").trim();
      if (field.type === "child") {
        const child = getChildByReference(recordsRef.current, raw);
        if (!child) {
          setFormError("Pilih data balita yang tersedia di perangkat.");
          return;
        }
        values._balitaLocalId = child._localId;
        values.balitaId = child._serverId || child._localId;
      } else if (field.type === "number") {
        if (raw && !Number.isFinite(Number(raw.replace(",", ".")))) {
          setFormError(`${field.label} harus berupa angka.`);
          return;
        }
        values[field.key] = raw ? Number(raw.replace(",", ".")) : null;
      } else {
        if (field.type === "date" && raw && !isValidDateOnly(raw)) {
          setFormError(`Format ${field.label} harus YYYY-MM-DD.`);
          return;
        }
        values[field.key] = raw || null;
      }
    }

    const row = {
      ...(editingRecord || {}),
      ...values,
      _localId: editingRecord?._localId || createLocalId(),
      _serverId: editingRecord?._serverId || null,
      _syncState: "pending",
    };
    const action = row._serverId ? "update" : "create";
    const previousOperation = outboxRef.current.find(
      (operation) => operation.localId === row._localId,
    );
    replaceRecords((current) => ({
      ...current,
      [recordType]: editingRecord
        ? current[recordType].map((item) =>
            item._localId === row._localId ? row : item,
          )
        : [row, ...current[recordType]],
    }));
    const nextOperation = {
      opId: previousOperation?.opId || createLocalId(),
      table: recordType,
      localId: row._localId,
      serverId: row._serverId,
      action,
      error: null,
    };
    replaceOutbox((queue) => {
      const position = queue.findIndex(
        (operation) => operation.localId === row._localId,
      );
      if (position < 0) return [...queue, nextOperation];
      return queue.map((operation, index) =>
        index === position ? nextOperation : operation,
      );
    });
    setFormVisible(false);
    if (online && apiBase) {
      if (currentUser) {
        syncQueue();
      } else {
        setLoginVisible(true);
      }
    }
  };

  const requestDeleteRecord = (row) => {
    if (syncInProgress.current) {
      Alert.alert("Sedang menyinkronkan", "Coba hapus data setelah sinkronisasi selesai.");
      return;
    }
    if (recordType === "balita") {
      const hasRelatedData = ["pertumbuhan", "imunisasi"].some((table) =>
        (recordsRef.current[table] || []).some(
          (item) =>
            item._balitaLocalId === row._localId ||
            String(item.balitaId || "") === String(row._serverId || ""),
        ),
      );
      if (hasRelatedData) {
        Alert.alert(
          "Data balita masih digunakan",
          "Hapus atau ubah data pertumbuhan dan imunisasi terkait terlebih dahulu.",
        );
        return;
      }
    }

    Alert.alert("Hapus data?", "Data akan dihapus dari perangkat dan server saat tersambung.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: () => {
          if (syncInProgress.current) {
            Alert.alert("Sedang menyinkronkan", "Coba lagi setelah sinkronisasi selesai.");
            return;
          }
          const pendingCreate = outboxRef.current.some(
            (operation) =>
              operation.localId === row._localId && operation.action === "create",
          );
          replaceRecords((current) => ({
            ...current,
            [recordType]: pendingCreate
              ? current[recordType].filter((item) => item._localId !== row._localId)
              : current[recordType].map((item) =>
                  item._localId === row._localId
                      ? {
                          ...item,
                          _preDeleteState: item._syncState,
                          _syncState: "pending_delete",
                        }
                    : item,
                ),
          }));
          replaceOutbox((queue) => {
            const withoutRow = queue.filter(
              (operation) => operation.localId !== row._localId,
            );
            if (pendingCreate || !row._serverId) return withoutRow;
            return [
              ...withoutRow,
              {
                opId: createLocalId(),
                table: recordType,
                localId: row._localId,
                serverId: row._serverId,
                action: "delete",
                error: null,
              },
            ];
          });
          if (online && currentUser) syncQueue();
          else if (online && apiBase) setLoginVisible(true);
        },
      },
    ]);
  };

  const undoDeleteRecord = (row) => {
    if (syncInProgress.current) {
      Alert.alert("Sedang menyinkronkan", "Coba lagi setelah sinkronisasi selesai.");
      return;
    }
    const restoredState = row._preDeleteState || "synced";
    replaceRecords((current) => ({
      ...current,
      [recordType]: current[recordType].map((item) => {
        if (item._localId !== row._localId) return item;
        const restored = { ...item, _syncState: restoredState };
        delete restored._preDeleteState;
        return restored;
      }),
    }));
    replaceOutbox((queue) => {
      const withoutDelete = queue.filter(
        (operation) =>
          !(operation.localId === row._localId && operation.action === "delete"),
      );
      if (restoredState !== "pending" || !row._serverId) return withoutDelete;
      return [
        ...withoutDelete,
        {
          opId: createLocalId(),
          table: recordType,
          localId: row._localId,
          serverId: row._serverId,
          action: "update",
          error: null,
        },
      ];
    });
  };

  const saveServerUrl = () => {
    const cleaned = urlDraft.trim().replace(/\/+$/, "");
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      Alert.alert(
        "Alamat server belum benar",
        "Masukkan alamat server yang diawali https:// atau http://.",
      );
      return;
    }
    if (cleaned !== apiBase && hasSessionToken) {
      Alert.alert(
        "Keluar sebelum mengganti server",
        "Akhiri sesi pada server saat ini terlebih dahulu.",
      );
      return;
    }
    if (cleaned !== apiBase && outboxRef.current.length > 0) {
      Alert.alert(
        "Perubahan belum tersinkron",
        "Sinkronkan atau hapus antrean perubahan sebelum mengganti alamat server.",
      );
      return;
    }
    if (cleaned !== apiBase) {
      setSchedule([]);
      setArticles([]);
      replaceRecords(EMPTY_RECORDS);
      setCurrentUser(null);
      setSyncError("");
    }
    setApiBase(cleaned);
    setSettingsVisible(false);
    setTab("home");
  };

  const checkKms = async () => {
    if (!online) {
      Alert.alert(
        "KMS memerlukan internet",
        "Sambungkan internet untuk memeriksa status KMS dari server.",
      );
      return;
    }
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

      <Pressable
        onPress={() => setTab("records")}
        style={styles.dataAccessCard}
      >
        <Text style={styles.dataAccessIcon}>▣</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.quickTitle}>Data Kesehatan</Text>
          <Text style={styles.quickDetail}>
            Balita, pertumbuhan, imunisasi, dan data ibu
          </Text>
        </View>
        <Text style={styles.linkText}>Buka →</Text>
      </Pressable>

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
          NIK pemeriksaan ini hanya digunakan untuk permintaan ke server. NIK yang
          dimasukkan pada data CRUD dapat tersimpan lokal saat offline. Gunakan HTTPS.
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

  const renderRecords = () => {
    const config = RECORD_TYPES.find((item) => item.key === recordType);
    const visibleRecords = records[recordType] || [];
    return (
      <>
        <Text style={styles.pageTitle}>Data Kesehatan</Text>
        <Text style={styles.pageSubtitle}>
          Data dan perubahan disimpan di perangkat, lalu dikirim ke server saat online.
        </Text>

        <View style={styles.syncPanel}>
          <View style={styles.syncPanelHeading}>
            <View style={{ flex: 1 }}>
              <Text style={styles.syncPanelTitle}>
                {currentUser
                  ? `Masuk sebagai ${currentUser.nama_lengkap || currentUser.username || "pengguna"}`
                  : online
                    ? "Masuk untuk sinkronisasi"
                    : "Mode offline"}
              </Text>
              <Text style={styles.syncPanelText}>
                {outbox.length
                  ? `${outbox.length} perubahan menunggu dikirim ke server.`
                  : currentUser
                    ? "Data server tersinkron."
                    : "CRUD tetap bisa digunakan; perubahan akan menunggu sampai masuk."}
              </Text>
            </View>
            <Text style={[styles.networkBadge, online ? styles.onlineBadge : styles.offlineBadge]}>
              {online ? "ONLINE" : "OFFLINE"}
            </Text>
          </View>
          {syncError ? <Text style={styles.errorText}>{syncError}</Text> : null}
          {storageError ? <Text style={styles.errorText}>{storageError}</Text> : null}
          <View style={styles.syncActions}>
            {currentUser ? (
              <AppButton
                title={
                  !sessionVerified
                    ? "Periksa sesi"
                    : syncing
                    ? "Menyinkronkan..."
                    : outbox.length
                      ? "Sinkronkan sekarang"
                      : "Perbarui data"
                }
                onPress={async () => {
                  if (!sessionVerified) {
                    setSessionRefreshKey((key) => key + 1);
                    return;
                  }
                  await syncQueue();
                  await loadProtectedRecords();
                }}
                disabled={!online || syncing}
                style={styles.syncActionButton}
              />
            ) : (
              <AppButton
                title={online ? "Masuk untuk sinkron" : "Perlu internet untuk masuk"}
                onPress={() => setLoginVisible(true)}
                disabled={!online || !apiBase}
                style={styles.syncActionButton}
              />
            )}
            {currentUser ? (
              <Pressable onPress={logout} style={styles.logoutButton}>
                <Text style={styles.linkText}>Keluar</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.recordTypeRow}
        >
          {RECORD_TYPES.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setRecordType(item.key)}
              style={[
                styles.recordTypeChip,
                recordType === item.key && styles.recordTypeChipActive,
              ]}
            >
              <Text
                style={[
                  styles.recordTypeText,
                  recordType === item.key && styles.recordTypeTextActive,
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.recordsHeading}>
          <Text style={styles.sectionTitle}>{config.label}</Text>
          <AppButton
            title="+ Tambah"
            onPress={() => openRecordForm()}
            disabled={syncing}
            style={styles.addButton}
          />
        </View>

        {visibleRecords.length ? (
          visibleRecords.map((row) => {
            const child = getChildByReference(
              recordsRef.current,
              [row._balitaLocalId, row.balitaId],
            );
            const title =
              row.nama ||
              child?.nama ||
              row.balita_nama ||
              row.namaBalita ||
              row.jenis ||
              config.label;
            const detail =
              recordType === "balita"
                ? [row.nik, row.tglLahir, row.alamat].filter(Boolean).join(" · ")
                : recordType === "ibu"
                  ? [row.status, row.noHp, row.alamat].filter(Boolean).join(" · ")
                  : [
                      row.tanggal,
                      recordType === "pertumbuhan"
                        ? [row.berat && `${row.berat} kg`, row.tinggi && `${row.tinggi} cm`]
                            .filter(Boolean)
                            .join(" · ")
                        : row.petugas,
                    ]
                      .filter(Boolean)
                      .join(" · ");
            return (
              <View key={row._localId} style={styles.recordCard}>
                <View style={styles.recordRowHeading}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{title}</Text>
                  <Text
                    style={[
                      styles.recordState,
                      row._syncState === "synced"
                        ? styles.recordStateSynced
                        : styles.recordStatePending,
                    ]}
                  >
                    {row._syncState === "synced"
                      ? "Tersinkron"
                      : row._syncState === "pending_delete"
                        ? "Menunggu hapus"
                        : "Tersimpan lokal"}
                  </Text>
                </View>
                {detail ? <Text style={styles.cardMeta}>{detail}</Text> : null}
                {row._syncState === "pending" &&
                outbox.some(
                  (operation) =>
                    operation.localId === row._localId && operation.error,
                ) ? (
                  <Text style={styles.errorText}>Perubahan menunggu perbaikan/sinkronisasi.</Text>
                ) : null}
                <View style={styles.recordActions}>
                  {row._syncState === "pending_delete" ? (
                    <Pressable
                      onPress={() => undoDeleteRecord(row)}
                      disabled={syncing}
                      style={styles.rowAction}
                    >
                      <Text style={styles.linkText}>Batal hapus</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Pressable
                        onPress={() => openRecordForm(row)}
                        disabled={syncing}
                        style={styles.rowAction}
                      >
                        <Text style={styles.linkText}>Ubah</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => requestDeleteRecord(row)}
                        disabled={syncing}
                        style={styles.rowAction}
                      >
                        <Text style={styles.deleteText}>Hapus</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState
            title={`Belum ada ${config.label.toLowerCase()}`}
            detail={
              online && currentUser
                ? "Data server akan tampil di sini setelah selesai dimuat."
                : "Tambahkan data baru. Data akan tersimpan di perangkat meskipun offline."
            }
          />
        )}
        <Text style={styles.localPrivacyNote}>
          Data kesehatan dan NIK yang belum tersinkron disimpan di penyimpanan aplikasi
          pada perangkat ini. Gunakan kunci layar dan jangan berbagi perangkat.
        </Text>
      </>
    );
  };

  const renderRecordForm = () => {
    const config = RECORD_TYPES.find((item) => item.key === recordType);
    return (
      <Modal
        visible={formVisible}
        animationType="slide"
        onRequestClose={() => setFormVisible(false)}
      >
        <SafeAreaView style={styles.formModal}>
          <View style={styles.formModalHeader}>
            <Pressable onPress={() => setFormVisible(false)}>
              <Text style={styles.linkText}>Batal</Text>
            </Pressable>
            <Text style={styles.formModalTitle}>
              {editingRecord ? "Ubah" : "Tambah"} {config.label}
            </Text>
            <View style={{ width: 36 }} />
          </View>
          <ScrollView
            contentContainerStyle={styles.formModalContent}
            keyboardShouldPersistTaps="handled"
          >
            {!online ? (
              <View style={styles.offlineHint}>
                <Text style={styles.offlineHintText}>
                  Offline — data disimpan lokal dan menunggu sinkronisasi.
                </Text>
              </View>
            ) : null}
            {config.fields.map((field) => (
              <View key={field.key} style={styles.formField}>
                <Text style={styles.inputLabel}>
                  {field.label}{field.required ? " *" : ""}
                </Text>
                {field.type === "select" ? (
                  <View style={styles.choiceRow}>
                    {field.options.map((option) => {
                      const optionValue =
                        typeof option === "string" ? option : option.value;
                      const optionLabel =
                        typeof option === "string" ? option : option.label;
                      const selected =
                        String(formValues[field.key] || "") === String(optionValue);
                      return (
                        <Pressable
                          key={optionValue}
                          onPress={() =>
                            setFormValues((current) => ({
                              ...current,
                              [field.key]: optionValue,
                            }))
                          }
                          style={[styles.choiceChip, selected && styles.choiceChipSelected]}
                        >
                          <Text
                            style={[
                              styles.choiceText,
                              selected && styles.choiceTextSelected,
                            ]}
                          >
                            {optionLabel}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : field.type === "child" ? (
                  <View style={styles.childOptions}>
                    {(records.balita || [])
                      .filter((child) => child._syncState !== "pending_delete")
                      .map((child) => {
                        const selected =
                          String(formValues[field.key] ?? "") === child._localId;
                        return (
                          <Pressable
                            key={child._localId}
                            onPress={() =>
                              setFormValues((current) => ({
                                ...current,
                                [field.key]: child._localId,
                              }))
                            }
                            style={[
                              styles.childOption,
                              selected && styles.choiceChipSelected,
                            ]}
                          >
                            <Text
                              style={[
                                styles.choiceText,
                                selected && styles.choiceTextSelected,
                              ]}
                            >
                              {child.nama || "Tanpa nama"}
                              {child._syncState === "synced" ? "" : " · lokal"}
                            </Text>
                          </Pressable>
                        );
                      })}
                    {records.balita.length === 0 ? (
                      <Text style={styles.cardMeta}>
                        Tambahkan data balita terlebih dahulu, lalu pilih di sini.
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <TextInput
                    accessibilityLabel={field.label}
                    value={String(formValues[field.key] ?? "")}
                    onChangeText={(value) =>
                      setFormValues((current) => ({
                        ...current,
                        [field.key]:
                          field.maxLength ? value.slice(0, field.maxLength) : value,
                      }))
                    }
                    placeholder={
                      field.type === "date"
                        ? "YYYY-MM-DD"
                        : `Masukkan ${field.label.toLowerCase()}`
                    }
                    placeholderTextColor="#98A39A"
                    keyboardType={
                      field.type === "number"
                        ? "decimal-pad"
                        : field.keyboardType || "default"
                    }
                    multiline={Boolean(field.multiline)}
                    textAlignVertical={field.multiline ? "top" : "center"}
                    style={[styles.input, field.multiline && styles.multilineInput]}
                  />
                )}
              </View>
            ))}
            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <Text style={styles.localPrivacyNote}>
              {online && currentUser
                ? "Data akan langsung dikirim ke server. Jika koneksi terputus, data masuk antrean lokal."
                : "Data tersimpan di perangkat. Masuk dan sambungkan internet untuk mengirimnya ke server."}
            </Text>
            <AppButton
              title={editingRecord ? "Simpan perubahan" : "Simpan data"}
              onPress={saveRecord}
              disabled={syncing}
              style={styles.formSubmit}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <View style={styles.appHeader}>
        <View>
          <Text style={styles.brand}>PosBunda</Text>
          <Text style={styles.brandCaption}>
            {online ? "Online" : "Offline"}
            {outbox.length ? ` · ${outbox.length} perubahan menunggu` : ""}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={currentUser ? "Keluar" : "Masuk"}
            onPress={() => (currentUser ? logout() : setLoginVisible(true))}
            style={styles.headerLoginButton}
          >
            <Text style={styles.headerLoginText}>{currentUser ? "Keluar" : "Masuk"}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pengaturan server"
            onPress={openSettings}
            style={styles.settingsButton}
          >
            <Text style={styles.settingsIcon}>⚙</Text>
          </Pressable>
        </View>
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
            onRefresh={async () => {
              if (tab === "records") {
                await syncQueue();
                await loadProtectedRecords();
              } else {
                await loadContent();
              }
            }}
            tintColor={COLORS.green}
          />
        }
      >
        {tab === "home" && renderHome()}
        {tab === "schedule" && renderSchedule()}
        {tab === "records" && renderRecords()}
        {tab === "kms" && renderKms()}
        {tab === "articles" && renderArticles()}
      </ScrollView>

        <SafeAreaView
          style={styles.tabBarSafeArea}
          edges={["bottom"]}
        >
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
        </SafeAreaView>

      {renderRecordForm()}

      <Modal
        visible={loginVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (!online || !apiBase) setLoginVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.settingsSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.pageTitle}>Masuk PosBunda</Text>
            <Text style={styles.pageSubtitle}>
              Masuk diperlukan untuk mengirim perubahan dan memuat data dari server.
            </Text>
            <View style={styles.choiceRow}>
              {[
                { label: "Petugas", value: "petugas" },
                { label: "Admin", value: "admin" },
              ].map((item) => (
                <Pressable
                  key={item.value}
                  onPress={() => setLoginRole(item.value)}
                  style={[
                    styles.choiceChip,
                    loginRole === item.value && styles.choiceChipSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      loginRole === item.value && styles.choiceTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.inputLabel}>Username</Text>
            <TextInput
              accessibilityLabel="Username"
              value={loginUsername}
              onChangeText={setLoginUsername}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Username"
              placeholderTextColor="#98A39A"
              style={styles.input}
            />
            <Text style={[styles.inputLabel, styles.passwordLabel]}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              value={loginPassword}
              onChangeText={setLoginPassword}
              secureTextEntry
              placeholder="Password"
              placeholderTextColor="#98A39A"
              style={styles.input}
            />
            <AppButton
              title={loginLoading ? "Memeriksa..." : "Masuk dan sinkronkan"}
              onPress={submitLogin}
              disabled={loginLoading || !online}
              style={styles.loginSubmit}
            />
            {!online || !apiBase ? (
              <AppButton
                title={!online ? "Nanti, gunakan mode offline" : "Atur server"}
                secondary
                onPress={() => {
                  setLoginVisible(false);
                  setLoginPassword("");
                  if (online && !apiBase) {
                    setUrlDraft(apiBase);
                    setSettingsVisible(true);
                  }
                }}
                style={styles.cancelButton}
              />
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>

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
              KMS. Alamat dan data offline tersimpan di perangkat.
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
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  tabBarSafeArea: { backgroundColor: COLORS.white },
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
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerLoginButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: COLORS.greenLight,
  },
  headerLoginText: { color: COLORS.green, fontSize: 12, fontWeight: "800" },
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
  dataAccessCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    padding: 15,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 23,
  },
  dataAccessIcon: { color: COLORS.green, fontSize: 24, fontWeight: "700" },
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
  syncPanel: {
    padding: 15,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },
  syncPanelHeading: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  syncPanelTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "800" },
  syncPanelText: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 4 },
  networkBadge: {
    overflow: "hidden",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 9,
    fontWeight: "800",
  },
  onlineBadge: { color: COLORS.green, backgroundColor: COLORS.greenLight },
  offlineBadge: { color: COLORS.amber, backgroundColor: "#FFF2D8" },
  syncActions: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 },
  syncActionButton: { flex: 1 },
  logoutButton: { padding: 10 },
  recordTypeRow: { gap: 8, paddingBottom: 15 },
  recordTypeChip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  recordTypeChipActive: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  recordTypeText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  recordTypeTextActive: { color: COLORS.white },
  recordsHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  addButton: { minHeight: 38, paddingHorizontal: 13 },
  recordCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 17,
    padding: 14,
    marginBottom: 10,
  },
  recordRowHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  recordState: { fontSize: 9, fontWeight: "700" },
  recordStateSynced: { color: COLORS.green },
  recordStatePending: { color: COLORS.amber },
  recordActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 20,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rowAction: { paddingVertical: 3, paddingHorizontal: 4 },
  deleteText: { color: COLORS.red, fontSize: 12, fontWeight: "700" },
  localPrivacyNote: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
    marginBottom: 10,
  },
  formModal: { flex: 1, backgroundColor: COLORS.background },
  formModalHeader: {
    minHeight: 58,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  formModalTitle: { color: COLORS.ink, fontSize: 15, fontWeight: "800" },
  formModalContent: { padding: 20, paddingBottom: 35 },
  offlineHint: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#FFF2D8",
    marginBottom: 16,
  },
  offlineHintText: { color: COLORS.amber, fontSize: 12, fontWeight: "700" },
  formField: { marginBottom: 15 },
  choiceRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  choiceChip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  choiceChipSelected: { borderColor: COLORS.green, backgroundColor: COLORS.greenLight },
  choiceText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  choiceTextSelected: { color: COLORS.green },
  childOptions: { gap: 7 },
  childOption: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  multilineInput: { minHeight: 88, paddingTop: 12 },
  formSubmit: { marginTop: 8 },
  passwordLabel: { marginTop: 14 },
  loginSubmit: { marginTop: 17 },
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
