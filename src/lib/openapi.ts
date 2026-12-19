export const allowedTables = [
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

export const openapiSpec = {
  openapi: "3.0.3",
  info: {
    title: "PosBunda API",
    version: "1.0.0",
    description:
      "Dokumentasi API untuk aplikasi admin PosBunda — layanan data kesehatan balita, ibu, pertumbuhan, imunisasi, jadwal posyandu, dan autentikasi kader/admin.",
    contact: {
      name: "PosBunda",
      url: "https://posbunda.example/id",
    },
    license: {
      name: "Private",
    },
  },
  servers: [
    {
      url: "/",
      description: "Server lokal (Next.js dev/prod)",
    },
  ],
  tags: [
    { name: "Tabel", description: "CRUD generik berdasarkan nama tabel" },
    { name: "Jadwal", description: "Manajemen jadwal kegiatan posyandu" },
    { name: "Auth", description: "Autentikasi & otorisasi" },
  ],
  paths: {
    "/api/{tabel}": {
      get: {
        tags: ["Tabel"],
        summary: "Ambil seluruh data dari tabel",
        description:
          "Mengembalikan daftar record dari tabel yang diizinkan. Untuk mendapatkan skema formulir, gunakan `?schema=1`. Selain jadwal dan pengaturan publik, endpoint memerlukan sesi login.",
        security: [{ bearerAuth: [] }, {}],
        parameters: [
          {
            name: "tabel",
            in: "path",
            required: true,
            description: `Nama tabel yang diizinkan: ${allowedTables.join(", ")}`,
            schema: { type: "string", enum: [...allowedTables] },
          },
          {
            name: "schema",
            in: "query",
            required: false,
            description:
              "Kirim nilai 1 untuk mengambil metadata kolom yang aman digunakan pada formulir CRUD.",
            schema: { type: "string", enum: ["1"] },
          },
        ],
        responses: {
          "200": {
            description: "Daftar record atau metadata skema",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { type: "array", items: { type: "object" } },
                    {
                      type: "object",
                      properties: {
                        resource: { type: "string" },
                        fields: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              label: { type: "string" },
                              type: { type: "string" },
                              required: { type: "boolean" },
                              options: {
                                type: "array",
                                items: { type: "string" },
                              },
                            },
                          },
                        },
                      },
                    },
                  ],
                },
              },
            },
          },
          "404": {
            description: "Tabel tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Tabel"],
        summary: "Tambah atau perbarui data pada tabel",
        description:
          "Jika `id` diberikan, melakukan UPDATE; jika tidak, melakukan INSERT. Field alias `nama_orang_tua` diabaikan untuk tabel `balita`, tetapi disimpan untuk tabel `tk_paud`. Untuk tabel `users`, password akan di-hash secara otomatis (scrypt + salt).",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "tabel",
            in: "path",
            required: true,
            schema: { type: "string", enum: [...allowedTables] },
          },
        ],
        requestBody: {
          required: true,
          description: "Field bebas sesuai kolom tabel. `id` opsional.",
          content: {
            "application/json": {
              schema: { type: "object", additionalProperties: true },
              example: { id: 1, nama: "Budi", status: "aktif" },
            },
          },
        },
        responses: {
          "200": {
            description: "Berhasil disimpan",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/SuccessMessage" },
                    { $ref: "#/components/schemas/Created" },
                  ],
                },
              },
            },
          },
          "400": {
            description: "Data kosong",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "404": {
            description: "Tabel tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Tabel"],
        summary: "Hapus data berdasarkan id",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "tabel",
            in: "path",
            required: true,
            schema: { type: "string", enum: [...allowedTables] },
          },
          {
            name: "id",
            in: "query",
            required: true,
            description: "ID record yang akan dihapus",
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Berhasil dihapus",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SuccessMessage" },
              },
            },
          },
          "400": {
            description: "ID dibutuhkan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "404": {
            description: "Tabel tidak ditemukan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/jadwal": {
      get: {
        tags: ["Jadwal"],
        summary: "Ambil seluruh jadwal kegiatan",
        responses: {
          "200": {
            description: "Daftar jadwal",
            content: {
              "application/json": {
                schema: { type: "array", items: { type: "object" } },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      post: {
        tags: ["Jadwal"],
        summary: "Tambah atau perbarui jadwal",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  id: { type: "integer", description: "Kosongkan untuk INSERT" },
                  nama_kegiatan: { type: "string" },
                  tanggal: { type: "string", format: "date" },
                  jam: { type: "string" },
                  lokasi: { type: "string" },
                },
                additionalProperties: true,
              },
              example: {
                nama_kegiatan: "Posyandu Rutin",
                tanggal: "2026-07-20",
                jam: "08:00",
                lokasi: "Balai Desa",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Berhasil disimpan",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { $ref: "#/components/schemas/SuccessMessage" },
                    { $ref: "#/components/schemas/Created" },
                  ],
                },
              },
            },
          },
          "400": {
            description: "Data kosong",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Jadwal"],
        summary: "Hapus jadwal berdasarkan id",
        parameters: [
          {
            name: "id",
            in: "query",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Berhasil dihapus",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SuccessMessage" },
              },
            },
          },
          "400": {
            description: "ID dibutuhkan",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/login": {
      post: {
        tags: ["Auth"],
        summary: "Autentikasi admin/kader",
        description:
          "Memverifikasi username & password (scrypt) dan mengembalikan data user tanpa field password.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
              example: { username: "admin", password: "rahasia" },
            },
          },
        },
        responses: {
          "200": {
            description: "Login berhasil",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginSuccess" },
              },
            },
          },
          "400": {
            description: "Username/password wajib diisi",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "401": {
            description: "Username atau password salah",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "500": {
            description: "Kesalahan server",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/login-petugas": {
      post: {
        tags: ["Auth"],
        summary: "Autentikasi petugas Posyandu",
        description:
          "Mengembalikan data petugas, token Bearer untuk aplikasi mobile, dan waktu kedaluwarsa sesi.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Login berhasil",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginSuccess" },
              },
            },
          },
          "401": {
            description: "Username atau password salah",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
          "403": {
            description: "Akun petugas tidak aktif",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" },
              },
            },
          },
        },
      },
    },
    "/api/auth/session": {
      get: {
        tags: ["Auth"],
        summary: "Periksa sesi login",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Sesi aktif" },
          "401": { description: "Sesi tidak valid" },
        },
      },
      post: {
        tags: ["Auth"],
        summary: "Perpanjang sesi login",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Sesi diperpanjang" },
          "401": { description: "Sesi tidak valid" },
        },
      },
      delete: {
        tags: ["Auth"],
        summary: "Akhiri sesi login",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Sesi berakhir" },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Token sesi yang diperoleh dari endpoint login.",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: { type: "string" },
        },
      },
      SuccessMessage: {
        type: "object",
        properties: {
          message: { type: "string" },
        },
      },
      Created: {
        type: "object",
        properties: {
          message: { type: "string" },
          id: { type: "integer" },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string" },
          password: { type: "string" },
        },
      },
      LoginSuccess: {
        type: "object",
        properties: {
          user: { type: "object", additionalProperties: true },
          token: {
            type: "string",
            description:
              "Access token untuk aplikasi mobile; database hanya menyimpan hash token.",
          },
          expires_at: { type: "string", format: "date-time" },
        },
      },
    },
  },
};
