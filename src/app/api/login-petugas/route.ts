import { NextResponse } from "next/server";
import { scrypt as _scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import pool from "@/lib/db";
import { createServerSession, setSessionCookie } from "@/lib/serverSession";
import { SESSION_TTL_SECONDS } from "@/lib/sessionConfig";

const scrypt = promisify(_scrypt);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const inputUser = String(body?.username ?? body?.nama_lengkap ?? "").trim();
    const password = String(body?.password ?? "");

    if (!inputUser || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi" },
        { status: 400 },
      );
    }

    const [columns] = await pool.query<any[]>(
      "SHOW COLUMNS FROM petugas_posyandu",
    );
    if (!columns.some((column) => column.Field === "username")) {
      try {
        await pool.query(
          "ALTER TABLE petugas_posyandu ADD COLUMN username VARCHAR(100) NULL AFTER nama_lengkap",
        );
      } catch (error) {
        const [updatedColumns] = await pool.query<any[]>(
          "SHOW COLUMNS FROM petugas_posyandu",
        );
        if (!updatedColumns.some((column) => column.Field === "username")) {
          throw error;
        }
      }
    }

    const compactUser = inputUser.replace(/\s+/g, "").toLowerCase();

    // Ambil akun login petugas dari tabel petugas_posyandu (menu Petugas Posyandu di admin)
    const [rows] = await pool.query(
      `SELECT * FROM petugas_posyandu
       WHERE LOWER(TRIM(COALESCE(username, ''))) = LOWER(?)
          OR REPLACE(LOWER(TRIM(COALESCE(username, ''))), ' ', '') = ?
          OR LOWER(TRIM(COALESCE(pos_tugas, ''))) = LOWER(?)
          OR REPLACE(LOWER(TRIM(COALESCE(pos_tugas, ''))), ' ', '') = ?
          OR LOWER(TRIM(COALESCE(nama_lengkap, ''))) = LOWER(?)
       ORDER BY id ASC`,
      [inputUser, compactUser, inputUser, compactUser, inputUser],
    );

    const candidates = Array.isArray(rows)
      ? (rows as Record<string, any>[])
      : [];
    if (candidates.length === 0) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 },
      );
    }

    let matchedUser: Record<string, any> | undefined;
    let matchedInactive: Record<string, any> | undefined;
    for (const candidate of candidates) {
      if (await verifyPassword(password, candidate.password)) {
        if (Number(candidate.status_aktif) === 0) {
          if (!matchedInactive) matchedInactive = candidate;
        } else {
          matchedUser = candidate;
          break;
        }
      }
    }

    if (!matchedUser && matchedInactive) {
      return NextResponse.json(
        { error: "Akun petugas tidak aktif. Hubungi admin." },
        { status: 403 },
      );
    }

    if (!matchedUser) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 },
      );
    }

    const { password: _pw, ...safe } = matchedUser;
    const token = await createServerSession(
      Number(matchedUser.id),
      "petugas_posyandu",
    );
    const response = NextResponse.json({
      user: { ...safe, role: "petugas_posyandu" },
      ...(request.headers.get("x-client-platform") === "mobile"
        ? {
            token,
            expires_at: new Date(
              Date.now() + SESSION_TTL_SECONDS * 1000,
            ).toISOString(),
          }
        : {}),
    });
    setSessionCookie(response, token);
    return response;
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function verifyPassword(input: string, stored: unknown) {
  if (typeof stored !== "string" || !stored.includes(":")) {
    return input === stored;
  }

  const [salt, key] = stored.split(":");
  const derived = (await scrypt(input, salt, 64)) as Buffer;
  const keyBuf = Buffer.from(key, "hex");

  if (keyBuf.length !== derived.length) return false;
  return timingSafeEqual(keyBuf, derived);
}
