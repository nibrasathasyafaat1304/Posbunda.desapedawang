import { NextResponse } from "next/server";
import { scrypt as _scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import pool from "@/lib/db";
import { createServerSession, setSessionCookie } from "@/lib/serverSession";
import {
  MOBILE_SESSION_TTL_SECONDS,
  SESSION_TTL_SECONDS,
} from "@/lib/sessionConfig";

const scrypt = promisify(_scrypt);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body?.username ?? "").trim();
    const password = String(body?.password ?? "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi" },
        { status: 400 },
      );
    }

    const [rows] = await pool.query(
      "SELECT * FROM users WHERE LOWER(TRIM(username)) = LOWER(?) LIMIT 1",
      [username],
    );
    const user = Array.isArray(rows) ? (rows[0] as Record<string, any>) : undefined;

    if (!user) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 },
      );
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 },
      );
    }

    const { password: _pw, ...safe } = user;
    const mobileClient = body?.client === "mobile";
    const sessionTtl = mobileClient
      ? MOBILE_SESSION_TTL_SECONDS
      : SESSION_TTL_SECONDS;
    const token = await createServerSession(
      Number(user.id),
      String(user.role || "admin"),
      sessionTtl,
    );
    const response = NextResponse.json(
      mobileClient ? { user: safe, sessionToken: token } : { user: safe },
    );
    if (!mobileClient) setSessionCookie(response, token, sessionTtl);
    return response;
  } catch (error: unknown) {
    console.error("LOG ERROR LOGIN:", error);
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
