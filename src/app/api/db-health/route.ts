import pool from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await pool.query("SELECT 1");
    return Response.json({ ok: true });
  } catch (error) {
    const code = (error as { code?: string }).code ?? "UNKNOWN";
    console.error("[db-health] Koneksi database gagal:", code);
    return Response.json({ ok: false, code }, { status: 503 });
  }
}