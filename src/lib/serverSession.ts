import { createHash, randomBytes } from "crypto";
import pool from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from "@/lib/sessionConfig";

export type ServerSession = {
  userId: number;
  role: string;
};

let sessionTablePromise: Promise<void> | null = null;

async function ensureSessionTable() {
  if (!sessionTablePromise) {
    sessionTablePromise = pool
      .query(`
        CREATE TABLE IF NOT EXISTS posbunda_sessions (
          token_hash CHAR(64) PRIMARY KEY,
          user_id BIGINT NOT NULL,
          role VARCHAR(40) NOT NULL,
          expires_at DATETIME NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_posbunda_sessions_expiry (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
      .then(() => undefined)
      .catch((error) => {
        sessionTablePromise = null;
        throw error;
      });
  }

  await sessionTablePromise;
}

function sessionToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const bearer = /^Bearer\s+([a-f0-9]{64})$/i.exec(authorization);
  if (bearer) return bearer[1].toLowerCase();

  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  const token = cookie?.slice(SESSION_COOKIE_NAME.length + 1) ?? "";
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function findSession(request: Request) {
  const token = sessionToken(request);
  if (!token) return null;

  await ensureSessionTable();
  const [rows] = await pool.query<any[]>(
    `SELECT user_id, role FROM posbunda_sessions
     WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()
     LIMIT 1`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;

  return {
    token,
    session: {
      userId: Number(row.user_id),
      role: String(row.role),
    } satisfies ServerSession,
  };
}

export async function getServerSession(request: Request) {
  const result = await findSession(request);
  return result?.session ?? null;
}

export async function createServerSession(userId: number, role: string) {
  if (!Number.isSafeInteger(userId) || userId < 1 || !role) {
    throw new Error("Informasi akun untuk sesi tidak valid");
  }

  await ensureSessionTable();
  await pool.query(
    "DELETE FROM posbunda_sessions WHERE expires_at <= UTC_TIMESTAMP()",
  );

  const token = randomBytes(32).toString("hex");
  await pool.query(
    `INSERT INTO posbunda_sessions (token_hash, user_id, role, expires_at)
     VALUES (?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))`,
    [hashToken(token), userId, role, SESSION_TTL_SECONDS],
  );
  return token;
}

export async function renewServerSession(request: Request) {
  const result = await findSession(request);
  if (!result) return null;

  await pool.query(
    `UPDATE posbunda_sessions
     SET expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND)
     WHERE token_hash = ?`,
    [SESSION_TTL_SECONDS, hashToken(result.token)],
  );
  return result;
}

export async function revokeServerSession(request: Request) {
  const token = sessionToken(request);
  if (!token) return;

  await ensureSessionTable();
  await pool.query("DELETE FROM posbunda_sessions WHERE token_hash = ?", [
    hashToken(token),
  ]);
}

export function setSessionCookie(response: Response, token: string) {
  const cookie = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (process.env.NODE_ENV === "production") cookie.push("Secure");
  response.headers.append("Set-Cookie", cookie.join("; "));
}

export function clearSessionCookie(response: Response) {
  response.headers.append(
    "Set-Cookie",
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
}
