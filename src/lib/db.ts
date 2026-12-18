import mysql, { type Pool, type PoolOptions } from "mysql2/promise";

const isProduction = process.env.NODE_ENV === "production";

function readEnv(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value !== undefined && value !== "") return value;
  // Remote databases (e.g. Hostinger) must be configured explicitly in production.
  if (isProduction) {
    throw new Error(`Environment variable ${name} belum diatur.`);
  }
  return devFallback;
}

function buildPoolOptions(): PoolOptions {
  const useSsl = process.env.DB_SSL === "true";

  return {
    host: readEnv("DB_HOST", "localhost"),
    user: readEnv("DB_USER", "root"),
    password: process.env.DB_PASSWORD ?? "",
    database: readEnv("DB_NAME", "posbunda"),
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    // Shared hosting such as Hostinger caps connections per user, and each
    // serverless instance opens its own pool, so keep this small.
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 5),
    maxIdle: 2,
    idleTimeout: 60_000,
    queueLimit: 0,
    connectTimeout: 15_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

const globalForDb = globalThis as unknown as {
  __posbundaPool?: Pool;
  __posbundaPoolKey?: string;
};

const options = buildPoolOptions();
// Rebuild the cached dev pool when connection settings change (e.g. a newly added password).
const poolKey = JSON.stringify([options.host, options.port, options.user, options.password, options.database, options.ssl]);

if (globalForDb.__posbundaPool && globalForDb.__posbundaPoolKey !== poolKey) {
  globalForDb.__posbundaPool.end().catch(() => {});
  globalForDb.__posbundaPool = undefined;
}

// Reuse one pool across hot reloads in development and warm serverless invocations.
const pool: Pool = globalForDb.__posbundaPool ?? mysql.createPool(options);

if (!isProduction) {
  globalForDb.__posbundaPool = pool;
  globalForDb.__posbundaPoolKey = poolKey;
}

export default pool;